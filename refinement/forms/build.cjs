// Draws every finding: today beside proposed, light and dark, real size and 4x.
// node build.cjs [NN,NN]   needs a built Storybook served at $SB (default http://localhost:6111)
// "Proposed" is CSS or markup added to the live story; nothing in the product changes.
const { chromium } = require('playwright');
const path = require('path');
const SB = process.env.SB || 'http://localhost:6111';
const findings = require('./findings.cjs');
const only = process.argv[2] && process.argv[2].split(',');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

async function shoot(ctx, scene, mode, variant) {
    const page = await ctx.newPage();
    if (scene.viewport) await page.setViewportSize(scene.viewport);
    await page.goto(`${SB}/iframe.html?id=${scene.id}&viewMode=story&globals=plusColorMode:${mode}`);
    await page.waitForFunction(() => document.querySelector('#storybook-root')?.children.length > 0);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(scene.wait ?? 1500);
    await page.addStyleTag({ content: '#plus-docs-fab-root{display:none!important}*{caret-color:transparent!important}' });
    if (scene.setup) await scene.setup(page);
    if (scene.base) await page.addStyleTag({ content: scene.base });
    if (variant.css) await page.addStyleTag({ content: variant.css });
    if (variant.js) await page.evaluate(variant.js);
    await page.waitForTimeout(500);
    const box = await page.locator(scene.at || '#storybook-root').first().boundingBox();
    const cut = ([x, y, width, height]) => ({ x: Math.max(0, box.x + x), y: Math.max(0, box.y + y), width, height });
    // Chromium sometimes repeats a tile at 4x: keep a shot only when two in a row are the same.
    const steady = async (clip) => {
        let last;
        for (let i = 0; i < 6; i += 1) {
            const shot = await page.screenshot({ clip, animations: 'disabled' });
            if (last && shot.equals(last)) return shot;
            last = shot;
            await page.waitForTimeout(150);
        }
        console.log('UNSTEADY', scene.id, mode, variant.name);
        return last;
    };
    const real = await steady(cut(scene.real));
    const zoom = scene.zoom && await steady(cut(scene.zoom));
    await page.close();
    return { real, zoom };
}

(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
    const ctx = await browser.newContext({ viewport: { width: 640, height: 900 }, deviceScaleFactor: 4 });
    const list = findings.filter((f) => !only || only.includes(f.n));
    const draw = async (f) => {
        const variants = [{ name: 'Today' }, ...f.proposed];
        const cell = {};
        await Promise.all(f.scenes.flatMap((s, i) => ['light', 'dark'].flatMap((m) => variants.map(async (v, k) => {
            cell[`${i}${m}${k}`] = await shoot(ctx, s, m, v);
        }))));
        const img = (buf, w) => `<img style="width:${w}px" src="data:image/png;base64,${buf.toString('base64')}">`;
        const col = Math.max(...f.scenes.map((s) => Math.max(s.real[2], (s.zoom?.[2] || 0) * 4)));
        const row = (kind, m, i, s) => `<div class="row">${variants.map((v, k) => {
            const shot = cell[`${i}${m}${k}`][kind];
            return `<div class="c" style="width:${col}px"><p>${esc(v.name)}, ${m}</p><div class="f">${img(shot, kind === 'zoom' ? s.zoom[2] * 4 : s.real[2])}</div></div>`;
        }).join('')}</div>`;
        const block = (kind) => f.scenes.map((s, i) => s[kind] ? `${s.title && f.scenes.length > 1 ? `<h3>${esc(s.title)}</h3>` : ''}${row(kind, 'light', i, s)}${row(kind, 'dark', i, s)}` : '').join('');
        const html = `<style>body{margin:0;padding:32px;background:#e8e6e1;font:14px/1.4 Helvetica,Arial,sans-serif;color:#1c1b18;width:max-content}
h1{font-size:22px;margin:0 0 6px}h2{font-size:16px;margin:28px 0 0}h3{font-size:13px;margin:16px 0 -4px;font-weight:600}.sub{margin:0;max-width:${col * variants.length}px}
.row{display:flex;gap:16px;margin-top:10px}.c p{margin:0 0 4px;font-weight:600;font-size:12px}.f{border:1px solid #cbc8c0;width:max-content;line-height:0}</style>
<h1>${f.n}. ${esc(f.title)}</h1><p class="sub">${esc(f.caption)}</p><h2>4x</h2>${block('zoom')}<h2>Real size</h2>${block('real')}`;
        const out = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 800, height: 600 } });
        await out.setContent(html);
        await out.waitForTimeout(200);
        const size = await out.evaluate(() => [document.body.offsetWidth, document.body.offsetHeight]);
        await out.setViewportSize({ width: size[0], height: size[1] });
        await out.screenshot({ path: path.join(__dirname, `${f.n}-${f.name}.png`), fullPage: true });
        await out.close();
        console.log(f.n, f.name, size.join('x'));
    };
    // Two findings at a time keeps one browser from being overloaded.
    const queue = [...list];
    await Promise.all([0, 1].map(async () => { while (queue.length) await draw(queue.shift()).catch((e) => console.log('FAIL', e.message)); }));
    await browser.close();
})();
