/**
 * The redline judge: measurements in, typed findings out, no browser.
 *
 * The measure step (`measure.mjs`) runs in the page and returns plain data;
 * this turns that data and a rule list into findings of one shape:
 * `{ rule, severity, selector, label, expected, measured, offset, width, source }`.
 * Every rule lives behind this, so every rule is tested without a browser.
 */

import { RULES } from './rules/index.mjs';

/**
 * @param {{ width: number, height?: number, elements: object[] }} measurement one page at one viewport size
 * @param {{ rules?: object[], steps: number[], heights: Record<string, number[]>, layers?: object[], popup?: object, modal?: object }} options
 *   `steps` is the spacing scale in px; `heights` the allowed control heights per kind; `layers` the
 *   overlay ladder; `popup` where a Popup hangs; `modal` how a Modal fits the screen (all from tokens.mjs)
 */
export function judge(measurement, { rules = RULES, ...values }) {
  const findings = [];
  const layout = { ...measurement, elements: measurement.elements.filter((e) => !e.textOnly) };
  for (const rule of rules) {
    // An element measured only for its text is no layout box: layout rules never see it; a rule with `text: true` (repeated-facts) gets every element.
    for (const found of rule.judge(rule.text ? measurement : layout, values)) {
      findings.push({
        rule: rule.id,
        // A rule may grade its own findings (a failure and a weaker report); otherwise its default stands.
        severity: found.severity ?? rule.severity,
        selector: found.selector,
        label: found.label,
        expected: found.expected,
        measured: found.measured,
        offset: found.offset,
        width: measurement.width,
        source: rule.source,
      });
    }
  }
  return findings;
}

/**
 * Counts by rule, and each distinct finding once with the widths it showed at,
 * so a redline seen at all four widths reads as one line in a summary.
 */
export function summarize(findings) {
  const byRule = {};
  const distinct = new Map();
  for (const f of findings) {
    byRule[f.rule] = (byRule[f.rule] ?? 0) + 1;
    const key = `${f.rule}|${f.selector}|${f.label}|${f.expected}|${f.measured}`;
    if (!distinct.has(key)) {
      const { width, ...rest } = f;
      distinct.set(key, { ...rest, widths: [] });
    }
    const { widths } = distinct.get(key);
    if (!widths.includes(f.width)) widths.push(f.width);
  }
  return { total: findings.length, byRule, distinct: [...distinct.values()] };
}
