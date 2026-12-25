/**
 * A × takes a press anywhere in 24 by 24, whether its box draws that or the part
 * reaches past its box. `pointer-target` reads the drawn box, so it cannot tell.
 */

export default {
  id: 'close-press',
  description: 'A × takes a press in 24 by 24.',
  severity: 'report',
  source: 'design-system/src/styles/Dimensions.mdx § Accessibility',
  judge({ elements }) {
    const findings = [];
    const passes = [];
    for (const e of elements) {
      if (e.pressReach === undefined || e.pressReach === null) continue;
      if (e.pressReach === 4) {
        passes.push({ at: e.id });
        continue;
      }
      findings.push({
        selector: e.selector,
        label: e.label,
        expected: 'presses 11.5 from the middle reach the × on all four sides',
        measured: `${e.pressReach} of 4 sides`,
        offset: e.pressReach - 4,
        at: e.id,
      });
    }
    return { findings, passes };
  },
};
