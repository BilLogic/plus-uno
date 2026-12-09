/**
 * Reduced motion for one story, through the stylesheet's own rules.
 *
 * The runner can only set `prefers-reduced-motion` for the whole browser page,
 * and story files run side by side on that page, so setting it there changes
 * the motion of every file running beside the story. Each story file renders
 * in its own document, with its own copy of the stylesheets. So a story that
 * proves CSS motion under reduced motion rewrites the `prefers-reduced-motion`
 * conditions in its own document instead: `reduce` always matches and
 * `no-preference` never does, while the rules themselves stay exactly as
 * written. ProgressRing's "Reduced Motion" story reads those same rules.
 *
 * It reaches CSS only. A component that reads the preference in script
 * (`useMotionReduced`) takes the `withReducedMotion` decorator as well
 * (`overlay-motion-plays.js`).
 *
 * Call `restoreMotionRules` from the story's `beforeEach` cleanup, so the next
 * story in the file starts with the rules as written even when a play fails.
 */

const REDUCE = /\(\s*prefers-reduced-motion(?:\s*:\s*reduce)?\s*\)/g;
const NO_PREFERENCE = /\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)/g;
// Always true and always false for any rendered story frame.
// docs-literal: media-query bounds, not a size in the layout; no token is a bound.
const MATCHES = '(min-width: 0px)';
// docs-literal: media-query bounds, not a size in the layout; no token is a bound.
const NEVER = '(min-width: 1000000px)';

const swapped = new WeakMap();

function mediaRules(rules, out) {
    for (const rule of rules) {
        // By name: each story document has its own CSSMediaRule constructor.
        if (rule.constructor.name === 'CSSMediaRule') out.push(rule);
        if (rule.cssRules) mediaRules(rule.cssRules, out);
    }
    return out;
}

/**
 * Makes this document's reduced-motion rules apply, and its no-preference rules
 * stop applying. Returns how many media rules it rewrote, so a play can assert
 * the swap found the rules it means to prove.
 *
 * @param {Document} doc the story's document (`canvasElement.ownerDocument`)
 * @returns {number}
 */
export function reduceMotionRules(doc) {
    if (swapped.has(doc)) return swapped.get(doc).length;
    const changed = [];
    for (const sheet of doc.styleSheets) {
        let rules;
        try {
            rules = sheet.cssRules;
        } catch {
            continue;
        }
        for (const rule of mediaRules(rules, [])) {
            const text = rule.media.mediaText;
            const next = text.replace(REDUCE, MATCHES).replace(NO_PREFERENCE, NEVER);
            if (next === text) continue;
            changed.push([rule, text]);
            rule.media.mediaText = next;
        }
    }
    swapped.set(doc, changed);
    return changed.length;
}

/** Puts back every condition `reduceMotionRules` rewrote in this document. */
export function restoreMotionRules(doc) {
    for (const [rule, text] of swapped.get(doc) ?? []) rule.media.mediaText = text;
    swapped.delete(doc);
}
