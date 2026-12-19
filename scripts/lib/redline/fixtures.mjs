/**
 * Measured-element fixtures for the judge tests: a plain box and the values
 * the rules are handed. Not a test file itself, so a test imports it.
 */

import { judge } from './judge.mjs';
import { RULES } from './rules/index.mjs';
import { controlHeights, cornerRadii, layerSteps, modalFit, pageStack, popupPlacement, spacingSteps, tileInset } from './tokens.mjs';
import { LAYER_LADDER } from './parts.mjs';

let nextId = 0;

/** A measured element: a 100 × 100 block unless `props` say otherwise. */
export const el = (props = {}) => {
  nextId += 1;
  return {
    id: `e${nextId}`,
    parent: null,
    selector: props.selector ?? `div.e${nextId}`,
    label: props.label ?? `e${nextId}`,
    tag: props.tag ?? 'div',
    role: props.role ?? null,
    hook: null,
    box: { left: 0, top: 0, width: 100, height: 100, ...(props.box ?? {}) },
    display: props.display ?? 'block',
    direction: props.direction ?? null,
    wrap: false,
    rowGap: 0,
    columnGap: 0,
    inset: [0, 0, 0, 0],
    children: 0,
    positioned: false,
    control: null,
    classes: [],
    ...props,
  };
};

/** A PLUS Button: the class the rules read. */
export const btn = (props = {}) => el({ control: 'button', tag: 'button', classes: ['plus-btn'], ...props });

/** A bare `<button>` that is not a PLUS Button: a tab, a row, a day. */
export const bare = (props = {}) => el({ control: 'button', tag: 'button', classes: [], ...props });

export const VALUES = {
  steps: spacingSteps(),
  heights: controlHeights(),
  radii: cornerRadii(),
  layers: layerSteps(LAYER_LADDER),
  popup: popupPlacement(),
  modal: modalFit(),
  tileInset: tileInset(),
  pageStack: pageStack(),
};

/** The findings of one rule over `elements` at a viewport of `width` × `height`. */
export const run = (elements, ruleId, { width = 1440, height = 900, ...extra } = {}) =>
  judge({ width, height, elements }, { ...VALUES, ...extra, rules: RULES.filter((r) => r.id === ruleId) });
