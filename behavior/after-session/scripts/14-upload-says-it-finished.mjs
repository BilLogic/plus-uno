// A screen reader hears when an upload finishes or is tried again.
import { check, REFLECTION } from './lib.mjs';

const listen = (page) => page.evaluate(() => {
    window.heard = [];
    new MutationObserver((all) => all.forEach(({ target }) => {
        const el = target.nodeType === 1 ? target : target.parentElement;
        const live = el?.closest('[aria-live], [role="status"], [role="alert"]');
        if (live?.textContent.trim()) window.heard.push(live.textContent.trim());
    })).observe(document, { subtree: true, childList: true, characterData: true });
});
const heard = async (page) => {
    const all = [...new Set(await page.evaluate(() => window.heard))];
    return { holds: all.some((text) => /upload/i.test(text)), saw: all.join(', ') || 'silence' };
};

await check({
    'a picked file finishes': async ({ page, story, wait }) => {
        await story(`${REFLECTION}session-information`);
        await listen(page);
        await page.locator('input[type="file"]:not([webkitdirectory])').setInputFiles({ name: 'zoom.mp4', mimeType: 'video/mp4', buffer: Buffer.from('x') });
        await page.getByRole('img', { name: 'Uploaded' }).first().waitFor();
        await wait(400);
        return heard(page);
    },
    'Retry finishes': async ({ page, story, button, wait }) => {
        await story(`${REFLECTION}session-information-upload-failed`);
        await listen(page);
        await button('Retry').click();
        await page.getByRole('img', { name: 'Uploaded' }).first().waitFor();
        await wait(400);
        return heard(page);
    },
});
