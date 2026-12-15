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

import controlHeight from './control-height.mjs';
import groupGap from './group-gap.mjs';
import tokenStep from './token-step.mjs';

export const RULES = [tokenStep, groupGap, controlHeight];
