import { check, expect, roomOf } from './lib.mjs';

await check('Each letter in Today’s note redraws the whole session', {}, async (t) => {
    await t.set({ roster: roomOf(11) });
    await t.wait(300);
    await t.open('Student 1 Ray');
    const perKey = () => t.page.evaluate(async () => {
        const field = document.querySelector('[role="dialog"] textarea');
        const write = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
        const times = [];
        for (let i = 1; i <= 12; i += 1) {
            const from = performance.now();
            write.call(field, 'abcdefghijkl'.slice(0, i));
            field.dispatchEvent(new InputEvent('input', { bubbles: true }));
            await new Promise((done) => { requestAnimationFrame(() => setTimeout(done)); });
            times.push(performance.now() - from);
        }
        return Math.round(times.sort((a, b) => a - b)[6]);
    });
    const cdp = await t.context.newCDPSession(t.page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const note = await perKey();
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await t.more('Report a roster change');
    await t.wait(400);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const report = await perKey();
    expect(note < report * 2, `${note} ms a letter in the note, ${report} ms in the report's text area in the same pop-up`);
});
