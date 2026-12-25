/**
 * What a Combobox or Select says about its list, for ui-sdk's `announcement`: ui-sdk's own words, but for
 * the two things only the field knows. A failed load leaves no rows, which is not "No results"; and a page
 * may turn a removal down, so the field says how that went (`useAnswer`).
 *
 * @param {{ type: 'results' | 'removed', count?: number, loading?: boolean }} change
 * @param {boolean} [failed] the last load failed, which the field has said
 * @returns {string | null}
 */
export default function listWords(change, failed = false) {
    if (change.type === 'removed' || failed) return null;
    if (change.loading) return 'Loading';
    if (!change.count) return 'No results';
    return change.count === 1 ? '1 result' : `${change.count} results`;
}
