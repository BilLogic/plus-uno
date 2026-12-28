import { definePrimitive, createChange, createSelection, createRovingFocus, createResize, live, isRTL } from '@ui-sdk/core';

/** The limits for a column's width, in px. */
export const MIN_COLUMN_WIDTH = 64;
export const MAX_COLUMN_WIDTH = 960;
export const COLUMN_STEP = 8;
export const COLUMN_LARGE_STEP = 40;

const ORDERS = ['ascending', 'descending', 'none'];
const clamp = (px) => Math.min(MAX_COLUMN_WIDTH, Math.max(MIN_COLUMN_WIDTH, Math.round(px)));

/** Every column but the last takes part in resizing; the last takes the room that is left. */
const sizedColumns = (columns = []) => columns.slice(0, -1);

/** The side of a column its resize handle sits on: the inline end, which is the left edge right to left. */
const endEdge = (el) => (isRTL(el) ? 'w' : 'e');

const widthsOf = (boxes) => Object.fromEntries(
    Object.entries(boxes).map(([key, box]) => [key, Math.round(box.width)])
);

/** The least width a column can take: what was read from the page, never under the shared minimum. */
const floorOf = (state, key) => {
    const floor = state.floors?.[key];
    return Number.isFinite(floor) ? Math.min(MAX_COLUMN_WIDTH, Math.max(MIN_COLUMN_WIDTH, Math.ceil(floor))) : MIN_COLUMN_WIDTH;
};

/**
 * The least width that shows a head cell's type icon, label and sort icon on
 * one line. Its content box is set to `max-content` for the read, then restored.
 * Without layout (jsdom) it reads 0 and the shared minimum stands.
 */
const readFloor = (th) => {
    const box = th.querySelector('.plus-table-head-cell-inner, .plus-table-head-cell-button');
    if (!box) return MIN_COLUMN_WIDTH;
    const previous = box.style.width;
    box.style.width = 'max-content';
    const content = box.getBoundingClientRect().width;
    box.style.width = previous;
    const style = window.getComputedStyle(th);
    const padding = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
    const floor = content + padding;
    return Number.isFinite(floor) && floor > 0 ? Math.max(MIN_COLUMN_WIDTH, Math.ceil(floor)) : MIN_COLUMN_WIDTH;
};

/** The options as state, for the first render and every sync. */
const fromOptions = (options) => ({
    selected: options.selected ?? [],
    sort: options.sort ?? { key: null, order: 'none' },
    page: options.page ?? 1,
    pages: options.pages ?? 1,
    columnWidths: options.columnWidths ?? {},
    rowKeys: options.rowKeys ?? [],
    sortableKeys: options.sortableKeys ?? [],
    bodyState: options.bodyState ?? 'default',
    selectable: Boolean(options.selectable),
    disabled: Boolean(options.disabled),
});

/**
 * The behavior of the Dynamic table: selection, one tab stop among the row
 * checkboxes, sort, page and column widths. React draws the table and the page
 * owns the state, so a person and an agent change it the same way.
 */
