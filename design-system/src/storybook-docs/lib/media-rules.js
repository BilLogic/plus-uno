/**
 * What the story-document helpers share: walking a document's media rules,
 * rewriting their conditions, deciding whether a rule is written for an
 * element, and stubbing one `matchMedia` query.
 * `reduced-motion.js` and `color-preferences.js` build on it.
 */

// Always true and always false for any rendered story frame. The bound stays
// below six digits: the browser writes a larger one back in exponent form
// (`1e+06px`), which the read-back check would not recognize.
// docs-literal: media-query bounds, not a size in the layout; no token is a bound.
export const MATCHES = '(min-width: 0px)';
// docs-literal: media-query bounds, not a size in the layout; no token is a bound.
export const NEVER = '(min-width: 99999px)';

// By constructor name: each story document has its own CSSOM constructors.
const isMedia = (rule) => rule.constructor.name === 'CSSMediaRule';
const isStyle = (rule) => rule.constructor.name === 'CSSStyleRule';

export function mediaRules(rules, out) {
    for (const rule of rules) {
        if (isMedia(rule)) out.push(rule);
        if (rule.cssRules) mediaRules(rule.cssRules, out);
    }
    return out;
}

export function styleRules(rules, out) {
    for (const rule of rules) {
        if (isStyle(rule)) out.push(rule);
        if (rule.cssRules) styleRules(rule.cssRules, out);
    }
    return out;
}

/** Every media rule in the document's readable stylesheets, whose condition matches `pattern`. */
export function conditionRules(doc, pattern) {
    const found = [];
    for (const sheet of doc.styleSheets) {
        let rules;
        try {
            rules = sheet.cssRules;
        } catch {
            // A cross-origin stylesheet is not readable.
            continue;
        }
        for (const rule of mediaRules(rules, [])) {
            if (pattern.test(rule.media.mediaText)) found.push(rule);
        }
    }
    return found;
}

/** Splits on commas outside brackets, parentheses and quotes. */
function topLevel(text) {
    const parts = [];
    let depth = 0;
    let quote = null;
    let start = 0;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (quote) {
            if (c === '\\') i++;
            else if (c === quote) quote = null;
        } else if (c === '"' || c === "'") quote = c;
        else if (c === '(' || c === '[') depth++;
        else if (c === ')' || c === ']') depth--;
        else if (c === ',' && depth === 0) {
            parts.push(text.slice(start, i));
            start = i + 1;
        }
    }
    parts.push(text.slice(start));
    return parts.map((part) => part.trim()).filter(Boolean);
}

/**
 * Whether a rule is written for this element: one branch of its selector list
 * matches the element and carries a class, id or attribute of its own. The
 * global `*` reset matches every element, so it must not make any element look
 * covered, nor lend its match to a branch beside it.
 */
export function writtenFor(selectorText, element) {
    return topLevel(selectorText).some((branch) => {
        if (!/[.#[]/.test(branch)) return false;
        try {
            return element.matches(branch);
        } catch {
            // A selector `matches` cannot take, such as one with a pseudo-element.
            return false;
        }
    });
}

/**
 * Sets a rule's condition and returns what the browser kept: the text read
 * back, which may differ from what was written.
 */
export function setCondition(rule, text) {
    rule.media.mediaText = text;
    return rule.media.mediaText;
}

/** Whether a condition, read back after rewriting, can match: it changed and some query in its list is not `NEVER`. */
export function switchedOn(original, readBack) {
    return readBack !== original && topLevel(readBack).some((query) => !query.includes(NEVER));
}

/** The style rules inside `rules` that are written for `element`. */
export const appliedTo = (rules, element) =>
    rules.flatMap((rule) => styleRules(rule.cssRules, [])).filter((rule) => writtenFor(rule.selectorText, element));

/**
 * Makes `win.matchMedia` answer `query` (that exact string) with `matches`
 * (a boolean, or a function read on each call); every other query reaches the
 * browser. Returns the restore: it puts back the window's own `matchMedia`, or
 * removes the override if the window had none of its own.
 */
export function stubQuery(win, query, matches) {
    const hadOwn = Object.hasOwn(win, 'matchMedia');
    const original = win.matchMedia;
    win.matchMedia = (asked) => {
        if (asked !== query) return original.call(win, asked);
        return {
            matches: typeof matches === 'function' ? matches() : matches,
            media: asked,
            onchange: null,
            addEventListener() {},
            removeEventListener() {},
            addListener() {},
            removeListener() {},
            dispatchEvent: () => false,
        };
    };
    return () => {
        if (hadOwn) win.matchMedia = original;
        else delete win.matchMedia;
    };
}
