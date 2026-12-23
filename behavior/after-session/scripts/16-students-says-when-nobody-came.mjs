// With every student absent, the Students step says so.
import { check, HARNESS } from './lib.mjs';

await check({
    'everyone absent': async ({ page, goto, button, wait }) => {
        await goto(`${HARNESS}/?absent`);
        await page.getByRole('switch').click();
        await button(/^Next/).click();
        await wait(900);
        const body = await page.locator('h1').last().evaluate((h) => {
            let el = h;
            while (el.parentElement && el.parentElement.innerText.length < 400 && !el.parentElement.innerText.includes('Save and exit')) el = el.parentElement;
            return el.innerText.replace(/\s+/g, ' ').trim();
        });
        return { holds: body.length > 'How did each student do?'.length, saw: body };
    },
});
