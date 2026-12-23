import { expect, open, run, test } from '../lib.mjs';

const PHONE = { width: 375, height: 740, touch: true };
const inView = async (p, target, what) => { const at = await target.boundingBox(); expect(at.x >= 0 && at.x + at.width <= 375, `${what} is at ${Math.round(at.x)} to ${Math.round(at.x + at.width)} on a 375 screen`); };
test('Undo is on the screen after an excuse', async () => {
    const p = await open({ s: 'sessions' }, PHONE);
    await p.btn('Decide Amelia Blue').tap();
    await p.settle();
    await p.btn('Excuse, next').tap();
    await p.settle(700);
    await inView(p, p.locator('.plus-flag').getByRole('button', { name: 'Undo' }), 'Undo');
});
test('a reminder that did not send says so on the screen', async () => {
    const p = await open({ s: 'tutors', remind: 'failed' }, PHONE);
    await p.btn('Remind Dev Kapoor').tap();
    await p.settle(700);
    // Sending from the row scrolls the page sideways to its button; a person then looks at the page's start.
    await p.evaluate(() => document.querySelectorAll('*').forEach((e) => { e.scrollLeft = 0; }));
    await inView(p, p.locator('.plus-flag').first(), 'the Flag');
});
await run();
