// F20, small. An agent that switches tabs while a person is in the panel leaves the person with no focus.
import { failing } from '../lib/harness.mjs';
const check = (view) => async (p) => {
    await p.btn('In panel 0').focus(); const result = await p.act({ ref: 'Views', action: 'setValue', args: [view] }); await p.rest(300);
    if (!result.ok) return `the agent could not switch: ${result.error.message}`;
    return await p.at() === 'body' ? 'focus is on nothing' : null;
};
await failing('F20 a person keeps focus when an agent switches tabs', 'TabsLab', check('View 2'));
await failing('F20 (ui-sdk alone)', 'RawTabs', check('Beta'));
