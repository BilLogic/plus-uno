// "Select all that apply" takes more than one answer, whatever order the questions are answered in.
import { check, REFLECTION } from './lib.mjs';

await check({
    'the supervisor question first, then What worked?': async ({ page, story, wait }) => {
        await story(`${REFLECTION}wrap-up`);
        const pick = async (role, name) => {
            await page.getByRole(role, { name, exact: true }).focus();
            await page.keyboard.press('Space');
            await wait(200);
        };
        await pick('radio', 'Rate 4');
        await pick('checkbox', 'No');
        await pick('checkbox', 'Clear structure');
        await wait(900);
        const open = await page.getByRole('button', { name: /^Whole session/ }).getAttribute('aria-expanded');
        return { holds: open === 'true', saw: `Whole session open after one pick: ${open}` };
    },
});
