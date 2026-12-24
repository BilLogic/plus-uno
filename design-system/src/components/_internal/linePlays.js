/**
 * Play-function checks for things that share a line or an edge with text: a
 * control beside a label that wraps, a link under a paragraph. Each reads the
 * drawn glyphs, not the box around them, so a title block with a description
 * or a padded button is measured where a person sees it.
 */
import { expect } from 'storybook/test';

/** The first drawn line of an element's text. Right-to-left breaks a line into runs, so it reads every piece on it. */
const firstLine = (el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, (node) => (node.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP));
    const range = document.createRange();
    const pieces = [];
    while (walker.nextNode()) {
        range.selectNodeContents(walker.currentNode);
        pieces.push(...range.getClientRects());
    }
    const [first] = pieces;
    const line = pieces.filter((piece) => piece.top < first.bottom && piece.bottom > first.top);
    return {
        center: (first.top + first.bottom) / 2,
        left: Math.min(...line.map((piece) => piece.left)),
        right: Math.max(...line.map((piece) => piece.right)),
    };
};

const middle = (el) => {
    const box = el.getBoundingClientRect();
    return (box.top + box.bottom) / 2;
};

/** `control` is centered on the first line of `text`, whatever the text runs to. */
export const expectOnFirstLine = async (control, text, name) => {
    const off = middle(control) - firstLine(text).center;
    await expect(Math.abs(off), `${name}: ${off.toFixed(1)} below the first line`).toBeLessThanOrEqual(0.5);
};

/** The words of `link` start where the words of `text` do, to half a pixel. In right-to-left, both are read from the right. */
export const expectOnTextEdge = async (link, text, name) => {
    const side = getComputedStyle(text).direction === 'rtl' ? 'right' : 'left';
    const off = firstLine(link)[side] - firstLine(text)[side];
    await expect(Math.abs(off), `${name}: ${off.toFixed(1)} off the text's edge`).toBeLessThanOrEqual(0.5);
};
