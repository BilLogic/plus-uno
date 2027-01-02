/**
 * The accessibility half of `check:docs-example-fit`, kept apart from the browser.
 *
 * The story suite runs axe on every story, and a docs page is not a story: its
 * prose, its tables and its controls were never scanned. Only serious and critical
 * findings count. A docs page shows many live examples at once, so the moderate
 * landmark and heading rules fire on the gallery itself, not on a component.
 */
import { createRequire } from 'node:module';

const COUNTED = new Set(['serious', 'critical']);

/** Storybook's own JSON editor in a props table draws list items with no list. Not ours to fix. */
export const THIRD_PARTY = '.rejt-tree';

/** A Don't card shows the mistake on purpose: the icon button with no name, the link nobody can press. */
const SHOWN_WRONG = '.sb-ds-dodont-card[data-verdict="dont"]';

/** Kept on purpose, each with its reason. */
const ACCEPTED = [
  { page: 'foundations-visual-color--docs', rule: 'color-contrast', reason: 'the page shows the disabled and faint text colors as they are; its stories turn the rule off too' },
];

/** The axe script the story suite's accessibility addon runs. */
export const axePath = () => {
  const require = createRequire(import.meta.url);
  return createRequire(require.resolve('@storybook/addon-a11y/package.json')).resolve('axe-core/axe.min.js');
};

/**
 * Runs in the page, after the axe script is added. A line still fading in reads as
 * faint text, so every animation that ends is jumped to its end first, in the same
 * turn as the scan.
 */
export const axeScript = () => `document.getAnimations().forEach((a) => { if (a.effect?.getComputedTiming().iterations !== Infinity) a.finish(); });
window.axe.run({ include: document.body, exclude: [['${THIRD_PARTY}'], ['${SHOWN_WRONG}']] }, { resultTypes: ['violations'], iframes: false })
  .then((res) => res.violations.flatMap((v) => v.nodes.map((n) => ({
    rule: v.id, impact: v.impact, target: n.target.join(' '), help: v.help,
  }))))`;

/**
 * One line per page, mode and rule, naming the first element and how many more.
 *
 * @param {{ page: string, mode: string, found: {rule: string, impact: string, target: string, help: string}[] }[]} scans
 */
export function a11yFailures(scans) {
  return scans.flatMap(({ page, mode, found }) => {
    const byRule = new Map();
    for (const f of found) {
      if (!COUNTED.has(f.impact)) continue;
      // The Usage tab is scanned as `<id> (Usage tab)`.
      if (ACCEPTED.some((a) => a.rule === f.rule && a.page === page.split(' ')[0])) continue;
      byRule.set(f.rule, [...(byRule.get(f.rule) ?? []), f]);
    }
    return [...byRule].map(([rule, hits]) =>
      `${page} (${mode}): ${rule}, ${hits[0].help}: ${hits[0].target}${hits.length > 1 ? ` and ${hits.length - 1} more` : ''}`);
  });
}
