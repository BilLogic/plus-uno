import { button, calls, expect, flags, focus, FILL_IN, wait } from '../scripts/lib.mjs';

export const title = 'After a take, focus lands on a button that acts, so the next Enter does something else';

const enter = async (page, times) => {
    for (let i = 0; i < times; i += 1) {
        await page.keyboard.press('Enter');
        await wait(page, 150);
    }
    await wait(page, 400);
};

export const checks = {
    'Enter pressed twice on Take session leaves it taken': async (open) => {
        const page = await open('sessions');
        await button(page, FILL_IN).focus();
        await enter(page, 2);
        expect(!(await calls(page, 'onUndoTake')).length, 'the second Enter pressed Undo, and nothing says so');
    },
    'Enter held for a third of a second takes it once': async (open) => {
        const page = await open('sessions');
        await button(page, FILL_IN).focus();
        for (let i = 0; i < 10; i += 1) {
            await page.keyboard.down('Enter');
            await wait(page, 33);
        }
        await page.keyboard.up('Enter');
        const all = await calls(page);
        expect(all.length === 1, `it ran ${all.length} times: ${all.map((c) => c.name).join(', ')}`);
    },
    'Enter pressed twice when another tutor was first takes nothing else': async (open) => {
        const page = await open('sessions', { probe: { props: { state: 'takenFirst' } } });
        await button(page, FILL_IN).focus();
        await enter(page, 2);
        const taken = await calls(page, 'onTakeSession');
        expect(taken.length === 1, `the second Enter took ${taken[1]?.id}`);
    },
    'when Undo runs out, focus does not land on another Take session': async (open) => {
        const page = await open('sessions');
        await button(page, FILL_IN).click();
        await page.mouse.move(600, 860);
        await page.locator('[data-testid="take-fill-in-flags"] .plus-flag').waitFor({ state: 'detached', timeout: 14000 });
        await wait(page, 300);
        const now = await focus(page);
        expect(!/Take session/.test(now), `focus moved by itself from Undo to ${now}`);
    },
};
