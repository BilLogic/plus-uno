// F04, moderate. Focus is lost after a Modal opened from the account menu of a floating Sidebar.
import { failing } from '../lib/harness.mjs';
await failing('F04 focus goes to the Sidebar toggle after a Modal opened from a menu in a floating Sidebar', 'FrameDeep', async (p) => {
    await p.btn('Open sidebar').click(); await p.rest(500);
    await p.getByRole('button', { name: /account menu/ }).focus(); await p.press('Enter'); await p.rest(250); await p.press('Enter'); await p.rest(600);
    if (!(await p.layers()).includes('dialog Profile')) return 'the Modal did not open';
    await p.press('Escape'); await p.rest(700);
    const at = await p.at();
    return at === 'button Open sidebar' ? null : `focus is on ${at}`;
}, { width: 900 });
