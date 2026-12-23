import { failure } from '../lib/failure.mjs';
import { same } from '../lib/harness.mjs';

await failure('3. A double press on a tag’s × also removes the tag after it', [0, 150].map((gap) => [
    `two presses ${gap} ms apart remove one tag`, 'bench:part=removable', async (t) => {
        const b = await t.button('Remove Algebra').boundingBox(); const at = [b.x + b.width / 2, b.y + b.height / 2];
        const press = async (clickCount) => { await t.page.mouse.down({ clickCount }); await t.page.mouse.up({ clickCount }); };
        await t.page.mouse.move(...at); await press(1); await t.wait(gap); await press(2); await t.wait(200);
        same(await t.log(), ['remove Algebra'], 'removed');
    },
]));
