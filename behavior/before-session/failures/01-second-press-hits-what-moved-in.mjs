import { button, calls, expect, FILL_IN, NEXT_FILL_IN, wait } from '../scripts/lib.mjs';

export const title = 'A double press acts on whatever moved into the place of what was pressed';

/** Two presses on one spot: a double-click, or, with a gap, a second press by someone who saw nothing happen. */
const twice = async (page, target, gap) => {
    const box = await target.boundingBox();
    const at = [box.x + box.width / 2, box.y + box.height / 2];
    if (gap) {
        await page.mouse.click(...at);
        await wait(page, gap);
        await page.mouse.click(...at);
    } else await page.mouse.dblclick(...at, { delay: 30 });
    await wait(page, 600);
};

export const checks = {
    'a double-click on Take session takes one fill-in': async (open) => {
        const page = await open('sessions');
        await twice(page, button(page, FILL_IN));
        const taken = await calls(page, 'onTakeSession');
        expect(taken.length === 1, `it took ${taken.length}: ${taken.map((c) => c.id).join(' and ')}`);
    },
    'the same when another tutor took the first one': async (open) => {
        const page = await open('sessions', { probe: { props: { state: 'takenFirst' } } });
        await twice(page, button(page, FILL_IN));
        const taken = await calls(page, 'onTakeSession');
        expect(taken.length === 1, `it also took ${taken[1]?.id}`);
    },
    'a double-click on Take session in the Calendar stays on the page': async (open) => {
        const page = await open('sessions', { probe: { props: { defaultFormat: 'calendar', view: 'all' } } });
        await twice(page, page.getByRole('group', { name: /^Calendar/ }).getByRole('button', { name: FILL_IN }));
        expect(!(await calls(page, 'onOpenSession')).length, 'it took the fill-in, then opened its session');
    },
    'Undo pressed again half a second later gives back one fill-in': async (open) => {
        const page = await open('sessions');
        await button(page, FILL_IN).click();
        await wait(page, 200);
        await button(page, NEXT_FILL_IN).click();
        await wait(page, 700);
        await twice(page, button(page, 'Undo').first(), 300);
        const undone = await calls(page, 'onUndoTake');
        expect(undone.length === 1, `it gave back ${undone.map((c) => c.id).join(' and ')}`);
    },
};
