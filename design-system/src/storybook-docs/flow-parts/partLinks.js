/**
 * Builds a lookup map from Part display name to its Storybook docs id from one
 * or more Screen part arrays (entries shaped `{ name, docsId }`).
 *
 * @param {...Array<{ name: string, docsId?: string }>} partLists
 * @returns {Record<string, string>}
 */
export const partLinks = (...partLists) =>
    Object.fromEntries(
        partLists
            .flat()
            .filter((part) => part?.name && part?.docsId)
            .map((part) => [part.name, part.docsId]),
    );

export default partLinks;
