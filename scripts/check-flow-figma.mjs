#!/usr/bin/env node
/**
 * `npm run check:flow-figma` — every Flow, Screen and Part names its Figma node, or is exempt with a reason.
 */
import { main } from './lib/findings.mjs';
import { REMEDY, run, summary } from './lib/flow-figma.mjs';

export { REMEDY, run, summary };

main(import.meta.url, 'check:flow-figma', { run, summary, remedy: REMEDY });
