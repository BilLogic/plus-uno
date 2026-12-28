import { createChange, createRovingFocus, createTreeReorder, definePrimitive, subtreeEnd } from '@ui-sdk/core';

/**
 * The behavior of the Sortable tree: one tab stop among the rows, and rows
 * moved with their children by dragging or from the keyboard. Up and down
 * reorder, sideways changes the level.
 *
 * `rows` is every row in reading order, `{ key, depth }`; `labels` names them.
 */
export const sortableTree = definePrimitive({
    name: 'SortableTree',
    controlled: ['rows', 'disabled', 'labels', 'fixed'],
    state: (options) => ({
        rows: options.rows ?? [], labels: options.labels ?? {}, fixed: options.fixed ?? [],
        disabled: Boolean(options.disabled), moving: null, focused: null,
    }),
    sync: (options) => ({
        rows: options.rows ?? [], labels: options.labels ?? {}, fixed: options.fixed ?? [], disabled: Boolean(options.disabled),
    }),
    api: (context) => {
        const change = createChange(context);
        const get = () => context.store.get();
        const tree = createTreeReorder(context, {
            key: 'rows',
            draft: 'moving',
            set: (value, details) => !get().disabled && change('rows', value, details),
            disabled: (key) => get().disabled || get().fixed.includes(key),
            label: (key) => get().labels[key],
        });
        const roving = createRovingFocus(context, { slot: 'row', key: 'focused' });
        const move = (key, before, depth) => !get().disabled && !get().fixed.includes(key) && tree.move(key, before, depth);
        // The row after an item's last child, which a move on the spot goes before.
        const after = (rows, at) => rows[subtreeEnd(rows, at)]?.key ?? null;

        return {
            tree,
            roving,
            /** Moves an item and its children before another, or to the end (`null`), at a level from 0. */
            move,
            /** One level in, under the item above it. */
            indent(key) {
                const { rows } = get();
                const at = rows.findIndex((row) => row.key === key);
                return at > 0 && move(key, after(rows, at), rows[at].depth + 1);
            },
            /** One level out. */
            outdent(key) {
                const { rows } = get();
                const at = rows.findIndex((row) => row.key === key);
                return at >= 0 && rows[at].depth > 0 && move(key, after(rows, at), rows[at].depth - 1);
            },
        };
    },
    slots: (slot) => ({
        root: slot({
            state: (state, { api }) => ({ order: api.tree.rows(state) }),
        }),
        row: slot({
            props: { value: 'string' },
            on: {
                keydown: (event, { el, api, key }) => api.tree.keydown(event, key) || api.roving.keydown(event, el),
                pointerdown: (event, { api, key }) => api.tree.pointerdown(event, key),
            },
            attrs: (state, part) => ({
                tabindex: part.api.roving.tabIndex(state, part),
                'data-moving': part.api.tree.moving(state, part.key) ? '' : undefined,
            }),
            bind: (el, part) => {
                const cleanups = [part.api.roving.bind(el, part), part.api.tree.bind(el, part.key)];
                return () => cleanups.forEach((cleanup) => cleanup());
            },
        }),
    }),
    agent: { actions: ['move', 'indent', 'outdent'] },
});
