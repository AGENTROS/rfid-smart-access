import { create } from 'zustand';

// Types
export interface User {
  id: string;
  name: string;
  rfidUid: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  gender: 'Male' | 'Female' | 'Other';
  joiningDate: string;
  expiryDate: string;
  status: 'active' | 'inactive';
  role: 'Super Admin' | 'Admin' | 'Security Staff' | 'Viewer';
  accessLevel: number;
  photoUrl?: string;
  createdBy: string;
  lastUpdated: string;
}

export interface RFIDCard {
  uid: string;
  status: 'active' | 'inactive' | 'lost' | 'visitor' | 'temporary';
  expiryDate: string;
  assignedUserId?: string | null;
  assignmentHistory: {
    userId: string;
    userName: string;
    assignedAt: string;
    revokedAt?: string;
  }[];
}

export interface Device {
  deviceId: string;
  name: string;
  location: string;
  ip: string;
  mac: string;
  wifiSignal: number; // in dBm (e.g. -65)
  status: 'online' | 'offline';
  lastSeen: string;
  firmwareVersion: string;
}

export interface ScanLog {
  id: string;
  timestamp: string;
  userId: string | null;
  userName: string;
  rfidUid: string;
  department: string | null;
  designation: string | null;
  deviceId: string;
  deviceName: string;
  location: string;
  status: 'granted' | 'denied';
  remarks: string;
  sheetsSyncStatus: 'synced' | 'pending' | 'failed';
  severity?: 'normal' | 'critical';
  failedAttempts?: number;
  acknowledged?: boolean;
}

export interface AttendanceRecord {
  id: string; // YYYY-MM-DD_userId
  userId: string;
  userName: string;
  department: string;
  date: string; // YYYY-MM-DD
  entryTime: string;
  exitTime?: string;
  duration?: number; // in minutes
  lateEntry: boolean;
  earlyExit: boolean;
}

export interface SystemNotification {
  id: string;
  timestamp: string;
  type: 'unauthorized' | 'failed_attempts' | 'device_offline' | 'db_failure' | 'sheets_failure' | 'anomaly';
  title: string;
  message: string;
  read: boolean;
  severity: 'low' | 'medium' | 'high';
}

export interface SecurityAlert {
  id: string;
  timestamp: string;
  rfidUid: string;
  location: string;
  deviceId: string;
  ipAddress: string;
  status: 'Denied';
  reason: string;
  failedAttempts: number;
  isCritical: boolean;
  acknowledged: boolean;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
}

export interface SystemSettings {
  orgName: string;
  workingHoursStart: string; // "09:00"
  workingHoursEnd: string; // "17:00"
  lateGraceMinutes: number; // 15
  googleSheetsId: string;
  googleSheetsSyncEnabled: boolean;
  googleDriveFolderId: string;
  alertEmail: string;
  telegramChatId: string;
  lcdWelcomeLine1: string;
  lcdWelcomeLine2: string;
  lcdGrantedLine1: string;
  lcdGrantedLine2: string;
  lcdDeniedLine1: string;
  lcdDeniedLine2: string;
  apiKey: string;

  // ESP32 connection properties
  wifiSsid?: string;
  wifiPassword?: string;
  apiBaseUrl?: string;
  deviceId?: string;
  readerLocation?: string;
  heartbeatInterval?: number;
  offlineCacheEnabled?: boolean;
  autoReconnectEnabled?: boolean;
  lcdType?: '16x2' | '20x4';
}

// Global UI / Data State
interface AppState {
  // Auth
  currentUser: { name: string; email: string; role: string } | null;
  setCurrentUser: (user: { name: string; email: string; role: string } | null) => void;

  // DB Mode
  isLiveMode: boolean;
  setLiveMode: (live: boolean) => void;

  // Core Data
  users: User[];
  cards: RFIDCard[];
  devices: Device[];
  logs: ScanLog[];
  attendance: AttendanceRecord[];
  notifications: SystemNotification[];
  securityAlerts: SecurityAlert[];
  settings: SystemSettings;

  // Operations
  setUsers: (users: User[]) => void;
  addUser: (user: User) => void;
  updateUser: (user: User) => void;
  deleteUser: (id: string) => void;
  bulkUploadUsers: (users: User[]) => void;

  setCards: (cards: RFIDCard[]) => void;
  addCard: (card: RFIDCard) => void;
  updateCard: (card: RFIDCard) => void;
  deleteCard: (uid: string) => void;

  setDevices: (devices: Device[]) => void;
  addDevice: (device: Device) => void;
  updateDevice: (device: Device) => void;
  deleteDevice: (deviceId: string) => void;
  triggerDeviceAction: (deviceId: string, action: 'reboot' | 'disable' | 'enable') => void;

  setLogs: (logs: ScanLog[]) => void;
  addLog: (log: ScanLog) => void;
  syncLogToSheets: (logId: string) => Promise<boolean>;
  syncAllPendingLogs: () => Promise<number>;

