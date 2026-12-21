/**
 * Container spec judge rule.
 *
 * Compares hooked parts (`data-redline="<part>"`) against declared
 * anchor files (`*.redline.mjs`): alignment columns (left, center, or
 * right, measured from the root's own box), part geometry (left, right,
 * centerX, height, radius, padding inset), and row rhythm (sibling gaps and
 * first-row offsets). Tolerance is `TOLERANCE` (0.5 px).
 *
 * Emits findings in the standard shape and corresponding passes/guides so the
 * overlay draws column lines and row rhythm guides from the same data.
 */

import { CONTAINER_SPECS, redlineHookOf } from '../container-specs.mjs';
import { TOLERANCE, findAncestor, groupBy, indexById, round } from './shared.mjs';

const INSET_SIDES = ['top', 'right', 'bottom', 'left'];

/**
 * Extracts the part name from a string or `{ part, required }` descriptor.
 *
 * @param {string | { part: string, required?: boolean }} entry Part reference.
 * @returns {string} Part name.
 */
const partNameOf = (entry) => (typeof entry === 'string' ? entry : entry.part);

/**
 * Returns whether a part reference explicitly opts out of being required.
 *
 * @param {string | { part: string, required?: boolean }} entry Part reference.
 * @returns {boolean} True when `required: false` is set on the entry.
 */
const isOptionalEntry = (entry) => typeof entry === 'object' && entry !== null && entry.required === false;

/**
 * Collects every declared part in a template spec that is required by default
 * (every part in `columns`, `parts`, and `gaps`, excluding `spec.root` and any
 * part explicitly marked `required: false`).
 *
 * @param {object} spec Template spec object.
 * @returns {string[]} Required part names in declaration order.
 */
const requiredPartsOf = (spec) => {
  const declared = new Set();
  const optional = new Set();
  const record = (entry, parentOptional = false) => {
    if (!entry) return;
    const name = partNameOf(entry);
    if (!name || name === spec.root) return;
    declared.add(name);
    if (parentOptional || isOptionalEntry(entry)) {
      optional.add(name);
    }
  };

  for (const col of spec.columns ?? []) {
    const colOptional = col.required === false;
    for (const entry of col.parts ?? []) record(entry, colOptional);
  }
  for (const partRule of spec.parts ?? []) {
    record(partRule);
  }
  for (const gap of spec.gaps ?? []) {
    const gapOptional = gap.required === false;
    if (gap.from) record(gap.from, gapOptional);
    for (const entry of gap.to ?? []) record(entry, gapOptional);
    if (gap.within) record(gap.within, gapOptional);
    for (const entry of gap.parts ?? []) record(entry, gapOptional);
  }

  return [...declared].filter((name) => !optional.has(name));
};

/**
 * Reports any required part declared by `spec` that is missing from `scoped`.
 *
 * @param {object} spec Template spec object.
 * @param {object} root Template root element.
 * @param {object[]} scoped Elements belonging to `root`.
 * @returns {{ findings: object[], passes: object[] }} Missing-part findings.
 */
const judgeRequired = (spec, root, scoped) => {
  const present = new Set(scoped.filter((el) => el.box).map(redlineHookOf).filter(Boolean));
  const findings = [];
  for (const part of requiredPartsOf(spec)) {
    if (present.has(part)) continue;
    findings.push({
      selector: root.selector,
      label: root.label,
      expected: `${spec.name} required part ${part}`,
      measured: 'missing',
      offset: null,
      source: spec.source,
      at: root.id,
    });
  }
  return { findings, passes: [] };
};

/**
 * Computes the horizontal coordinate of a box relative to a root's left edge.
 *
 * @param {{ left: number, width: number }} box Element box in page coordinates.
 * @param {{ left: number }} rootBox Template root box in page coordinates.
 * @param {'left' | 'center' | 'right'} align Alignment mode.
 * @returns {number} Coordinate in px relative to `rootBox.left`.
 */
const measureColumnX = (box, rootBox, align) => {
  if (align === 'center') return round(box.left + box.width / 2 - rootBox.left);
  if (align === 'right') return round(box.left + box.width - rootBox.left);
  return round(box.left - rootBox.left);
};

