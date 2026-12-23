// Picking another session in the Sidebar's switcher does something.
import { check, REFLECTION, REPORT, NO_SHOW } from './lib.mjs';

const pick = (id) => async ({ page, story, button, wait }) => {
    await story(id);
    const before = await button(/^Switch session/).getAttribute('aria-label');
    await button(/^Switch session/).click();
    await page.getByRole('menu').getByRole('menuitem').or(page.getByRole('menuitemradio')).or(page.getByRole('menuitemcheckbox')).first().click();
    await wait(700);
    const now = await button(/^Switch session/).getAttribute('aria-label', { timeout: 1000 }).catch(() => 'another screen');
    return { holds: now !== before, saw: now };
};

await check({
    Reflection: pick(`${REFLECTION}wrap-up`),
    Report: pick(`${REPORT}report-what-happened`),
    'Missed session': pick(`${NO_SHOW}default`),
});
