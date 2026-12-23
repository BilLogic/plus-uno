/* Every story in scope, as shipped: console noise, repeated ids, unnamed agent controls, and sideways overflow at 375. */
import fs from 'node:fs';
import path from 'node:path';
import { open, STORYBOOK } from '../lib.mjs';
const all = Object.values(JSON.parse(fs.readFileSync(path.join(STORYBOOK, 'index.json'))).entries).filter((e) => e.type === 'story' && /\/dataviz\/|\/text-and-data-display\/|\/components\/ai\//.test(e.importPath));
const kit = await open();
const found = {};
const add = (what, id) => { (found[what] ??= []).push(id); };
let done = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
    for (let e = all.shift(); e; e = all.shift()) {
        let page;
        try {
            page = await kit.story(e.id, { context: { viewport: { width: 375, height: 700 }, hasTouch: true } });
            await page.waitForTimeout(900);
            const r = await page.evaluate(() => {
                const ids = [...document.querySelectorAll('[id]')].map((n) => n.id).filter(Boolean);
                return {
                    dup: [...new Set(ids.filter((x, i) => ids.indexOf(x) !== i))].slice(0, 4),
                    unnamed: (window.agent?.snapshot() ?? []).filter((c) => c.actions.length && !c.label && !c.trigger).map((c) => c.component),
                    wide: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                };
            });
            if (r.dup.length) add(`repeated ids: ${r.dup.join()}`, e.id);
            [...new Set(r.unnamed)].forEach((c) => add(`agent control with no name: ${c}`, e.id));
            if (r.wide > 1) add(`page scrolls sideways at 375`, `${e.id} (+${r.wide})`);
            [...new Set(page.noise)].forEach((n) => add(n.replace(/\s+/g, ' ').slice(0, 260), e.id));
        } catch (err) { add(`did not render: ${err.message.slice(0, 120)}`, e.id); }
        await page?.context().close();
        done += 1;
    }
}));
await kit.close();
console.log(`${done} stories`);
Object.entries(found).sort((a, b) => b[1].length - a[1].length).forEach(([k, v]) => console.log(`\n${v.length} × ${k}\n   ${v.slice(0, 12).join('\n   ')}`));