/**
 * Collects all elements scoped to a specific template root instance (the root
 * itself plus every descendant whose nearest `spec.root` ancestor is `root`).
 *
 * @param {object} root The template root element.
 * @param {object[]} elements All layout elements in the measurement.
 * @param {Map<string, object>} index Element lookup by id.
 * @param {string} rootHook The spec's root hook value.
 * @returns {object[]} Elements belonging to this template instance.
 */
const scopeElements = (root, elements, index, rootHook) =>
  elements.filter((el) => {
    if (el === root) return true;
    const owner = findAncestor(el, index, (ancestor) => redlineHookOf(ancestor) === rootHook);
    return owner === root;
  });

/**
 * Where a spec's columns start: the template root's left, or when the spec
 * names an `origin` part (the content column) and the root is wider than that
 * column plus its own x, the column's live left edge less its own x. The head
 * and content center in their max width, and a docked Panel or a narrow page
 * moves the column, so its drawn edge is the one to read, not a fixed origin.
 *
 * @param {object} spec Template spec object.
 * @param {object} root Template root element.
 * @param {object[]} scoped Elements belonging to `root`.
 * @returns {number} The left edge the columns are measured from.
 */
const originLeftOf = (spec, root, scoped) => {
  if (!spec.origin) return root.box.left;
  const column = scoped.find((el) => el.box && redlineHookOf(el) === spec.origin.part);
  if (!column) return root.box.left;
  const spare = root.box.width - (column.box.width + 2 * spec.origin.x);
  return spare > 0 ? round(column.box.left - spec.origin.x) : root.box.left;
};

/**
 * Judges declared columns for one template root instance.
 *
 * @param {object} spec Template spec object.
 * @param {object} root Template root element.
 * @param {object[]} scoped Elements belonging to `root`.
 * @returns {{ findings: object[], passes: object[] }} Column findings and passes.
 */
const judgeColumns = (spec, root, scoped) => {
  const findings = [];
  const passes = [];
  const rootBox = { ...root.box, left: originLeftOf(spec, root, scoped) };

  for (const col of spec.columns ?? []) {
    const partSet = new Set((col.parts ?? []).map(partNameOf));
    const align = col.align ?? 'left';
    const guide = col.guide
      ? {
          axis: 'x',
          at: round(rootBox.left + col.x),
          start: round(rootBox.top),
          end: round(rootBox.top + rootBox.height),
        }
      : { axis: 'x', at: round(rootBox.left + col.x) };

    for (const el of scoped) {
      const part = redlineHookOf(el);
      if (!part || !partSet.has(part) || !el.box) continue;

      const measured = measureColumnX(el.box, rootBox, align);
      const offset = round(measured - col.x);
      if (Math.abs(offset) <= TOLERANCE) {
        if (col.guide) {
          passes.push({ at: el.id, guide });
        }
        continue;
      }

      findings.push({
        selector: el.selector,
        label: el.label,
        expected: `${spec.name} ${col.id} (${align} on x ${col.x})`,
        measured,
        offset,
        source: spec.source,
        at: el.id,
        guide,
      });
    }
  }

  return { findings, passes };
};

/**
 * Judges per-part geometry constraints (pad, left, right, centerX, height, radius).
 *
 * @param {object} spec Template spec object.
 * @param {object} root Template root element.
 * @param {object[]} scoped Elements belonging to `root`.
 * @returns {{ findings: object[], passes: object[] }} Part geometry findings and passes.
 */
