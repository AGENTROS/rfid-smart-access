const https = require('https');

const token = process.env.GITHUB_TOKEN || '';
const repo = 'AGENTROS/rfid-smart-access';
const path = 'README.md';

if (!token) {
  console.error('Set GITHUB_TOKEN before running this script.');
  process.exit(1);
}

const data = JSON.stringify({
  message: 'Initial commit via API',
  content: Buffer.from('# 🔐 RFID Smart Access Control & Attendance Dashboard\n\nCloud-Connected IoT Dashboard with Google Sheets Integration.').toString('base64')
});

const options = {
  hostname: 'api.github.com',
  port: 443,
  path: `/repos/${repo}/contents/${path}`,
  method: 'PUT',
  headers: {
    'Authorization': `token ${token}`,
    'User-Agent': 'node.js',
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
};

const req = https.request(options, (res) => {
  console.log(`STATUS: ${res.statusCode}`);
  let body = '';
  res.on('data', (chunk) => body += chunk);
  res.on('end', () => {
    console.log('BODY:', body);
  });
});

req.on('error', (e) => {
  console.error('ERROR:', e);
});

req.write(data);
req.end();
