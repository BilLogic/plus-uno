import { failure } from '../lib/failure.mjs';
import { same } from '../lib/harness.mjs';

await failure('3. A double press on a tag’s × also removes the tag after it', [0, 150].map((gap) => [
    `two presses ${gap} ms apart remove one tag`, 'bench:part=removable', async (t) => {
        const b = await t.button('Remove Algebra').boundingBox(); const at = [b.x + b.width / 2, b.y + b.height / 2];
        await t.page.mouse.click(...at); await t.wait(gap); await t.page.mouse.click(...at, { clickCount: 2 }); await t.wait(200);
        same(await t.log(), ['remove Algebra'], 'removed');
    },
]));
