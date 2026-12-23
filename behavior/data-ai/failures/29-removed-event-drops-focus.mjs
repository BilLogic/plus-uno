import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

// The same scenes in plain ui-sdk lose focus too: see `sweeps/nest.mjs sdk`.
await failure('29', 'Focus is lost when the Timeline event or Waterfall step it is on is removed', async ({ scene }) => {
    const wrong = [];
    for (const [name, role] of [['Timeline', 'listitem'], ['Waterfall', 'row']]) {
        const p = await scene(`({ h, C, useState }) => () => { const [n, set] = useState(3); window.scene.set = set; return h(C.${name}, { label: 'Run', items: [1, 2, 3].slice(0, n).map((i) => ({ id: 'e' + i, value: 'e' + i, title: 'Step ' + i, label: 'Step ' + i, date: 'Dec ' + i, start: i, duration: 1 })) }); }`);
        await p.getByRole(role).filter({ hasText: 'Step 3' }).focus();
        await p.evaluate(() => window.scene.set(2));
        await p.waitForTimeout(800);
        if ((await focused(p)).startsWith('nothing')) wrong.push(name);
    }
    return wrong.length ? `focus is on nothing in: ${wrong.join(', ')}` : null;
});
