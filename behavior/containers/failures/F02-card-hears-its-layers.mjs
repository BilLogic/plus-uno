// F02, serious. A Card with onClick runs its own action when a person uses a menu or a popup inside it.
import { failing } from '../lib/harness.mjs';
await failing('F02 a press in a layer opened from a Card is not a press on the Card', 'CardLab', async (p) => {
    const wrong = [];
    await p.btn('Card menu').click(); await p.rest(250);
    if ((await p.ran()).includes('area')) wrong.push('opening its menu pressed the Card');
    await p.clear(); await p.getByRole('menuitem', { name: 'Row' }).click(); await p.rest(250);
    if ((await p.ran()).includes('area')) wrong.push('a menu row pressed the Card too');
    await p.btn('Card popup').click(); await p.rest(250); await p.clear(); await p.btn('In popup').click(); await p.rest(150);
    if ((await p.ran()).includes('area')) wrong.push('a button in its popup pressed the Card too');
    return wrong.join('; ') || null;
});
