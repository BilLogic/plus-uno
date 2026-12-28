import {
    byCell, byCellRange, cellsToText, createCellRange, createChange, createGridFocus, definePrimitive, selects, textToCells,
} from '@ui-sdk/core';

/**
 * The behavior of the Cell grid: one tab stop, spreadsheet keys, a range of
 * cells to copy, clear or paste over. React owns the text being typed; every
 * change to the values goes through here, so a person and an agent write alike.
 *
 * `value` is the cells as rows of strings, every row `cols` long.
 */
export const cellGrid = definePrimitive({
    name: 'CellGrid',
    controlled: ['value', 'disabled', 'readOnly'],
    state: (options) => ({
        value: options.value ?? [], disabled: Boolean(options.disabled), readOnly: Boolean(options.readOnly), cell: null, range: null,
    }),
    sync: (options) => ({ value: options.value ?? [], disabled: Boolean(options.disabled), readOnly: Boolean(options.readOnly) }),
    api: (context) => {
        const change = createChange(context);
        const get = () => context.store.get();
        const rows = () => get().value.length;
        const cols = () => get().value[0]?.length ?? 0;
        const grid = createGridFocus(context, { key: 'cell', rows, cols });
        const range = createCellRange(context, { key: 'range', grid, rows, cols });
        const locked = () => get().disabled || get().readOnly;

        // Writes a block of text from its top left cell, dropping what falls outside the grid.
        const put = (top, left, block, details) => {
            if (locked()) return false;
            let changed = false;
            const next = get().value.map((row, r) => row.map((text, c) => {
                const given = block[r - top]?.[c - left];
                if (given === undefined || given === text) return text;
                changed = true;
                return given;
            }));
            return changed && change('value', next, details);
        };

        const bounds = () => range.bounds(get());
        const fill = ({ top, left, bottom, right }, text) => Array.from(
            { length: bottom - top + 1 },
            () => Array.from({ length: right - left + 1 }, () => text),
        );

        return {
            grid,
            range,
            /** The selected cells as tab-separated text, as spreadsheets copy it. */
            copy: () => {
                const area = bounds();
                if (!area) return '';
                const { value } = get();
                return cellsToText(value.slice(area.top, area.bottom + 1).map((row) => row.slice(area.left, area.right + 1)));
            },
            /** Pastes tab-separated text from the selection's top left; one value fills the whole selection. */
            paste: (text, details = { reason: 'paste' }) => {
                const area = bounds();
                if (!area) return false;
                const block = textToCells(text);
                const one = block.length === 1 && block[0].length === 1;
                return put(area.top, area.left, one ? fill(area, block[0][0]) : block, details);
            },
            clear: (details = { reason: 'clear' }) => {
                const area = bounds();
                return Boolean(area) && put(area.top, area.left, fill(area, ''), details);
            },
            /** Puts back earlier values, as an undo. */
            restore: (value) => !locked() && change('value', value, { reason: 'undo' }),
            // For an agent: by position, from 0, without moving a person's selection.
            write: (row, col, text) => put(row, col, [[String(text)]], { reason: 'imperative' }),
            pasteAt: (row, col, text) => put(row, col, textToCells(String(text)), { reason: 'imperative' }),
        };
    },
    slots: (slot) => ({
        root: slot({}),
        cell: slot({
            props: { id: 'string', row: 'number', col: 'number' },
            focus: 'roving',
            selects: selects({ active: byCell, range: byCellRange }),
            attrs: (state, { props, api }) => ({
                tabindex: state.disabled ? undefined : api.grid.tabIndex(state, props),
                ...api.range.cellAttrs(state, props),
            }),
            bind: (el, { api, props }) => api.range.bind(el, props),
        }),
    }),
    agent: { actions: ['write', 'pasteAt'] },
});
