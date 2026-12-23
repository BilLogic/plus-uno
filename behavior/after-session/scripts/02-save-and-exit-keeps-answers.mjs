// Save and exit, then the same row again: what the tutor wrote is still there.
import { check, HARNESS } from './lib.mjs';

const row = (page, id) => page.locator(`[data-drill-row="${id}"] button`).first();
const leaveAndReturn = async ({ page, wait }, id) => {
    await page.getByText('Save and exit').click();
    await wait(900);
    await row(page, id).click();
    await wait(900);
};

await check({
    'Reflection: a session note': async (t) => {
        const { page, goto, button, wait } = t;
        const toStudents = async () => {
            if (!(await page.getByRole('switch').isVisible().catch(() => false))) return;
            if (!(await page.getByRole('switch').isChecked())) await page.getByRole('switch').click();
            await button(/^Next/).click();
            await wait(900);
        };
        await goto(HARNESS);
        await row(page, 'lincoln-middle-2026-11-18').click();
        await wait(900);
        await toStudents();
        await page.getByRole('textbox').first().fill('Iris asked for more time.');
        const saidSaved = await page.getByText('Saved', { exact: true }).count();
        await leaveAndReturn(t, 'lincoln-middle-2026-11-18');
        await toStudents();
        const value = await page.getByRole('textbox').first().inputValue();
        return { holds: value === 'Iris asked for more time.', saw: `said Saved: ${saidSaved > 0}; came back as "${value.slice(0, 30)}…"` };
    },
    'Report: what happened': async (t) => {
        await t.goto(HARNESS);
        const id = 'westview-k-8-2026-11-09';
        await row(t.page, id).click();
        await t.wait(900);
        const field = t.page.getByRole('textbox', { name: /What happened/ });
        await field.fill('No one came.');
        const saidSaved = await t.page.getByText('Saved', { exact: true }).count();
        await leaveAndReturn(t, id);
        const value = await field.inputValue();
        return { holds: value === 'No one came.', saw: `said Saved: ${saidSaved > 0}; came back as "${value}"` };
    },
    'Missed session: the note': async (t) => {
        await t.goto(HARNESS);
        const id = 'lincoln-middle-2026-11-05';
        await row(t.page, id).click();
        await t.wait(900);
        const field = t.page.getByRole('textbox', { name: /Anything to add/ });
        await field.fill('My bus broke down.');
        await leaveAndReturn(t, id);
        const value = await field.inputValue();
        return { holds: value === 'My bus broke down.', saw: `came back as "${value}"` };
    },
});
