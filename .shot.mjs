import { chromium } from 'playwright-core';
const out = process.argv[2];
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errs = [];
p.on('pageerror', (e) => errs.push(String(e)));
for (let i = 0; i < 90; i++) { try { const r = await fetch('http://127.0.0.1:6611/index.json'); if (r.ok) break; } catch {} await new Promise((r) => setTimeout(r, 2000)); }
const idx = await (await fetch('http://127.0.0.1:6611/index.json')).json();
const ids = Object.values(idx.entries).filter((e) => e.title.startsWith('Flows/Login/Try a demo') && e.type === 'story');
for (const e of ids) {
  await p.goto(`http://127.0.0.1:6611/iframe.html?id=${e.id}&viewMode=story`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}/${e.id}.png` });
  console.log(e.id, e.name);
}
console.log('errors', errs.length, errs.slice(0, 3));
await b.close();
