import { field, ok, wait } from '../lib.mjs';

export const title = 'At 200% zoom the row arrow keys reach is on screen';
export default async (open) => {
    const page = await open(`c=Select&props=${encodeURIComponent(JSON.stringify({ options: Array.from({ length: 12 }, (_, i) => ({ value: `s${i}`, label: `Student ${i}` })) }))}`, { viewport: { width: 640, height: 360 }, deviceScaleFactor: 2 });
    await field(page).click();
    await wait(page, 400);
    for (let i = 0; i < 11; i++) await page.keyboard.press('ArrowDown');
    await wait(page, 300);
    const bottom = await page.getByRole('option').last().evaluate((n) => Math.round(n.getBoundingClientRect().bottom));
    ok(bottom <= 360, `the last row ends at ${bottom} in a window 360 high, on a page that does not scroll`);
};