  setAttendance: (records: AttendanceRecord[]) => void;
  recordScanEvent: (rfidUid: string, deviceId: string, type?: 'entry' | 'exit') => {
    access: boolean;
    userName: string;
    lcdLines: string[];
    ledPattern: 'green' | 'red';
    buzzerPattern: 'short' | 'long' | 'critical';
    revertMs: number;
  };

  // Settings
  updateSettings: (settings: Partial<SystemSettings>) => void;

  // Notifications
  addNotification: (noti: Omit<SystemNotification, 'id' | 'timestamp' | 'read'>) => void;
  markNotificationsAsRead: () => void;
  clearNotifications: () => void;

  // Security Alerts
  setSecurityAlerts: (alerts: SecurityAlert[]) => void;
  addSecurityAlert: (alert: SecurityAlert) => void;
  acknowledgeAlert: (id: string) => Promise<void>;
  clearSecurityAlerts: () => Promise<void>;

  // Simulation Engine
  simulationActive: boolean;
  setSimulationActive: (active: boolean) => void;
  simulationIntervalId: any;
  setSimulationIntervalId: (id: any) => void;
  
  // Reset database state to seed defaults
  resetState: () => void;

  // Mode & Connection status
  systemMode: 'simulation' | 'hardware';
  setSystemMode: (mode: 'simulation' | 'hardware') => void;
  
  deviceConnection: {
    connectionStatus: 'connected' | 'disconnected' | 'waiting';
    wifiConnected: boolean;
    backendConnected: boolean;
    sheetsConnected: boolean;
    lastHeartbeat: string;
    rssiSignal: number;
    ipAddress: string;
    macAddress: string;
    firmwareVersion: string;
    lastScan: string;
    pendingQueue: number;
    latency: number;
  };
  setDeviceConnection: (fields: Partial<AppState['deviceConnection']>) => void;
  connectESP32: () => void;
  disconnectESP32: () => void;
  testESP32Connection: () => Promise<boolean>;
  pingESP32: () => Promise<boolean>;
}

// Initial Mock Seed Data
const INITIAL_USERS: User[] = [
  {
    id: 'USR001',
    name: 'Alexander Pierce',
    rfidUid: 'A1:B2:C3:D4',
    email: 'alexander@apexcorp.com',
    phone: '+1 (555) 234-5678',
    department: 'Engineering',
    designation: 'Principal Engineer',
    gender: 'Male',
    joiningDate: '2024-01-15',
    expiryDate: '2027-12-31',
    status: 'active',
    role: 'Admin',
    accessLevel: 3,
    createdBy: 'System Init',
    lastUpdated: '2026-07-10T10:00:00Z',
    photoUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'USR002',
    name: 'Sarah Connor',
    rfidUid: 'E5:F6:77:88',
    email: 'sarah.c@apexcorp.com',
    phone: '+1 (555) 876-5432',
    department: 'Security',
    designation: 'Security Officer',
    gender: 'Female',
    joiningDate: '2024-03-10',
    expiryDate: '2028-06-30',
    status: 'active',
    role: 'Security Staff',
    accessLevel: 2,
    createdBy: 'System Init',
    lastUpdated: '2026-07-11T12:00:00Z',
    photoUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'USR003',
    name: 'Marcus Aurelius',
    rfidUid: '11:22:33:44',
    email: 'marcus@apexcorp.com',
    phone: '+1 (555) 345-6789',
    department: 'Executive',
    designation: 'Chief Executive Officer',
    gender: 'Male',
    joiningDate: '2023-05-01',
    expiryDate: '2029-05-01',
    status: 'active',
    role: 'Super Admin',
    accessLevel: 4,
    createdBy: 'System Init',
    lastUpdated: '2026-07-08T09:00:00Z',
    photoUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'USR004',
    name: 'Elena Rostova',
    rfidUid: 'FF:EE:DD:CC',
    email: 'elena.r@apexcorp.com',
    phone: '+1 (555) 456-7890',
    department: 'Human Resources',
    designation: 'HR Manager',
    gender: 'Female',
    joiningDate: '2024-06-01',
    expiryDate: '2026-06-01', // Expired!
    status: 'active',
    role: 'Viewer',
    accessLevel: 1,
    createdBy: 'System Init',
    lastUpdated: '2026-07-01T15:30:00Z',
    photoUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'USR005',
    name: 'Thomas Anderson',
    rfidUid: '99:88:77:66',
    email: 'neo@apexcorp.com',
    phone: '+1 (555) 999-8888',
    department: 'Engineering',
    designation: 'Software Developer',
    gender: 'Male',
    joiningDate: '2025-02-10',
    expiryDate: '2027-02-10',
    status: 'inactive', // Deactivated
    role: 'Viewer',
    accessLevel: 1,
    createdBy: 'System Init',
    lastUpdated: '2026-07-12T08:00:00Z',
    photoUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'USR006',
    name: 'Linda Croft',
    rfidUid: 'BB:AA:99:88',
    email: 'linda.c@apexcorp.com',
    phone: '+1 (555) 123-0987',
    department: 'Research',
    designation: 'Lead Archivist',
    gender: 'Female',
    joiningDate: '2024-09-12',
    expiryDate: '2028-09-12',
    status: 'active',
    role: 'Viewer',
    accessLevel: 1,
    createdBy: 'System Init',
    lastUpdated: '2026-07-10T11:15:00Z',
    photoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'USR007',
    name: 'Bruce Wayne',
    rfidUid: '44:55:66:77',
    email: 'bruce@waynecorp.com',
    phone: '+1 (555) 000-0001',
    department: 'Executive',
    designation: 'Strategic Advisor',
    gender: 'Male',
    joiningDate: '2025-11-20',
    expiryDate: '2028-11-20',
    status: 'active',
    role: 'Viewer',
    accessLevel: 2,
    createdBy: 'System Init',
    lastUpdated: '2026-07-05T14:20:00Z',
    photoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'USR008',
    name: 'Diana Prince',
    rfidUid: '12:34:56:78',
    email: 'diana@apexcorp.com',
    phone: '+1 (555) 777-7777',
    department: 'Research',
    designation: 'Curator',
    gender: 'Female',
    joiningDate: '2023-01-01',
    expiryDate: '2029-01-01',
    status: 'active',
    role: 'Admin',
    accessLevel: 3,
    createdBy: 'System Init',
    lastUpdated: '2026-07-09T16:45:00Z',
    photoUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80'
  }
];

