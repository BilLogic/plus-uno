/**
 * The redline measure step: runs in the page, returns plain data, judges nothing.
 *
 * Pass `measure` to Playwright's `page.evaluate`. It returns every visible
 * flex or grid container and every control, each with its box, the computed
 * styles the rules read (display, direction, wrap, gaps, and the inset:
 * padding, plus the border when the box is framed by a visible border on
 * every side, so it is the distance from the drawn edge to the content. A
 * clear border, like the one a PLUS button keeps for its outline appearances,
 * is slack; a border on one side is a divider the space is measured from), its role,
 * its data hook and the id of its nearest measured ancestor, so the judge can
 * walk groups and rows without a DOM. `direct` says that ancestor is its DOM
 * parent, so it is one of the children that ancestor lays out. `positioned` marks an element taken out
 * of flow (absolute or fixed), which its parent's layout does not place.
 *
 * A control is a button (`button`, `role="button"`, a button-type input) or a
 * single-line field (a text-like input, `select`, `role="combobox"`, a
 * single-line `role="textbox"`). A field's box is the one it draws: when the
 * input itself paints nothing, its nearest painting ancestor within three
 * levels, as a PLUS field paints its frame around a bare input.
 *
 * The selector helper is the one the usage eval's render probe uses.
 */
export function measure() {
  const round = (n) => Math.round(n * 100) / 100;
  const px = (v) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? round(n) : 0;
  };
  const visible = (el) => {
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const selectorOf = (el) => {
    const one = (node) => {
      // A generated id (`base-ui-_r_5u_`, `:r1:`) differs per render; a class names the part.
      if (node.id && !/_r_|:r|\d{3,}/.test(node.id)) return `#${node.id}`;
      const classes = [...node.classList].filter((c) => !/^(css|sc)-|\d{3,}/.test(c)).slice(0, 2);
      return node.tagName.toLowerCase() + classes.map((c) => `.${CSS.escape(c)}`).join('');
    };
    const parts = [one(el)];
    for (let node = el.parentElement; node && parts.length < 3 && node !== document.body; node = node.parentElement) parts.unshift(one(node));
    return parts.join(' > ');
  };
  const labelOf = (el) => {
    const named = el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.getAttribute('name');
    if (named) return named.slice(0, 60);
    const text = (el.innerText ?? el.textContent ?? '').replace(/\s+/g, ' ').trim();
    return text ? text.slice(0, 60) : el.tagName.toLowerCase();
  };
  const hookOf = (el) => {
    for (const { name, value } of el.attributes) if (name === 'data-redline' || name === 'data-testid' || name === 'data-part') return `${name}=${value}`;
    return null;
  };

  const TEXT_INPUTS = new Set(['', 'text', 'email', 'number', 'search', 'password', 'tel', 'url', 'date', 'time', 'datetime-local', 'month', 'week']);
  const BUTTON_INPUTS = new Set(['button', 'submit', 'reset']);
  const kindOf = (el) => {
    const role = el.getAttribute('role');
    const tag = el.tagName;
    if (tag === 'INPUT') {
      const type = (el.getAttribute('type') || '').toLowerCase();
      if (BUTTON_INPUTS.has(type)) return 'button';
      if (TEXT_INPUTS.has(type)) return 'field';
      return null;
    }
    if (role === 'combobox' || role === 'spinbutton') return 'field';
    if (role === 'textbox') return el.getAttribute('aria-multiline') === 'true' ? null : 'field';
    if (tag === 'SELECT') return 'field';
    if (role === 'button' || (tag === 'BUTTON' && !role)) return 'button';
    return null;
  };
  const CLEAR = /rgba\(0, 0, 0, 0\)|transparent/;
  /** A border a reader sees: some width, a style, and a color that is not clear. */
  const drawn = (cs, side) => parseFloat(cs[`border${side}Width`]) > 0 && cs[`border${side}Style`] !== 'none' && !CLEAR.test(cs[`border${side}Color`]);
  const SIDES = ['Top', 'Right', 'Bottom', 'Left'];
  /** A frame: a visible border on every side, so its outer edge is the box's edge. One side alone is a divider. */
  const framed = (cs) => SIDES.every((side) => drawn(cs, side));
  const paints = (el) => {
    const cs = getComputedStyle(el);
    const border = SIDES.some((side) => drawn(cs, side));
    const fill = !CLEAR.test(cs.backgroundColor);
    return border || fill || (cs.boxShadow && cs.boxShadow !== 'none');
  };
  /** The box a field draws: itself, or the nearest painting ancestor within three levels. */
  const frameOf = (el) => {
    if (paints(el)) return el;
    let node = el.parentElement;
    for (let i = 0; node && i < 3; i += 1, node = node.parentElement) if (paints(node)) return node;
    return el;
  };

  const INLINE = new Set(['inline', 'contents', 'none']);
  const inFlowChildren = (el) =>
    [...el.children].filter((c) => {
      const cs = getComputedStyle(c);
      return !INLINE.has(cs.display) && cs.position !== 'absolute' && cs.position !== 'fixed' && visible(c);
    }).length;

  // Pass one: what to measure. A control's drawn box stands in for the control.
  const picked = new Map();
  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest('svg') || !visible(el)) continue;
    const kind = kindOf(el);
    if (kind) {
      const box = kind === 'field' ? frameOf(el) : el;
      if (!picked.has(box) || !picked.get(box).control) picked.set(box, { control: kind, source: el });
      continue;
    }
    const display = getComputedStyle(el).display;
    if (/flex|grid/.test(display) && !picked.has(el)) picked.set(el, { control: null, source: el });
  }

  // Pass two: measure each, with its nearest measured ancestor as its parent.
  const ids = new Map([...picked.keys()].map((el, i) => [el, `r${i + 1}`]));
  const out = [];
  for (const [el, { control, source }] of picked) {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    let parent = null;
    for (let node = el.parentElement; node && !parent; node = node.parentElement) parent = ids.get(node) ?? null;
    const direct = parent !== null && ids.get(el.parentElement) === parent;
    const flex = /flex/.test(cs.display);
    out.push({
      id: ids.get(el),
      parent,
      direct,
      selector: selectorOf(el),
      label: labelOf(source),
      tag: source.tagName.toLowerCase(),
      role: source.getAttribute('role'),
      hook: hookOf(el) ?? hookOf(source),
      box: { left: round(r.left), top: round(r.top), width: round(r.width), height: round(r.height) },
      display: cs.display,
      direction: flex ? (cs.flexDirection.startsWith('column') ? 'column' : 'row') : null,
      wrap: flex && cs.flexWrap !== 'nowrap',
      rowGap: px(cs.rowGap),
      columnGap: px(cs.columnGap),
      inset: SIDES.map((side) => round(px(cs[`padding${side}`]) + (framed(cs) ? px(cs[`border${side}Width`]) : 0))),
      children: inFlowChildren(el),
      positioned: cs.position === 'absolute' || cs.position === 'fixed',
      control,
    });
  }
  return out;
}
