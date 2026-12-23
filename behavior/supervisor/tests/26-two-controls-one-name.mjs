import { expect, open, run, test } from '../lib.mjs';

const twice = (list) => Object.entries(list.reduce((all, x) => { const key = `${x.label}${x.section ? ` (${x.section})` : ''}`; return { ...all, [key]: (all[key] ?? 0) + 1 }; }, {})).filter(([, n]) => n > 1).map(([name, n]) => `${name} ×${n}`);
for (const [name, query] of [['Home’s To do', { s: 'home' }], ['the app’s Sidebar', { s: 'app', area: 'tutors' }]]) {
    test(`every button has its own name: ${name}`, async () => {
        const p = await open(query);
        const list = (await p.snapshot()).filter((x) => ['button', 'link', 'toggle'].includes(x.component));
        const same = twice(list);
        expect(!same.length, same.join(', '));
    });
}
await run();
