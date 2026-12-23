// node shoot.mjs <storybook-static dir> <out dir> [name...]: draws one picture per finding.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
import { findings } from './findings.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [dir, out, ...only] = process.argv.slice(2);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = http.createServer((q, a) => fs.readFile(path.join(dir, decodeURIComponent(q.url.split('?')[0])), (e, d) => { a.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); a.end(d); }));
await new Promise((r) => server.listen(0, r)); const port = server.address().port;
const launch = { executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' };
const browser = await chromium.launch(launch);
// Headless Chromium hides scrollbars; one finding needs them drawn.
const withBars = queueHas('scrollbars') ? await chromium.launch({ ...launch, ignoreDefaultArgs: ['--hide-scrollbars'] }) : null;
function queueHas(key) { return findings.some((f) => f[key] && (!only.length || only.includes(f.n))); }
async function shot(page, f, s, mode, proposed, which) {
  await page.setViewportSize({ width: f.viewport ?? 900, height: 700 });
  await page.goto(`http://localhost:${port}/iframe.html?id=${s.story}&viewMode=story&globals=plusColorMode:${mode}`);
  await page.waitForFunction(() => document.querySelector('#storybook-root')?.childElementCount > 0);
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500);
  if (s.arrange) await page.evaluate(s.arrange);
  if (f.blur) { await page.evaluate(() => document.activeElement?.blur()); await page.mouse.move(890, 690); }
  if (s.state) { const c = await page.context().newCDPSession(page); await c.send('DOM.enable'); await c.send('CSS.enable'); const { root } = await c.send('DOM.getDocument'); const { nodeIds } = await c.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: s.state[0] }); for (const nodeId of nodeIds) await c.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: s.state[1] }); }
  if (proposed) await page.addStyleTag({ content: f.css });
  await page.addStyleTag({ content: '*{transition:none!important}' }); await page.waitForTimeout(250);
  const r = await page.evaluate((sel) => { let x = 1e9, y = 1e9, X = 0, Y = 0; for (const e of document.querySelectorAll(sel)) { const b = e.getBoundingClientRect(); if (!b.width) continue; x = Math.min(x, b.left); y = Math.min(y, b.top); X = Math.max(X, b.right); Y = Math.max(Y, b.bottom); } return { x, y, X, Y }; }, s[which]);
  const pad = f.pad ?? 6; const x = Math.max(0, r.x - pad), y = Math.max(0, r.y - pad);
  let w = r.X + pad - x, h = r.Y + pad - y; if (which === 'zoom') { w = Math.min(w, 262); if (f.zoomH) h = Math.min(h, f.zoomH); }
  return { w, h, src: 'data:image/png;base64,' + (await page.screenshot({ clip: { x, y, width: w, height: h } })).toString('base64') };
}
const queue = findings.map((f, i) => [f, i + 1]).filter(([f]) => !only.length || only.includes(f.n));
await Promise.all([0, 1, 2].map(async () => {
  const big = await (await browser.newContext({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 8 })).newPage();
  const real = await (await browser.newContext({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 2 })).newPage();
  const board = await (await browser.newContext({ viewport: { width: 1100, height: 600 }, deviceScaleFactor: 2 })).newPage();
  const bars = withBars && { zoom: await (await withBars.newContext({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 8 })).newPage(), real: await (await withBars.newContext({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 2 })).newPage() };
  while (queue.length) {
    const [f, i] = queue.shift(); try {
    let html = '';
    const parts = [f, f.extra].filter(Boolean);
    for (const s of parts) for (const which of ['zoom', 'real']) {
      if (!s[which]) continue;
      for (const mode of ['light', 'dark']) {
        const k = which === 'zoom' ? 4 : 1; const shots = [];
        for (const p of [false, true]) shots.push(await shot(f.scrollbars ? bars[which] : which === 'zoom' ? big : real, f, s, mode, p, which));
        const beside = Math.max(...shots.map((q) => q.w)) * k <= 520;
        html += `<h2>${s.label ? s.label + '. ' : ''}${which === 'zoom' ? '4x' : 'Real size'}, ${mode}</h2><div class="${beside ? 'beside' : 'stack'}">` + shots.map((q, j) => `<figure><figcaption>${j ? 'Proposed' : 'Today'}</figcaption><div class="${mode}"><img src="${q.src}" style="width:${q.w * k}px;height:${q.h * k}px"></div></figure>`).join('') + '</div>';
      }
    }
    await board.setContent(`<style>body{margin:0;padding:24px;background:#e8e6e1;font-family:Helvetica,Arial,sans-serif;color:#1d1b16;width:1052px}h1{font-size:22px;margin:0 0 6px}p{margin:0 0 4px;font-size:15px}h2{font-size:15px;margin:20px 0 8px}figure{margin:0;min-width:0}figcaption{font-weight:700;font-size:13px;margin:0 0 5px}.beside{display:grid;grid-template-columns:1fr 1fr;gap:16px}.stack{display:grid;gap:12px}figure>div{border:1px solid #cbc9c3;background:#fff;padding:8px;overflow:hidden}figure>div.dark{background:#191919}img{display:block}</style><h1>${f.question ? '' : i + '. '}${f.title}</h1>${f.note ? `<p>${f.note}</p>` : ''}${html}`);
    await board.screenshot({ path: path.join(out, `${f.question ? 'question' : String(i).padStart(2, '0')}-${f.n}.png`), fullPage: true });
    } catch (e) { console.log(f.n, e.message.split('\n')[0]); }
  }
}));
await browser.close(); await withBars?.close(); server.close();
