import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('07', 'An agent changes components inside a disabled group', async ({ scene }) => {
    const p = await scene(({ h, C, log }) => () => h('fieldset', { disabled: true },
        h(C.PromptInput, { label: 'Ask', onValueChange: () => log('PromptInput') }),
        h(C.SortableList, { label: 'Lessons', items: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }], onValueChange: () => log('SortableList') }),
        h(C.DynamicTable, { label: 'Tutors', isSelectable: true, onSelectionChange: () => log('DynamicTable'), head: { cells: [{ key: 'n', content: 'Name' }] }, rows: [{ key: 'a', cells: [{ content: 'Ava' }] }] })));
    await actOn(p, 'prompt-input', 'Ask', 'setValue', 'words');
    await actOn(p, 'sortable-list', 'Lessons', 'move', 'a', 2);
    await actOn(p, 'DynamicTable', 'Tutors', 'setSelected', ['a']);
    const changed = (await logOf(p)).flat();
    return changed.length ? `changed: ${changed.join(', ')}` : null;
});
