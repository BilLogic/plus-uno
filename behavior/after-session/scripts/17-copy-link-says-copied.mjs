// A screen reader hears that the certificate's link was copied.
import { check } from './lib.mjs';

await check({
    'Copy link': async ({ page, story, button, wait }) => {
        await story('screens-home-overview--certificate-earned');
        await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.evaluate(() => {
            window.heard = [];
            new MutationObserver((all) => all.forEach(({ target }) => {
                const el = target.nodeType === 1 ? target : target.parentElement;
                const live = el?.closest('[aria-live], [role="status"], [role="alert"]');
                if (live?.textContent.trim()) window.heard.push(live.textContent.trim());
            })).observe(document, { subtree: true, childList: true, characterData: true });
        });
        await button('Copy link').click();
        await wait(600);
        const heard = await page.evaluate(() => window.heard);
        return { holds: heard.some((text) => /copied/i.test(text)), saw: heard.join() || 'silence' };
    },
});
