/**
 * The redline rule registry. Each rule is a small module: an id, a one-line
 * description, its default severity, the doc that owns it and a pure judge
 * function. A finding may carry its own severity where a rule grades.
 *
 * Severity grades a finding, `fail` or `report`. A single-page run reports
 * every finding and exits 0. The Storybook runner gates: it holds the rules in
 * `PROMOTED_FAIL_RULES` (`../runner.mjs`) at fail, each proven both ways (it
 * fails a bad case and stays quiet on the known-good set), and every other
 * rule at report.
 */

import avatarSize from './avatar-size.mjs';
import cardGutter from './card-gutter.mjs';
import cardInCard from './card-in-card.mjs';
import centerLine from './center-line.mjs';
import closePress from './close-press.mjs';
import controlHeight from './control-height.mjs';
import controlPadding from './control-padding.mjs';
import cornerRadius from './corner-radius.mjs';
import fourGrid from './four-grid.mjs';
import groupGap from './group-gap.mjs';
import headingGap from './heading-gap.mjs';
import iconBesideText from './icon-beside-text.mjs';
import iconInButton from './icon-in-button.mjs';
import iconSize from './icon-size.mjs';
import innerGap from './inner-gap.mjs';
import listAxes from './list-axes.mjs';
import leftEdge from './left-edge.mjs';
import modalFit from './modal-fit.mjs';
import oneH1 from './one-h1.mjs';
import onePrimary from './one-primary.mjs';
import oneRaisedCard from './one-raised-card.mjs';
import oneSelected from './one-selected.mjs';
import pageFits from './page-fits.mjs';
import pointerTarget from './pointer-target.mjs';
import popupPlacement from './popup-placement.mjs';
import repeatedFacts from './repeated-facts.mjs';
import rowPitch from './row-pitch.mjs';
import sectionGap from './section-gap.mjs';
import shadowFloats from './shadow-floats.mjs';
import siblingWeight from './sibling-weight.mjs';
import tableFlush from './table-flush.mjs';
import tableInCard from './table-in-card.mjs';
import tabularNumbers from './tabular-numbers.mjs';
import tagSize from './tag-size.mjs';
import containerSpec from './container-spec.mjs';
import textContrast from './text-contrast.mjs';
import textInset from './text-inset.mjs';
import tokenStep from './token-step.mjs';
import truncationIntent from './truncation-intent.mjs';
import typeWeight from './type-weight.mjs';
import zOrder from './z-order.mjs';

export const RULES = [
  // Spacing and sizes.
  tokenStep,
  groupGap,
  controlHeight,
  headingGap,
  sectionGap,
  cardGutter,
  fourGrid,
  controlPadding,
  innerGap,
  tagSize,
  pointerTarget,
  closePress,
  iconSize,
  avatarSize,
  // Alignment.
  leftEdge,
  centerLine,
  iconBesideText,
  iconInButton,
  listAxes,
  rowPitch,
  tableFlush,
  popupPlacement,
  modalFit,
  pageFits,
  // Structure.
  onePrimary,
  cardInCard,
  tableInCard,
  shadowFloats,
  oneRaisedCard,
  oneSelected,
  zOrder,
  // Radius.
  cornerRadius,
  // Type and color.
  typeWeight,
  siblingWeight,
  oneH1,
  textContrast,
  textInset,
  tabularNumbers,
  truncationIntent,
  // Content.
  repeatedFacts,
  // Container specs.
  containerSpec,
];
