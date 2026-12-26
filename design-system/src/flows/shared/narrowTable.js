import { useOwnWidth } from '@/components';

/**
 * Below this width of its own, a table leaves out the columns a row can do
 * without, so its action never sits off screen. It is what a 1280 screen
 * leaves beside the Sidebar, less a little.
 */
export const NARROW_TABLE_BELOW = 976;

/**
 * Below this width, a phone's, a pinned action leaves no room for two columns
 * beside it, so a table puts what belongs together in one cell (#4461).
 */
export const PHONE_TABLE_BELOW = 480;

/** Whether the box `ref` points at is as narrow as a phone. */
export const usePhoneTable = (ref) => useOwnWidth(ref) < PHONE_TABLE_BELOW;

/** Whether the box `ref` points at is too narrow for every column. */
export const useNarrowTable = (ref) => useOwnWidth(ref) < NARROW_TABLE_BELOW;

/**
 * A DynamicTable's `head` and `rows` without the columns named in `hidden`.
 * A row that spans the table (one cell with `colSpan`) spans what is left.
 */
export const fitColumns = (head, rows, hidden = []) => {
    if (!hidden.length) return { head, rows };
    const shows = head.cells.map((cell) => !hidden.includes(cell.key));
    const cells = head.cells.filter((cell, index) => shows[index]);
    return {
        head: { ...head, cells },
        rows: rows.map((row) => ({
            ...row,
            cells: row.cells.length === 1 && row.cells[0].colSpan
                ? [{ ...row.cells[0], colSpan: cells.length }]
                : row.cells.filter((cell, index) => shows[index]),
        })),
    };
};

/** "Ms. Whitaker, period 8" without its class period: "Ms. Whitaker". */
export const teacherOf = (period) => String(period).split(',')[0];