const INITIAL_CARDS: RFIDCard[] = [
  { uid: 'A1:B2:C3:D4', status: 'active', expiryDate: '2027-12-31', assignedUserId: 'USR001', assignmentHistory: [{ userId: 'USR001', userName: 'Alexander Pierce', assignedAt: '2024-01-15' }] },
  { uid: 'E5:F6:77:88', status: 'active', expiryDate: '2028-06-30', assignedUserId: 'USR002', assignmentHistory: [{ userId: 'USR002', userName: 'Sarah Connor', assignedAt: '2024-03-10' }] },
  { uid: '11:22:33:44', status: 'active', expiryDate: '2029-05-01', assignedUserId: 'USR003', assignmentHistory: [{ userId: 'USR003', userName: 'Marcus Aurelius', assignedAt: '2023-05-01' }] },
  { uid: 'FF:EE:DD:CC', status: 'active', expiryDate: '2026-06-01', assignedUserId: 'USR004', assignmentHistory: [{ userId: 'USR004', userName: 'Elena Rostova', assignedAt: '2024-06-01' }] },
  { uid: '99:88:77:66', status: 'inactive', expiryDate: '2027-02-10', assignedUserId: 'USR005', assignmentHistory: [{ userId: 'USR005', userName: 'Thomas Anderson', assignedAt: '2025-02-10' }] },
  { uid: 'BB:AA:99:88', status: 'active', expiryDate: '2028-09-12', assignedUserId: 'USR006', assignmentHistory: [{ userId: 'USR006', userName: 'Linda Croft', assignedAt: '2024-09-12' }] },
  { uid: '44:55:66:77', status: 'active', expiryDate: '2028-11-20', assignedUserId: 'USR007', assignmentHistory: [{ userId: 'USR007', userName: 'Bruce Wayne', assignedAt: '2025-11-20' }] },
  { uid: '12:34:56:78', status: 'active', expiryDate: '2029-01-01', assignedUserId: 'USR008', assignmentHistory: [{ userId: 'USR008', userName: 'Diana Prince', assignedAt: '2023-01-01' }] },
  // Lost card
  { uid: 'AA:BB:CC:DD', status: 'lost', expiryDate: '2027-01-01', assignedUserId: null, assignmentHistory: [{ userId: 'USR001', userName: 'Alexander Pierce', assignedAt: '2023-01-01', revokedAt: '2024-01-14' }] },
  // Unassigned visitor cards
  { uid: 'E1:D2:C3:B4', status: 'visitor', expiryDate: '2026-07-20', assignedUserId: null, assignmentHistory: [] },
  { uid: 'F1:E2:D3:C4', status: 'visitor', expiryDate: '2026-07-20', assignedUserId: null, assignmentHistory: [] }
];

const INITIAL_DEVICES: Device[] = [
  {
    deviceId: 'DEV-ESP32-LOBBY',
    name: 'Main Lobby Reader',
    location: 'Building A Entrance',
    ip: '192.168.1.105',
    mac: '24:0A:C4:B3:58:9C',
    wifiSignal: -54, // strong
    status: 'online',
    lastSeen: '2026-07-12T11:15:00Z',
    firmwareVersion: 'v1.4.2'
  },
  {
    deviceId: 'DEV-ESP32-SERVER',
    name: 'Server Room Lock',
    location: 'Building A 3rd Floor',
    ip: '192.168.1.112',
    mac: '24:0A:C4:D9:8F:A1',
    wifiSignal: -71, // medium
    status: 'online',
    lastSeen: '2026-07-12T11:18:00Z',
    firmwareVersion: 'v1.4.2'
  },
  {
    deviceId: 'DEV-ESP32-PARKING',
    name: 'Parking Gate Boom',
    location: 'North Parking Lot',
    ip: '192.168.2.45',
    mac: '3C:61:05:E1:92:B4',
    wifiSignal: -82, // weak but online
    status: 'online',
    lastSeen: '2026-07-12T11:17:30Z',
    firmwareVersion: 'v1.4.0'
  },
  {
    deviceId: 'DEV-ESP32-OFFLINE',
    name: 'Loading Dock Terminal',
    location: 'Loading Bay Rear',
    ip: '192.168.1.189',
    mac: '24:0A:C4:F3:11:80',
    wifiSignal: -99,
    status: 'offline',
    lastSeen: '2026-07-11T18:30:00Z',
    firmwareVersion: 'v1.3.9'
  }
];

