// F16, moderate. The snapshot names a SectionMessage by its title, but an agent that uses that name is told there is no such thing.
import { failing } from '../lib/harness.mjs';
await failing('F16 an agent can use the name the snapshot gives a SectionMessage', 'MessageLab', async (p) => {
    const { label } = (await p.snap()).find((entry) => entry.component === 'section-message');
    const result = await p.act({ ref: label, action: 'choose', args: ['Fix it'] });
    return result.ok ? null : `the snapshot says "${label}", and acting on it says: ${result.error.message}`;
});
