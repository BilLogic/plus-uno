// F14, moderate. Ctrl+click on a Breadcrumb level with onClick moves this page instead of opening a new tab.
import { failing } from '../lib/harness.mjs';
await failing('F14 Ctrl+click on a Breadcrumb level opens a new tab', 'BreadcrumbLab', async (p) => {
    const wrong = [];
    const opens = async (link) => { const [tab] = await Promise.all([p.context().waitForEvent('page', { timeout: 1500 }).catch(() => null), link.click({ modifiers: ['Control'] })]); return Boolean(tab); };
    if (!await opens(p.getByRole('link', { name: 'Home' }))) wrong.push('a level in the row');
    await p.btn('Show hidden levels').click(); await p.rest(250);
    if (!await opens(p.getByRole('menuitem', { name: 'Algebra' }))) wrong.push('a level in the "…" menu');
    return wrong.length ? `moved this page instead: ${wrong.join(', ')} (${(await p.ran()).join(', ')})` : null;
});
