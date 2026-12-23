// F13, moderate. details.cancel() does not keep an uncontrolled Popup or InlineMessage open, though both pages say it does.
import { failing } from '../lib/harness.mjs';
await failing('F13 cancel() keeps a Popup and an InlineMessage open', 'PopupLab', async (p) => {
    await p.set({ cancel: true }); const wrong = [];
    for (const name of ['Open popup', 'About']) {
        await p.btn(name).click(); await p.rest(250); await p.press('Escape'); await p.rest(300);
        if (!(await p.layers()).length) wrong.push(name);
    }
    return wrong.length ? `closed all the same: ${wrong.join(', ')}` : null;
});
