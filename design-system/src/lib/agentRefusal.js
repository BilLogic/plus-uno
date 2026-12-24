/** The most names an agent is given at once. */
const MOST = 20;

/** Names in a row, as an agent reads them: "Home", "Sessions" and 3 more. */
export const listed = (names) => {
    if (!names.length) return 'none';
    const rest = names.length - MOST;
    return names.slice(0, MOST).map((name) => JSON.stringify(name)).join(', ') + (rest > 0 ? ` and ${rest} more` : '');
};

/** What was given, for "takes a number, not …". */
export const given = (value) => JSON.stringify(value) ?? 'nothing';

/**
 * What an agent hears when it names something that isn't there: what is there
 * instead, so it can try again. Throw it from a `useAgentLayer` action, where a
 * plain return says "ok".
 *
 * @param {string} what what it named, such as "level"
 * @param {unknown} asked the name it gave
 * @param {string[]} there the names it can give
 */
export const noSuch = (what, asked, there) => new Error(`There is no ${what} ${given(asked)}, so nothing changed. Choose from: ${listed(there)}.`);
