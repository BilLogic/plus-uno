import { act, allow, button, calls, expect, FILL_IN, NEXT_FILL_IN, wait } from '../scripts/lib.mjs';

export const title = 'An agent that presses Undo on a Flag dismisses it instead';

export const checks = {
    'press Undo, by the name on the button': async (open) => {
        const page = await open('sessions');
        await button(page, FILL_IN).click();
        await wait(page, 400);
        const said = await allow(page, act(page, { ref: 'Undo', action: 'press' }));
        expect((await calls(page, 'onUndoTake')).length === 1, `the agent hears ok: ${said.ok}, "${said.steps?.[0]?.result}". The fill-in stays taken and Undo is gone`);
    },
    'press View in schedule, by the name on the button': async (open) => {
        const page = await open('sessions');
        await button(page, /^Sign up, Westview/).click();
        await wait(page, 500);
        await button(page, 'Sign up').click();
        await wait(page, 600);
        const said = await allow(page, act(page, { ref: 'View in schedule', action: 'press' }));
        expect(await page.getByRole('group', { name: /^Calendar/ }).isVisible(), `the agent hears ok: ${said.ok}, "${said.steps?.[0]?.result}"`);
    },
    'with two Flags, Undo can be pressed on the older one': async (open) => {
        const page = await open('sessions');
        await button(page, FILL_IN).click();
        await wait(page, 200);
        await button(page, NEXT_FILL_IN).click();
        await wait(page, 500);
        // Every way the snapshot offers: the stack, the Flag, and a button of its own if there is one.
        const refs = await page.evaluate(() => window.agent.snapshot().filter((c) => c.component === 'toast' || (/Lincoln/.test(`${c.label} ${c.row}`) && (c.component === 'flag' || /^Undo/.test(c.label)))).map((c) => c.ref));
        const errors = [];
        for (const ref of refs) {
            const said = await allow(page, act(page, { ref, action: 'press', args: ['Undo'] }));
            if ((await calls(page, 'onUndoTake')).length) break;
            if (!said.ok) errors.push(said.error.message);
        }
        const undone = await calls(page, 'onUndoTake');
        expect(undone.length === 1 && undone[0].id === 'lincoln-middle-park-nov-20', `no way in: ${errors.join(' / ')}`);
    },
};