const judgeParts = (spec, root, scoped) => {
  const findings = [];
  const passes = [];
  const rootBox = root.box;

  for (const partRule of spec.parts ?? []) {
    for (const el of scoped) {
      if (redlineHookOf(el) !== partRule.part || !el.box) continue;

      if (partRule.pad !== undefined && Array.isArray(el.inset) && el.inset.length >= 4) {
        const expectedPads = Array.isArray(partRule.pad)
          ? partRule.pad
          : [partRule.pad, partRule.pad, partRule.pad, partRule.pad];
        INSET_SIDES.forEach((side, i) => {
          const measured = round(el.inset[i]);
          const expected = expectedPads[i];
          const offset = round(measured - expected);
          if (Math.abs(offset) > TOLERANCE) {
            findings.push({
              selector: el.selector,
              label: el.label,
              expected: `${spec.name} ${partRule.part} pad-${side} ${expected}`,
              measured,
              offset,
              source: spec.source,
              at: el.id,
            });
          }
        });
      }

      const checks = [
        partRule.left !== undefined
          ? { name: 'left', expected: partRule.left, measured: round(el.box.left - rootBox.left) }
          : null,
        partRule.right !== undefined
          ? { name: 'right', expected: partRule.right, measured: round(el.box.left + el.box.width - rootBox.left) }
          : null,
        partRule.centerX !== undefined
          ? { name: 'center-x', expected: partRule.centerX, measured: round(el.box.left + el.box.width / 2 - rootBox.left) }
          : null,
        partRule.height !== undefined
          ? { name: 'height', expected: partRule.height, measured: round(el.box.height) }
          : null,
        partRule.radius !== undefined && el.radius !== undefined && el.radius !== null
          ? { name: 'radius', expected: partRule.radius, measured: round(el.radius) }
          : null,
      ].filter(Boolean);

      for (const check of checks) {
        const offset = round(check.measured - check.expected);
        if (Math.abs(offset) > TOLERANCE) {
          findings.push({
            selector: el.selector,
            label: el.label,
            expected: `${spec.name} ${partRule.part} ${check.name} ${check.expected}`,
            measured: check.measured,
            offset,
            source: spec.source,
            at: el.id,
          });
        }
      }
    }
  }

  return { findings, passes };
};

/**
 * Computes a bounded horizontal rhythm guide between two stacked boxes.
 *
 * @param {{ left: number, top: number, width: number, height: number }} prevBox Upper box.
 * @param {{ left: number, top: number, width: number, height: number }} nextBox Lower box.
 * @param {number} atY Y coordinate in page space.
 * @returns {{ axis: 'y', at: number, start: number, end: number }} Bounded y guide.
 */
const rhythmGuide = (prevBox, nextBox, atY) => ({
  axis: 'y',
  at: round(atY),
  start: round(Math.min(prevBox.left, nextBox.left)),
  end: round(Math.max(prevBox.left + prevBox.width, nextBox.left + nextBox.width)),
});

/**
 * Computes a bounded vertical guide between two side-by-side boxes.
 *
 * @param {{ left: number, top: number, width: number, height: number }} prevBox Leading box.
 * @param {{ left: number, top: number, width: number, height: number }} nextBox Trailing box.
 * @param {number} atX X coordinate in page space.
 * @returns {{ axis: 'x', at: number, start: number, end: number }} Bounded x guide.
 */
const inlineGuide = (prevBox, nextBox, atX) => ({
  axis: 'x',
  at: round(atX),
  start: round(Math.min(prevBox.top, nextBox.top)),
  end: round(Math.max(prevBox.top + prevBox.height, nextBox.top + nextBox.height)),
});

/**
 * Judges vertical and horizontal rhythm rules (`siblings` and `after`) for one template root.
 *
 * @param {object} spec Template spec object.
 * @param {object} root Template root element.
 * @param {object[]} scoped Elements belonging to `root`.
 * @param {Map<string, object>} index Element lookup by id.
 * @returns {{ findings: object[], passes: object[] }} Gap findings and passes.
 */
