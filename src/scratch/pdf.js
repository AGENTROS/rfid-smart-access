const puppeteer = require('puppeteer');
const path = require('path');

const inputHtmlPath = path.join(__dirname, '..', '..', 'IOT_Project_report4.html');
const outputPdfPath = path.join(__dirname, '..', '..', 'IOT_Project_report4.pdf');

async function generatePdf() {
  console.log('Launching headless browser...');
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  
  // Convert HTML path to file URL format
  const fileUrl = `file://${inputHtmlPath.replace(/\\/g, '/')}`;
  console.log('Navigating to HTML file:', fileUrl);
  
  await page.goto(fileUrl, { waitUntil: 'networkidle0' });

  // Emulate screen media to preserve dark background and styled colors
  await page.emulateMediaType('screen');

  console.log('Generating PDF file...');
  await page.pdf({
    path: outputPdfPath,
    format: 'A4',
    margin: {
      top: '15mm',
      bottom: '15mm',
      left: '15mm',
      right: '15mm'
    },
    printBackground: true, // Keep the dark background and styling
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate: `
      <div style="font-family: Arial, sans-serif; font-size: 8px; color: #64748b; width: 100%; padding: 0 20px; display: flex; justify-content: space-between;">
        <span>IoT RFID Access Control & Attendance System Report</span>
        <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
      </div>
    `
  });

  console.log('Saved PDF report to:', outputPdfPath);
  await browser.close();
  console.log('PDF Generation Complete!');
}

generatePdf().catch(err => {
  console.error('Fatal PDF generation error:', err);
  process.exit(1);
});
