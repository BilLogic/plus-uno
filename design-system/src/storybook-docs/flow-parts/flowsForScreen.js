/**
 * Derives the list of flows touching a screen from one or more flow data record modules.
 * @param {string} screenName
 * @param {Record<string, unknown> | Array<Record<string, unknown>>} recordFiles
 * @returns {Array<{ name: string, docsId: string }>}
 */
export function flowsForScreen(screenName, recordFiles = []) {
    const files = Array.isArray(recordFiles) ? recordFiles : [recordFiles];
    return files
        .flatMap((file) => Object.values(file))
        .filter((f) => f && typeof f === 'object' && Array.isArray(f.steps) && f.steps.some((st) => st.screen === screenName))
        .map((f) => ({
            name: f.name,
            docsId: f.docsId,
        }));
}
