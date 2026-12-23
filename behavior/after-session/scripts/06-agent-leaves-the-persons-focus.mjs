// While a person types, an agent's change leaves their focus where it is.
import { check, focusOf, REFLECTION } from './lib.mjs';

const act = (page, ...steps) => page.evaluate((all) => window.agent.act({ steps: all }).then((r) => r.ok || r.error.message), steps);
const result = async (page) => {
    const saw = await focusOf(page);
    return { holds: saw.startsWith('textarea'), saw };
};

await check({
    'typing a session note while the agent answers the last question': async ({ page, story, wait }) => {
        await story(`${REFLECTION}students`);
        await page.getByRole('textbox', { name: /Session note/ }).click();
        await act(page, { ref: 'Goal progress this week', action: 'setValue', args: ['On track'] }, { ref: 'Effort', action: 'setValue', args: ['Consistent'] });
        await page.keyboard.type(' and', { delay: 60 });
        await act(page, { ref: 'Anything your supervisor should know about Iris?', action: 'setValue', args: [['No']] });
        await wait(900);
        return result(page);
    },
    'typing on Wrap-up while the agent answers the last question': async ({ page, story, wait }) => {
        await story(`${REFLECTION}wrap-up`);
        await act(page, { ref: 'Rating', action: 'setValue', args: [5] });
        await page.getByText('Other', { exact: true }).first().click();
        await page.getByRole('textbox', { name: /specify/ }).click();
        await page.keyboard.type('Good', { delay: 60 });
        await act(page, { ref: 'Anything your supervisor should know about this session?', action: 'setValue', args: [['No']] });
        await wait(900);
        return result(page);
    },
    'typing a session note while the agent changes step': async ({ page, story, wait }) => {
        await story(`${REFLECTION}students`);
        await page.getByRole('textbox', { name: /Session note/ }).click();
        await page.keyboard.type(' and', { delay: 60 });
        await act(page, { ref: 'Reflection steps', action: 'setValue', args: ['session-information'] });
        await wait(900);
        return result(page);
    },
}, { person: true });