const judgeGaps = (spec, root, scoped, index) => {
  const findings = [];
  const passes = [];

  for (const gap of spec.gaps ?? []) {
    if (gap.kind === 'after') {
      const fromPart = partNameOf(gap.from);
      const fromEl = scoped.find((el) => redlineHookOf(el) === fromPart && el.box);
      if (!fromEl) continue;
      const toSet = new Set((gap.to ?? []).map(partNameOf));
      const horizontal = gap.axis === 'x';
      const targets = scoped
        .filter((el) => toSet.has(redlineHookOf(el)) && el.box)
        .sort((a, b) => (horizontal ? a.box.left - b.box.left : a.box.top - b.box.top));
      const first = targets[0];
      if (!first) continue;

      const measured = horizontal
        ? round(first.box.left - (fromEl.box.left + fromEl.box.width))
        : round(first.box.top - (fromEl.box.top + fromEl.box.height));
      const offset = round(measured - gap.expected);
      if (Math.abs(offset) <= TOLERANCE) {
        if (gap.guide) {
          passes.push({
            at: fromEl.id,
            second: first.id,
            guide: horizontal
              ? inlineGuide(fromEl.box, first.box, first.box.left)
              : rhythmGuide(fromEl.box, first.box, first.box.top),
          });
        }
        continue;
      }

      const guide = gap.guide
        ? (horizontal
            ? inlineGuide(fromEl.box, first.box, fromEl.box.left + fromEl.box.width + gap.expected)
            : rhythmGuide(fromEl.box, first.box, fromEl.box.top + fromEl.box.height + gap.expected))
        : undefined;
      findings.push({
        selector: first.selector,
        label: first.label,
        expected: horizontal
          ? `${spec.name} ${gap.id} ${gap.expected} after ${fromPart}`
          : `${spec.name} ${gap.id} ${gap.expected} below ${fromPart}`,
        measured,
        offset,
        source: spec.source,
        at: first.id,
        second: fromEl.id,
        ...(guide ? { guide } : {}),
      });
      continue;
    }

    if (gap.kind === 'siblings') {
      const partSet = new Set((gap.parts ?? []).map(partNameOf));
      const matching = scoped.filter((el) => partSet.has(redlineHookOf(el)) && el.box);
      const buckets = gap.within
        ? groupBy(matching, (el) => {
            const container = findAncestor(el, index, (a) => redlineHookOf(a) === gap.within);
            return container ? container.id : undefined;
          })
        : new Map([[root.id, matching]]);

      for (const items of buckets.values()) {
        const sorted = [...items].sort((a, b) => a.box.top - b.box.top);
        for (let i = 1; i < sorted.length; i += 1) {
          const prev = sorted[i - 1];
          const next = sorted[i];
          const measured = round(next.box.top - (prev.box.top + prev.box.height));
          const offset = round(measured - gap.expected);
          if (Math.abs(offset) <= TOLERANCE) {
            if (gap.guide) {
              passes.push({
                at: prev.id,
                second: next.id,
                guide: rhythmGuide(prev.box, next.box, next.box.top),
              });
            }
            continue;
          }

          findings.push({
            selector: next.selector,
            label: next.label,
            expected: `${spec.name} ${gap.id} ${gap.expected}`,
            measured,
            offset,
            source: spec.source,
            at: next.id,
            second: prev.id,
            guide: rhythmGuide(prev.box, next.box, prev.box.top + prev.box.height + gap.expected),
          });
        }
      }
    }
  }

  return { findings, passes };
};

export default {
  id: 'container-spec',
  description: 'Hooked parts sit on their anchor file columns, row rhythm, indents, heights and radii within 0.5 px.',
  severity: 'report',
  source: 'scripts/lib/redline/container-specs.mjs',
  /**
   * Judges all matching container specs present on the page.
   *
   * @param {{ elements: object[] }} measurement Layout measurement.
   * @param {{ containerSpecs?: object[], templateSpecs?: object[] }} [values] Optional spec list; defaults to `CONTAINER_SPECS`.
   * @returns {{ findings: object[], passes: object[] }} Findings and passes across matching specs.
   */
  judge({ elements }, values = {}) {
    const specs = values.containerSpecs ?? values.templateSpecs ?? CONTAINER_SPECS;
    if (!specs.length) return { findings: [], passes: [] };

    const index = indexById(elements);
    const findings = [];
    const passes = [];

    for (const spec of specs) {
      const roots = elements.filter((el) => redlineHookOf(el) === spec.root && el.box);
      for (const root of roots) {
        const scoped = scopeElements(root, elements, index, spec.root);
        const present = new Set(scoped.filter((el) => el.box).map(redlineHookOf).filter(Boolean));
        if (spec.when && !present.has(spec.when)) continue;
        if (spec.whenAbsent && present.has(spec.whenAbsent)) continue;
        const reqResult = judgeRequired(spec, root, scoped);
        const colResult = judgeColumns(spec, root, scoped);
        const partResult = judgeParts(spec, root, scoped);
        const gapResult = judgeGaps(spec, root, scoped, index);
        findings.push(...reqResult.findings, ...colResult.findings, ...partResult.findings, ...gapResult.findings);
        passes.push(...reqResult.passes, ...colResult.passes, ...partResult.passes, ...gapResult.passes);
      }
    }

    return { findings, passes };
  },
};
