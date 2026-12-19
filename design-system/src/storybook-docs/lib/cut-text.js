/**
 * Text a layout cuts: for story checks run at a real width (`withTestViewport`).
 * Screen-reader-only text, a 1px box, is not drawn, so it never counts.
 */
export const isCut = (root) => [root, ...root.querySelectorAll('*')].some((el) => (
    el.clientWidth > 1 && getComputedStyle(el).overflowX !== 'visible' && el.scrollWidth > el.clientWidth
));

/**
 * The text of every body cell that is cut, in the named columns.
 * @param {HTMLTableElement} table
 * @param {number[]} columns Column positions, from 0.
 */
export const cutCells = (table, columns) => [...table.tBodies].flatMap((body) => [...body.rows])
    .flatMap((row) => columns.map((column) => row.cells[column]))
    .filter((cell) => cell && isCut(cell))
    .map((cell) => cell.textContent);
