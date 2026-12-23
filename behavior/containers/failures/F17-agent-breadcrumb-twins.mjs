// F17, moderate. With two levels of one name, an agent's open goes to the first, and it is not told there were two.
import { failing } from '../lib/harness.mjs';
await failing('F17 an agent is asked which of two levels with one name it means', 'BreadcrumbLab', async (p) => {
    await p.set({ items: ['Home', 'Reyes', 'Reyes', 'Unit'] });
    const result = await p.act({ ref: 'breadcrumb', action: 'open', args: ['Reyes'] });
    return result.ok ? `it opened ${(await p.ran()).join(', ')} and said ok` : null;
});