const INITIAL_SETTINGS: SystemSettings = {
  orgName: 'Apex Enterprise Corp',
  workingHoursStart: '09:00',
  workingHoursEnd: '17:00',
  lateGraceMinutes: 15,
  googleSheetsId: '1zX_hZgJ3T3sW9XyM-aZ0K9f9B-mX7fK-DemoSheetID',
  googleSheetsSyncEnabled: true,
  googleDriveFolderId: '1dDr-V4sM9K0K9f9B-mX7fK-DemoDriveFolder',
  alertEmail: 'admin@apexcorp.com',
  telegramChatId: '@apex_rfid_alerts',
  lcdWelcomeLine1: 'RFID Access System',
  lcdWelcomeLine2: 'Ready to Scan',
  lcdGrantedLine1: 'Access Granted',
  lcdGrantedLine2: 'Welcome',
  lcdDeniedLine1: 'Access Denied',
  lcdDeniedLine2: 'Unregistered Card',
  apiKey: 'apex_rfid_secure_key_2026_demo',
  
  // ESP32 defaults
  wifiSsid: 'ApexCorp_WiFi',
  wifiPassword: 'secure_password_123',
  apiBaseUrl: 'http://192.168.1.150:3000',
  deviceId: 'DEV-ESP32-LOBBY',
  readerLocation: 'Building A Entrance',
  heartbeatInterval: 30,
  offlineCacheEnabled: true,
  autoReconnectEnabled: true,
  lcdType: '20x4'
};

// Seed back logs for visual completeness of charts (the past week)
const generateSeedLogs = (): ScanLog[] => {
  const result: ScanLog[] = [];
  const now = new Date();
  
  // Predefined events
  const actions = [
    { name: 'Alexander Pierce', uid: 'A1:B2:C3:D4', dept: 'Engineering', desig: 'Principal Engineer', status: 'granted', remarks: 'Authorized Entry' },
    { name: 'Sarah Connor', uid: 'E5:F6:77:88', dept: 'Security', desig: 'Security Officer', status: 'granted', remarks: 'Authorized Entry' },
    { name: 'Marcus Aurelius', uid: '11:22:33:44', dept: 'Executive', desig: 'Chief Executive Officer', status: 'granted', remarks: 'Authorized Entry' },
    { name: 'Elena Rostova', uid: 'FF:EE:DD:CC', dept: 'Human Resources', desig: 'HR Manager', status: 'granted', remarks: 'Authorized Entry' },
    { name: 'Thomas Anderson', uid: '99:88:77:66', dept: 'Engineering', desig: 'Software Developer', status: 'denied', remarks: 'Inactive Card Assignment' },
    { name: 'Unknown Card', uid: 'E3:F4:A5:B6', dept: null, desig: null, status: 'denied', remarks: 'Unregistered RFID UID' },
    { name: 'Linda Croft', uid: 'BB:AA:99:88', dept: 'Research', desig: 'Lead Archivist', status: 'granted', remarks: 'Authorized Entry' },
    { name: 'Bruce Wayne', uid: '44:55:66:77', dept: 'Executive', desig: 'Strategic Advisor', status: 'granted', remarks: 'Authorized Entry' }
  ] as const;

  const devices = INITIAL_DEVICES.filter(d => d.status === 'online');

  // Go back 7 days
  for (let i = 7; i >= 0; i--) {
    const day = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    // 5 to 10 logs per day
    const logCount = i === 0 ? 12 : Math.floor(Math.random() * 8) + 5;
    
    for (let j = 0; j < logCount; j++) {
      // Pick random action
      const act = actions[Math.floor(Math.random() * actions.length)];
      const dev = devices[Math.floor(Math.random() * devices.length)];
      
      // Random hour between 7:30 AM and 6:30 PM
      const hour = 7 + Math.floor(Math.random() * 11);
      const minute = Math.floor(Math.random() * 60);
      const second = Math.floor(Math.random() * 60);
      
      const logDate = new Date(day);
      logDate.setHours(hour, minute, second);
      
      // If today and time has not passed, skip
      if (logDate.getTime() > now.getTime()) continue;

      let remarks: string = act.remarks;
      let status: 'granted' | 'denied' = act.status;

      // Special checks for expired cards
      if (act.uid === 'FF:EE:DD:CC') {
        const isExpired = new Date(logDate) > new Date('2026-06-01');
        if (isExpired) {
          status = 'denied';
          remarks = 'Card Expired';
        }
      }

      result.push({
        id: `LOG_${i}_${j}_${Math.random().toString(36).substr(2, 5)}`,
        timestamp: logDate.toISOString(),
        userId: act.uid === 'E3:F4:A5:B6' ? null : `USR_${act.uid.replace(/:/g, '')}`,
        userName: act.name,
        rfidUid: act.uid,
        department: act.dept,
        designation: act.desig,
        deviceId: dev.deviceId,
        deviceName: dev.name,
        location: dev.location,
        status,
        remarks,
        sheetsSyncStatus: 'synced'
      });
    }
  }

  // Sort logs by timestamp ascending for attendance processing, then descending for feed display
  return result.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
};

