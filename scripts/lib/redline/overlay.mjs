/**
 * Pure overlay data: turns redline findings and measurements into marks to draw.
 *
 * Each finding produces exactly one mark with its severity as kind, the rule id,
 * a short text tag, the box in page coordinates, and an optional guide line.
 * Unresolvable boxes stay in the list as `box: null` so the drawer can list
 * them in a corner legend without dropping any finding.
 */

import { boxOf, indexById, round, TOLERANCE } from './rules/shared.mjs';
import { placeTags } from './tag-layout.mjs';

/** Maximum characters of a non-numeric measured value to keep in a tag. */
const MEASURED_MAX_LENGTH = 24;

/** Formats an expected value for the tag text (number or short descriptor). */
function formatExpected(expected) {
  if (typeof expected === 'number' && Number.isFinite(expected)) return String(round(expected));
  if (!expected) return '';
  const str = String(expected).trim();
  if (/^-?\d+(\.\d+)?$/.test(str)) return str;
  // Keep the comparison: "larger than the 12" reads "> 12", "at least 20" reads "≥ 20".
  const m = str.match(/(at least|larger than|farther[^\d]*?than|than|equal to.*?|on)\s+(?:the\s+)?(-?\d+(?:\.\d+)?)/i);
  if (m) {
    const word = m[1].toLowerCase();
    if (word === 'at least') return `≥ ${m[2]}`;
    if (word.endsWith('than')) return `> ${m[2]}`;
    return m[2];
  }
  const cut = str.length > MEASURED_MAX_LENGTH ? str.slice(0, MEASURED_MAX_LENGTH) : str;
  return cut;
}

/**
 * Formats a short tag text: the rule id and signed offset when numeric and non-zero,
 * else measured and expected when offset is 0 or missing, else rule id and shortened measured.
 */
export function tagText(rule, offset, measured, expected) {
  if (typeof offset === 'number' && Number.isFinite(offset) && offset !== 0) {
    const sign = offset > 0 ? '+' : '';
    return `${rule} ${sign}${offset}`;
  }
  if ((offset === 0 || offset === null || offset === undefined) && measured !== undefined && measured !== null && expected !== undefined && expected !== null && expected !== '') {
    const expStr = formatExpected(expected);
    const measStr = typeof measured === 'number' ? String(round(measured)) : String(measured).trim();
    if (expStr) {
      // A bound ("> 16", "≥ 20") reads as what the value needs, not as an inequality of two numbers.
      if (/^[>≥]/.test(expStr)) return `${rule} ${measStr}, needs ${expStr}`;
      return `${rule} ${measStr} ≠ ${expStr}`;
    }
  }
  const str = String(measured ?? '').trim();
  const cut = str.length > MEASURED_MAX_LENGTH ? str.slice(0, MEASURED_MAX_LENGTH) : str;
  return cut ? `${rule} ${cut}` : rule;
}

/**
 * Computes a thin band rectangle between two boxes.
 */
