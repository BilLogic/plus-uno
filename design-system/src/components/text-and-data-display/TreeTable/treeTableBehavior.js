import { definePrimitive, createChange, createRovingFocus, isRTL } from '@ui-sdk/core';

/** The arrow that steps into a branch and the one that steps out, which swap right to left. */
const branchKeys = (el) => (isRTL(el) ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft']);

/**
 * The behavior of the Tree table: one tab stop among the rows, the treegrid
 * keys, and which parents are open. React draws the rows and the page owns
 * `expanded`, so a person and an agent open a row the same way.
 *
 * `rows` is every row on screen, in order: `{ id, parentId, isParent, expanded, failed }`, the ids as strings.
 * `failed` marks an open row whose children did not load; opening it again calls `onRetry` with its id.
 */
export const treeTable = definePrimitive({
    name: 'TreeTable',
    controlled: ['expanded', 'rows', 'disabled'],
    state: (options) => ({ expanded: options.expanded ?? [], rows: options.rows ?? [], disabled: Boolean(options.disabled), focused: null }),
    sync: (options) => ({ expanded: options.expanded ?? [], rows: options.rows ?? [], disabled: Boolean(options.disabled) }),
    api: (context) => {
        // Nothing changes in a disabled group, whoever asks: a person's drag or key, or an agent.
        const commit = createChange(context);
        const change = (...args) => !context.store.get().disabled && commit(...args);
        const rowOf = (id) => context.store.get().rows.find((row) => row.id === id);

        const setOpen = (id, open, details) => {
            const row = rowOf(id);
            if (open && row?.failed) {
                context.options().onRetry?.(id);
                return true;
            }
            if (!row?.isParent || row.expanded === open) return false;
            const { expanded } = context.store.get();
            const next = open ? [...expanded, id] : expanded.filter((item) => item !== id);
            return change('expanded', next, details);
        };

        const toggle = (id, event) => setOpen(id, !rowOf(id)?.expanded, { reason: 'item-press', event });

        // Down, Up, Home and End run along the rows; Right and Left step into and out of a branch,
        // the other way round right to left.
        // It reads `rows`, not the rows in the page, which may still hold one that is closing.
        const move = (event, { from }) => {
            const { rows } = context.store.get();
            const at = rows.findIndex((row) => row.id === from.key);
            const row = rows[at];
            const [into, out] = branchKeys(event.target);
            switch (event.key) {
                case 'ArrowDown': return rows[at + 1]?.id ?? from.key;
                case 'ArrowUp': return rows[at - 1]?.id ?? from.key;
                case 'Home': return rows[0]?.id;
                case 'End': return rows[rows.length - 1]?.id;
                case into: return row?.expanded ? rows.find((item) => item.parentId === row.id)?.id : undefined;
                case out: return row && !row.expanded && row.parentId !== null ? row.parentId : undefined;
                default: return undefined;
            }
        };

        const roving = createRovingFocus(context, { slot: 'row', key: 'focused', move });

        return {
            roving,

            expand: (id) => setOpen(id, true, { reason: 'imperative' }),
            collapse: (id) => setOpen(id, false, { reason: 'imperative' }),
            toggle,

            rowKeydown(event, el, id) {
                if (event.target !== el || event.ctrlKey || event.metaKey || event.altKey) return;
                const row = rowOf(id);
                const [into, out] = branchKeys(el);
                if (event.key === into && row?.failed) {
                    event.preventDefault();
                    setOpen(id, true, { reason: 'item-press', event });
                    return;
                }
                const toggles = (event.key === into && row?.isParent && !row.expanded)
                    || (event.key === out && row?.expanded)
                    || (event.key === 'Enter' && row?.isParent);
                if (toggles) {
                    event.preventDefault();
                    toggle(id, event);
                    return;
                }
                roving.keydown(event, el);
            },
        };
    },
    slots: (slot) => ({
        root: slot({}),
        row: slot({
            props: { id: 'string' },
            attrs: (state, part) => ({ tabindex: part.api.roving.tabIndex(state, part) }),
            bind: (el, part) => part.api.roving.bind(el, part),
            on: { keydown: (event, { el, key, api }) => api.rowKeydown(event, el, key) },
        }),
    }),
    agent: { actions: ['expand', 'collapse'] },
});
