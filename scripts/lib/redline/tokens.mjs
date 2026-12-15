/**
 * The values the redline check holds pages to, read from the token source.
 *
 * The spacing steps are the `--space-*` primitives in
 * `design-system/src/tokens`, and the control heights are the `--control-*`
 * roles each control binds (Button.scss and FieldBox.scss), all read through
 * the token corpus, so a value changed there moves the check with it. The
 * overlay ladder (`--layer-*`), where a Popup hangs (`--popup-*`) and how a
 * Modal fits the screen (`--blanket-*`, `--modal-body-min-height`) are read
 * the same way. Nothing here restates a number.
 */

import { tokenCorpus, tokenSources } from '../../../design-system/src/lib/tokens-node.mjs';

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

const pxOf = (corpus, name) => {
  const n = toPx(corpus.get(name)?.value ?? '');
  if (n === null) throw new Error(`redline: ${name} does not resolve to a px value in the token source`);
  return n;
};

/**
 * The overlay ladder: each step's z-index from its `--layer-*` token, bottom
 * to top, in the order `LAYER_LADDER` names them.
 */
export function layerSteps(ladder, options = {}) {
  const corpus = tokenCorpus({ ...options, prefix: '--layer-' });
  return ladder.map(({ step, token, carriers }) => {
    const value = Number(corpus.get(token)?.value);
    if (!Number.isFinite(value)) throw new Error(`redline: ${token} is not a number in the token source`);
    return { step, token, value, carriers };
  });
}

/**
 * Where a Popup hangs: `--popup-offset` from its trigger, at least
 * `--popup-gap-screen` from the screen edge, and a menu from
 * `--popup-min-width` to `--popup-max-width` wide.
 */
export function popupPlacement(options = {}) {
  const corpus = tokenCorpus({ ...options, prefix: '--popup-' });
  return {
    offset: pxOf(corpus, '--popup-offset'),
    screenGap: pxOf(corpus, '--popup-gap-screen'),
    minWidth: pxOf(corpus, '--popup-min-width'),
    maxWidth: pxOf(corpus, '--popup-max-width'),
  };
}

/**
 * How a Modal fits the screen: the Blanket's pads (`--blanket-pad-x` at the
 * sides, `--blanket-pad-y` above and below, which a `max-height` media query
 * lowers on a short screen) and `--modal-body-min-height`. The short pad and
 * the height it starts under are read from that media query, so both move
 * with the token file.
 */
export function modalFit(options = {}) {
  const first = tokenCorpus({ ...options, prefix: ['--blanket-', '--modal-'] });
  const last = tokenCorpus({ ...options, prefix: '--blanket-', precedence: 'last' });
  const padY = pxOf(first, '--blanket-pad-y');
  const shortPadY = pxOf(last, '--blanket-pad-y');
  let shortBelow = null;
  for (const { text } of tokenSources(options)) {
    const media = /@media\s*\(\s*max-height:\s*([\d.]+)px\s*\)\s*\{[^@]*?--blanket-pad-y\s*:/.exec(text);
    if (media) shortBelow = Math.ceil(Number(media[1]));
  }
  if (shortPadY !== padY && shortBelow === null) throw new Error('redline: --blanket-pad-y has a short value but no max-height media query was found');
  return {
    padX: pxOf(first, '--blanket-pad-x'),
    padY,
    shortPadY,
    shortBelow,
    bodyMin: pxOf(first, '--modal-body-min-height'),
  };
}
