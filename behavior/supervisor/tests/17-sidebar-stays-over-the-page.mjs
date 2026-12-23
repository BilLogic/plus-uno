import { expect, open, run, test } from '../lib.mjs';

test('picking an area on a phone shows that area', async () => {
    const p = await open({ s: 'app' }, { width: 375, height: 740, touch: true });
    await p.btn('Open sidebar').tap();
    await p.settle(700);
    await p.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Tutors' }).tap();
    await p.settle(1200);
    const covered = await p.evaluate(() => {
        const at = document.activeElement.getBoundingClientRect();
        const top = document.elementFromPoint(at.x + 10, at.y + at.height / 2);
        return Boolean(top?.closest('.plus-container-sidebar')) && document.activeElement.textContent;
    });
    expect(!covered, `focus is on the title "${covered}", under the open Sidebar`);
});
await run();
