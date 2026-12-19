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

/**
 * Words in the table's headers that break across two lines. A header may wrap
 * between words, never inside one.
 * @param {HTMLTableElement} table
 */
export const brokenHeaderWords = (table) => [...table.tHead.querySelectorAll('th')].flatMap((th) => {
    const walker = document.createTreeWalker(th, NodeFilter.SHOW_TEXT);
    const broken = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        // Screen-reader-only text sits in a 1px box and is not drawn.
        if (node.parentElement.getBoundingClientRect().width <= 1) continue;
        for (const { 0: word, index } of node.textContent.matchAll(/\S+/g)) {
            const range = document.createRange();
            range.setStart(node, index);
            range.setEnd(node, index + word.length);
            if (range.getClientRects().length > 1) broken.push(word);
        }
    }
    return broken;
});
