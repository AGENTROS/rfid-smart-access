import { NextResponse } from 'next/server';
import { dbService, ScanLog, AttendanceRecord, SystemNotification, SecurityAlert } from '@/lib/db';
import { appendScanLogToSheet } from '@/lib/sheetsService';
import { broadcastWebSocket, getWebSocketServer } from '@/lib/wsService';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { deviceId, rfidUid, type } = body; // type is 'entry' | 'exit' | undefined

    if (!deviceId || !rfidUid) {
      return NextResponse.json({ error: 'Missing deviceId or rfidUid' }, { status: 400 });
    }

    const now = new Date();
    const timestampStr = now.toISOString();
    const dateStr = timestampStr.split('T')[0];
    const logId = `LOG_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

    // 1. Fetch system details
    const [devices, cards, users, settings] = await Promise.all([
      dbService.getDevices(),
      dbService.getCards(),
      dbService.getUsers(),
      dbService.getSettings(),
    ]);

    const device = devices.find(d => d.deviceId === deviceId) || {
      deviceId,
      name: 'External IoT Device',
      location: 'Unknown Location',
      ip: '127.0.0.1',
      mac: '00:00:00:00:00:00',
      wifiSignal: -50,
      status: 'online' as const,
      lastSeen: timestampStr,
      firmwareVersion: 'v1.4.2'
    };

    // Update device last seen
    await dbService.saveDevice({
      ...device,
      status: 'online',
      lastSeen: timestampStr,
    } as any);

    // 2. Card Validation
    const card = cards.find(c => c.uid.toLowerCase() === rfidUid.toLowerCase());

    let access = false;
    let userName = 'Unknown Card';
    let department: string | null = null;
    let designation: string | null = null;
    let userId: string | null = null;
    let remarks = '';
    let lcdLines = [settings.lcdWelcomeLine1 || 'RFID Access System', settings.lcdWelcomeLine2 || 'Ready to Scan', '', ''];
    let ledPattern: 'green' | 'red' = 'red';
    let buzzerPattern: 'short' | 'long' | 'critical' = 'long';

    if (!card) {
      remarks = 'Unregistered RFID UID';
      lcdLines = [
        settings.lcdDeniedLine1 || 'Access Denied',
        'Unknown Card',
        'Not Registered',
        'Contact Admin',
      ];
      ledPattern = 'red';
      buzzerPattern = 'long';
    } else if (card.status === 'lost') {
      remarks = 'Lost Card Scanned';
      lcdLines = ['Access Denied', 'Reported Lost', 'Security Alerted', 'Card Confiscated'];
      ledPattern = 'red';
      buzzerPattern = 'long';
    } else if (card.status === 'inactive') {
      remarks = 'Card Is Deactivated';
      lcdLines = ['Access Denied', 'Card Inactive', 'Contact Admin', 'Please Try Again'];
      ledPattern = 'red';
      buzzerPattern = 'long';
    } else {
      // Find associated user
      const user = users.find(u => u.id === card.assignedUserId);
      if (!user) {
        remarks = 'Card Unassigned to User';
        lcdLines = ['Access Denied', 'Card Unassigned', 'Contact Admin', 'Please Try Again'];
        ledPattern = 'red';
        buzzerPattern = 'long';
      } else {
        userName = user.name;
        department = user.department;
        designation = user.designation;
        userId = user.id;

        // Check Expiries & Status
        const isUserExpired = new Date(user.expiryDate) < now;
        const isCardExpired = new Date(card.expiryDate) < now;
        const isUserActive = user.status === 'active';

        if (isUserExpired || isCardExpired) {
          remarks = 'Card Expired';
          lcdLines = ['Access Denied', 'Card Expired', user.name.substring(0, 16), 'Contact Admin'];
          ledPattern = 'red';
          buzzerPattern = 'long';
        } else if (!isUserActive) {
          remarks = 'User Deactivated';
          lcdLines = ['Access Denied', 'User Inactive', user.name.substring(0, 16), 'Contact Admin'];
          ledPattern = 'red';
          buzzerPattern = 'long';
        } else {
          // Success! Access Granted
          access = true;
          remarks = 'Access Granted';

          lcdLines = [
            settings.lcdGrantedLine1 || 'Access Granted',
            user.name.substring(0, 20),
            user.department.substring(0, 20),
            type === 'exit' ? 'Exit Recorded' : 'Entry Recorded',
          ];
          ledPattern = 'green';
          buzzerPattern = 'short';
        }
      }
    }

    // 3. Save Scan Log
    const scanLog: ScanLog = {
      id: logId,
      timestamp: timestampStr,
      userId,
      userName,
      rfidUid,
      department,
      designation,
      deviceId: device.deviceId,
      deviceName: device.name,
      location: device.location,
      status: access ? 'granted' : 'denied',
      remarks,
      sheetsSyncStatus: 'pending',
    };

    await dbService.addLog(scanLog);

    // Broadcast scan log to all dashboard clients
    try {
      getWebSocketServer(); // Ensure WebSocket server is initialized
      broadcastWebSocket('NEW_SCAN_LOG', scanLog);
    } catch (wsErr) {
      console.error('WebSocket scan log broadcast failed:', wsErr);
    }

    // Manage Security Alerts if denied
    let finalLedPattern: 'green' | 'red' = ledPattern;
    let finalBuzzerPattern: 'short' | 'long' | 'critical' = buzzerPattern;
    let finalRevertMs = 4000;

    if (!access) {
      // Fetch logs to compute consecutive failures for this card UID
      const logs = await dbService.getLogs();
      const previousCardLogs = logs
        .filter(l => l.rfidUid.toLowerCase() === rfidUid.toLowerCase() && l.id !== logId)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      let consecutiveFailures = 1;
      let isCritical = false;
      const twoMinutesAgo = new Date(now.getTime() - 2 * 60 * 1000);

      if (previousCardLogs.length >= 2) {
        const prev1 = previousCardLogs[0];
        const prev2 = previousCardLogs[1];
        if (prev1.status === 'denied' && prev2.status === 'denied') {
          const prev2Time = new Date(prev2.timestamp);
          if (prev2Time >= twoMinutesAgo) {
            isCritical = true;
            consecutiveFailures = 3;
            // Count any more consecutive failures within the 2-minute window
            for (let i = 2; i < previousCardLogs.length; i++) {
              if (previousCardLogs[i].status === 'denied' && new Date(previousCardLogs[i].timestamp) >= twoMinutesAgo) {
                consecutiveFailures++;
              } else {
                break;
              }
            }
          }
        }
      }

      if (isCritical) {
        remarks = 'Critical: 3x Scan Failure';
        await dbService.updateLog(logId, { remarks });
        
        finalLedPattern = 'red';
        finalBuzzerPattern = 'critical';
        finalRevertMs = 5000;
        lcdLines = [
          'Access Denied',
          'Unauthorized Card',
          'CRITICAL ALERT!',
          'Buzzer Active 5s'
        ];
      } else {
        lcdLines = [
          'Access Denied',
          'Unauthorized Card',
          remarks.substring(0, 16),
          'Contact Admin'
        ];
      }

      // Create Security Alert
      const securityAlert: SecurityAlert = {
        id: `ALERT_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        timestamp: timestampStr,
        rfidUid,
        location: device.location || 'Unknown Location',
        deviceId: device.deviceId,
        ipAddress: device.ip || '127.0.0.1',
        status: 'Denied',
        reason: remarks,
        failedAttempts: consecutiveFailures,
        isCritical,
        acknowledged: false
      };

      await dbService.addSecurityAlert(securityAlert);

      // Create system notification
      const noti: SystemNotification = {
        id: `NOTI_${Date.now()}`,
        timestamp: timestampStr,
        type: isCritical ? 'failed_attempts' : 'unauthorized',
        title: isCritical ? 'Critical Security Alert' : 'Access Denied Alert',
        message: `${remarks} (${rfidUid}) at ${device.name}. Attempts: ${consecutiveFailures}`,
        read: false,
        severity: isCritical ? 'high' : 'medium',
      };
      await dbService.addNotification(noti);

      // Broadcast WebSocket security alert
      try {
        broadcastWebSocket('SECURITY_ALERT', securityAlert);
      } catch (wsErr) {
        console.error('WebSocket security alert broadcast failed:', wsErr);
      }
    }

    // 4. Record Attendance if access is granted
    if (access && userId) {
      const attendance = await dbService.getAttendance();
      const attendanceKey = `${dateStr}_${userId}`;
      const existingRecord = attendance.find(a => a.id === attendanceKey);

      const startHour = parseInt(settings.workingHoursStart.split(':')[0]);
      const startMin = parseInt(settings.workingHoursStart.split(':')[1]);
      const grace = settings.lateGraceMinutes;
      const scanHour = now.getHours();
      const scanMin = now.getMinutes();

      const scanTotalMins = scanHour * 60 + scanMin;
      const workStartTotalMins = startHour * 60 + startMin;
      const isLate = scanTotalMins > (workStartTotalMins + grace);

      if (!existingRecord) {
        // Clock-In (Entry)
        const record: AttendanceRecord = {
          id: attendanceKey,
          userId,
          userName,
          department: department || 'General',
          date: dateStr,
          entryTime: timestampStr,
          lateEntry: isLate,
          earlyExit: false,
        };
        await dbService.saveAttendanceRecord(record);
      } else {
        // Clock-Out (Exit)
        const entryTime = new Date(existingRecord.entryTime);
        const diffMins = Math.round((now.getTime() - entryTime.getTime()) / 60000);

        const endHour = parseInt(settings.workingHoursEnd.split(':')[0]);
        const isEarlyExit = scanHour < endHour;

        const record: AttendanceRecord = {
          ...existingRecord,
          exitTime: timestampStr,
          duration: diffMins,
          earlyExit: isEarlyExit,
        };
        await dbService.saveAttendanceRecord(record);
      }
    }

    // 5. Trigger Async Google Sheets Sync in background
    if (settings.googleSheetsSyncEnabled) {
      appendScanLogToSheet(settings.googleSheetsId, scanLog).then(success => {
        if (!success) {
          dbService.updateLog(logId, { sheetsSyncStatus: 'failed' });
        } else {
          dbService.updateLog(logId, { sheetsSyncStatus: 'synced' });
        }
      }).catch(err => {
        console.error('Sheets background sync error:', err);
        dbService.updateLog(logId, { sheetsSyncStatus: 'failed' });
      });
    }

    // Return instruction payload to ESP32
    return NextResponse.json({
      access,
      userName,
      lcdLines,
      ledPattern: finalLedPattern,
      buzzerPattern: finalBuzzerPattern,
      revertMs: finalRevertMs,
    });
  } catch (err: any) {
    console.error('Scan handling failed:', err);
    return NextResponse.json(
      {
        access: false,
        userName: 'Server Error',
        lcdLines: ['Server Error', 'Please Try Again', '', ''],
        ledPattern: 'red',
        buzzerPattern: 'long',
        revertMs: 3000,
      },
      { status: 500 }
    );
  }
}
