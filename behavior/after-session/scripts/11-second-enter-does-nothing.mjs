// A second Enter just after the first doesn't press the button that has just taken focus.
import { check, NO_SHOW, FEEDBACK, REFLECTION } from './lib.mjs';

const twice = async (page, wait) => {
    await page.keyboard.press('Enter');
    await wait(120);
    await page.keyboard.press('Enter');
    await wait(700);
};

await check({
    'Submit on Missed session: the confirmation can be read': async ({ page, story, button, wait }) => {
        await story(`${NO_SHOW}default`);
        await page.getByRole('combobox').or(page.getByRole('button', { name: /reason/i })).first().click();
        await page.getByRole('option').first().click();
        await wait(300);
        await page.evaluate(() => {
            window.left = 0;
            document.addEventListener('click', (e) => { if (e.target.closest('button')?.innerText === 'Back to reflections') window.left += 1; }, true);
        });
        await button('Submit').focus();
        await twice(page, wait);
        const left = await page.evaluate(() => window.left);
        return { holds: left === 0, saw: `Back to reflections pressed ${left} times` };
    },
    'Send reply: no second, empty reply opens': async ({ page, story, button, wait }) => {
        await story(`${FEEDBACK}current`);
        await button(/Plan one step/).click();
        await wait(500);
        await button('Reply', { exact: true }).click();
        await page.getByRole('textbox').fill('Thanks!');
        await button('Send reply').focus();
        await twice(page, wait);
        const fields = await page.getByRole('textbox').count();
        return { holds: fields === 0, saw: `${fields} reply fields open` };
    },
    'Enter twice on Edit reflection: stays on Students': async ({ page, story, button, wait }) => {
        await story(`${REFLECTION}students-view`);
        await button('Edit reflection').focus();
        await twice(page, wait);
        const title = await page.locator('h1').last().innerText();
        return { holds: /each student/.test(title), saw: title };
    },
});
