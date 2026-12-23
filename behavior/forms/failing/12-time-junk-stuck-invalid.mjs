import { field, ok, wait } from '../lib.mjs';

export const title = "A time the field can't read leaves a message, or no error once the field is left";
export default async (open) => {
    const page = await open('case=time');
    await field(page).click();
    await page.keyboard.type('99:99');
    await page.keyboard.press('Enter');
    await wait(page, 300);
    await page.keyboard.press('Escape');
    await page.click('#after');
    await wait(page, 300);
    const [value, invalid, said] = [await field(page).inputValue(), await field(page).getAttribute('aria-invalid'), await page.locator('#root').innerText()];
    ok(invalid !== 'true' || value || /time|valid/i.test(said.replace('After', '')), 'an empty field is marked invalid and nothing says why');
};
