/**
 * The values the redline check holds pages to, read from the token source.
 *
 * The spacing steps are the `--space-*` primitives in
 * `design-system/src/tokens`, and the control heights are the `--control-*`
 * roles each control binds (Button.scss and FieldBox.scss), all read through
 * the token corpus, so a value changed there moves the check with it.
 * Nothing here restates a number.
 */

import { tokenCorpus } from '../../../design-system/src/lib/tokens-node.mjs';

const toPx = (value) => {
  const match = /^(-?\d*\.?\d+)px$/.exec(value);
  return match ? Number(match[1]) : null;
};

/** Every `--space-*` value in px, ascending and without repeats. */
export function spacingSteps(options = {}) {
  const px = new Set();
  for (const { value } of tokenCorpus({ ...options, prefix: '--space-' }).values()) {
    const n = toPx(value);
    if (n !== null) px.add(n);
  }
  return [...px].sort((a, b) => a - b);
}

/**
 * The height roles each control binds: a Button `--control-sm`, `-md` and
 * `-xl` (compact, default, spacious); a single-line field `--control-md` and
 * `-lg` (compact, default). Which roles a control binds is the component's
 * choice and is named here; what each role measures comes from the tokens.
 */
export const CONTROL_HEIGHT_ROLES = {
  button: ['--control-sm', '--control-md', '--control-xl'],
  field: ['--control-md', '--control-lg'],
};

/** The allowed heights in px per control kind, resolved from the token source. */
export function controlHeights(options = {}) {
  const corpus = tokenCorpus({ ...options, prefix: '--control-' });
  const out = {};
  for (const [kind, roles] of Object.entries(CONTROL_HEIGHT_ROLES)) {
    out[kind] = roles.map((role) => {
      const n = toPx(corpus.get(role)?.value ?? '');
      if (n === null) throw new Error(`redline: ${role} does not resolve to a px value in the token source`);
      return n;
    });
  }
  return out;
}
