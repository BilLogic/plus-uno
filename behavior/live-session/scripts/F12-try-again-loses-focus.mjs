import { check, expect, WORK } from './lib.mjs';

await check('Try again on the roster drops keyboard focus to the page', { props: { ...WORK, rosterStatus: 'error' } }, async (t) => {
    await t.button('Try again').focus();
    await t.page.keyboard.press('Enter');
    await t.set({ rosterStatus: 'loading' });
    await t.wait(500);
    await t.set({ rosterStatus: 'ready' });
    await t.wait(500);
    expect(!(await t.focused()).includes('lost'), 'Once the students load, focus is on nothing');
});
