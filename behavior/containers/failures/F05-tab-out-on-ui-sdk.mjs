// F05 on ui-sdk alone: right when the popups are drawn in place, wrong when `container` is the body, which is how PLUS draws them.
import { failing } from '../lib/harness.mjs';
const check = (last) => async (p) => {
    for (const name of ['One', 'Two']) { await p.btn(name).focus(); await p.press('Enter'); await p.rest(300); }
    for (let i = 0; i < 3 && await p.at() !== last; i += 1) await p.press('Tab');
    await p.press('Tab'); const at = await p.at();
    return at === 'button After' ? null : `focus is on ${at}`;
};
await failing('F05 (ui-sdk alone, in place)', 'RawPopups', check('button Three'));
await failing('F05 (ui-sdk alone, container={document.body})', 'RawPopupsInBody', check('button In Two'));
