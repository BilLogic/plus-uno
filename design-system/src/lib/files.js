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

const TYPE_NAMES = {
    'text/plain': 'text',
    'text/csv': 'CSV',
    'application/zip': 'ZIP',
    'application/msword': 'Word',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word',
    'application/vnd.ms-excel': 'Excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'Excel',
    'application/vnd.ms-powerpoint': 'PowerPoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PowerPoint',
    'audio/mpeg': 'MP3',
};

/** The types in `accept` as a person reads them: `.csv` stays, `image/*` is "image", `application/pdf` is "PDF". */
export function acceptedTypes(accept) {
    const tokens = typeof accept === 'string' ? accept.split(',') : accept ?? [];
    const names = tokens.map((token) => token.trim()).filter((token) => token && token !== '*' && token !== '*/*').map((token) => {
        if (token.startsWith('.')) return token;
        const [family, type] = token.toLowerCase().split('/');
        if (type === '*' || !type) return family;
        return TYPE_NAMES[`${family}/${type}`] ?? (/^[a-z0-9]{2,5}$/.test(type) ? type.toUpperCase() : token);
    });
    return [...new Set(names)];
}

const oneOf = (types) => `${/^(audio|image|excel|mp3)/i.test(types) ? 'an' : 'a'} ${types} file`;

/**
 * Why files held over a field would be left out. A browser gives their number and
 * types before the drop, never their names.
 *
 * @param {number} held how many files are over the field
 * @param {{ accept?: string | string[], maxFiles?: number, multiple?: boolean }} rules
 */
export function describeHeld(held, { accept, maxFiles, multiple } = {}) {
    const limit = multiple ? maxFiles ?? Infinity : 1;
    if (held > limit) return limit === 1 ? 'You can only add one file here.' : `You can only add up to ${limit} files here.`;
    return `You can only add ${oneOf(listOf(acceptedTypes(accept), 'or'))} here.`;
}

/** Files the system leaves in a folder. A dropped folder skips them in ui-sdk; a picked one doesn't. */
export const isSystemFile = (file) => ['.DS_Store', 'Thumbs.db', 'desktop.ini'].includes(file.name);

/**
 * What a pick, drop or paste left out, and what to do: one sentence pair for
 * each reason, naming up to three files.
 *
 * @param {{ file: File, reasons: string[] }[]} rejected what `onReject` receives
 * @param {{ accept?: string | string[], maxFiles?: number, maxSize?: number, minSize?: number, multiple?: boolean }} rules
 * @returns {string | null}
 */
export function describeRejection(rejected, { accept, maxFiles, maxSize, minSize, multiple } = {}) {
    if (!rejected?.length) return null;
    const fixes = {
        'file-type': () => `Choose ${oneOf(listOf(acceptedTypes(accept), 'or'))}.`,
        'file-too-large': () => `Choose a file up to ${formatFileSize(maxSize)}.`,
        'file-too-small': () => `Choose a file of at least ${formatFileSize(minSize)}.`,
        'too-many-files': () => (multiple && maxFiles !== 1 ? `You can add up to ${maxFiles} files.` : 'Choose one file.'),
    };
    const byReason = new Map();
    for (const { file, reasons: [reason] } of rejected) {
        byReason.set(reason, [...(byReason.get(reason) ?? []), file.name]);
    }
    return [...byReason].map(([reason, names]) => {
        const shown = names.length > 3 ? [...names.slice(0, 2), `${names.length - 2} more`] : names;
        // Any other reason is the caller's own `validate` sentence.
        return `${listOf(shown, 'and')} ${names.length > 1 ? "weren't" : "wasn't"} added. ${fixes[reason]?.() ?? reason}`;
    }).join(' ');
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
