import { formatFileSize } from '@ui-sdk/react/file-input';

/**
 * What PLUS says about files it takes and files it turns away. One place, so
 * every field that takes a file says it the same way. ui-sdk's file input does
 * the checking (`accept`, `maxFiles`, `maxSize`, `minSize`, `validate`); this
 * only puts its reasons into words.
 */

const listOf = (items, joiner) => (items.length < 2
    ? items.join('')
    : `${items.slice(0, -1).join(', ')} ${joiner} ${items.at(-1)}`);

/** The types in `accept` as a person reads them: `.csv` stays, `image/*` is "image", `application/pdf` is "PDF". */
export function acceptedTypes(accept) {
    const tokens = typeof accept === 'string' ? accept.split(',') : accept ?? [];
    return tokens.map((token) => token.trim()).filter((token) => token && token !== '*' && token !== '*/*').map((token) => {
        if (token.startsWith('.')) return token;
        const [family, type] = token.split('/');
        return type === '*' || !type ? family : type.toUpperCase();
    });
}

/**
 * One sentence for the files a pick, drop or paste left out, and what to do.
 *
 * @param {{ file: File, reasons: string[] }[]} rejected what `onReject` receives
 * @param {{ accept?: string | string[], maxFiles?: number, maxSize?: number, minSize?: number, multiple?: boolean }} rules
 * @returns {string | null}
 */
export function describeRejection(rejected, { accept, maxFiles, maxSize, minSize, multiple } = {}) {
    if (!rejected?.length) return null;
    const [{ file, reasons: [reason] }] = rejected;
    const more = rejected.length - 1;
    const left = more ? `${file.name} and ${more} more weren't added.` : `${file.name} wasn't added.`;
    const fix = {
        'file-type': () => `Choose a ${listOf(acceptedTypes(accept), 'or')} file.`,
        'file-too-large': () => `Choose a file up to ${formatFileSize(maxSize)}.`,
        'file-too-small': () => `Choose a file of at least ${formatFileSize(minSize)}.`,
        'too-many-files': () => (multiple && maxFiles !== 1 ? `You can add up to ${maxFiles} files.` : 'Choose one file.'),
    }[reason];
    // Any other reason is the caller's own `validate` sentence.
    return `${left} ${fix ? fix() : reason}`;
}

/** What a screen reader hears after files are taken, turned away or removed. A form reset says nothing. */
export function announceFiles({ reason, added, removed, rejected }, rules) {
    if (reason === 'reset') return null;
    const named = (files, verb) => (files.length ? `${files.length === 1 ? files[0].name : `${files.length} files`} ${verb}.` : null);
    return [
        named(added, 'added'),
        added.length ? null : named(removed, 'removed'),
        describeRejection(rejected, rules),
    ].filter(Boolean).join(' ') || null;
}
