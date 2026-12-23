// Pressing "No" by mistake, then the concern again, brings the description back.
import { check, REFLECTION } from './lib.mjs';

await check({
    'on Students': async ({ page, story, wait }) => {
        await story(`${REFLECTION}students`);
        const pick = async (name) => { await page.getByRole('checkbox', { name, exact: true }).click(); await wait(300); };
        const field = page.getByRole('textbox', { name: /What happened/ });
        await pick('Well-being concern');
        await field.fill('Iris said she was hungry.');
        await pick('No');
        await pick('Well-being concern');
        const value = await field.inputValue();
        return { holds: value !== '', saw: `"${value}"` };
    },
});
