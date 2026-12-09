/**
 * The OS color scheme and contrast for one story, inside that story's own
 * document.
 *
 * The runner could only set `prefers-color-scheme` and `prefers-contrast` for
 * the whole browser page, and story files run side by side on that page, so a
 * story that set them changed what every file running beside it read. Each
 * story file renders in its own document, with its own stylesheets and
 * `window`, so both ways a story reaches an OS preference stay in it:
 *
 * - `colorPreferencesFor(element, preferences)` for CSS: rewrites the
 *   document's `prefers-color-scheme` and `prefers-contrast` conditions so
 *   each matches or not as the OS would answer, leaving the rules as written,
 *   and fails unless one of the rules it switched on applies to `element`.
 *   Call it again to change the preferences; put the document back with
 *   `restoreColorPreferences` in a `finally`.
 * - `stubColorSchemeQuery(doc, scheme)` for the scheme read in script
 *   (`resolveColorScheme`'s `matchMedia`): answers the dark query as the OS
 *   would, and returns its own `set` and `restore`.
 */
import { expect } from 'storybook/test';
import { COLOR_SCHEME_QUERY } from './color-modes.js';
import { MATCHES, NEVER, appliedTo, conditionRules, setCondition, stubQuery, switchedOn } from './media-rules.js';

const FEATURES = /\(\s*prefers-(color-scheme|contrast)\s*:\s*([a-z-]+)\s*\)/g;
const FEATURES_TEST = /prefers-(color-scheme|contrast)/;

const touched = new WeakMap();

/** The rewritten text of one condition, for the preferences given; `undefined` leaves a feature as the browser has it. */
const rewrite = (text, { colorScheme, contrast }) =>
    text.replace(FEATURES, (whole, feature, value) => {
        const set = feature === 'color-scheme' ? colorScheme : contrast;
        if (set === undefined) return whole;
        return set === value ? MATCHES : NEVER;
    });

/**
 * Applies the OS preferences to `element`'s document through its own
 * stylesheet rules. A preference left `undefined` stays as the browser has it.
 * Fails when no rule switched on applies to `element`: a story proving a
 * preference through a document with no rule for it proves nothing. Where the
 * story expects the OS to leave `element` on the base rules (light, standard
 * contrast), `expectRule: false` asserts the opposite: no switched-on rule
 * applies to it. Set the element's mode attributes before calling.
 *
 * @param {Element} element the element whose styles the story reads
 * @param {{ colorScheme?: 'light' | 'dark', contrast?: 'more' | 'no-preference', expectRule?: boolean }} preferences
 */
export async function colorPreferencesFor(element, { expectRule = true, ...preferences }) {
    const doc = element.ownerDocument;
    if (!touched.has(doc)) {
        touched.set(doc, conditionRules(doc, FEATURES_TEST).map((rule) => [rule, rule.media.mediaText]));
    }
    const on = [];
    for (const [rule, original] of touched.get(doc)) {
        if (switchedOn(original, setCondition(rule, rewrite(original, preferences)))) on.push(rule);
    }
    const applied = appliedTo(on, element);
    const name = element.tagName.toLowerCase();
    if (expectRule) await expect(applied.length, `a color-preference rule applies to ${name}`).toBeGreaterThan(0);
    else await expect(applied.length, `no color-preference rule applies to ${name}`).toBe(0);
}

/** Puts back every condition `colorPreferencesFor` rewrote in this document. */
export function restoreColorPreferences(doc) {
    for (const [rule, original] of touched.get(doc) ?? []) rule.media.mediaText = original;
    touched.delete(doc);
}

/**
 * Makes this document's `matchMedia` answer the dark-scheme query as an OS
 * set to `scheme` would; every other query still reaches the browser.
 *
 * @param {Document} doc the story's document
 * @param {'light' | 'dark'} scheme the OS scheme to start with
 * @returns {{ set: (scheme: 'light' | 'dark') => void, restore: () => void }}
 */
export function stubColorSchemeQuery(doc, scheme) {
    let current = scheme;
    const restore = stubQuery(doc.defaultView, COLOR_SCHEME_QUERY, () => current === 'dark');
    return {
        set: (next) => {
            current = next;
        },
        restore,
    };
}
