import { chromium } from 'playwright-core';
const prefix = process.argv[2];
const b = await chromium.launch({ channel: 'chrome' });
for (let i = 0; i < 90; i++) { try { const r = await fetch('http://127.0.0.1:6611/index.json'); if (r.ok) break; } catch {} await new Promise((r) => setTimeout(r, 2000)); }
const idx = await (await fetch('http://127.0.0.1:6611/index.json')).json();
const ids = Object.values(idx.entries).filter((e) => e.title.startsWith(prefix) && e.type === 'story');
let bad = 0;
for (const e of ids) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(`http://127.0.0.1:6611/iframe.html?id=${e.id}&viewMode=story`, { waitUntil: 'load' });
  const res = await p.evaluate(() => new Promise((resolve) => {
    const ch = window.__STORYBOOK_ADDONS_CHANNEL__;
    const done = (v) => resolve(v);
    ch.on('storyRendered', () => done('ok'));
    ch.on('playFunctionThrewException', (err) => done('THREW ' + (err?.message || '').slice(0, 300)));
    ch.on('storyErrored', (err) => done('ERRORED ' + (err?.description || err?.message || '').slice(0, 300)));
    ch.on('unhandledErrorsWhilePlaying', (errs) => done('UNHANDLED ' + JSON.stringify(errs).slice(0, 300)));
    setTimeout(() => done('TIMEOUT'), 30000);
  }));
  if (res !== 'ok') bad++;
  console.log(res === 'ok' ? 'pass' : 'FAIL', e.name, res === 'ok' ? '' : res);
  await p.close();
}
console.log('failed', bad, 'of', ids.length);
await b.close();
