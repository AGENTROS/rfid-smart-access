import fs from 'fs';
import path from 'path';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';

// Types (re-exported or shared)
export interface User {
  id: string;
  name: string;
  rfidUid: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  gender: string;
  joiningDate: string;
  expiryDate: string;
  status: 'active' | 'inactive';
  role: string;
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
  assignmentHistory: any[];
}

export interface Device {
  deviceId: string;
  name: string;
  location: string;
  ip: string;
  mac: string;
  wifiSignal: number;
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
  id: string;
  userId: string;
  userName: string;
  department: string;
  date: string;
  entryTime: string;
  exitTime?: string;
  duration?: number;
  lateEntry: boolean;
  earlyExit: boolean;
}

export interface SystemNotification {
  id: string;
  timestamp: string;
  type: string;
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
  workingHoursStart: string;
  workingHoursEnd: string;
  lateGraceMinutes: number;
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

// Check if Firebase is configured in Environment Variables
const isFirebaseConfigured = (): boolean => {
  return !!(
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY
  );
};

// Initialize Firebase Admin if configured and not already initialized
let firestoreDb: Firestore | null = null;

if (isFirebaseConfigured()) {
  try {
    if (!getApps().length) {
      initializeApp({
        credential: cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        }),
      });
    }
    firestoreDb = getFirestore();
    console.log('Firebase Admin initialized successfully in Live Mode.');
  } catch (err) {
    console.error('Failed to initialize Firebase Admin, falling back to Local File DB:', err);
  }
}

// Local File Database Helper (Demo Mode fallback)
const MOCK_DB_PATH = path.join(process.cwd(), 'mock-db.json');

