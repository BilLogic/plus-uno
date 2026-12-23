import { expect, open, run, test } from '../lib.mjs';

/** Something asks before the edits go: a Modal is up and nothing typed is gone. */
const asked = async (p) => p.getByRole('dialog').or(p.getByRole('alertdialog')).filter({ hasText: /discard|unsaved|leave/i }).count();
const editing = async (query) => {
    const p = await open(query);
    await p.btn('Edit').click();
    await p.getByRole('textbox', { name: 'Languages' }).fill('English, Portuguese');
    return p;
};
const nav = (p) => p.getByRole('navigation', { name: 'Main' });
const WAYS = {
    Cancel: (p) => p.btn('Cancel').click(),
    'the breadcrumb': (p) => p.getByRole('link', { name: 'Tutors' }).click(),
    'another area in the Sidebar': (p) => nav(p).getByRole('button', { name: 'Home' }).click(),
    'closing the tutor’s tab': (p) => nav(p).getByRole('button', { name: 'Close Ben Carter' }).click(),
    'Log out': async (p) => { await p.getByRole('button', { name: /account menu/ }).click(); await p.getByRole('menuitem', { name: /Log out/ }).click(); },
};
for (const [way, leave] of Object.entries(WAYS)) {
    test(`an edited profile asks before it goes: ${way}`, async () => {
        const p = await editing({ s: 'app', area: 'tutors', screen: 'record' });
        await leave(p);
        await p.settle(900);
        expect(await asked(p), 'the edit was dropped and nothing asked');
    });
}

const adding = async () => {
    const p = await open({ s: 'tutors' });
    await p.btn('Add tutors').click();
    await p.settle();
    await p.getByRole('textbox', { name: 'First name' }).fill('Robin');
    await p.getByRole('textbox', { name: 'Last name' }).fill('Abara');
    return p;
};
for (const [way, leave] of Object.entries({
    'Not now': (p) => p.btn('Not now').click(),
    Escape: (p) => p.keyboard.press('Escape'),
    'a press outside': (p) => p.mouse.click(8, 600),
})) {
    test(`a half-filled Add tutors is not lost: ${way}`, async () => {
        const p = await adding();
        await leave(p);
        await p.settle(700);
        // Asking first or keeping the entries for next time would both do (the decision on #4238).
        const field = p.getByRole('textbox', { name: 'First name' });
        if (await asked(p)) return;
        if (!(await field.count())) { await p.btn('Add tutors').click(); await p.settle(); }
        expect(await field.inputValue() === 'Robin', 'the entries were dropped, nothing asked, and Add tutors opens empty');
    });
}
await run();
