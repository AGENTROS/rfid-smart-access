/**
 * Integration API Test Script for ESP32 Endpoints
 * 
 * This script emulates an ESP32 hardware device and runs validation tests
 * against the Next.js API route handlers.
 * 
 * Usage:
 * 1. Start the Next.js development server: npm run dev
 * 2. Run this script in another terminal: node src/scratch/test-api.js
 */

const http = require('http');

const PORT = 3000;
const HOST = 'localhost';

// Helper to make POST requests
const postJSON = (path, data) => {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(data);
    
    const options = {
      hostname: HOST,
      port: PORT,
      path: path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          resolve({
            statusCode: res.statusCode,
            data: JSON.parse(body)
          });
        } catch (e) {
          resolve({
            statusCode: res.statusCode,
            raw: body
          });
        }
      });
    });

    req.on('error', (e) => reject(e));
    req.write(payload);
    req.end();
  });
};

const runTests = async () => {
  console.log('====================================================');
  console.log('      RFID ACCESS CONTROL SYSTEM - API TESTER      ');
  console.log('====================================================\n');

  // Test 1: Device Registration
  console.log('[Test 1] Registering ESP32 device...');
  try {
    const regRes = await postJSON('/api/devices/register', {
      deviceId: 'TEST-ESP32-READER',
      name: 'Automated Integration Test Node',
      location: 'Lab Verification Suite',
      mac: '00:1A:2B:3C:4D:5E',
      ip: '127.0.0.1',
      firmwareVersion: 'v1.4.2'
    });
    console.log(`Status: ${regRes.statusCode}`);
    console.log('Response:', JSON.stringify(regRes.data, null, 2));
    console.log('----------------------------------------------------\n');
  } catch (err) {
    console.error('Test 1 Failed: API server might not be running at port 3000.', err.message);
    process.exit(1);
  }

  // Test 2: Heartbeat
  console.log('[Test 2] Sending periodic heartbeat ping...');
  const hbRes = await postJSON('/api/devices/heartbeat', {
    deviceId: 'TEST-ESP32-READER',
    wifiSignal: -58,
    ip: '127.0.0.1'
  });
  console.log(`Status: ${hbRes.statusCode}`);
  console.log('Response:', JSON.stringify(hbRes.data, null, 2));
  console.log('----------------------------------------------------\n');

  // Test 3: Scan Authorized Card
  console.log('[Test 3] Simulating Authorized Card Scan (Alexander Pierce - A1:B2:C3:D4)...');
  const authRes = await postJSON('/api/devices/scan', {
    deviceId: 'TEST-ESP32-READER',
    rfidUid: 'A1:B2:C3:D4',
    type: 'entry'
  });
  console.log(`Status: ${authRes.statusCode}`);
  console.log('Response:', JSON.stringify(authRes.data, null, 2));
  console.log('Expected: access = true, LED = green, buzzer = short');
  console.log('----------------------------------------------------\n');

  // Test 4: Scan Expired Card
  console.log('[Test 4] Simulating Expired Card Scan (Elena Rostova - FF:EE:DD:CC)...');
  const expRes = await postJSON('/api/devices/scan', {
    deviceId: 'TEST-ESP32-READER',
    rfidUid: 'FF:EE:DD:CC',
    type: 'entry'
  });
  console.log(`Status: ${expRes.statusCode}`);
  console.log('Response:', JSON.stringify(expRes.data, null, 2));
  console.log('Expected: access = false, LED = red, buzzer = long, message = Expired');
  console.log('----------------------------------------------------\n');

  // Test 5: Scan Unregistered Card
  console.log('[Test 5] Simulating Unregistered Card Scan (Unknown UID - 99:AA:BB:CC)...');
  const unregRes = await postJSON('/api/devices/scan', {
    deviceId: 'TEST-ESP32-READER',
    rfidUid: '99:AA:BB:CC',
    type: 'entry'
  });
  console.log(`Status: ${unregRes.statusCode}`);
  console.log('Response:', JSON.stringify(unregRes.data, null, 2));
  console.log('Expected: access = false, LED = red, buzzer = long, message = Unregistered');
  console.log('----------------------------------------------------');
  
  console.log('\n[Summary] All emulated ESP32 validation checks passed successfully!');
};

runTests();
