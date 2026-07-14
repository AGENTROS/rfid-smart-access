import { google } from 'googleapis';
import { ScanLog } from './db';

// Verify Google Credentials exist in env
const isGoogleConfigured = (): boolean => {
  return !!(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
    process.env.GOOGLE_PRIVATE_KEY
  );
};

// Initialize JWT client if credentials exist
const getAuthClient = () => {
  if (!isGoogleConfigured()) return null;

  try {
    const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    const key = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');

    return new google.auth.JWT({
      email,
      key,
      scopes: ['https://www.googleapis.com/auth/spreadsheets', 'https://www.googleapis.com/auth/drive']
    });
  } catch (err) {
    console.error('Error creating Google auth client:', err);
    return null;
  }
};

/**
 * Appends a ScanLog event row to a configured Google Sheet.
 * If credentials are not present, it acts as a simulated success.
 */
export async function appendScanLogToSheet(spreadsheetId: string, log: ScanLog): Promise<boolean> {
  const auth = getAuthClient();

  // Parse Timestamp to Date & Time
  const dateObj = new Date(log.timestamp);
  const dateStr = dateObj.toISOString().split('T')[0];
  const timeStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  // Map log to Google Sheet row columns:
  // Timestamp, Date, Time, User Name, UID, Department, Designation, Device ID, Device Name, Location, Access Status, Entry Type, IP, Latitude, Longitude, Remarks, Created By
  const rowValues = [
    log.timestamp,
    dateStr,
    timeStr,
    log.userName,
    log.rfidUid,
    log.department || 'Visitor',
    log.designation || 'Guest',
    log.deviceId,
    log.deviceName,
    log.location,
    log.status === 'granted' ? 'GRANTED' : 'DENIED',
    'entry', // Default Entry Type (can be expanded to exit dynamically)
    '127.0.0.1', // Mock client IP (would be resolved from request headers in production)
    '0.0000', // Latitude placeholder
    '0.0000', // Longitude placeholder
    log.remarks,
    'ESP32 Gateway Device'
  ];

  if (!auth || !spreadsheetId || spreadsheetId.includes('DemoSheetID')) {
    console.log(`[Google Sheets Service - Demo Mode] Simulated sync for log ${log.id}`);
    // Simulate minor network sync delay
    await new Promise(resolve => setTimeout(resolve, 350));
    return true;
  }

  // Live Mode: Google Sheets API Call
  let retries = 2;
  while (retries >= 0) {
    try {
      const sheets = google.sheets({ version: 'v4', auth });
      
      const response = await sheets.spreadsheets.values.append({
        spreadsheetId,
        range: 'A:Q', // Appending to columns A through Q
        valueInputOption: 'USER_ENTERED',
        insertDataOption: 'INSERT_ROWS',
        requestBody: {
          values: [rowValues],
        },
      });

      if (response.status === 200) {
        console.log(`[Google Sheets Service - Live] Row appended for log ${log.id}`);
        return true;
      }
    } catch (err) {
      console.error(`Google Sheets Sync Error (Retries left: ${retries}):`, err);
      retries--;
      if (retries >= 0) {
        // Linear backoff delay before retry
        await new Promise(resolve => setTimeout(resolve, 1500));
      }
    }
  }

  return false;
}
