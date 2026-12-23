import { failure } from '../lib/failure.mjs';
import { ok, same } from '../lib/harness.mjs';

await failure('13. An agent is told an action worked when nothing happened', [
    ['removing a tag that is saving is refused', 'bench:part=removable&loading=true', async (t) => { const r = await t.act({ ref: 'Algebra', action: 'remove', args: [] }); same(await t.log(), [], 'removed'); ok(!r.ok, 'the agent was told ok: true'); }],
    ['step 8 of 3 is refused', 'bench:part=dots', async (t) => { const r = await t.act({ ref: 'Slides', action: 'select', args: [7] }); same(await t.log(), [], 'selected'); ok(!r.ok, 'the agent was told ok: true'); }],
]);
