const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

const inputPath = path.join(__dirname, '..', '..', 'IOT_Project_report4.md');
const outputPath = path.join(__dirname, '..', '..', 'IOT_Project_report4.html');
const screenshotsDir = path.join(__dirname, '..', '..', 'public', 'screenshots');

function compile() {
  console.log('Reading report file:', inputPath);
  if (!fs.existsSync(inputPath)) {
    console.error('Error: Input file does not exist.');
    process.exit(1);
  }

  let markdownContent = fs.readFileSync(inputPath, 'utf8');

  // Regex to find all images, e.g. ![Alt](path)
  const imageRegex = /!\[([^\]]*)\]\(([^)]+)\)/g;
  let match;
  const replacements = [];

  while ((match = imageRegex.exec(markdownContent)) !== null) {
    const fullMatch = match[0];
    const altText = match[1];
    const originalPath = match[2];

    // Extract filename (e.g., dashboard_main.png)
    let filename = path.basename(originalPath);
    // Remove URL encoding if present (e.g., %20 -> space)
    filename = decodeURIComponent(filename);

    const localImgPath = path.join(screenshotsDir, filename);
    console.log(`Processing image: ${filename}`);

    if (fs.existsSync(localImgPath)) {
      const imgBuffer = fs.readFileSync(localImgPath);
      const base64Data = imgBuffer.toString('base64');
      const dataUrl = `data:image/png;base64,${base64Data}`;
      replacements.push({
        target: fullMatch,
        replacement: `![${altText}](${dataUrl})`
      });
      console.log(`-> Successfully embedded ${filename} as Base64.`);
    } else {
      console.warn(`-> Warning: Local image file not found at: ${localImgPath}`);
    }
  }

  // Apply all base64 replacements
  for (const rep of replacements) {
    markdownContent = markdownContent.replace(rep.target, rep.replacement);
  }

  console.log('Parsing Markdown to HTML...');
  const htmlContent = marked.parse(markdownContent);

  // Wrap in a premium HTML document template
  const styledHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>B.Tech Project Report: IoT RFID Access Control & Attendance System</title>
  <style>
    :root {
      --bg-color: #0f172a;
      --text-color: #f1f5f9;
      --accent-color: #3b82f6;
      --border-color: #334155;
      --panel-bg: #1e293b;
      --code-bg: #090d16;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.6;
      background-color: var(--bg-color);
      color: var(--text-color);
      margin: 0;
      padding: 0;
    }
    .container {
      max-width: 960px;
      margin: 0 auto;
      padding: 40px 20px;
    }
    h1, h2, h3, h4, h5, h6 {
      color: #ffffff;
      font-weight: 700;
      margin-top: 1.5em;
      margin-bottom: 0.5em;
      border-bottom: 1px solid var(--border-color);
      padding-bottom: 0.3em;
    }
    h1 {
      font-size: 2.2em;
      text-align: center;
      margin-bottom: 1em;
      border-bottom: 2px solid var(--accent-color);
    }
    p {
      margin-top: 0;
      margin-bottom: 1em;
      color: #cbd5e1;
    }
    a {
      color: var(--accent-color);
      text-decoration: none;
    }
    a:hover {
      text-decoration: underline;
    }
    ul, ol {
      padding-left: 2em;
      margin-bottom: 1em;
      color: #cbd5e1;
    }
    li {
      margin-bottom: 0.5em;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 20px 0;
      background-color: var(--panel-bg);
      border-radius: 8px;
      overflow: hidden;
    }
    th, td {
      border: 1px solid var(--border-color);
      padding: 12px;
      text-align: left;
    }
    th {
      background-color: #1e293b;
      color: #ffffff;
      font-weight: 600;
    }
    td {
      color: #cbd5e1;
    }
    pre {
      background-color: var(--code-bg);
      padding: 16px;
      border-radius: 8px;
      overflow-x: auto;
      border: 1px solid var(--border-color);
    }
    code {
      font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, Courier, monospace;
      font-size: 0.9em;
      background-color: var(--code-bg);
      padding: 2px 4px;
      border-radius: 4px;
      color: #f43f5e;
    }
    pre code {
      background-color: transparent;
      padding: 0;
      color: #f1f5f9;
    }
    blockquote {
      border-left: 4px solid var(--accent-color);
      padding: 10px 20px;
      margin: 20px 0;
      background-color: var(--panel-bg);
      border-radius: 0 8px 8px 0;
    }
    img {
      max-width: 100%;
      height: auto;
      border-radius: 8px;
      margin: 20px auto;
      display: block;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5);
      border: 1px solid var(--border-color);
    }
    hr {
      border: 0;
      height: 1px;
      background: var(--border-color);
      margin: 40px 0;
    }
    .cover-info {
      text-align: center;
      margin-top: 40px;
      margin-bottom: 40px;
      font-size: 1.1em;
    }
    .cover-info p {
      margin: 10px 0;
    }
  </style>
</head>
<body>
  <div class="container">
    ${htmlContent}
  </div>
</body>
</html>`;

  console.log('Writing output HTML:', outputPath);
  fs.writeFileSync(outputPath, styledHtml, 'utf8');
  console.log('HTML Compilation Complete!');
}

compile();
