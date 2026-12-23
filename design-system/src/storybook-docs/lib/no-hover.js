/**
 * A screen that can't hover, for one story, inside that story's own document.
 *
 * The runner's browser has a mouse, and it could only pretend otherwise for the
 * whole page, which other story files share. So `cannotHover(element)` rewrites
 * the document's own `hover` conditions: `none` matches and `hover` does not,
 * with the rules left as written. It fails unless one of the rules it switched
 * on applies to `element`. Put the document back with the function it returns.
 */
import { expect } from 'storybook/test';
import { MATCHES, NEVER, appliedTo, conditionRules, setCondition, switchedOn } from './media-rules.js';

/**
 * @param {Element} element the element whose styles the story reads
 * @returns {Promise<() => void>} the restore, for a `finally`
 */
export async function cannotHover(element) {
    const rules = conditionRules(element.ownerDocument, /\(\s*hover\b/).map((rule) => [rule, rule.media.mediaText]);
    const on = rules.filter(([rule, original]) => switchedOn(original, setCondition(rule, original
        .replace(/\(\s*hover\s*:\s*none\s*\)/g, MATCHES)
        .replace(/\(\s*hover(?:\s*:\s*hover)?\s*\)/g, NEVER))));
    await expect(appliedTo(on.map(([rule]) => rule), element).length, 'a no-hover rule applies to the element').toBeGreaterThan(0);
    return () => rules.forEach(([rule, original]) => { rule.media.mediaText = original; });
}
