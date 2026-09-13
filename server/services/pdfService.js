import puppeteer from 'puppeteer';
import fs from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
import os from 'os';
import { renderCertificateHTML } from './certificateRenderer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let browserInstance = null;

const findChromeExecutable = () => {
  if (process.env.PUPPETEER_EXECUTABLE_PATH) {
    return process.env.PUPPETEER_EXECUTABLE_PATH;
  }

  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(os.homedir(), 'AppData', 'Local', 'Google', 'Chrome', 'Application', 'chrome.exe'),
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ];

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) return candidate;
    } catch {
      // ignore
    }
  }
  return null;
};

const getBrowser = async () => {
  if (browserInstance) return browserInstance;

  const launchOptions = {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  };

  const chromePath =
    findChromeExecutable() ||
    (() => {
      try {
        return puppeteer.executablePath();
      } catch {
        return null;
      }
    })();

  if (chromePath) {
    launchOptions.executablePath = chromePath;
  }

  try {
    browserInstance = await puppeteer.launch(launchOptions);
    return browserInstance;
  } catch {
    throw new Error(
      'PDF engine unavailable. Install Google Chrome or run: npx puppeteer browsers install chrome'
    );
  }
};

export const generateCertificatePDF = async (design, studentName, fileName) => {
  const html = renderCertificateHTML(design, studentName);
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    await page.setContent(html, { waitUntil: 'networkidle0', timeout: 30000 });
    await page.setViewport({ width: 1122, height: 793 });

    const pdfBuffer = await page.pdf({
      width: '1122px',
      height: '793px',
      printBackground: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    });

    return { pdfBuffer: Buffer.from(pdfBuffer), fileName };
  } finally {
    await page.close();
  }
};

export const sanitizeFileName = (name) =>
  name.replace(/[^a-zA-Z0-9_\-\s]/g, '').replace(/\s+/g, '_').substring(0, 50);

export const buildCertificateFileName = (studentName, studentEmail) => {
  const namePart = sanitizeFileName(studentName);
  const emailPart = sanitizeFileName((studentEmail || '').split('@')[0] || 'student');
  return `${namePart}_${emailPart}_Certificate.pdf`;
};
