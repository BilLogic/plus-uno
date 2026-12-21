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
  const resolve = (token, seen = []) => {
    const raw = corpus.get(token)?.value ?? '';
    const direct = Number(raw);
    if (raw !== '' && Number.isFinite(direct)) return direct;
    // A Frame offset: `calc(var(--layer-navigation) + 3)`.
    const calc = /^calc\(var\((--[\w-]+)\)\s*([+-])\s*(\d+)\)$/.exec(raw);
    if (calc && !seen.includes(token)) {
      const base = resolve(calc[1], [...seen, token]);
      if (Number.isFinite(base)) return calc[2] === '+' ? base + Number(calc[3]) : base - Number(calc[3]);
    }
    throw new Error(`redline: ${token} is not a number in the token source`);
  };
  return ladder.map(({ step, token, carriers, offsets = [] }) => ({
    step,
    token,
    value: resolve(token),
    carriers,
    accepts: offsets.map((t) => resolve(t)),
  }));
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

const resolvePx = (corpus, name, seen = []) => {
  const raw = corpus.get(name)?.value ?? '';
  const direct = toPx(raw);
  if (direct !== null) return direct;
  const calc = /^calc\(var\((--[\w-]+)\)\s*([+-])\s*var\((--[\w-]+)\)\)$/.exec(raw);
  if (calc && !seen.includes(name)) {
    const left = resolvePx(corpus, calc[1], [...seen, name]);
    const right = resolvePx(corpus, calc[3], [...seen, name]);
    return calc[2] === '+' ? left + right : left - right;
  }
  throw new Error(`redline: ${name} does not resolve to a px value in the token source`);
};

/**
 * The least a filled tile or chip keeps between its text and its edge: the
 * `--pad-x-sm` side padding, read from the token source.
 */
export function tileInset(options = {}) {
  return resolvePx(tokenCorpus({ ...options, prefix: '--pad-x-' }), '--pad-x-sm');
}

/** The least two blocks stacked in a page keep between them: `--page-stack-sm`, read from the token source. */
export function pageStack(options = {}) {
  return resolvePx(tokenCorpus({ ...options, prefix: ['--page-stack-', '--space-'] }), '--page-stack-sm');
}

/**
 * Corner radius values read from the token source: container radii
 * (`--card-radius`, `--modal-radius`, `--dialog-radius`, `--popup-radius`,
 * `--table-radius`), button radii (`--button-radius-default`,
 * `--button-radius-compact`, `--button-radius-spacious`) and their control
 * heights (`--control-sm`, `--control-md`, `--control-xl`), control cap
 * (`--radius-control-lg`), pill (`--radius-full`), field-button inset
 * (`--pad-x-xs`), the Tag radius (`--radius-md`, which a Suggestion shares), the
 * Sidebar row radius (`--frame-sidebar-row-radius`) and focus ring offset (`--focus-ring-offset`).
 */
export function cornerRadii(options = {}) {
  const corpus = tokenCorpus({
    ...options,
    prefix: ['--card-', '--modal-', '--dialog-', '--popup-', '--table-', '--button-', '--control-', '--radius-', '--pad-x-', '--focus-ring-', '--frame-sidebar-row-'],
  });
  return {
    card: resolvePx(corpus, '--card-radius'),
    modal: resolvePx(corpus, '--modal-radius'),
    dialog: resolvePx(corpus, '--dialog-radius'),
    popup: resolvePx(corpus, '--popup-radius'),
    table: resolvePx(corpus, '--table-radius'),
    buttonDefault: resolvePx(corpus, '--button-radius-default'),
    buttonCompact: resolvePx(corpus, '--button-radius-compact'),
    buttonSpacious: resolvePx(corpus, '--button-radius-spacious'),
    controlSm: resolvePx(corpus, '--control-sm'),
    controlMd: resolvePx(corpus, '--control-md'),
    controlXl: resolvePx(corpus, '--control-xl'),
    controlLg: resolvePx(corpus, '--radius-control-lg'),
    full: resolvePx(corpus, '--radius-full'),
    tag: resolvePx(corpus, '--radius-md'),
    sidebarRow: resolvePx(corpus, '--frame-sidebar-row-radius'),
    fieldButtonInset: resolvePx(corpus, '--pad-x-xs'),
    focusRingOffset: resolvePx(corpus, '--focus-ring-offset'),
  };
}
