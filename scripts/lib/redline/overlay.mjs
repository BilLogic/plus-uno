/**
 * Pure overlay data: turns redline findings and measurements into marks to draw.
 *
 * Each finding produces exactly one mark with its severity as kind, the rule id,
 * a short text tag, the box in page coordinates, and an optional guide line.
 * Unresolvable boxes stay in the list as `box: null` so the drawer can list
 * them in a corner legend without dropping any finding.
 */

/** Maximum characters of a non-numeric measured value to keep in a tag. */
const MEASURED_MAX_LENGTH = 24;

/**
 * Formats a short tag text: the rule id and signed offset when numeric,
 * else the rule id and a shortened measured value.
 */
function tagText(rule, offset, measured) {
  if (typeof offset === 'number' && Number.isFinite(offset)) {
    const sign = offset > 0 ? '+' : '';
    return `${rule} ${sign}${offset}`;
  }
  const str = String(measured ?? '').trim();
  const cut = str.length > MEASURED_MAX_LENGTH ? str.slice(0, MEASURED_MAX_LENGTH) : str;
  return cut ? `${rule} ${cut}` : rule;
}

/**
 * Resolves an element id or direct box to a { left, top, width, height } box.
 */
function resolveBox(at, index) {
  if (at && typeof at === 'object') {
    if (typeof at.left === 'number' && typeof at.top === 'number' && typeof at.width === 'number' && typeof at.height === 'number') {
      return { left: at.left, top: at.top, width: at.width, height: at.height };
    }
  }
  if (typeof at === 'string') {
    const el = index.get(at);
    if (el?.box) {
      return { left: el.box.left, top: el.box.top, width: el.box.width, height: el.box.height };
    }
  }
  return null;
}

/**
 * @param {object[]} findings typed findings from judge()
 * @param {{ width: number, height?: number, elements?: object[] }} measurement
 * @param {{ passes?: object[] }} [options] optional pass marks from template specs
 * @returns {Array<{ kind: 'fail' | 'report' | 'pass', rule: string, box: { left: number, top: number, width: number, height: number } | null, text: string, guide?: { axis: 'x' | 'y', at: number } }>}
 */
export function overlayOf(findings, measurement, { passes = [] } = {}) {
  const elements = measurement?.elements ?? [];
  const index = new Map(elements.map((e) => [e.id, e]));
  const marks = [];

  for (const f of findings) {
    const mark = {
      kind: f.severity,
      rule: f.rule,
      box: resolveBox(f.at, index),
      text: tagText(f.rule, f.offset, f.measured),
    };
    if (f.guide?.axis && typeof f.guide?.at === 'number') {
      mark.guide = { axis: f.guide.axis, at: f.guide.at };
    }
    marks.push(mark);
  }

  for (const p of passes) {
    const mark = {
      kind: 'pass',
      rule: p.rule ?? 'pass',
      box: resolveBox(p.at ?? p.box, index),
      text: p.text ?? '',
    };
    if (p.guide?.axis && typeof p.guide?.at === 'number') {
      mark.guide = { axis: p.guide.axis, at: p.guide.at };
    }
    marks.push(mark);
  }

  return marks;
}
