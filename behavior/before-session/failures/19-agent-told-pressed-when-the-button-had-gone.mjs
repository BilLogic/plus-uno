import { act, button, calls, expect, FILL_IN, wait } from '../scripts/lib.mjs';

export const title = 'ui-sdk tells an agent "Pressed" when the button had left the page';

export const checks = {
    'ui-sdk alone': async (open) => {
        const page = await open('agent-gone', { prefix: 'probe-ui-sdk' });
        const reply = page.evaluate(() => window.bare.act({ steps: [{ ref: 'Take spot', action: 'press' }] }));
        await wait(page, 200);
        await page.evaluate(() => window.takeAway());
        await wait(page, 100);
        await page.evaluate(() => window.answer(true));
        const said = await reply;
        const presses = await page.locator('[data-testid="presses"]').innerText();
        expect(!said.ok || presses === '1', `the agent hears ok: true, "${said.steps[0].result}"; presses: ${presses}`);
    },
    'Take session, taken by someone else during the question': async (open) => {
        const page = await open('sessions');
        const reply = act(page, { ref: FILL_IN, action: 'press' });
        await button(page, 'Allow').waitFor();
        await page.evaluate(() => {
            const data = window.SESSIONS_PAGE.open;
            data.open = data.open.filter((r) => r.id !== 'lincoln-middle-park-nov-20');
            data.all = data.all.filter((r) => r.id !== 'lincoln-middle-park-nov-20');
            window.setProps({});
        });
        await wait(page, 300);
        await button(page, 'Allow').click();
        const said = await reply;
        expect(!said.ok || (await calls(page, 'onTakeSession')).length, `the agent hears ok: true, "${said.steps?.[0]?.result}"; nothing was taken`);
    },
};