export function computeBand(a, b) {
  if (!a || !b) return null;
  // Box a is above box b
  if (a.top + a.height <= b.top + TOLERANCE) {
    const top = round(a.top + a.height);
    const bottom = round(b.top);
    const height = Math.max(1, round(bottom - top));
    let left = Math.max(a.left, b.left);
    let right = Math.min(a.left + a.width, b.left + b.width);
    if (right <= left) {
      left = Math.min(a.left, b.left);
      right = Math.max(a.left + a.width, b.left + b.width);
    }
    return { left: round(left), top, width: Math.max(1, round(right - left)), height };
  }
  // Box b is above box a
  if (b.top + b.height <= a.top + TOLERANCE) {
    const top = round(b.top + b.height);
    const bottom = round(a.top);
    const height = Math.max(1, round(bottom - top));
    let left = Math.max(a.left, b.left);
    let right = Math.min(a.left + a.width, b.left + b.width);
    if (right <= left) {
      left = Math.min(a.left, b.left);
      right = Math.max(a.left + a.width, b.left + b.width);
    }
    return { left: round(left), top, width: Math.max(1, round(right - left)), height };
  }
  // Box a is to the left of box b
  if (a.left + a.width <= b.left + TOLERANCE) {
    const left = round(a.left + a.width);
    const right = round(b.left);
    const width = Math.max(1, round(right - left));
    let top = Math.max(a.top, b.top);
    let bottom = Math.min(a.top + a.height, b.top + b.height);
    if (bottom <= top) {
      top = Math.min(a.top, b.top);
      bottom = Math.max(a.top + a.height, b.top + b.height);
    }
    return { left, top: round(top), width, height: Math.max(1, round(bottom - top)) };
  }
  // Box b is to the left of box a
  if (b.left + b.width <= a.left + TOLERANCE) {
    const left = round(b.left + b.width);
    const right = round(a.left);
    const width = Math.max(1, round(right - left));
    let top = Math.max(a.top, b.top);
    let bottom = Math.min(a.top + a.height, b.top + b.height);
    if (bottom <= top) {
      top = Math.min(a.top, b.top);
      bottom = Math.max(a.top + a.height, b.top + b.height);
    }
    return { left, top: round(top), width, height: Math.max(1, round(bottom - top)) };
  }
  return null;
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
 * Copies a guide descriptor, keeping optional `start` and `end` bounds when present.
 *
 * @param {object | undefined} guide Raw guide descriptor.
 * @returns {{ axis: 'x' | 'y', at: number, start?: number, end?: number } | null} Normalized guide or null.
 */
function copyGuide(guide) {
  if (!guide?.axis || typeof guide?.at !== 'number') return null;
  const out = { axis: guide.axis, at: guide.at };
  if (typeof guide.start === 'number') out.start = guide.start;
  if (typeof guide.end === 'number') out.end = guide.end;
  return out;
}

/**
 * @param {object[]} findings typed findings from judge()
 * @param {{ width: number, height?: number, elements?: object[] }} measurement
 * @param {{ passes?: object[] }} [options] optional pass marks from container specs
 * @returns {Array<{ kind: 'fail' | 'report' | 'pass', rule: string, box: { left: number, top: number, width: number, height: number } | null, text: string, band?: object, tag?: object, guide?: { axis: 'x' | 'y', at: number, start?: number, end?: number } }>}
 */
export function overlayOf(findings, measurement, { passes = [] } = {}) {
  const elements = measurement?.elements ?? [];
  const index = indexById(elements);
  const marks = [];

  for (const f of findings) {
    const box = resolveBox(f.at, index);
    const secondBox = resolveBox(f.second, index);
    const band = box && secondBox ? computeBand(box, secondBox) : null;
    const mark = {
      kind: f.severity,
      rule: f.rule,
      box,
      text: tagText(f.rule, f.offset, f.measured, f.expected),
    };
    if (band) mark.band = band;
    const guide = copyGuide(f.guide);
    if (guide) mark.guide = guide;
    marks.push(mark);
  }

  const seenPasses = new Set();
  for (const p of passes) {
    const box = resolveBox(p.at ?? p.box, index);
    const secondBox = resolveBox(p.second, index);
    const band = box && secondBox ? computeBand(box, secondBox) : null;
    const rule = p.rule ?? 'pass';
    const guide = copyGuide(p.guide);
    const atKey = typeof p.at === 'string' ? p.at : (box ? `${box.left},${box.top}` : null);
    const guideSuffix = guide ? `:${guide.axis}:${guide.at}` : '';
    const passKey = atKey ? `${rule}:${atKey}${guideSuffix}` : null;
    if (passKey && seenPasses.has(passKey)) continue;
    if (passKey) seenPasses.add(passKey);

    const mark = {
      kind: 'pass',
      rule,
      box,
      text: p.text ?? '',
    };
    if (band) mark.band = band;
    if (guide) mark.guide = guide;
    marks.push(mark);
  }

  // Obstacle collection for tag layout:
  // 1. Marked element anchor boxes and text boxes (headings, items, children)
  // 2. Heading boxes in the view so tags never cover a heading or label
  const obstacles = [];
  for (const m of marks) {
    if (m.box && m.box.height > 0 && m.box.height <= 80) {
      obstacles.push(m.box);
    }
  }
  for (const f of findings) {
    const el = typeof f.at === 'string' ? index.get(f.at) : null;
    if (el) {
      if (el.heading) obstacles.push(boxOf(el.heading));
      if (el.items) {
        for (const it of el.items) obstacles.push(boxOf(it));
      }
    }
    if (f.second && typeof f.second === 'string') {
      const s = index.get(f.second);
      if (s?.box) obstacles.push(boxOf(s.box));
    }
  }
  for (const el of elements) {
    if (el.heading) obstacles.push(boxOf(el.heading));
    if (el.nav?.part === 'title' || el.role === 'heading' || /^h[1-6]$/i.test(el.tag)) {
      if (el.box) obstacles.push(boxOf(el.box));
    }
  }

  // Place tags for marks that have a box and need tags
  const tagsToPlace = [];
  for (const mark of marks) {
    if (mark.box && (mark.kind !== 'pass' || mark.text)) {
      tagsToPlace.push(mark);
    }
  }

  const viewport = { width: measurement?.width ?? 1440, height: measurement?.height ?? 900 };
  const placed = placeTags(tagsToPlace, viewport, obstacles);
  for (let i = 0; i < tagsToPlace.length; i += 1) {
    tagsToPlace[i].tag = placed[i];
  }

  return marks;
}
