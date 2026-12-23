import { field, need, ok, wait } from '../lib.mjs';

export const title = 'A failed load is announced as a failure';
export default async (open) => {
    const page = await open('case=loader&fail=1');
    await page.evaluate(() => { window.heard = []; new MutationObserver((list) => { for (const m of list) { const el = m.target.nodeType === 3 ? m.target.parentElement : m.target; const live = el?.closest('[aria-live], [role=status], [role=alert]'); if (live?.textContent.trim()) window.heard.push(live.textContent.trim()); } }).observe(document, { subtree: true, childList: true, characterData: true }); });
    await field(page).click();
    await page.keyboard.type('stu');
    await wait(page, 2500);
    need(/Couldn't load/.test(await page.locator('body').innerText()), 'the list shows the failure');
    const heard = await page.evaluate(() => [...new Set(window.heard)]);
    ok(heard.some((x) => /load/i.test(x)) && !heard.includes('No results'), `heard ${JSON.stringify(heard)}`);
};
