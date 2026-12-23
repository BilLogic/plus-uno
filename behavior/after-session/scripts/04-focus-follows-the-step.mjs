// Changing step moves focus to the new step, and a double press moves one step.
import { check, focusOf, REFLECTION } from './lib.mjs';

const inStep = (saw) => /^h1 /.test(saw);

await check({
    'Next': async ({ page, story, button, wait }) => {
        await story(`${REFLECTION}session-information-uploaded`);
        await button(/^Next/).focus();
        await page.keyboard.press('Enter');
        await wait(900);
        const saw = await focusOf(page);
        return { holds: inStep(saw), saw };
    },
    'Back to the first step': async ({ page, story, button, wait }) => {
        await story(`${REFLECTION}students`);
        await button('Back', { exact: true }).focus();
        await page.keyboard.press('Enter');
        await wait(900);
        const saw = await focusOf(page);
        return { holds: inStep(saw), saw };
    },
    'a step in the tracker': async ({ page, story, wait }) => {
        await story(`${REFLECTION}students`);
        await page.getByLabel('Reflection steps').getByRole('button', { name: /Session information/ }).click();
        await wait(900);
        const saw = await focusOf(page);
        return { holds: inStep(saw), saw };
    },
    'Enter twice on Next: no errors on a step nobody has seen': async ({ page, story, button, wait }) => {
        await story(`${REFLECTION}session-information-uploaded`);
        await button(/^Next/).focus();
        await page.keyboard.press('Enter');
        await wait(120);
        await page.keyboard.press('Enter');
        await wait(900);
        const errors = await page.getByText(/to continue/).allInnerTexts();
        return { holds: !errors.length, saw: errors.join() || 'no errors' };
    },
});
