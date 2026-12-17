/**
 * Extracts the first paragraph of a docblock right before `export default`.
 * @param {string} src
 * @returns {string}
 */
export function purposeOf(src) {
    const block = src.match(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*export\s+default/)?.[1];
    if (!block) return '';
    const body = block.split('\n').map((line) => line.replace(/^\s*\*\s?/, '')).join('\n').trim();
    return body.split('\n\n')[0].replace(/\s+/g, ' ').trim();
}
