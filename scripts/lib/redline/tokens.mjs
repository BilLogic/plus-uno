/**
 * The spacing scale the redline check snaps to, read from the token source.
 *
 * The steps are the `--space-*` primitives in `design-system/src/tokens`,
 * read through the token corpus, so a step added or retired there moves the
 * check with it. Nothing here restates a value.
 */

import { tokenCorpus } from '../../../design-system/src/lib/tokens-node.mjs';

/** Every `--space-*` value in px, ascending and without repeats. */
export function spacingSteps(options = {}) {
  const px = new Set();
  for (const { value } of tokenCorpus({ ...options, prefix: '--space-' }).values()) {
    const match = /^(-?\d*\.?\d+)px$/.exec(value);
    if (match) px.add(Number(match[1]));
  }
  return [...px].sort((a, b) => a - b);
}