export const dynamicTable = definePrimitive({
    name: 'DynamicTable',
    controlled: [
        'selected', 'sort', 'page', 'columnWidths',
        'pages', 'rowKeys', 'sortableKeys', 'bodyState', 'selectable', 'disabled',
    ],
    live: ['draft'],
    state: (options) => ({ ...fromOptions(options), focused: null, draft: null, measured: null, floors: {}, widest: {} }),
    sync: fromOptions,
    api: (context) => {
        // Nothing changes in a disabled group, whoever asks: a person's drag or key, or an agent.
        const commit = createChange(context);
        const change = (...args) => !context.store.get().disabled && commit(...args);
        const columns = () => context.options().columns ?? [];
        let tableEl = null;

        const selection = createSelection(context, {
            key: 'selected',
            set: (next, details) => change('selected', next, details),
            order: () => context.options().rowKeys ?? [],
            multiple: () => true,
        });

        const roving = createRovingFocus(context, { slot: 'row', key: 'focused' });

        // The widths the columns show: the page's, else what was measured.
        const baseWidths = (state) => {
            const widths = {};
            sizedColumns(columns()).forEach(({ key }) => {
                const width = state.columnWidths?.[key] ?? state.measured?.[key];
                if (width !== undefined) widths[key] = width;
            });
            return widths;
        };

        /** The most a column can take: the shared maximum, or the widest it has been read at, so a wider one is not pulled in and can be widened back. */
        const ceilingOf = (state, key) => Math.max(MAX_COLUMN_WIDTH, state.widest?.[key] ?? 0, baseWidths(state)[key] ?? 0);

        const resize = createResize(context, {
            boxes: (state) => Object.fromEntries(
                Object.entries(baseWidths(state)).map(([key, width]) => [key, { x: 0, y: 0, width, height: 1 }])
            ),
            draft: 'draft',
            set: (boxes, details) => change('columnWidths', widthsOf(boxes), details),
            min: (key) => ({ width: floorOf(context.store.get(), key), height: 1 }),
            max: (key) => ({ width: ceilingOf(context.store.get(), key), height: Number.MAX_SAFE_INTEGER }),
            step: () => COLUMN_STEP,
            largeStep: () => COLUMN_LARGE_STEP,
            label: (key) => columns().find((column) => column.key === key)?.label,
            message: ({ key, label, box }) => `${label ?? key} column, ${Math.round(box.width)} wide.`,
        });

        // Reads each column's width from the page, so the other columns hold still while one resizes.
        const measure = () => {
            if (!tableEl) return;
            const cells = Array.from(tableEl.querySelectorAll('thead th[data-column-key]'));
            const measured = {};
            const floors = {};
            sizedColumns(columns()).forEach(({ key }) => {
                const cell = cells.find((th) => th.dataset.columnKey === key);
                const width = cell ? Math.round(cell.getBoundingClientRect().width) : 0;
                if (width > 0) measured[key] = width;
                floors[key] = cell ? readFloor(cell) : MIN_COLUMN_WIDTH;
            });
            const widest = { ...context.store.get().widest };
            Object.entries(measured).forEach(([key, width]) => { widest[key] = Math.max(widest[key] ?? 0, width); });
            context.store.set({ measured, floors, widest });
        };

        const toggleAll = ({ event } = {}) => selection.toggleAll({ reason: 'item-press', event });

        return {
            selection,
            roving,
            resize,

            /** The width a column shows now, a drag included; undefined until it is known. */
            widthOf: (state, key) => (key in baseWidths(state) ? Math.round(resize.box(state, key).width) : undefined),
            setTable: (el) => { tableEl = el; },
            measure,
            /** The least width a column can be dragged to: its label and icons on one line. */
            floorOf: (state, key) => floorOf(state, key),
            ceilingOf: (state, key) => ceilingOf(state, key),

            toggleRow(key, { event } = {}) {
                // A Shift press runs the range from the row last toggled or moved to.
                if (event?.shiftKey) selection.extend(key, { reason: 'item-press', event });
                else selection.toggle(key, { reason: 'item-press', event });
            },
            toggleAll,
            /** Adds these keys to the selection, those of rows on other pages too. */
            addRows: (keys, { event } = {}) => change('selected', [...new Set([...context.store.get().selected, ...keys])], { reason: 'item-press', event }),
            /** Takes these keys out of the selection and keeps the rest. */
            removeRows: (keys, { event } = {}) => {
                const gone = new Set(keys);
                return change('selected', context.store.get().selected.filter((key) => !gone.has(key)), { reason: 'item-press', event });
            },
            /** Clears every key, those of rows on other pages too. */
            clearAll: ({ event } = {}) => change('selected', [], { reason: 'item-press', event }),

            rowKeydown(event, el) {
                if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'a') {
                    event.preventDefault();
                    // It only ever selects: a second press keeps the rows selected.
                    const { rowKeys, selected } = context.store.get();
                    if (!rowKeys.every((rowKey) => selected.includes(rowKey))) toggleAll({ event });
                    return;
                }
                const moved = roving.keydown(event, el);
                if (!moved) return;
                if (moved.shift) selection.extend(moved.key, { from: moved.from, reason: 'item-press', event });
                else selection.setAnchor(moved.key);
            },

            resizeDown(event, key, el) {
                if (context.store.get().disabled) return;
                measure();
                resize.pointerdown(event, key, endEdge(el), el);
            },
            resizeKey(event, key, el) {
                if (context.store.get().disabled) return;
                resize.keydown(event, key, endEdge(el));
            },

            setSelected(keys) {
                const state = context.store.get();
                if (!state.selectable || !Array.isArray(keys)) return false;
                const allowed = new Set([...state.rowKeys, ...state.selected]);
                const next = keys.map(String).filter((key) => allowed.has(key));
                return change('selected', next, { reason: 'imperative' });
            },
            setSort(key, order, reason = 'imperative') {
                if (!context.store.get().sortableKeys.includes(key) || !ORDERS.includes(order)) return false;
                return change('sort', { key, order }, { reason });
            },
            setPage(page, reason = 'imperative') {
                if (!Number.isInteger(page) || page < 1 || page > context.store.get().pages) return false;
                return change('page', page, { reason });
            },
            setColumnWidth(key, px) {
                const column = sizedColumns(columns()).find((item) => item.key === key);
                if (!column?.resizable || !Number.isFinite(px)) return false;
                measure();
                const widths = { ...baseWidths(context.store.get()), [key]: Math.max(clamp(px), floorOf(context.store.get(), key)) };
                return change('columnWidths', widths, { reason: 'imperative' });
            },
        };
    },
    slots: (slot) => ({
        root: slot({
            bind: (el, part) => {
                part.api.setTable(el);
                return () => part.api.setTable(null);
            },
            // What the root's render function reads: the widths follow a drag.
            state: (state) => ({ draft: state.draft, measured: state.measured, columnWidths: state.columnWidths }),
        }),
        label: slot({}),
        row: slot({
            attrs: (state, part) => ({ tabindex: part.api.roving.tabIndex(state, part) }),
            bind: (el, part) => part.api.roving.bind(el, part),
            on: { keydown: (event, { el, api }) => api.rowKeydown(event, el) },
        }),
        resize: slot({
            props: { id: 'string' },
            attrs: (state, part) => ({
                ...part.api.resize.handleAttrs('e'),
                'aria-valuenow': part.api.widthOf(state, part.key),
                'aria-valuemin': part.api.floorOf(state, part.key),
                'aria-valuemax': part.api.ceilingOf(state, part.key),
            }),
            live: live((state, part) => ({
                'aria-valuenow': part.api.widthOf(state, part.key),
                'aria-valuemin': part.api.floorOf(state, part.key),
                'aria-valuemax': part.api.ceilingOf(state, part.key),
                'data-dragging': part.api.resize.dragging(state, part.key) ? '' : undefined,
            })),
            on: {
                // The widths may have changed since the table was drawn.
                focus: (event, { api }) => api.measure(),
                pointerdown: (event, { el, api, key }) => api.resizeDown(event, key, el),
                keydown: (event, { el, api, key }) => api.resizeKey(event, key, el),
            },
        }),
    }),
    agent: { actions: ['setSelected', 'setSort', 'setPage', 'setColumnWidth'] },
});
