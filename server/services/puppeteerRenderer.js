import puppeteer from 'puppeteer';
import { install, resolveBuildId, detectBrowserPlatform } from '@puppeteer/browsers';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { renderCertificateHTML } from './certificateRenderer.js';

let browserInstance = null;
let chromeInstallPromise = null;

const findChromeExecutable = () => {
  if (process.env.PUPPETEER_EXECUTABLE_PATH) return process.env.PUPPETEER_EXECUTABLE_PATH;

  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(os.homedir(), 'AppData', 'Local', 'Google', 'Chrome', 'Application', 'chrome.exe'),
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ];

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) return candidate;
    } catch {
      // ignore
    }
  }

  try {
    const bundled = puppeteer.executablePath();
    if (bundled && fs.existsSync(bundled)) return bundled;
  } catch {
    // ignore
  }
  return null;
};

const getCacheDir = () =>
  process.env.PUPPETEER_CACHE_DIR || path.join(os.homedir(), '.cache', 'puppeteer');

const installChrome = async () => {
  if (!chromeInstallPromise) {
    chromeInstallPromise = (async () => {
      const platform = detectBrowserPlatform();
      const buildId = await resolveBuildId('chrome', platform, 'stable');
      console.log(`[PDF] Chrome not found. Downloading Chrome ${buildId} for Puppeteer...`);
      const result = await install({
        browser: 'chrome',
        buildId,
        cacheDir: getCacheDir(),
      });
      console.log(`[PDF] Chrome installed at ${result.executablePath}`);
      return result.executablePath;
    })().catch((err) => {
      chromeInstallPromise = null;
      throw err;
    });
  }
  return chromeInstallPromise;
};

const getBrowser = async () => {
  if (browserInstance) return browserInstance;

  let executablePath = findChromeExecutable();
  if (!executablePath) {
    executablePath = await installChrome();
  }

  const launchOptions = {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
  };
  if (executablePath) launchOptions.executablePath = executablePath;

  browserInstance = await puppeteer.launch(launchOptions);
  browserInstance.on('disconnected', () => {
    browserInstance = null;
  });
  return browserInstance;
};

export const generateWithPuppeteer = async (design, studentName, fileName) => {
  const html = renderCertificateHTML(design, studentName);
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.setViewport({ width: 1122, height: 793 });

    const pdfBuffer = await page.pdf({
      width: '1122px',
      height: '793px',
      printBackground: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    });

    return { pdfBuffer: Buffer.from(pdfBuffer), fileName, engine: 'puppeteer' };
  } finally {
    await page.close().catch(() => {});
  }
};
