/**
 * The redline judge: measurements in, typed findings out, no browser.
 *
 * The measure step (`measure.mjs`) runs in the page and returns plain data;
 * this turns that data and a rule list into findings of one shape:
 * `{ rule, severity, selector, label, expected, measured, offset, width, source, at, guide }`.
 * Every rule lives behind this, so every rule is tested without a browser.
 */

import { RULES } from './rules/index.mjs';

/**
 * @param {{ width: number, height?: number, elements: object[] }} measurement one page at one viewport size
 * @param {{ rules?: object[], steps: number[], heights: Record<string, number[]>, layers?: object[], popup?: object, modal?: object }} options
 *   `steps` is the spacing scale in px; `heights` the allowed control heights per kind; `layers` the
 *   overlay ladder; `popup` where a Popup hangs; `modal` how a Modal fits the screen (all from tokens.mjs)
 */
export function judge(measurement, options) {
  return judgeWithPasses(measurement, options).findings;
}

/**
 * Judges measurements against the rule registry, returning both findings and passes.
 *
 * @param {{ width: number, height?: number, elements: object[] }} measurement
 * @param {object} options
 * @returns {{ findings: object[], passes: object[] }}
 */
export function judgeWithPasses(measurement, { rules = RULES.filter((r) => !r.optIn), ...values }) {
  const findings = [];
  const passes = [];
  const layout = { ...measurement, elements: measurement.elements.filter((e) => !e.textOnly) };
  for (const rule of rules) {
    // A gallery story (`parameters.redline.gallery`) shows many examples side by side, not one view: a per-view rule has nothing to say.
    if (rule.perView && values.gallery) continue;
    // An element measured only for its text is no layout box: layout rules never see it; a rule with `text: true` (repeated-facts) gets every element.
    const result = rule.judge(rule.text ? measurement : layout, values);
    const ruleFindings = Array.isArray(result) ? result : (result?.findings ?? []);
    const rulePasses = result?.passes ?? [];

    const findingAtKeys = new Set();
    for (const found of ruleFindings) {
      const conflict = found.conflict ?? rule.conflict;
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
        source: found.source ?? rule.source,
        at: found.at ?? null,
        ...(conflict ? { conflict } : {}),
        ...(found.second ? { second: found.second } : {}),
        ...(found.guide ? { guide: found.guide } : {}),
      });
      if (found.at) {
        findingAtKeys.add(typeof found.at === 'string' ? found.at : JSON.stringify(found.at));
      }
    }

    for (const p of rulePasses) {
      const atKey = typeof p.at === 'string' ? p.at : JSON.stringify(p.at);
      // An anchor that has a finding for that rule is never also a pass.
      if (findingAtKeys.has(atKey)) continue;
      passes.push({
        rule: p.rule ?? rule.id,
        at: p.at,
        ...(p.second ? { second: p.second } : {}),
        ...(p.text ? { text: p.text } : {}),
        ...(p.guide ? { guide: p.guide } : {}),
      });
    }
  }
  return { findings, passes };
}

/**
 * Counts by rule, and each distinct finding once with the widths it showed at,
 * so a redline seen at all four widths reads as one line in a summary.
 */
export function summarize(findings) {
  const byRule = {};
  const conflicts = {};
  const distinct = new Map();
  for (const f of findings) {
    byRule[f.rule] = (byRule[f.rule] ?? 0) + 1;
    if (f.conflict && !conflicts[f.rule]) conflicts[f.rule] = f.conflict;
    const key = `${f.rule}|${f.selector}|${f.label}|${f.expected}|${f.measured}`;
    if (!distinct.has(key)) {
      const { width, at, second, guide, ...rest } = f;
      distinct.set(key, { ...rest, widths: [] });
    }
    const { widths } = distinct.get(key);
    if (!widths.includes(f.width)) widths.push(f.width);
  }
  return { total: findings.length, byRule, ...(Object.keys(conflicts).length ? { conflicts } : {}), distinct: [...distinct.values()] };
}
