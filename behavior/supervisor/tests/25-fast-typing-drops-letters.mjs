import { expect, open, run, test } from '../lib.mjs';

const TEXT = 'The quick brown fox jumps over the lazy dog';
const typed = async (p, name, delay) => { const f = p.getByRole('textbox', { name, exact: true }); await f.fill(''); await f.focus(); await p.keyboard.type(TEXT, { delay }); await p.settle(300); return f.inputValue(); };
for (const delay of [0, 5]) {
    test(`a tutor’s Languages keeps every letter, ${delay} ms apart`, async () => {
        const p = await open({ s: 'tutors', screen: 'record' });
        await p.btn('Edit').click();
        const got = await typed(p, 'Languages', delay);
        expect(got === TEXT, `${TEXT.length - got.length} of ${TEXT.length} letters lost: "${got}"`);
    });
}
test('TextField with onChange, alone', async () => { const p = await open({ s: 'typing', busy: 8 }); const got = await typed(p, 'PLUS with onChange', 0); expect(got === TEXT, `${TEXT.length - got.length} letters lost`); });
test('control: TextField with onValueChange, and ui-sdk’s Input', async () => { const p = await open({ s: 'typing', busy: 8 }); for (const name of ['PLUS', 'ui-sdk', 'ui-sdk with onChange']) expect(await typed(p, name, 0) === TEXT, `${name} lost letters`); });
await run();
