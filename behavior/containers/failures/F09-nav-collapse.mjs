// F09, moderate. When the navigation row collapses with a panel open, focus is lost, and the panel opens by itself when the row comes back.
import { failing } from '../lib/harness.mjs';
await failing('F09 a collapsing NavigationMenu closes its panel for good and keeps focus', 'NavLab', async (p) => {
    const wrong = [];
    await p.btn('Tutors').focus(); await p.press('ArrowDown'); await p.rest(400); await p.set({ width: 220 }); await p.rest(500);
    if (await p.at() === 'body') wrong.push('focus was lost');
    await p.btn('After').click(); await p.set({ width: 900 }); await p.rest(600);
    if (await p.locator('.plus-navigation-menu__panel:visible').count()) wrong.push('the panel opened by itself');
    return wrong.join('; ') || null;
});
