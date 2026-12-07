// Capture the dashboard's three gate screenshots.
//
// The gate wants three images, 300-350 KB each, long side <= 1440 px, short side >= 800 px. The page is
// a flat UI, which PNG compresses far below that floor, so the shots are written as JPEG and the
// viewport height and quality are chosen per shot to land inside the window. This is the only reason
// any of the numbers below are what they are.
//
//   radar-1-headline.jpg          what the ordering resolves, and the top of the board with rank ranges
//   radar-2-odds-ledger.jpg       peer odds: term table with both held-out scores, and the 758 ledger
//   radar-3-wrong-and-unknown.jpg the cost of being wrong in full, plus what this radar cannot know
//
// A build helper, not part of the graded program: main.ts never calls it and it touches no model code.

const fs = require('node:fs');
const path = require('node:path');
const puppeteer = require('puppeteer-core');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ROOT = path.resolve(__dirname, '..');
const PAGE = 'file:///' + path.join(ROOT, 'output', 'dashboard', 'index.html').replace(/\\/g, '/');
const OUT = path.join(ROOT, 'output', 'screenshots');

// name, section anchor to scroll to, viewport height (px, <=1440 wide is fixed), jpeg quality.
// The height and quality pair was chosen so each file lands in 300-350 KB at 1440 px wide.
const SHOTS = [
  { name: 'radar-1-headline.jpg', anchor: 'headline', height: 1000, quality: 100 },
  { name: 'radar-2-odds-ledger.jpg', anchor: 'odds', height: 1300, quality: 96 },
  { name: 'radar-3-wrong-and-unknown.jpg', anchor: 'cannot', height: 1300, quality: 90 },
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const shot of SHOTS) {
    const browser = await puppeteer.launch({
      executablePath: CHROME,
      headless: 'new',
      defaultViewport: { width: 1440, height: shot.height, deviceScaleFactor: 1 },
      args: ['--hide-scrollbars', '--force-device-scale-factor=1'],
    });
    const page = await browser.newPage();
    await page.goto(PAGE, { waitUntil: 'load', timeout: 30000 });
    // Wait until the board has actually painted its rows, so no shot is of an empty frame.
    await page.waitForFunction('document.querySelectorAll("#rows > details").length > 50', { timeout: 20000 });
    const y = await page.evaluate((a) => {
      const el = document.querySelector('#' + a);
      return el ? Math.max(0, el.getBoundingClientRect().top + window.scrollY - 24) : 0;
    }, shot.anchor);
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await new Promise((r) => setTimeout(r, 300));
    const file = path.join(OUT, shot.name);
    await page.screenshot({ path: file, type: 'jpeg', quality: shot.quality });
    await browser.close();
    const size = fs.statSync(file).size;
    const ok = size >= 300 * 1024 && size <= 350 * 1024;
    console.log(`${shot.name.padEnd(30)}${String(size).padStart(8)} B  ${(size / 1024).toFixed(1)} KiB  1440x${shot.height}  ${ok ? 'IN 300-350 KB' : 'OUTSIDE 300-350 KB'}`);
  }
})().catch((e) => {
  console.error('shot failed:', e.message);
  process.exitCode = 1;
});
