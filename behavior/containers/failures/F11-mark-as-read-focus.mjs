// F11, moderate. "Mark as read" goes away as it is pressed, and takes focus with it.
import { failing } from '../lib/harness.mjs';
await failing('F11 focus stays on the row, or goes to the next one, after Mark as read', 'InboxLab', async (p) => {
    await p.press('Tab', 'Tab'); if (await p.at() !== 'button Mark as read') return `did not reach the button: ${await p.at()}`;
    await p.press('Enter'); await p.rest(300);
    return await p.at() === 'body' ? 'focus is on nothing' : null;
});
