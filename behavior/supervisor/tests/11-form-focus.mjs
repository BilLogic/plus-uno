import { expect, open, run, test } from '../lib.mjs';

test('Add tutors opens on its first field', async () => {
    const p = await open({ s: 'tutors' });
    await p.btn('Add tutors').click();
    await p.settle(700);
    const at = await p.focus();
    expect(/First name|Individual/.test(at), `focus is on ${at}`);
});
test('a blocked Add tutor moves to the first missing field', async () => {
    const p = await open({ s: 'tutors' });
    await p.btn('Add tutors').click();
    await p.settle();
    await p.getByRole('dialog').getByRole('button', { name: 'Add tutor', exact: true }).click();
    await p.settle(700);
    const at = await p.focus();
    expect(/First name/.test(at), `focus stayed on ${at}`);
});
await run();
