/**
 * Derives the list of flows touching a screen from one or more flow record
 * objects (e.g. namespace imports of `*Flows.js` modules).
 *
 * @param {string} screenName
 * @param {...object} flowRecordModules
 * @returns {Array<{ name: string, docsId: string }>}
 */
export const flowsForScreen = (screenName, ...flowRecordModules) =>
    flowRecordModules
        .flatMap((mod) => Object.values(mod || {}))
        .filter((f) => f && typeof f === 'object' && Array.isArray(f.steps) && f.steps.some((st) => st.screen === screenName))
        .map((f) => ({
            name: f.name,
            docsId: f.docsId,
        }));

export default flowsForScreen;
