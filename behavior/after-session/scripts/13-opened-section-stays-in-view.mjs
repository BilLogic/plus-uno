// Opening another student's section leaves its header where the tutor can see it.
import { check, REFLECTION } from './lib.mjs';

const open = (width, height, name) => async ({ page, story, button, wait }) => {
    await page.setViewportSize({ width, height });
    await story(`${REFLECTION}students`);
    const header = button(name);
    await header.focus();
    await page.keyboard.press('Enter');
    await wait(1200);
    const { y } = await header.boundingBox();
    const steps = await page.getByLabel('Reflection steps').boundingBox();
    const under = steps.y + steps.height;
    return { holds: y >= under, saw: `header at ${Math.round(y)}, the bar over the page ends at ${Math.round(under)}` };
};

await check({
    'Mateo, 1280 by 720': open(1280, 720, /^MB|Mateo/),
    'Tobias, 375 by 812': open(375, 812, /Tobias/),
});
