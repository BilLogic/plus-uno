import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('13', 'Focus is lost when the branch it is in closes', async ({ scene }) => {
    const wrong = [];
    for (const [name, role] of [['Tree', 'treeitem'], ['Waterfall', 'row']]) {
        const p = await scene(`({ h, C, useState }) => () => {
            const [expanded, setExpanded] = useState(['a']);
            window.scene.close = () => setExpanded([]);
            const items = [{ value: 'a', label: 'Algebra', start: 0, duration: 9, children: [{ value: 's', label: 'Slope', start: 0, duration: 4 }] }, { value: 'b', label: 'Biology', start: 4, duration: 2 }];
            return h(C.${name}, { label: 'Lessons', items, expanded, onExpandedChange: setExpanded });
        }`);
        await p.getByRole(role, { name: /Slope/ }).focus();
        await p.evaluate(() => window.scene.close());
        await p.waitForTimeout(700);
        if ((await focused(p)).startsWith('nothing')) wrong.push(name);
    }
    return wrong.length ? `focus is on nothing in: ${wrong.join(', ')}` : null;
});
