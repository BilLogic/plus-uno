import { failure } from '../lib/failure.mjs';
import { same } from '../lib/harness.mjs';

const twice = async (t) => { const b = await t.button(/Pin/).boundingBox(); await t.page.mouse.dblclick(b.x + 9, b.y + 9); await t.wait(1400); same((await t.log()).filter((x) => x === 'sent').length, 1, 'times sent'); };

await failure('2. A button given isSelected runs a slow action again on every press', [
    ...['button', 'icon', 'filter'].map((kind) => [`a double press sends once (${kind})`, `bench:case=slowPress&kind=${kind}&toggle=true`, twice]),
    ['it says it is busy while it saves', 'bench:case=slowPress&toggle=true', async (t) => { await t.button(/Pin/).click(); await t.wait(100); same(await t.button(/Pin/).getAttribute('aria-busy'), 'true', 'aria-busy'); }],
    ['for comparison, the same button without isSelected sends once', 'bench:case=slowPress', twice],
]);