const generateSeedAttendance = (logs: ScanLog[]): AttendanceRecord[] => {
  const records: { [key: string]: AttendanceRecord } = {};
  
  // Group logs by date and user to compute entries and exits
  // Processes older logs first to build the historical attendance correctly
  const sortedLogs = [...logs].reverse();

  sortedLogs.forEach(log => {
    if (!log.userId || log.status === 'denied') return;
    
    const dateStr = log.timestamp.split('T')[0];
    const key = `${dateStr}_${log.userId}`;
    const timestamp = new Date(log.timestamp);
    
    // Check working hours rules
    const entryHour = timestamp.getHours();
    const entryMinute = timestamp.getMinutes();
    const isLate = entryHour > 9 || (entryHour === 9 && entryMinute > 15); // Late if after 09:15

    if (!records[key]) {
      // First scan of the day is Entry
      records[key] = {
        id: key,
        userId: log.userId,
        userName: log.userName,
        department: log.department || 'General',
        date: dateStr,
        entryTime: log.timestamp,
        lateEntry: isLate,
        earlyExit: false
      };
    } else {
      // Subsequent scans: update Exit Time
      const exitTimeStr = log.timestamp;
      const entryTime = new Date(records[key].entryTime);
      const exitTime = new Date(exitTimeStr);
      
      const diffMs = exitTime.getTime() - entryTime.getTime();
      const diffMin = Math.round(diffMs / 60000);
      
      const exitHour = exitTime.getHours();
      const isEarlyExit = exitHour < 17; // Early exit if before 17:00 (5 PM)
      
      records[key].exitTime = exitTimeStr;
      records[key].duration = diffMin;
      records[key].earlyExit = isEarlyExit;
    }
  });

  return Object.values(records).sort((a, b) => b.date.localeCompare(a.date));
};

const SEED_LOGS = generateSeedLogs();
const SEED_ATTENDANCE = generateSeedAttendance(SEED_LOGS);

