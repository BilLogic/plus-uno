// F03, serious. On touch, "Mark as read" cannot be seen, and a tap at the end of the row presses it instead of opening the update.
import { failing } from '../lib/harness.mjs';
await failing('F03 on touch, a tap on a row opens it, or lands on a button the person can see', 'InboxLab', async (p) => {
    const seen = await p.locator('.plus-notification-item__actions').first().evaluate((el) => getComputedStyle(el).opacity !== '0');
    const row = await p.getByRole('link', { name: /Update 1/ }).boundingBox();
    await p.touchscreen.tap(row.x + row.width - 24, row.y + row.height / 2); await p.rest(400);
    const marked = (await p.ran()).includes('read:1');
    if (marked && !seen) return 'the tap marked it as read, with a button nobody could see, and opened nothing';
    return seen ? null : 'there is no way to see "Mark as read" on touch';
}, { width: 375, height: 740, touch: true });
