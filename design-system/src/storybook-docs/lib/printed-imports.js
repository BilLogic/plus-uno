/**
 * The names a printed example imports from the `@/components` barrel, across
 * every import statement that names it (one line or wrapped over several).
 * @param {string} code A printed example.
 * @returns {string[]}
 */
export function importedFromComponents(code) {
    const names = [];
    for (const match of code.matchAll(/import\s*\{([^}]*)\}\s*from\s*'@\/components';/g)) {
        names.push(...match[1].split(',').map((name) => name.trim()).filter(Boolean));
    }
    return names;
}
