/**
 * The redline rule registry. Each rule is a small module: an id, a one-line
 * description, its severity (every rule starts at `report`), the source it
 * came from, the measurements it reads and a pure judge function.
 */

import controlHeight from './control-height.mjs';
import groupGap from './group-gap.mjs';
import tokenStep from './token-step.mjs';

export const RULES = [tokenStep, groupGap, controlHeight];
