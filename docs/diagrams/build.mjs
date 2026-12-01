// Builds the three hand-drawn diagrams as PNGs: node build.mjs [architecture|flow|sequence]
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = import.meta.dirname;
const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
};
const server = http
  .createServer((req, res) => {
    const file = path.join(
      ROOT,
      decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'src/diagram.html',
    );
    fs.readFile(file, (err, buf) => {
      if (err) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream',
      });
      res.end(buf);
    });
  })
  .listen(0);
const chrome =
  process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({ executablePath: chrome, headless: true });
const names = process.argv[2] ? [process.argv[2]] : ['architecture', 'flow', 'sequence'];
for (const name of names) {
  const page = await browser.newPage({
    viewport: { width: 1900, height: 1300 },
    deviceScaleFactor: 2,
  });
  page.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
  await page.goto(`http://localhost:${server.address().port}/src/diagram.html`);
  await page.evaluate((n) => window.draw(n), name);
  const size = await page.evaluate(() => [
    document.getElementById('c').width,
    document.getElementById('c').height,
  ]);
  await page.setViewportSize({ width: size[0], height: size[1] });
  const out = path.join(ROOT, '..', 'images', `${name}-diagram.png`);
  await page.locator('#c').screenshot({ path: out });
  console.log('wrote', path.relative(process.cwd(), out));
  await page.close();
}
await browser.close();
server.close();