// Create Zustand store
export const useAppState = create<AppState>((set, get) => ({
  // Auth State
  currentUser: { name: 'Super Admin', email: 'admin@apexcorp.com', role: 'Super Admin' },
  setCurrentUser: (user) => set({ currentUser: user }),

  // DB Mode
  isLiveMode: false,
  setLiveMode: (live) => set({ isLiveMode: live }),

  // Core Data
  users: INITIAL_USERS,
  cards: INITIAL_CARDS,
  devices: INITIAL_DEVICES,
  logs: SEED_LOGS,
  attendance: SEED_ATTENDANCE,
  notifications: [
    {
      id: 'NOTI001',
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      type: 'unauthorized',
      title: 'Unauthorized Scan Alert',
      message: 'Unknown card UID E3:F4:A5:B6 scanned at Building A Entrance.',
      read: false,
      severity: 'medium'
    },
    {
      id: 'NOTI002',
      timestamp: new Date(Date.now() - 7200000).toISOString(),
      type: 'anomaly',
      title: 'Late Entry Trend',
      message: 'Alex Pierce entered 45 minutes past the grace period.',
      read: true,
      severity: 'low'
    }
  ],
  securityAlerts: [],
  settings: INITIAL_SETTINGS,

  // Mode & Connection status
  systemMode: 'simulation',
  setSystemMode: (mode) => {
    if (mode === 'hardware') {
      const currentInterval = get().simulationIntervalId;
      if (currentInterval) {
        clearInterval(currentInterval);
      }
      set({ 
        systemMode: 'hardware', 
        simulationActive: false, 
        simulationIntervalId: null,
        deviceConnection: {
          ...get().deviceConnection,
          connectionStatus: 'waiting'
        }
      });
    } else {
      set({ 
        systemMode: 'simulation',
        deviceConnection: {
          ...get().deviceConnection,
          connectionStatus: 'connected'
        }
      });
    }
  },

  deviceConnection: {
    connectionStatus: 'connected',
    wifiConnected: true,
    backendConnected: true,
    sheetsConnected: true,
    lastHeartbeat: new Date().toISOString(),
    rssiSignal: -54,
    ipAddress: '192.168.1.105',
    macAddress: '24:0A:C4:B3:58:9C',
    firmwareVersion: 'v1.4.2',
    lastScan: 'N/A',
    pendingQueue: 0,
    latency: 12
  },

  setDeviceConnection: (fields) => set(state => ({
    deviceConnection: { ...state.deviceConnection, ...fields }
  })),

  connectESP32: () => set(state => ({
    deviceConnection: {
      ...state.deviceConnection,
      connectionStatus: 'connected',
      wifiConnected: true,
      backendConnected: true,
      lastHeartbeat: new Date().toISOString()
    }
  })),

  disconnectESP32: () => set(state => ({
    deviceConnection: {
      ...state.deviceConnection,
      connectionStatus: 'disconnected',
      wifiConnected: false,
      backendConnected: false,
      sheetsConnected: false
    }
  })),

  testESP32Connection: async () => {
    await new Promise(resolve => setTimeout(resolve, 800));
    set(state => ({
      deviceConnection: {
        ...state.deviceConnection,
        latency: Math.floor(Math.random() * 8) + 8
      }
    }));
    return true;
  },

  pingESP32: async () => {
    await new Promise(resolve => setTimeout(resolve, 500));
    return true;
  },

  // CRUD Operations
  setUsers: (users) => set({ users }),
  addUser: (user) => set((state) => ({ 
    users: [user, ...state.users],
    // Automatically provision card if rfidUid is provided
    cards: state.cards.map(c => c.uid === user.rfidUid ? { ...c, status: 'active', assignedUserId: user.id } : c)
  })),
  updateUser: (user) => set((state) => ({ 
    users: state.users.map((u) => (u.id === user.id ? user : u)),
    // Sync card binding if rfid changed
    cards: state.cards.map(c => {
      // Unbind old card
      const oldUser = state.users.find(u => u.id === user.id);
      if (oldUser && oldUser.rfidUid === c.uid && user.rfidUid !== c.uid) {
        return { ...c, assignedUserId: null };
      }
      // Bind new card
      if (c.uid === user.rfidUid) {
        return { ...c, status: 'active', assignedUserId: user.id };
      }
      return c;
    })
  })),
  deleteUser: (id) => set((state) => {
    const user = state.users.find(u => u.id === id);
    return {
      users: state.users.filter((u) => u.id !== id),
      cards: state.cards.map(c => c.assignedUserId === id ? { ...c, assignedUserId: null, status: 'inactive' as const } : c)
    };
  }),
  bulkUploadUsers: (newUsers) => set((state) => {
    const updatedUsers = [...newUsers, ...state.users];
    return { users: updatedUsers };
  }),

  setCards: (cards) => set({ cards }),
  addCard: (card) => set((state) => ({ cards: [card, ...state.cards] })),
  updateCard: (card) => set((state) => ({ cards: state.cards.map((c) => (c.uid === card.uid ? card : c)) })),
  deleteCard: (uid) => set((state) => ({ cards: state.cards.filter((c) => c.uid !== uid) })),

  setDevices: (devices) => set({ devices }),
  addDevice: (device) => set((state) => ({ devices: [device, ...state.devices] })),
  updateDevice: (device) => set((state) => ({ devices: state.devices.map((d) => (d.deviceId === device.deviceId ? device : d)) })),
  deleteDevice: (deviceId) => set((state) => ({ devices: state.devices.filter((d) => d.deviceId !== deviceId) })),
  triggerDeviceAction: (deviceId, action) => set((state) => ({
    devices: state.devices.map(d => {
      if (d.deviceId === deviceId) {
        return {
          ...d,
          status: action === 'disable' ? 'offline' : (action === 'enable' ? 'online' : d.status),
          lastSeen: new Date().toISOString()
        };
      }
      return d;
    })
  })),

  setLogs: (logs) => set({ logs }),
  addLog: (log) => set((state) => ({ logs: [log, ...state.logs] })),
  
  syncLogToSheets: async (logId) => {
    // Simulate Sheets API latency
    await new Promise(resolve => setTimeout(resolve, 800));
    let success = true;
    
    // 5% chance of mock network failure during sync in demo mode
    if (!get().isLiveMode && Math.random() < 0.05) {
      success = false;
    }

    set((state) => ({
      logs: state.logs.map(l => l.id === logId ? { ...l, sheetsSyncStatus: success ? 'synced' : 'failed' } : l)
    }));

    if (!success) {
      get().addNotification({
        type: 'sheets_failure',
        title: 'Google Sheets Sync Failed',
        message: `Failed to sync scan event for log ${logId} to Google Sheets. Retrying queued.`,
        severity: 'medium'
      });
    }

    return success;
  },

  syncAllPendingLogs: async () => {
    const pendings = get().logs.filter(l => l.sheetsSyncStatus === 'pending' || l.sheetsSyncStatus === 'failed');
    if (pendings.length === 0) return 0;
    
    let count = 0;
    for (const log of pendings) {
      const res = await get().syncLogToSheets(log.id);
      if (res) count++;
    }
    return count;
  },

  setAttendance: (attendance) => set({ attendance }),

  // Scan Event Core Handler
  recordScanEvent: (rfidUid, deviceId, forcedType) => {
    const now = new Date();
    const timestampStr = now.toISOString();
    const dateStr = timestampStr.split('T')[0];
    const logId = `LOG_${Date.now()}_${Math.floor(Math.random()*1000)}`;

    const device = get().devices.find(d => d.deviceId === deviceId) || {
      deviceId,
      name: 'External IoT Device',
      location: 'Unknown Location',
      status: 'online' as const,
      ip: '192.168.1.100',
      mac: '00:00:00:00:00:00',
      wifiSignal: -60,
      firmwareVersion: 'v1.4.2'
    };

    // 1. Resolve Card
    const card = get().cards.find(c => c.uid.toLowerCase() === rfidUid.toLowerCase());
    
    let access = false;
    let userName = 'Unknown Card';
    let department: string | null = null;
    let designation: string | null = null;
    let userId: string | null = null;
    let remarks = '';
    let lcdLines = ['RFID Access System', 'Ready to Scan'];
    let ledPattern: 'green' | 'red' = 'red';
    let buzzerPattern: 'short' | 'long' | 'critical' = 'long';
    const settings = get().settings;

    if (!card) {
      // Unregistered
      remarks = 'Unregistered RFID UID';
      lcdLines = [settings.lcdDeniedLine1, 'Unknown Card', 'Not Registered', 'Contact Admin'];
      ledPattern = 'red';
      buzzerPattern = 'long';
    } else if (card.status === 'lost') {
      remarks = 'Lost Card Scanned';
      lcdLines = ['Access Denied', 'Reported Lost', 'Security Notified', 'Card Confiscated'];
      ledPattern = 'red';
      buzzerPattern = 'long';
    } else if (card.status === 'inactive') {
      remarks = 'Card Is Deactivated';
      lcdLines = ['Access Denied', 'Card Inactive', 'Contact Admin', 'Please Try Again'];
      ledPattern = 'red';
      buzzerPattern = 'long';
    } else {
      // Registered Card
      // Find associated user
      const user = get().users.find(u => u.id === card.assignedUserId);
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

        // Check user expiry
        const isUserExpired = new Date(user.expiryDate) < now;
        const isCardExpired = new Date(card.expiryDate) < now;
        const isUserActive = user.status === 'active';

        if (isUserExpired || isCardExpired) {
          remarks = 'Card Expired';
          lcdLines = ['Access Denied', 'Card Expired', user.name, 'Contact Admin'];
          ledPattern = 'red';
          buzzerPattern = 'long';
        } else if (!isUserActive) {
          remarks = 'User Deactivated';
          lcdLines = ['Access Denied', 'User Inactive', user.name, 'Contact Admin'];
          ledPattern = 'red';
          buzzerPattern = 'long';
        } else {
          // Access GRANTED
          access = true;
          remarks = 'Access Granted';
          
          lcdLines = [
            settings.lcdGrantedLine1,
            user.name.substring(0, 16),
            user.department.substring(0, 16),
            'Entry Recorded'
          ];
          ledPattern = 'green';
          buzzerPattern = 'short';
        }
      }
    }

    // 2. Add Scan Log
    const newLog: ScanLog = {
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
      sheetsSyncStatus: 'pending' // starts pending to sync
    };

    set(state => {
      const isHard = state.systemMode === 'hardware';
      const updatedConnection = isHard ? {
        ...state.deviceConnection,
        connectionStatus: 'connected' as const,
        lastScan: `${newLog.userName} (${newLog.rfidUid})`,
        lastHeartbeat: timestampStr,
        ipAddress: device.ip,
        macAddress: device.mac,
        rssiSignal: device.wifiSignal || -60,
        latency: 12
      } : state.deviceConnection;

      return {
        logs: [newLog, ...state.logs],
        devices: state.devices.map(d => d.deviceId === deviceId ? { ...d, lastSeen: timestampStr, status: 'online' } : d),
        deviceConnection: updatedConnection
      };
    });

    // Trigger Notification for Denied entry
    if (!access) {
      get().addNotification({
        type: 'unauthorized',
        title: 'Access Denied',
        message: `${userName} (${rfidUid}) denied entry at ${device.name}: ${remarks}`,
        severity: remarks.includes('Lost') ? 'high' : 'medium'
      });
    }

    // 3. Update Attendance Record if access granted
    if (access && userId) {
      const uName = userName;
      const dept = department || 'General';
      
      set(state => {
        const attendanceKey = `${dateStr}_${userId}`;
        const existingRecord = state.attendance.find(a => a.id === attendanceKey);
        const updatedAttendance = [...state.attendance];

        const startHour = parseInt(settings.workingHoursStart.split(':')[0]);
        const startMin = parseInt(settings.workingHoursStart.split(':')[1]);
        const grace = settings.lateGraceMinutes;
        const scanHour = now.getHours();
        const scanMin = now.getMinutes();
        
        // Late evaluation
        const scanTotalMins = scanHour * 60 + scanMin;
        const workStartTotalMins = startHour * 60 + startMin;
        const isLate = scanTotalMins > (workStartTotalMins + grace);

        if (!existingRecord) {
          // First scan of the day -> ENTRY
          const newRecord: AttendanceRecord = {
            id: attendanceKey,
            userId: userId!,
            userName: uName,
            department: dept,
            date: dateStr,
            entryTime: timestampStr,
            lateEntry: isLate,
            earlyExit: false
          };
          updatedAttendance.unshift(newRecord);
        } else {
          // Exit scan -> UPDATE EXIT
          const entryTime = new Date(existingRecord.entryTime);
          const diffMins = Math.round((now.getTime() - entryTime.getTime()) / 60000);
          
          const endHour = parseInt(settings.workingHoursEnd.split(':')[0]);
          const isEarlyExit = scanHour < endHour;

          const recordIndex = updatedAttendance.findIndex(a => a.id === attendanceKey);
          updatedAttendance[recordIndex] = {
            ...existingRecord,
            exitTime: timestampStr,
            duration: diffMins,
            earlyExit: isEarlyExit
          };
        }

        return { attendance: updatedAttendance };
      });
    }

    // 4. Trigger Async Sheets Sync
    get().syncLogToSheets(logId);

    return {
      access,
      userName,
      lcdLines,
      ledPattern,
      buzzerPattern,
      revertMs: 4000
    };
  },

  updateSettings: (newSettings) => set(state => ({
    settings: { ...state.settings, ...newSettings }
  })),

  addNotification: (noti) => set(state => {
    const newNoti: SystemNotification = {
      ...noti,
      id: `NOTI_${Date.now()}_${Math.floor(Math.random()*1000)}`,
      timestamp: new Date().toISOString(),
      read: false
    };
    return { notifications: [newNoti, ...state.notifications] };
  }),

  markNotificationsAsRead: () => set(state => ({
    notifications: state.notifications.map(n => ({ ...n, read: true }))
  })),

  clearNotifications: () => set({ notifications: [] }),

  // Security Alerts Actions
  setSecurityAlerts: (alerts) => set({ securityAlerts: alerts }),

  addSecurityAlert: (alert) => set(state => ({
    securityAlerts: [alert, ...state.securityAlerts]
  })),

  acknowledgeAlert: async (id) => {
    try {
      const res = await fetch('/api/security-alerts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, user: get().currentUser?.name || 'Admin' })
      });
      if (res.ok) {
        set(state => ({
          securityAlerts: state.securityAlerts.map(a => a.id === id ? {
            ...a,
            acknowledged: true,
            acknowledgedAt: new Date().toISOString(),
            acknowledgedBy: get().currentUser?.name || 'Admin'
          } : a)
        }));
      }
    } catch (err) {
      console.error('Failed to acknowledge alert:', err);
    }
  },

  clearSecurityAlerts: async () => {
    try {
      const res = await fetch('/api/security-alerts', { method: 'DELETE' });
      if (res.ok) {
        set({ securityAlerts: [] });
      }
    } catch (err) {
      console.error('Failed to clear alerts:', err);
    }
  },

  // Simulation Engine
  simulationActive: false,
  setSimulationActive: (active) => {
    const currentInterval = get().simulationIntervalId;
    if (!active && currentInterval) {
      clearInterval(currentInterval);
      set({ simulationActive: false, simulationIntervalId: null });
      return;
    }

    if (active && !currentInterval) {
      const interval = setInterval(() => {
        // Trigger simulated scan
        const state = get();
        const devices = state.devices.filter(d => d.status === 'online');
        if (devices.length === 0) return;
        
        const device = devices[Math.floor(Math.random() * devices.length)];
        
        // 80% chance of a valid scan, 20% chance of a denied/error scan
        const roll = Math.random();
        let uid = '';
        
        if (roll < 0.85) {
          // Pick a random user rfid (excluding deactivated USR005)
          const validUsers = state.users.filter(u => u.id !== 'USR005');
          const randomUser = validUsers[Math.floor(Math.random() * validUsers.length)];
          uid = randomUser.rfidUid;
        } else if (roll < 0.90) {
          // Deactivated user
          uid = '99:88:77:66'; // Thomas Anderson
        } else if (roll < 0.95) {
          // Expired user
          uid = 'FF:EE:DD:CC'; // Elena Rostova
        } else {
          // Random unregistered card
          const mockUids = ['EE:AA:BB:CC', '12:99:88:77', 'A0:B1:C2:D3', 'F5:E4:D3:C2'];
          uid = mockUids[Math.floor(Math.random() * mockUids.length)];
        }
        
        state.recordScanEvent(uid, device.deviceId);
      }, 7000); // scan every 7 seconds

      set({ simulationActive: true, simulationIntervalId: interval });
    }
  },
  simulationIntervalId: null,
  setSimulationIntervalId: (id) => set({ simulationIntervalId: id }),

  // Reset database back to default seed state
  resetState: () => set(state => {
    // Clear any active intervals
    if (state.simulationIntervalId) {
      clearInterval(state.simulationIntervalId);
    }
    const freshLogs = generateSeedLogs();
    const freshAttendance = generateSeedAttendance(freshLogs);
    return {
      users: INITIAL_USERS,
      cards: INITIAL_CARDS,
      devices: INITIAL_DEVICES,
      logs: freshLogs,
      attendance: freshAttendance,
      settings: INITIAL_SETTINGS,
      simulationActive: false,
      simulationIntervalId: null,
      securityAlerts: [],
      notifications: [
        {
          id: 'NOTI001',
          timestamp: new Date().toISOString(),
          type: 'unauthorized',
          title: 'System State Reset',
          message: 'Database state has been restored to default seed values.',
          read: false,
          severity: 'low'
        }
      ]
    };
  })
}));
