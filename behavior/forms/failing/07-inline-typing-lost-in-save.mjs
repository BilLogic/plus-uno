import { is, wait } from '../lib.mjs';

export const title = 'What is typed while an inline edit saves is kept, or typing is refused';
export default async (open) => {
    const page = await open('case=slowInline&ms=1500');
    await page.getByRole('button', { name: 'Ada Moss' }).click();
    await wait(page, 100);
    await page.keyboard.type('Ada', { delay: 30 });
    await page.keyboard.press('Enter');
    await wait(page, 150);
    await page.keyboard.type(' Reyes', { delay: 30 });
    const during = await page.locator('input').first().inputValue().catch(() => 'Ada');
    await wait(page, 1900);
    const after = await page.locator('input').count() ? await page.locator('input').first().inputValue() : await page.getByRole('button', { name: /Ada/ }).innerText();
    is(after.trim(), during, 'the text on screen after the save, against what the field had accepted');
};
