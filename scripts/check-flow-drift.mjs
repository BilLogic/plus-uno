#!/usr/bin/env node
/**
 * `npm run check:flow-drift` — consistency between Flows, Screens and Parts.
 *
 * Fails on:
 *   (a) a Flow step that names a Screen state no state story exports,
 *   (b) a Screen state story no Screen page offers (no state picker entry / not under the screen's states prefix),
 *   (c) a Part with no owning Screen on the new shelves,
 *   (d) a Flow step part name that is not one of its Screen's Parts.
 */

import { isEntry, main } from './lib/findings.mjs';
import { REMEDY, run, summary } from './lib/flow-drift.mjs';

export { REMEDY, run, summary };

main(import.meta.url, 'check:flow-drift', { run, summary, remedy: REMEDY });
