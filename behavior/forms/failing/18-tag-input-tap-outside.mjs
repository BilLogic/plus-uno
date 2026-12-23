import { field, is, need, popups, wait } from '../lib.mjs';

export const title = 'A tap outside closes an open TagInput';
export default async (open) => {
    const page = await open('c=TagInput', { viewport: { width: 375, height: 760 }, hasTouch: true, isMobile: true });
    await field(page).tap();
    await wait(page, 400);
    need((await popups(page)).length === 1, 'the list is open');
    await page.touchscreen.tap(340, 720);
    await wait(page, 500);
    is((await popups(page)).length, 0, 'lists left open after the tap');
};
