/**
 * A lone icon sits in the middle of its button, by what it draws: the space on
 * each side of the mark is even, across and down.
 */

/**
 * How far off, in px, a drawing may sit. Half a pixel is what rounding adds; the chevrons and the
 * star people could see measured 0.75 to 1 off.
 */
export const LIMIT = 0.7;

/** Shapes that lean toward their point on purpose, so that their weight reads centered. */
const LEANS = new Set(['fa-caret-left', 'fa-caret-right', 'fa-caret-up', 'fa-caret-down', 'fa-play']);

export default {
  id: 'icon-in-button',
  description: 'A button\'s lone icon is drawn in its middle, across and down.',
  severity: 'report',
  source: 'design-system/guidelines/foundations/craft-rules.md § Compare what people see',
  judge({ elements }) {
    const findings = [];
    const passes = [];
    for (const e of elements) {
      const drawn = e.iconDrawn;
      if (!drawn || LEANS.has(drawn.glyph)) continue;
      const far = Math.abs(drawn.x) > Math.abs(drawn.y) ? drawn.x : drawn.y;
      if (Math.abs(far) <= LIMIT) {
        passes.push({ at: e.id });
        continue;
      }
      findings.push({
        selector: e.selector,
        label: e.label,
        expected: `${drawn.glyph} drawn within ${LIMIT} of the button's middle`,
        measured: `${drawn.x} across, ${drawn.y} down`,
        offset: far,
        at: e.id,
      });
    }
    return { findings, passes };
  },
};
