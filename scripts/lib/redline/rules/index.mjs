/**
 * The redline rule registry. Each rule is a small module: an id, a one-line
 * description, its default severity, the doc that owns it and a pure judge
 * function. A finding may carry its own severity where a rule grades.
 *
 * Severity grades a finding, `fail` or `report`; it does not gate yet. The
 * command reports every finding and exits 0 until a rule is proven both ways
 * (it fails the known-bad fixture and stays quiet on the known-good set) and
 * is promoted in the gate ticket.
 */

import cardGutter from './card-gutter.mjs';
import cardInCard from './card-in-card.mjs';
import centerLine from './center-line.mjs';
import controlHeight from './control-height.mjs';
import groupGap from './group-gap.mjs';
import headingGap from './heading-gap.mjs';
import leftEdge from './left-edge.mjs';
import modalFit from './modal-fit.mjs';
import onePrimary from './one-primary.mjs';
import oneRaisedCard from './one-raised-card.mjs';
import oneSelected from './one-selected.mjs';
import popupPlacement from './popup-placement.mjs';
import repeatedFacts from './repeated-facts.mjs';
import shadowFloats from './shadow-floats.mjs';
import tableFlush from './table-flush.mjs';
import tableInCard from './table-in-card.mjs';
import tokenStep from './token-step.mjs';
import zOrder from './z-order.mjs';

export const RULES = [
  // Spacing and sizes.
  tokenStep,
  groupGap,
  controlHeight,
  headingGap,
  cardGutter,
  // Alignment.
  leftEdge,
  centerLine,
  tableFlush,
  popupPlacement,
  modalFit,
  // Structure.
  onePrimary,
  cardInCard,
  tableInCard,
  shadowFloats,
  oneRaisedCard,
  oneSelected,
  zOrder,
  // Content.
  repeatedFacts,
];
