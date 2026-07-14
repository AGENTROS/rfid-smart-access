const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

const PAGES = [
  { url: 'http://localhost:3000/', name: 'dashboard_main.png' },
  { url: 'http://localhost:3000/users', name: 'user_management.png' },
  { url: 'http://localhost:3000/devices', name: 'device_monitoring.png' },
  { url: 'http://localhost:3000/attendance', name: 'attendance_analytics.png' }
];

const OUTPUT_DIR = path.join(__dirname, '..', '..', 'public', 'screenshots');

async function capture() {
  console.log('Ensuring output directory exists:', OUTPUT_DIR);
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  console.log('Launching headless browser...');
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  for (const target of PAGES) {
    console.log(`Navigating to ${target.url}...`);
    try {
      await page.goto(target.url, { waitUntil: 'networkidle2', timeout: 30000 });
      
      // Wait extra 3 seconds for charts / animation / hydration to settle
      console.log('Waiting for page hydration and animations...');
      await new Promise(resolve => setTimeout(resolve, 4000));

      const outputPath = path.join(OUTPUT_DIR, target.name);
      await page.screenshot({ path: outputPath });
      console.log(`Saved screenshot: ${outputPath}`);
    } catch (err) {
      console.error(`Failed to capture ${target.url}:`, err.message);
    }
  }

  await browser.close();
  console.log('Capture process completed!');
}

capture().catch(err => {
  console.error('Fatal screenshot script error:', err);
  process.exit(1);
});
