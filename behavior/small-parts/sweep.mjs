/* Opens every story in scope and lists what the console says: STORYBOOK_DIR=... node behavior/small-parts/sweep.mjs */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { start } from './lib/harness.mjs';

const index = JSON.parse(readFileSync(path.join(process.env.STORYBOOK_DIR, 'index.json')));
const queue = Object.values(index.entries).filter((e) => e.type === 'story' && /components\/(buttons|tags|images-and-icons|progress-and-loading|utilities)\//.test(e.importPath)).map((e) => e.id);
const total = queue.length; const said = new Map(); const unnamed = [];
const { open, stop } = await start();
await Promise.all(Array.from({ length: 8 }, async () => {
    for (let id = queue.shift(); id; id = queue.shift()) {
        const t = await open(`story:${id}`); await t.wait(700);
        if (await t.page.locator('.sb-show-errordisplay').count()) t.noise.push('the story shows an error');
        const nameless = await t.page.evaluate(() => window.agent.snapshot().filter((e) => !e.offPage && !['more', 'closed'].includes(e.component) && !e.label).map((e) => e.component));
        if (nameless.length) unnamed.push(`${id}: ${nameless.join(', ')}`);
        for (const line of t.noise) said.set(line, [...(said.get(line) ?? []), id]);
        await t.context.close();
    }
}));
await stop();
console.log(`${total} stories`);
for (const [line, ids] of said) console.log(`x${ids.length} ${line}\n     ${[...new Set(ids)].slice(0, 4).join(' ')}`);
console.log(`stories with a control an agent can't name: ${unnamed.length}\n${unnamed.join('\n')}`);
