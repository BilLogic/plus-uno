/**
 * The redline rule registry. Each rule is a small module: an id, a one-line
 * description, its default severity (`report` until it is proven, or `fail`
 * once ruled), the source it came from, the measurements it reads and a pure
 * judge function. A finding may carry its own severity where a rule grades.
 */

import controlHeight from './control-height.mjs';
import groupGap from './group-gap.mjs';
import tokenStep from './token-step.mjs';

export const RULES = [tokenStep, groupGap, controlHeight];
