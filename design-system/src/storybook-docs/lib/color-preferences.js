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
import { MATCHES, NEVER, mediaRules, styleRules } from './reduced-motion.js';

const FEATURES = /\(\s*prefers-(color-scheme|contrast)\s*:\s*([a-z-]+)\s*\)/g;

const touched = new WeakMap();

/** The rewritten text of one condition, for the preferences given; `undefined` leaves a feature as the browser has it. */
const rewrite = (text, { colorScheme, contrast }) =>
    text.replace(FEATURES, (whole, feature, value) => {
        const set = feature === 'color-scheme' ? colorScheme : contrast;
        if (set === undefined) return whole;
        return set === value ? MATCHES : NEVER;
    });

/** Whether a rule's selectors, taken whole, name a class, id or attribute and match the element. */
const writtenFor = (element, selectorText) => {
    if (!/[.#[]/.test(selectorText)) return false;
    try {
        return element.matches(selectorText);
    } catch {
        return false;
    }
};

/**
 * Applies the OS preferences to `element`'s document through its own
 * stylesheet rules. A preference left `undefined` stays as the browser has it.
 * Fails, unless `requireRule` is false, when no rule switched on applies to
 * `element`: a story proving a preference through a document with no rule for
 * it proves nothing. Set the element's mode attributes before calling.
 *
 * @param {Element} element the element whose styles the story reads
 * @param {{ colorScheme?: 'light' | 'dark', contrast?: 'more' | 'no-preference', requireRule?: boolean }} preferences
 */
export async function colorPreferencesFor(element, { requireRule = true, ...preferences }) {
    const doc = element.ownerDocument;
    if (!touched.has(doc)) {
        const rules = [];
        for (const sheet of doc.styleSheets) {
            let cssRules;
            try {
                cssRules = sheet.cssRules;
            } catch {
                continue;
            }
            for (const rule of mediaRules(cssRules, [])) {
                FEATURES.lastIndex = 0;
                if (FEATURES.test(rule.media.mediaText)) rules.push([rule, rule.media.mediaText]);
            }
        }
        touched.set(doc, rules);
    }
    const on = [];
    for (const [rule, original] of touched.get(doc)) {
        const next = rewrite(original, preferences);
        rule.media.mediaText = next;
        if (next !== original && !next.includes(NEVER)) on.push(rule);
    }
    if (!requireRule) return;
    const applied = on.flatMap((rule) => styleRules(rule.cssRules, [])).filter((rule) => writtenFor(element, rule.selectorText));
    await expect(applied.length, `a color-preference rule applies to ${element.tagName.toLowerCase()}`).toBeGreaterThan(0);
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
    const win = doc.defaultView;
    const original = win.matchMedia;
    let current = scheme;
    win.matchMedia = (query) => {
        if (query !== COLOR_SCHEME_QUERY) return original.call(win, query);
        return {
            matches: current === 'dark',
            media: query,
            onchange: null,
            addEventListener() {},
            removeEventListener() {},
            addListener() {},
            removeListener() {},
            dispatchEvent: () => false,
        };
    };
    return {
        set: (next) => {
            current = next;
        },
        restore: () => {
            win.matchMedia = original;
        },
    };
}
