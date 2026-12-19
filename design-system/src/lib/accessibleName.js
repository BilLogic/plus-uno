/**
 * Words of a label, in order, split the way the label-in-name check splits them.
 * @param {string} value
 * @returns {string[]}
 */
const labelWords = (value) => value.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/**
 * Whether `needle` is a contiguous run of words inside `hay`.
 * @param {string[]} hay
 * @param {string[]} needle
 * @returns {boolean}
 */
const containsWords = (hay, needle) => (
    needle.length === 0 || hay.some((_, index) => needle.every((word, offset) => hay[index + offset] === word))
);

/**
 * Keeps a control's accessible name containing its visible text as a run of
 * words. A name that already contains that text is returned unchanged. When
 * it leaves the text out, the visible text leads and the extra context follows.
 * @param {string | undefined} name
 * @param {unknown} visible
 * @returns {string | undefined}
 */
export const nameContainingVisibleText = (name, visible) => {
    if (typeof name !== 'string' || typeof visible !== 'string') return name;
    if (containsWords(labelWords(name), labelWords(visible.trim()))) return name;
    return `${visible.trim()}, ${name}`;
};