// Default Seed Data
const getSeedData = () => {
  const users: User[] = [
    { id: 'USR001', name: 'Alexander Pierce', rfidUid: 'A1:B2:C3:D4', email: 'alexander@apexcorp.com', phone: '+1 (555) 234-5678', department: 'Engineering', designation: 'Principal Engineer', gender: 'Male', joiningDate: '2024-01-15', expiryDate: '2027-12-31', status: 'active', role: 'Admin', accessLevel: 3, createdBy: 'System Init', lastUpdated: '2026-07-10T10:00:00Z', photoUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80' },
    { id: 'USR002', name: 'Sarah Connor', rfidUid: 'E5:F6:77:88', email: 'sarah.c@apexcorp.com', phone: '+1 (555) 876-5432', department: 'Security', designation: 'Security Officer', gender: 'Female', joiningDate: '2024-03-10', expiryDate: '2028-06-30', status: 'active', role: 'Security Staff', accessLevel: 2, createdBy: 'System Init', lastUpdated: '2026-07-11T12:00:00Z', photoUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80' },
    { id: 'USR003', name: 'Marcus Aurelius', rfidUid: '11:22:33:44', email: 'marcus@apexcorp.com', phone: '+1 (555) 345-6789', department: 'Executive', designation: 'Chief Executive Officer', gender: 'Male', joiningDate: '2023-05-01', expiryDate: '2029-05-01', status: 'active', role: 'Super Admin', accessLevel: 4, createdBy: 'System Init', lastUpdated: '2026-07-08T09:00:00Z', photoUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80' },
    { id: 'USR004', name: 'Elena Rostova', rfidUid: 'FF:EE:DD:CC', email: 'elena.r@apexcorp.com', phone: '+1 (555) 456-7890', department: 'Human Resources', designation: 'HR Manager', gender: 'Female', joiningDate: '2024-06-01', expiryDate: '2026-06-01', status: 'active', role: 'Viewer', accessLevel: 1, createdBy: 'System Init', lastUpdated: '2026-07-01T15:30:00Z', photoUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80' },
    { id: 'USR005', name: 'Thomas Anderson', rfidUid: '99:88:77:66', email: 'neo@apexcorp.com', phone: '+1 (555) 999-8888', department: 'Engineering', designation: 'Software Developer', gender: 'Male', joiningDate: '2025-02-10', expiryDate: '2027-02-10', status: 'inactive', role: 'Viewer', accessLevel: 1, createdBy: 'System Init', lastUpdated: '2026-07-12T08:00:00Z', photoUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80' },
    { id: 'USR006', name: 'Linda Croft', rfidUid: 'BB:AA:99:88', email: 'linda.c@apexcorp.com', phone: '+1 (555) 123-0987', department: 'Research', designation: 'Lead Archivist', gender: 'Female', joiningDate: '2024-09-12', expiryDate: '2028-09-12', status: 'active', role: 'Viewer', accessLevel: 1, createdBy: 'System Init', lastUpdated: '2026-07-10T11:15:00Z', photoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80' },
    { id: 'USR007', name: 'Bruce Wayne', rfidUid: '44:55:66:77', email: 'bruce@waynecorp.com', phone: '+1 (555) 000-0001', department: 'Executive', designation: 'Strategic Advisor', gender: 'Male', joiningDate: '2025-11-20', expiryDate: '2028-11-20', status: 'active', role: 'Viewer', accessLevel: 2, createdBy: 'System Init', lastUpdated: '2026-07-05T14:20:00Z', photoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80' },
    { id: 'USR008', name: 'Diana Prince', rfidUid: '12:34:56:78', email: 'diana@apexcorp.com', phone: '+1 (555) 777-7777', department: 'Research', designation: 'Curator', gender: 'Female', joiningDate: '2023-01-01', expiryDate: '2029-01-01', status: 'active', role: 'Admin', accessLevel: 3, createdBy: 'System Init', lastUpdated: '2026-07-09T16:45:00Z', photoUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80' }
  ];

  const cards: RFIDCard[] = [
    { uid: 'A1:B2:C3:D4', status: 'active', expiryDate: '2027-12-31', assignedUserId: 'USR001', assignmentHistory: [{ userId: 'USR001', userName: 'Alexander Pierce', assignedAt: '2024-01-15' }] },
    { uid: 'E5:F6:77:88', status: 'active', expiryDate: '2028-06-30', assignedUserId: 'USR002', assignmentHistory: [{ userId: 'USR002', userName: 'Sarah Connor', assignedAt: '2024-03-10' }] },
    { uid: '11:22:33:44', status: 'active', expiryDate: '2029-05-01', assignedUserId: 'USR003', assignmentHistory: [{ userId: 'USR003', userName: 'Marcus Aurelius', assignedAt: '2023-05-01' }] },
    { uid: 'FF:EE:DD:CC', status: 'active', expiryDate: '2026-06-01', assignedUserId: 'USR004', assignmentHistory: [{ userId: 'USR004', userName: 'Elena Rostova', assignedAt: '2024-06-01' }] },
    { uid: '99:88:77:66', status: 'inactive', expiryDate: '2027-02-10', assignedUserId: 'USR005', assignmentHistory: [{ userId: 'USR005', userName: 'Thomas Anderson', assignedAt: '2025-02-10' }] },
    { uid: 'BB:AA:99:88', status: 'active', expiryDate: '2028-09-12', assignedUserId: 'USR006', assignmentHistory: [{ userId: 'USR006', userName: 'Linda Croft', assignedAt: '2024-09-12' }] },
    { uid: '44:55:66:77', status: 'active', expiryDate: '2028-11-20', assignedUserId: 'USR007', assignmentHistory: [{ userId: 'USR007', userName: 'Bruce Wayne', assignedAt: '2025-11-20' }] },
    { uid: '12:34:56:78', status: 'active', expiryDate: '2029-01-01', assignedUserId: 'USR008', assignmentHistory: [{ userId: 'USR008', userName: 'Diana Prince', assignedAt: '2023-01-01' }] },
    { uid: 'AA:BB:CC:DD', status: 'lost', expiryDate: '2027-01-01', assignedUserId: null, assignmentHistory: [{ userId: 'USR001', userName: 'Alexander Pierce', assignedAt: '2023-01-01', revokedAt: '2024-01-14' }] },
    { uid: 'E1:D2:C3:B4', status: 'visitor', expiryDate: '2026-07-20', assignedUserId: null, assignmentHistory: [] }
  ];

  const devices: Device[] = [
    { deviceId: 'DEV-ESP32-LOBBY', name: 'Main Lobby Reader', location: 'Building A Entrance', ip: '192.168.1.105', mac: '24:0A:C4:B3:58:9C', wifiSignal: -54, status: 'online', lastSeen: '2026-07-12T11:15:00Z', firmwareVersion: 'v1.4.2' },
    { deviceId: 'DEV-ESP32-SERVER', name: 'Server Room Lock', location: 'Building A 3rd Floor', ip: '192.168.1.112', mac: '24:0A:C4:D9:8F:A1', wifiSignal: -71, status: 'online', lastSeen: '2026-07-12T11:18:00Z', firmwareVersion: 'v1.4.2' },
    { deviceId: 'DEV-ESP32-PARKING', name: 'Parking Gate Boom', location: 'North Parking Lot', ip: '192.168.2.45', mac: '3C:61:05:E1:92:B4', wifiSignal: -82, status: 'online', lastSeen: '2026-07-12T11:17:30Z', firmwareVersion: 'v1.4.0' },
    { deviceId: 'DEV-ESP32-OFFLINE', name: 'Loading Dock Terminal', location: 'Loading Bay Rear', ip: '192.168.1.189', mac: '24:0A:C4:F3:11:80', wifiSignal: -99, status: 'offline', lastSeen: '2026-07-11T18:30:00Z', firmwareVersion: 'v1.3.9' }
  ];

  const settings: SystemSettings = {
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

  const logs: ScanLog[] = [];
  const now = new Date();
  
  // Seed basic logs
  for (let i = 5; i >= 0; i--) {
    const day = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    users.forEach((u, idx) => {
      if (u.id === 'USR005') return; // skip inactive
      const logDate = new Date(day);
      logDate.setHours(9, Math.floor(Math.random() * 20)); // Entry around 9 AM
      
      logs.push({
        id: `LOG_SEED_${i}_${idx}_IN`,
        timestamp: logDate.toISOString(),
        userId: u.id,
        userName: u.name,
        rfidUid: u.rfidUid,
        department: u.department,
        designation: u.designation,
        deviceId: 'DEV-ESP32-LOBBY',
        deviceName: 'Main Lobby Reader',
        location: 'Building A Entrance',
        status: 'granted',
        remarks: 'Authorized Entry',
        sheetsSyncStatus: 'synced'
      });
    });
  }

  // Generate attendance based on those logs
  const attendance: AttendanceRecord[] = [];
  const grouped: { [key: string]: ScanLog[] } = {};
  logs.forEach(l => {
    const date = l.timestamp.split('T')[0];
    const key = `${date}_${l.userId}`;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(l);
  });

  Object.entries(grouped).forEach(([key, list]) => {
    const [date, userId] = key.split('_');
    const u = users.find(usr => usr.id === userId)!;
    const first = list[0];
    const entryHour = new Date(first.timestamp).getHours();
    const entryMin = new Date(first.timestamp).getMinutes();
    const isLate = entryHour > 9 || (entryHour === 9 && entryMin > 15);
    
    attendance.push({
      id: key,
      userId,
      userName: u.name,
      department: u.department,
      date,
      entryTime: first.timestamp,
      lateEntry: isLate,
      earlyExit: false
    });
  });

  const notifications: SystemNotification[] = [
    {
      id: 'NOTI_INIT',
      timestamp: new Date().toISOString(),
      type: 'unauthorized',
      title: 'Database Created',
      message: 'System local mock database initialized successfully.',
      read: false,
      severity: 'low'
    }
  ];

  return { users, cards, devices, logs, attendance, settings, notifications, securityAlerts: [] };
};

// Synchronous JSON file reads/writes
const readLocalDb = () => {
  if (!fs.existsSync(MOCK_DB_PATH)) {
    const data = getSeedData();
    fs.writeFileSync(MOCK_DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
    return data;
  }
  try {
    const content = fs.readFileSync(MOCK_DB_PATH, 'utf-8');
    return JSON.parse(content);
  } catch (err) {
    console.error('Error reading mock database file, recreating:', err);
    const data = getSeedData();
    fs.writeFileSync(MOCK_DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
    return data;
  }
};

const writeLocalDb = (data: any) => {
  fs.writeFileSync(MOCK_DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
};

// Unified Data Access API
export const dbService = {
  isLive: () => firestoreDb !== null,

  // --- USERS ---
  getUsers: async (): Promise<User[]> => {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('users').get();
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
    } else {
      return readLocalDb().users;
    }
  },

  saveUser: async (user: User): Promise<void> => {
    if (firestoreDb) {
      await firestoreDb.collection('users').doc(user.id).set(user, { merge: true });
    } else {
      const db = readLocalDb();
      const idx = db.users.findIndex((u: any) => u.id === user.id);
      if (idx >= 0) db.users[idx] = user;
      else db.users.unshift(user);
      writeLocalDb(db);
    }
  },

  deleteUser: async (id: string): Promise<void> => {
    if (firestoreDb) {
      await firestoreDb.collection('users').doc(id).delete();
    } else {
      const db = readLocalDb();
      db.users = db.users.filter((u: any) => u.id !== id);
      writeLocalDb(db);
    }
  },

  // --- CARDS ---
  getCards: async (): Promise<RFIDCard[]> => {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('cards').get();
      return snap.docs.map(doc => ({ uid: doc.id, ...doc.data() } as RFIDCard));
    } else {
      return readLocalDb().cards;
    }
  },

  saveCard: async (card: RFIDCard): Promise<void> => {
    if (firestoreDb) {
      await firestoreDb.collection('cards').doc(card.uid).set(card, { merge: true });
    } else {
      const db = readLocalDb();
      const idx = db.cards.findIndex((c: any) => c.uid === card.uid);
      if (idx >= 0) db.cards[idx] = card;
      else db.cards.unshift(card);
      writeLocalDb(db);
    }
  },

  deleteCard: async (uid: string): Promise<void> => {
    if (firestoreDb) {
      await firestoreDb.collection('cards').doc(uid).delete();
    } else {
      const db = readLocalDb();
      db.cards = db.cards.filter((c: any) => c.uid !== uid);
      writeLocalDb(db);
    }
  },

  // --- DEVICES ---
  getDevices: async (): Promise<Device[]> => {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('devices').get();
      return snap.docs.map(doc => ({ deviceId: doc.id, ...doc.data() } as Device));
    } else {
      return readLocalDb().devices;
    }
  },

  saveDevice: async (device: Device): Promise<void> => {
    if (firestoreDb) {
      await firestoreDb.collection('devices').doc(device.deviceId).set(device, { merge: true });
    } else {
      const db = readLocalDb();
      const idx = db.devices.findIndex((d: any) => d.deviceId === device.deviceId);
      if (idx >= 0) db.devices[idx] = device;
      else db.devices.push(device);
      writeLocalDb(db);
    }
  },

  deleteDevice: async (deviceId: string): Promise<void> => {
    if (firestoreDb) {
      await firestoreDb.collection('devices').doc(deviceId).delete();
    } else {
      const db = readLocalDb();
      db.devices = db.devices.filter((d: any) => d.deviceId !== deviceId);
      writeLocalDb(db);
    }
  },

  // --- LOGS ---
  getLogs: async (): Promise<ScanLog[]> => {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('logs').orderBy('timestamp', 'desc').limit(200).get();
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as ScanLog));
    } else {
      return readLocalDb().logs;
    }
  },

  addLog: async (log: ScanLog): Promise<void> => {
    if (firestoreDb) {
      await firestoreDb.collection('logs').doc(log.id).set(log);
    } else {
      const db = readLocalDb();
      db.logs.unshift(log);
      // Caps logs in demo database file to 500 records to prevent bloating
      if (db.logs.length > 500) db.logs = db.logs.slice(0, 500);
      writeLocalDb(db);
    }
  },

  updateLog: async (logId: string, fields: Partial<ScanLog>): Promise<void> => {
    if (firestoreDb) {
      await firestoreDb.collection('logs').doc(logId).update(fields);
    } else {
      const db = readLocalDb();
      const idx = db.logs.findIndex((l: any) => l.id === logId);
      if (idx >= 0) {
        db.logs[idx] = { ...db.logs[idx], ...fields };
        writeLocalDb(db);
      }
    }
  },

  // --- ATTENDANCE ---
  getAttendance: async (): Promise<AttendanceRecord[]> => {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('attendance').orderBy('date', 'desc').get();
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as AttendanceRecord));
    } else {
      return readLocalDb().attendance;
    }
  },

  saveAttendanceRecord: async (record: AttendanceRecord): Promise<void> => {
    if (firestoreDb) {
      await firestoreDb.collection('attendance').doc(record.id).set(record, { merge: true });
    } else {
      const db = readLocalDb();
      const idx = db.attendance.findIndex((a: any) => a.id === record.id);
      if (idx >= 0) db.attendance[idx] = record;
      else db.attendance.unshift(record);
      writeLocalDb(db);
    }
  },

  // --- NOTIFICATIONS ---
  getNotifications: async (): Promise<SystemNotification[]> => {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('notifications').orderBy('timestamp', 'desc').limit(50).get();
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as SystemNotification));
    } else {
      return readLocalDb().notifications;
    }
  },

  addNotification: async (noti: SystemNotification): Promise<void> => {
    if (firestoreDb) {
      await firestoreDb.collection('notifications').doc(noti.id).set(noti);
    } else {
      const db = readLocalDb();
      db.notifications.unshift(noti);
      if (db.notifications.length > 50) db.notifications = db.notifications.slice(0, 50);
      writeLocalDb(db);
    }
  },

  markNotificationsAsRead: async (): Promise<void> => {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('notifications').where('read', '==', false).get();
      const batch = firestoreDb.batch();
      snap.docs.forEach(doc => {
        batch.update(doc.ref, { read: true });
      });
      await batch.commit();
    } else {
      const db = readLocalDb();
      db.notifications = db.notifications.map((n: any) => ({ ...n, read: true }));
      writeLocalDb(db);
    }
  },

  clearNotifications: async (): Promise<void> => {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('notifications').get();
      const batch = firestoreDb.batch();
      snap.docs.forEach(doc => {
        batch.delete(doc.ref);
      });
      await batch.commit();
    } else {
      const db = readLocalDb();
      db.notifications = [];
      writeLocalDb(db);
    }
  },

  // --- SETTINGS ---
  getSettings: async (): Promise<SystemSettings> => {
    if (firestoreDb) {
      const doc = await firestoreDb.collection('settings').doc('system').get();
      if (doc.exists) return doc.data() as SystemSettings;
      
      // Seed default settings if not exists
      const defaults = readLocalDb().settings;
      await firestoreDb.collection('settings').doc('system').set(defaults);
      return defaults;
    } else {
      return readLocalDb().settings;
    }
  },

  saveSettings: async (settings: Partial<SystemSettings>): Promise<void> => {
    if (firestoreDb) {
      await firestoreDb.collection('settings').doc('system').set(settings, { merge: true });
    } else {
      const db = readLocalDb();
      db.settings = { ...db.settings, ...settings };
      writeLocalDb(db);
    }
  },

  // --- SECURITY ALERTS ---
  getSecurityAlerts: async (): Promise<SecurityAlert[]> => {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('securityAlerts').orderBy('timestamp', 'desc').get();
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as SecurityAlert));
    } else {
      const db = readLocalDb();
      return db.securityAlerts || [];
    }
  },

  addSecurityAlert: async (alert: SecurityAlert): Promise<void> => {
    if (firestoreDb) {
      await firestoreDb.collection('securityAlerts').doc(alert.id).set(alert);
    } else {
      const db = readLocalDb();
      if (!db.securityAlerts) db.securityAlerts = [];
      db.securityAlerts.unshift(alert);
      if (db.securityAlerts.length > 100) db.securityAlerts = db.securityAlerts.slice(0, 100);
      writeLocalDb(db);
    }
  },

  acknowledgeAlert: async (id: string, user: string): Promise<void> => {
    const timestampStr = new Date().toISOString();
    if (firestoreDb) {
      await firestoreDb.collection('securityAlerts').doc(id).update({
        acknowledged: true,
        acknowledgedAt: timestampStr,
        acknowledgedBy: user
      });
    } else {
      const db = readLocalDb();
      if (!db.securityAlerts) db.securityAlerts = [];
      const idx = db.securityAlerts.findIndex((a: any) => a.id === id);
      if (idx >= 0) {
        db.securityAlerts[idx] = {
          ...db.securityAlerts[idx],
          acknowledged: true,
          acknowledgedAt: timestampStr,
          acknowledgedBy: user
        };
        writeLocalDb(db);
      }
    }
  },

  clearSecurityAlerts: async (): Promise<void> => {
    if (firestoreDb) {
      const snap = await firestoreDb.collection('securityAlerts').get();
      const batch = firestoreDb.batch();
      snap.docs.forEach(doc => {
        batch.delete(doc.ref);
      });
      await batch.commit();
    } else {
      const db = readLocalDb();
      db.securityAlerts = [];
      writeLocalDb(db);
    }
  }
};
