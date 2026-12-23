import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('04', 'A double press on Remove takes two items out of a Sortable list', async ({ scene }) => {
    const p = await scene(({ h, C, log, useState }) => () => {
        const [items, setItems] = useState(['Slope', 'Area', 'Angles', 'Ratios'].map((x) => ({ id: x, label: x })));
        return h('div', { style: { width: 400 } }, h(C.SortableList, { label: 'Lessons', items, onRemove: (id) => { log(id); setItems((all) => all.filter((x) => x.id !== id)); } }));
    });
    await p.getByRole('button', { name: 'Remove Area' }).dblclick();
    await p.waitForTimeout(400);
    const removed = (await logOf(p)).flat();
    return removed.length === 1 ? null : `removed ${removed.join(' and ')}`;
});
