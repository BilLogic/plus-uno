import { is, need, wait } from '../lib.mjs';

export const title = 'Reset puts every field back to its starting value';
export default async (open) => {
    const page = await open('case=form');
    const values = () => page.evaluate(() => Object.fromEntries(['Date', 'Range', 'Rich'].map((n) => { const el = [...document.querySelectorAll('[role=combobox], [role=textbox]')].find((x) => (x.getAttribute('aria-label') ?? document.getElementById(x.getAttribute('aria-labelledby')?.split(' ')[0])?.textContent) === n); return [n, el?.value ?? el?.innerText.trim()]; })));
    const before = await values();
    need(before.Date && before.Rich, 'the fields start with values');
    await page.getByRole('combobox', { name: 'Date' }).fill('10/30/2026');
    await page.keyboard.press('Enter');
    await page.getByRole('combobox', { name: 'Range' }).fill('');
    await page.keyboard.press('Tab');
    await page.getByRole('textbox', { name: 'Rich' }).click();
    await page.keyboard.type('more ');
    await page.getByRole('button', { name: 'Reset' }).click();
    await wait(page, 300);
    is(await values(), before, 'values after Reset');
};
