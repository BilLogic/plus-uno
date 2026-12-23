import { is, log, need, popups, wait } from '../lib.mjs';

export const title = 'Closing the color popup ends the drag';
export default async (open) => {
    const page = await open('c=ColorPicker');
    await page.getByRole('button', { name: /First/ }).click();
    await wait(page, 400);
    await page.getByRole('button', { name: 'Custom color' }).click();
    await wait(page, 300);
    const b = await page.locator('.plus-color-picker__area').boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2 + 20, b.y + b.height / 2 - 10, { steps: 4 });
    await page.keyboard.press('Escape');
    await wait(page, 600);
    need((await popups(page)).length === 0, 'Escape closed the popup');
    const before = (await log(page)).length;
    await page.mouse.move(b.x + 10, b.y + b.height, { steps: 5 });
    await wait(page, 150);
    await page.mouse.up();
    is((await log(page)).length - before, 0, 'color changes after the popup closed');
};
