/**
 * Every gap and inset is a step on the spacing scale.
 *
 * Gaps are the ones a flex or grid container lays out between two or more
 * children; the inset is each side's padding, plus the border when a visible
 * border frames the box on every side: the distance from the edge a reader
 * sees to the content, as a PLUS field's 12 is 11 padding and a 1 border. A control's height
 * is a size too, but `control-height` holds it to a stricter list, so it is
 * judged there and not twice.
 */

import { is } from '../parts.mjs';
import { TOLERANCE, nearest, round } from './shared.mjs';

/** The steps either side of a value, as the finding's expected text. */
function between(value, steps) {
  const below = [...steps].reverse().find((s) => s < value);
  const above = steps.find((s) => s > value);
  if (above === undefined) return `a token step (${below} is the largest)`;
  if (below === undefined) return `a token step (${above} is the smallest)`;
  return `a token step: ${below} or ${above}`;
}

const onStep = (value, steps) => value > 0 && Math.abs(value - nearest(value, steps)) <= TOLERANCE;

/** The stage a story lays its examples out in: the first box under Storybook's root, no product spacing. */
const isStage = (element) => /(^|> )#storybook-root > div$/.test(element.selector ?? '');

/**
 * The paddings that stand for an inset's token step. The token step is the
 * padding: a border drawn outside it may leave the drawn inset off a step.
 * A clear border counts its width (InlineEdit's read view pads one less than
 * a step and keeps a transparent 1 border), and a selected choice tile grows
 * its border by 1 and trims its padding by 1.
 */
function paddingsOf(element, i) {
  const padding = element.padding?.[i];
  if (!(padding > 0)) return [];
  const own = [padding, padding + (element.clearBorder?.[i] ?? 0)];
  if (is(element, 'choiceTile') && element.borderWidth?.[i] > 1) own.push(padding + element.borderWidth[i] - 1);
  return own;
}

function judgeValue(value, what, element, steps, second = null, at = element.id, alsoPasses = []) {
  if (!(value > 0)) return null;
  if (alsoPasses.some((candidate) => onStep(candidate, steps))) return null;
  const offset = round(value - nearest(value, steps));
  if (Math.abs(offset) <= TOLERANCE) return null;
  return {
    selector: element.selector,
    label: element.label,
    expected: `${what} on ${between(value, steps)}`,
    measured: round(value),
    offset,
    at,
    ...(second ? { second } : {}),
  };
}

const SIDES = ['inset-top', 'inset-right', 'inset-bottom', 'inset-left'];

export default {
  id: 'token-step',
  description: 'Every gap and inset (padding, plus a framing border) is a step on the spacing scale.',
  severity: 'report',
  source: 'design-system/src/styles/Spacing.mdx § Overview and § Container tokens',
  judge({ elements }, { steps }) {
    const findings = [];
    for (const element of elements) {
      if (isStage(element)) continue;
      const flexOrGrid = element.direction || element.display?.includes('grid');
      if (flexOrGrid && element.children >= 2) {
        let first = null;
        let second = null;
        const kids = elements.filter((e) => e.parent === element.id && e.direct);
        if (kids.length >= 2) {
          first = kids[0].id;
          second = kids[1].id;
        } else if (element.items && element.items.length >= 2) {
          first = element.items[0].id ?? { left: element.items[0].left, top: element.items[0].top, width: element.items[0].width, height: element.items[0].height };
          second = element.items[1].id ?? { left: element.items[1].left, top: element.items[1].top, width: element.items[1].width, height: element.items[1].height };
        }
        const gaps = new Set();
        if (element.direction !== 'row' || element.wrap) gaps.add(element.rowGap);
        if (element.direction !== 'column' || element.wrap) gaps.add(element.columnGap);
        for (const gap of gaps) findings.push(judgeValue(gap, 'gap', element, steps, second, first ?? element.id));
      }
      // The layout boxes and controls are judged; the parts measured for other rules (a list item, a shadowed box) are not.
      if (!/flex|grid/.test(element.display ?? '') && !element.control) continue;
      element.inset.forEach((value, i) => findings.push(judgeValue(value, SIDES[i], element, steps, null, element.id, paddingsOf(element, i))));
    }
    return findings.filter(Boolean);
  },
};
