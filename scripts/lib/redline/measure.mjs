/**
 * The redline measure step: runs in the page, returns plain data, judges nothing.
 *
 * Pass `measure` to Playwright's `page.evaluate`. It returns every visible
 * flex or grid container and every control, each with its box (in page coordinates
 * because the page is measured unscrolled), the computed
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
 * It also measures what the alignment and structure rules read: the
 * design-system parts named in `parts.pick` (Cards, Sections, Tables, the
 * Modal and Popup family, the floating Sidebar and Panels) with their part
 * classes; anything stacked by z-index; anything drawing a box shadow, and
 * whether it floats (it or an ancestor sits out of flow over the page:
 * fixed, sticky, or absolute with a z-index); whether a control is disabled
 * and whether an item is selected (`aria-current`, `aria-selected`). Each flex
 * container and list lists its in-flow children's boxes (`items`), each marked
 * `stack` when it is itself a block of two or more rows, with the lines of
 * text it sets (`lines`).
 *
 * Navigation and lists: inside a region (`nav`, a tablist, menu, listbox or
 * tree, or an outermost list), each row (a list item's link or button, or an
 * item role) and each list's heading is measured with `nav` (its region, its
 * list depth, `row` or `title`) and `lead`, the left of its first visible
 * child or text: the edge its icon or text starts on, apart from the row's
 * own box, which is where its highlight starts. A list records the heading
 * that labels it (`heading`): the element before it that is a heading, or
 * holds the element the list or its group is labelled by.
 *
 * A table records its first row's first and last cell edges (`cells`) and the
 * Section column it spans (`edge`, from `parts.edges`), and whether it is
 * wider than the box it scrolls in. A Popup surface (`parts.popups`) records
 * the side and alignment its positioner reports and its trigger's box: the
 * control whose `aria-controls` names it, or the one it is labelled by, or
 * the one control on the page that reports it is expanded.
 *
 * Text: every element that sets text of its own carries `text` (its own text
 * nodes, joined, apart from text visually hidden to 1px). An element measured
 * only for its text is marked `textOnly`: it has a box, its text, the `phrase`
 * (the whole visible text of the control, row, cell or paragraph it sits in,
 * up to 120 characters) with that phrase's `phraseId`, and its `place` (inside
 * navigation, inside the selected item of one, the page title, a Dialog, which
 * repeated objects such as rows, Cards, forms and selects it sits in, whether
 * one is a row, and which disclosure it
 * is revealed by). The rules that read layout never see a text-only element.
 *
 * The measure step also collects every visible element carrying a stable
 * `data-redline="<part>"` hook (used by container specs such as
 * `Sidebar.redline.mjs`), regardless of display type, so columns, labels,
 * icon slots, and row rhythm are judged by data hooks rather than class names.
 *
 * Docs chrome is not the page, and is not measured: the docs chrome Storybook
 * mounts beside every story (`#plus-docs-fab-root`), the browser frame's tab
 * bar, the page view's control bar, an anatomy legend, a Do / Don't card, and
 * the header and sections of a docs article. A Storybook wrapper (a `sb-*`
 * class, the browser frame and page view boxes) lays the story out and is not
 * itself measured, but the product inside it is.
 *
 * The selector helper is the one the usage eval's render probe uses.
 *
 * @param {{ pick?: string[], edges?: string[], popups?: string[], selectors?: Record<string, string> }} [parts] `MEASURE_PARTS` from parts.mjs
 */
export function measure(parts = {}) {
  const PICK = new Set(parts.pick ?? []);
  const EDGES = parts.edges ?? [];
  const POPUPS = parts.popups ?? [];
  const SELECTORS = parts.selectors ?? {};
  /** The nearest element at or above `el` that matches the named context selector (from parts.mjs), or null. */
  const within = (el, name) => (SELECTORS[name] ? el.closest(SELECTORS[name]) : null);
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
  const CHROME = [
    '#plus-docs-fab-root',
    '.plus-browser-frame__chrome',
    '.plus-page-view__bar',
    '.plus-anatomy-legend',
    '.sb-ds-dodont-card',
    '.sb-ds-dodont-pair',
    '.sb-ds-dodont-caption',
    '.sb-ds-demo-label',
    '.sb-ds-resource-card',
    '[data-anatomy-marker]',
    '[data-anatomy-leader]',
    '[data-anatomy-outline]',
    'article.sb-ds-component-docs > header',
    'article.sb-ds-component-docs > section',
  ].join(', ');
  const WRAPPER = '[class^="sb-"], [class*=" sb-"], .docs-story, .plus-browser-frame, .plus-browser-frame__page, .plus-page-view, .plus-page-view__well, .plus-page-view__page';
  /** Docs chrome: the element is, or sits inside, something the docs draw around the product. */
  const inChrome = (el) => Boolean(el.closest(CHROME));
  const selectorOf = (el) => {
    const one = (node) => {
      // A generated id (React's `useId`: `_r_5u_`, `:r1:`) differs per render; a class names the part.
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
    // Stable container-spec hook (`data-redline="<part>"`) takes precedence over test or library hooks.
    if (el.hasAttribute('data-redline')) return `data-redline=${el.getAttribute('data-redline')}`;
    for (const { name, value } of el.attributes) if (name === 'data-testid' || name === 'data-part') return `${name}=${value}`;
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
  /** The box a field draws: its FieldBox when it sits in one, else itself, or the nearest painting ancestor within three levels. */
  const frameOf = (el) => {
    const fieldBox = el.closest('.plus-field');
    if (fieldBox) return fieldBox;
    if (paints(el)) return el;
    let node = el.parentElement;
    for (let i = 0; node && i < 3; i += 1, node = node.parentElement) if (paints(node)) return node;
    return el;
  };

  const INLINE = new Set(['inline', 'contents', 'none']);
  const inFlow = (el) =>
    [...el.children].filter((c) => {
      const cs = getComputedStyle(c);
      return !INLINE.has(cs.display) && cs.position !== 'absolute' && cs.position !== 'fixed' && visible(c);
    });
  const inFlowChildren = (el) => inFlow(el).length;
  /**
   * An element's box. An inline element (a link in a sentence) reports the
   * font's content area, 18 for a 14 font; its line box, the 20 its line
   * height gives, is the height a reader's eye and the grid see.
   */
  const boxOf = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const line = cs.display === 'inline' ? parseFloat(cs.lineHeight) : NaN;
    if (Number.isFinite(line) && line > r.height) {
      return { left: round(r.left), top: round(r.top - (line - r.height) / 2), width: round(r.width), height: round(line) };
    }
    return { left: round(r.left), top: round(r.top), width: round(r.width), height: round(r.height) };
  };
  /** A block of two or more rows: a column flex or a grid laying out two or more, or a block holding two or more blocks. */
  const isStack = (el) => {
    const cs = getComputedStyle(el);
    const n = inFlowChildren(el);
    if (n < 2) return false;
    if (/flex/.test(cs.display)) return cs.flexDirection.startsWith('column');
    if (/grid/.test(cs.display)) return true;
    return !/^inline/.test(cs.display);
  };
  /** How many lines of text an element sets: its text's line boxes, merged where they share a line. */
  const linesOf = (el) => {
    const rects = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) if (r.width > 0 && r.height > 0) rects.push(r);
    }
    rects.sort((a, b) => a.top - b.top);
    let lines = 0;
    let bottom = -Infinity;
    for (const r of rects) {
      if (r.top >= bottom - 1) {
        lines += 1;
        bottom = r.bottom;
      } else bottom = Math.max(bottom, r.bottom);
    }
    return lines;
  };
  const itemsOf = (el) =>
    inFlow(el).map((c) => ({ ...boxOf(c), icon: c.matches('i[class*="fa-"]'), selector: selectorOf(c), label: labelOf(c), stack: isStack(c), lines: linesOf(c) }));
  const plusClasses = (el) => [...el.classList].filter((c) => c.startsWith('plus-') || c.startsWith('fa-'));
  const isDisabled = (el) => el.disabled === true || el.getAttribute('aria-disabled') === 'true';
  const isSelected = (el) => {
    const current = el.getAttribute('aria-current');
    return (current !== null && current !== 'false') || el.getAttribute('aria-selected') === 'true';
  };
  const zOf = (cs) => (cs.position !== 'static' && cs.zIndex !== 'auto' ? Number(cs.zIndex) : null);
  /** It or an ancestor sits out of flow over the page: fixed, sticky, or absolute with a z-index. */
  const floats = (el) => {
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      const cs = getComputedStyle(node);
      if (cs.position === 'fixed' || cs.position === 'sticky') return true;
      if (cs.position === 'absolute' && cs.zIndex !== 'auto') return true;
    }
    return false;
  };

  const parseColor = (str) => {
    if (!str || CLEAR.test(str)) return null;
    const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!m) return null;
    return {
      r: Number(m[1]),
      g: Number(m[2]),
      b: Number(m[3]),
      a: m[4] !== undefined ? Number(m[4]) : 1,
    };
  };
  const compositeColor = (top, bottom) => {
    const a = top.a;
    return {
      r: Math.round(top.r * a + bottom.r * (1 - a)),
      g: Math.round(top.g * a + bottom.g * (1 - a)),
      b: Math.round(top.b * a + bottom.b * (1 - a)),
      a: 1,
    };
  };
  const resolveBackground = (el) => {
    let node = el;
    const stack = [];
    while (node && node !== document) {
      const cs = getComputedStyle(node);
      const c = parseColor(cs.backgroundColor);
      if (c && c.a > 0) {
        stack.unshift(c);
        if (c.a >= 1) break;
      }
      node = node.parentElement;
    }
    let ground = { r: 255, g: 255, b: 255, a: 1 };
    for (const layer of stack) {
      ground = compositeColor(layer, ground);
    }
    return `rgb(${ground.r}, ${ground.g}, ${ground.b})`;
  };
  const ringOf = (el, cs) => {
    if (cs.boxShadow && /0(?:px)?\s+0(?:px)?\s+0(?:px)?\s+2px/.test(cs.boxShadow)) return 2;
    if (el.classList.contains('plus-count--ring')) return 2;
    return null;
  };
  const filePartsOf = (el) => {
    if (!el.classList.contains('plus-file-item__name')) return null;
    const headEl = el.querySelector('[data-file-item-part="name-head"]');
    const tailEl = el.querySelector('[data-file-item-part="name-tail"]');
    const fullName = el.querySelector('.visually-hidden')?.textContent?.trim() ?? null;
    const headCs = headEl ? getComputedStyle(headEl) : null;
    const tailCs = tailEl ? getComputedStyle(tailEl) : null;
    return {
      fullName,
      head: headEl ? normalizeSpace(headEl.textContent) : null,
      tail: tailEl ? normalizeSpace(tailEl.textContent) : null,
      headTruncates: Boolean(headCs && headCs.textOverflow === 'ellipsis' && headCs.whiteSpace === 'nowrap'),
      tailWraps: Boolean(tailCs && tailCs.whiteSpace !== 'nowrap'),
    };
  };
  const nestedRadiusOf = (el, cs) => {
    const r = px(cs.borderTopLeftRadius);
    if (!(r > 0) || r >= 9999) return null;
    let padTop = 0;
    let padLeft = 0;
    for (let node = el.parentElement, depth = 0; node && node !== document.body && depth < 3; node = node.parentElement, depth += 1) {
      const pcs = getComputedStyle(node);
      padTop += px(pcs.paddingTop) + (drawn(pcs, 'Top') ? px(pcs.borderTopWidth) : 0);
      padLeft += px(pcs.paddingLeft) + (drawn(pcs, 'Left') ? px(pcs.borderLeftWidth) : 0);
      const pr = px(pcs.borderTopLeftRadius);
      if (pr > 0 && pr < 9999) {
        const pad = round(Math.min(padTop, padLeft));
        return pad > 0 ? { parentRadius: pr, parentPadding: pad } : null;
      }
    }
    return null;
  };

  // Navigation and lists: regions, their rows and their lists' headings.
  const REGION = 'nav, [role=navigation], [role=tablist], [role=menu], [role=listbox], [role=tree], ul, ol';
  const LIST = 'ul, ol, [role=list], [role=listbox], [role=menu], [role=tree], [role=tablist], [role=radiogroup]';
  const ITEM_ROLES = 'li, [role=tab], [role=menuitem], [role=menuitemradio], [role=menuitemcheckbox], [role=option], [role=treeitem]';
  const ACTION = 'a[href], button, [role=tab], [role=menuitem], [role=menuitemradio], [role=menuitemcheckbox], [role=option], [role=treeitem], [role=link]';
  /** The outermost region an element sits in, or null. */
  const regionOf = (el) => {
    let top = null;
    for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) if (node.matches(REGION)) top = node;
    return top;
  };
  /** How many lists deep an element sits inside its region, counting the region when it is a list. */
  const depthOf = (el, region) => {
    let depth = 0;
    if (el === region) return depth;
    for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
      if (node.matches('ul, ol, [role=list], [role=tree]')) depth += 1;
      if (node === region) break;
    }
    return depth;
  };
  /** The left of an element's first visible child or text: where its icon or text starts. */
  const leadOf = (el) => {
    for (const child of el.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        if (!child.textContent.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(child);
        const rect = [...range.getClientRects()].find((r) => r.width > 0);
        if (rect) return round(rect.left);
        continue;
      }
      if (child.nodeType !== Node.ELEMENT_NODE || !visible(child)) continue;
      const cs = getComputedStyle(child);
      if (cs.position === 'absolute' || cs.position === 'fixed') continue;
      const r = child.getBoundingClientRect();
      if (r.width <= 1 || r.height <= 1) continue; // visually hidden text
      if (cs.display === 'contents') {
        const inner = leadOf(child);
        if (inner !== null) return inner;
        continue;
      }
      return round(r.left);
    }
    return null;
  };
  /** The row a list item stands for: its first link or button outside a nested list, else the item itself. */
  const rowOf = (item) => {
    if (!item.matches('li')) return item;
    for (const action of item.querySelectorAll(ACTION)) {
      if (action.closest('li') === item && action.parentElement.closest(LIST) === item.closest(LIST)) return action;
    }
    return item;
  };
  /** The heading that labels a list: the element before it, when it is a heading or holds the list's (or its group's) label. */
  const headingOf = (list) => {
    const before = list.previousElementSibling;
    if (!before || !visible(before) || before.matches(LIST)) return null;
    if (before.matches('h1, h2, h3, h4, h5, h6, [role=heading], legend')) return before;
    const ids = [list, list.parentElement]
      .flatMap((node) => (node?.getAttribute('aria-labelledby') ?? '').split(/\s+/))
      .filter(Boolean);
    return ids.some((id) => before.id === id || before.querySelector(`[id="${CSS.escape(id)}"]`)) ? before : null;
  };
  const navOf = new Map();
  for (const item of document.body.querySelectorAll(ITEM_ROLES)) {
    if (inChrome(item) || !visible(item)) continue;
    const region = regionOf(item) ?? (item.matches('li') ? null : item.parentElement);
    if (!region) continue;
    const row = rowOf(item);
    // An item with no action of its own that holds a list is a group of rows, not a row.
    if (row === item && item.querySelector(LIST)) continue;
    if (!navOf.has(row) && visible(row)) navOf.set(row, { region, depth: depthOf(row, region), part: 'row' });
  }
  const headings = new Map();
  for (const list of document.body.querySelectorAll(LIST)) {
    if (inChrome(list) || !visible(list)) continue;
    const heading = headingOf(list);
    if (!heading) continue;
    headings.set(list, heading);
    const region = list.matches(REGION) ? (regionOf(list) ?? list) : regionOf(list);
    if (region && !navOf.has(heading)) {
      // A heading stands at the depth of the rows its list holds.
      navOf.set(heading, { region, depth: depthOf(list, region) + (list.matches('ul, ol, [role=list], [role=tree]') ? 1 : 0), part: 'title' });
    }
  }

  /** A table's first row: its first and last cells, the Section column it spans, and whether it scrolls sideways. */
  const tableOf = (el) => {
    const row = el.querySelector('tr, [role=row]');
    if (!row) return null;
    const cells = [...row.children].filter((c) => visible(c) && c.matches('th, td, [role=cell], [role=columnheader], [role=gridcell], [role=rowheader]'));
    if (!cells.length) return null;
    const edgeEl = EDGES.length ? el.parentElement?.closest(EDGES.map((c) => `.${CSS.escape(c)}`).join(', ')) : null;
    let scroller = null;
    for (let node = el.parentElement; node && node !== document.body && !scroller; node = node.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(node).overflowX)) scroller = node;
    }
    // A column laid out beside another (a filter column at the start) is the column the table sits in: its edge, not the Section's.
    let column = null;
    for (let node = el.parentElement; edgeEl && node && node !== edgeEl && node !== document.body; node = node.parentElement) {
      const host = node.parentElement;
      if (!host || host === document.body) break;
      const hcs = getComputedStyle(host);
      if (/flex|grid/.test(hcs.display) && !hcs.flexDirection.startsWith('column') && inFlowChildren(host) >= 2) column = node;
    }
    const edge = edgeEl ? edgeEl.getBoundingClientRect() : null;
    const columnBox = column ? column.getBoundingClientRect() : null;
    return {
      cells: { left: round(cells[0].getBoundingClientRect().left), right: round(cells.at(-1).getBoundingClientRect().right) },
      edge: edge ? { left: round(Math.max(edge.left, columnBox?.left ?? edge.left)), right: round(Math.min(edge.right, columnBox?.right ?? edge.right)) } : null,
      overflows: scroller ? scroller.scrollWidth > scroller.clientWidth + 0.5 : false,
    };
  };

  /** A Popup surface: the side and alignment its positioner reports, and its trigger's box. */
  const popupOf = (el) => {
    const placed = el.closest('[data-side]');
    let trigger = el.id ? document.querySelector(`[aria-controls~="${CSS.escape(el.id)}"]`) : null;
    if (!trigger) {
      const by = (el.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean)[0];
      const labelled = by ? document.getElementById(by) : null;
      if (labelled && !el.contains(labelled)) trigger = labelled;
    }
    if (!trigger) {
      const expanded = [...document.querySelectorAll('[aria-expanded="true"]')].filter((t) => !inChrome(t) && !el.contains(t) && visible(t));
      if (expanded.length === 1) [trigger] = expanded;
    }
    return {
      side: placed?.getAttribute('data-side') ?? null,
      align: placed?.getAttribute('data-align') ?? null,
      trigger: trigger && visible(trigger) ? boxOf(kindOf(trigger) === 'field' ? frameOf(trigger) : trigger) : null,
    };
  };

  // Text: what an element sets itself, and where it sits.
  const NO_TEXT = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'TITLE', 'OPTION']);
  const normalizeSpace = (t) => t.replace(/\s+/g, ' ').trim();
  /** Whether `el` is cut away from view by `clip` or `clip-path`, the usual way to hide a control from everyone but a screen reader. */
  const screenReaderOnly = (el) => {
    const cs = getComputedStyle(el);
    return /^rect\(/.test(cs.clip) || /inset\(\s*50%/.test(cs.clipPath) || el.matches('.visually-hidden, .sr-only');
  };
  /** Whether `el` or an ancestor is clipped to a pixel: text for screen readers only. */
  const clipped = (el) => {
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      const r = node.getBoundingClientRect();
      if ((r.width <= 1 || r.height <= 1) && getComputedStyle(node).overflow !== 'visible') return true;
    }
    return false;
  };
  /** The visible text nodes under `root` (its own when not `deep`), joined: not text clipped for screen readers. */
  const textNodes = (root, deep) => {
    const found = [];
    const take = (node) => {
      if (!node.textContent.trim() || clipped(node.parentElement)) return;
      const range = document.createRange();
      range.selectNodeContents(node);
      if ([...range.getClientRects()].some((r) => r.width > 1 && r.height > 1)) found.push(normalizeSpace(node.textContent));
    };
    if (deep) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) if (!NO_TEXT.has(node.parentElement?.tagName)) take(node);
    } else {
      for (const node of root.childNodes) if (node.nodeType === Node.TEXT_NODE) take(node);
    }
    return found.join(' ');
  };
  const ownTextOf = (el) => (NO_TEXT.has(el.tagName) ? '' : textNodes(el, false));
  const PHRASE = 'button, a, [role=tab], [role=button], [role=menuitem], [role=option], li, label, th, td, p, h1, h2, h3, h4, h5, h6, [role=heading], legend, summary';
  const phraseIds = new Map();
  const phraseOf = (el) => {
    let scope = el.closest(PHRASE) ?? el;
    let text = textNodes(scope, true);
    if (text.length > 120) {
      scope = el;
      text = ownTextOf(el);
    }
    if (!phraseIds.has(scope)) phraseIds.set(scope, `p${phraseIds.size + 1}`);
    return { phrase: text.slice(0, 120), phraseId: phraseIds.get(scope) };
  };
  const GROUP = 'nav, [role=navigation], [role=tablist], [role=menu]';
  const ROW = 'li, tr, [role=row], [role=listitem], [role=option], [role=treeitem]';
  // A repeated object: a row, a Card, or a form, select or menu trigger the same label can sit in separately.
  const OBJECT = `${ROW}, .plus-tile, .plus-choice-tile, .plus-field, .plus-container-card, .plus-container-section, .plus-accordion-item, form, fieldset, select, [role=combobox], [role=listbox], [role=radiogroup], [aria-haspopup]:not([aria-haspopup=false])`;
  const objectIds = new Map();
  const assignId = (map, node, prefix) => {
    if (!map.has(node)) map.set(node, `${prefix}${map.size + 1}`);
    return map.get(node);
  };
  const disclosed = new Map();
  for (const trigger of document.querySelectorAll('[aria-expanded][aria-controls]')) {
    if (trigger.getAttribute('role') === 'tab') continue;
    for (const id of trigger.getAttribute('aria-controls').split(/\s+/)) {
      const target = id ? document.getElementById(id) : null;
      if (target) assignId(disclosed, target, 'd');
    }
  }
  /** The Section a piece of text sits in, as the object id its repeats are compared by, or null. */
  const sectionId = (el) => {
    const section = el.closest('.plus-container-section');
    return section ? assignId(objectIds, section, 'o') : null;
  };
  /** Where a piece of text sits: what the exemptions for a repeat read. */
  const placeOf = (el) => {
    const group = el.closest(GROUP);
    const objects = [];
    for (let node = el.closest(OBJECT); node; node = node.parentElement?.closest(OBJECT)) objects.push(assignId(objectIds, node, 'o'));
    let disclosure = null;
    for (let node = el; node && !disclosure; node = node.parentElement) {
      if (disclosed.has(node)) disclosure = disclosed.get(node);
      else if (node.tagName === 'DETAILS') disclosure = assignId(disclosed, node, 'd');
    }
    const dialog = el.closest('[role=dialog], [role=alertdialog], .plus-dialog, .plus-modal');
    return {
      nav: Boolean(group),
      selectedNav: Boolean(group) && Boolean(el.closest('[aria-current]:not([aria-current=false]), [aria-selected=true]')),
      title: Boolean(el.closest('h1, [role=heading][aria-level="1"]')),
      rows: Boolean(el.closest(ROW)),
      section: sectionId(el),
      heading: Boolean(el.closest('h1, h2, h3, h4, h5, h6, [role=heading]')),
      tab: Boolean(el.closest('[role=tab], .plus-tab-label')),
      filter: Boolean(el.closest('.plus-filter-btn, .plus-filter-btn__label')),
      segmented: Boolean(el.closest('.plus-segmented-control')),
      description: Boolean(el.closest('[class*="-description"], [class*="__description"]')),
      // A tab is a navigation label (a view name), not an action: its words still count against a sentence.
      button: Boolean(el.closest('button, a.plus-btn, [role=button]')) && !el.closest('[role=tab]'),
      part: Boolean(within(el, 'chips')),
      dialog: dialog ? assignId(objectIds, dialog, 'g') : null,
      objects,
      disclosure,
    };
  };

  const ICON = ':scope > .plus-icon, :scope > i[class*="fa-"], :scope > svg';
  /** The size, line height and tracking each bound medium text style resolves to, read once off a probe. */
  const BOUND_STYLES = (() => {
    const probe = document.createElement('span');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none';
    probe.textContent = 'x';
    document.body.appendChild(probe);
    const resolved = ['heading-xs', 'heading-xxs', 'label-eyebrow'].map((name) => {
      probe.className = name;
      const cs = getComputedStyle(probe);
      return [cs.fontSize, cs.lineHeight, cs.letterSpacing];
    });
    probe.remove();
    return resolved;
  })();
  /** Whether the text is set in a bound style (heading xs, heading xxs or eyebrow): size, line height and tracking all match. */
  const boundStyleOf = (el) => {
    const cs = getComputedStyle(el);
    return BOUND_STYLES.some(([size, line, tracking]) => size === cs.fontSize && line === cs.lineHeight && tracking === cs.letterSpacing);
  };
  /** The list row, tile or comment this text sits in, as a key; null outside one. */
  const ITEM = 'li, [role=listitem], article.plus-comment, .plus-tile, .plus-choice-tile, .plus-container-card';
  const itemIds = new Map(); // a Map, not a WeakMap: the key count names the next item
  const itemOf = (el) => {
    let item = el.closest(ITEM);
    // A row of a list that sets no item role (Home rows are plain divs) is the list's direct child.
    for (let node = el; !item && node && node !== document.body; node = node.parentElement) if (node.parentElement?.matches('[role=list]')) item = node;
    return item;
  };
  const itemKeyOf = (el) => {
    const item = itemOf(el);
    if (!item) return null;
    if (!itemIds.has(item)) itemIds.set(item, `item${itemIds.size + 1}`);
    return itemIds.get(item);
  };
  /** The list or grid the item sits in, as a key: the items that share it are siblings. */
  const itemGroupOf = (el) => {
    const parent = itemOf(el)?.parentElement;
    return parent ? domId(parent) : null;
  };
  /**
   * Why a piece of text may be medium weight: it sits beside an icon (Body/default/medium),
   * in a field or choice label, in a table head or a title or heading part (Heading/xsmall),
   * or in an unread notification.
   */
  const textContextOf = (el) => ({
    besideIcon: Boolean(el.querySelector(ICON) || el.parentElement?.querySelector(ICON)),
    inLabel: Boolean(el.closest('label, legend, .plus-field-label, .plus-fieldset-legend, .plus-option-row--group, .plus-setting-row__label, .plus-section-message-action, .plus-section-message-text a')),
    boundStyle: boundStyleOf(el),
    inChart: Boolean(el.closest('.highcharts-container, .highcharts-tooltip-container, .plus-chart-value')),
    linkButton: Boolean(el.closest('.plus-btn--link')),
    inHead: Boolean(el.closest('th, [role=columnheader]')),
    titled: Boolean(el.closest('[class*="-title"], [class*="__title"], [class*="-heading"]')),
    unread: Boolean(el.closest('.plus-notification-item--unread')),
    inControl: Boolean(el.closest('button, a.plus-btn, [role=tab], [role=menuitem], [role=menuitemradio], [role=menuitemcheckbox], [role=option]')),
    pagination: Boolean(el.closest('.plus-pagination')),
    inMenu: Boolean(el.closest('[role=menuitem], [role=menuitemradio], [role=menuitemcheckbox], .plus-dropdown-menu')),
    itemName: itemKeyOf(el),
    itemGroup: itemGroupOf(el),
  });
  /** Text of something switched off: a disabled control, the label of one, or a disabled item or field (exempt from contrast, WCAG 1.4.3). */
  const disabledTextOf = (el) =>
    Boolean(el.closest('[disabled]:not(fieldset), [aria-disabled="true"], [data-disabled], [class*="--disabled"]') || el.closest('label')?.control?.disabled);

  /** What an element says: its own text, the phrase it sits in and where it sits; null when it sets no text. */
  const textFacts = (el) => {
    const text = ownTextOf(el);
    return text ? { text, ...phraseOf(el), place: placeOf(el), textContext: textContextOf(el), disabledText: disabledTextOf(el) } : null;
  };

  // Repeated rows and tiles: what the list-axes, row-pitch and text-inset rules read.
  const domIds = new Map();
  /** A key for a DOM node, the same for every element that names it. */
  const domId = (node) => {
    if (!domIds.has(node)) domIds.set(node, `n${domIds.size + 1}`);
    return domIds.get(node);
  };
  const flowCache = new Map();
  const flowOf = (node) => {
    if (!flowCache.has(node)) flowCache.set(node, inFlow(node));
    return flowCache.get(node);
  };
  /** The center of a leading mark: its icon when it holds one, else its box. */
  const markCenter = (kid) => {
    const icon = [...kid.querySelectorAll('i, svg, img, .plus-icon')].find(visible);
    const r = (icon ?? kid).getBoundingClientRect();
    return round(r.left + r.width / 2);
  };
  /** What a leading mark is: an avatar, an image, or an icon (a Tile or a bare glyph); `box` when it holds none. */
  const markKindOf = (kid) => {
    if (kid.matches('.plus-avatar') || kid.querySelector('.plus-avatar')) return 'avatar';
    if (kid.matches('img') || kid.querySelector('img')) return 'image';
    return kid.matches('i, svg, .plus-icon') || kid.querySelector('i, svg, .plus-icon') ? 'icon' : 'box';
  };
  /** The heights of the controls a row holds, top to bottom: rows that hold controls of different sizes show the sizes on purpose. */
  const controlHeightsOf = (el) =>
    [...el.querySelectorAll('button, input, select, textarea, a.plus-btn')].filter(visible).map((c) => round(c.getBoundingClientRect().height));
  const TRAIL_CONTROL = 'button, a, input, select, textarea, i, svg, img, .plus-tag, .plus-count, .plus-avatar';
  /**
   * The axes of a row: the center of its leading mark (a first child that sets
   * no text and is at most 64 wide), where its title starts (the first child
   * with text after it) and where its trailing child ends. Null when the row
   * has no title.
   */
  const axesOf = (el) => {
    const kids = flowOf(el);
    if (kids.length < 2) return null;
    // An avatar is a mark whether it shows a picture or initials.
    const leads = kids[0].matches('.plus-avatar') || linesOf(kids[0]) === 0;
    const mark = leads && kids[0].getBoundingClientRect().width <= 64 ? 0 : -1;
    const title = kids.findIndex((k, i) => i > mark && linesOf(k) > 0);
    if (title < 0) return null;
    const last = kids.length - 1;
    return {
      mark: mark === 0 ? markCenter(kids[0]) : null,
      // What the row is made of, so a list that mixes kinds is read per kind, and a list that shows sizes on purpose is left alone.
      kind: mark === 0 ? markKindOf(kids[0]) : 'none',
      inCode: Boolean(el.closest('pre, code')),
      controls: controlHeightsOf(el),
      title: leadOf(kids[title]) ?? round(kids[title].getBoundingClientRect().left),
      trail: last > title ? round(kids[last].getBoundingClientRect().right) : null,
      // Whether the row ends in plain words, with no control, chip or icon to line up.
      trailText: last > title && linesOf(kids[last]) > 0 && !kids[last].matches(TRAIL_CONTROL) && !kids[last].querySelector(TRAIL_CONTROL),
    };
  };
  /** The visible text's extent inside an element, as its distance from each edge of the box, or null when it sets none. */
  const textInsetOf = (el) => {
    const r = el.getBoundingClientRect();
    /** The box text is cut to: each box inside the tile that clips what runs past it (an ellipsis, a scroller). */
    const cutOf = (node) => {
      const cut = { left: -Infinity, right: Infinity };
      for (let box = node; box && box !== el; box = box.parentElement) {
        if (getComputedStyle(box).overflowX === 'visible' || getComputedStyle(box).display === 'inline') continue;
        const b = box.getBoundingClientRect();
        cut.left = Math.max(cut.left, b.left);
        cut.right = Math.min(cut.right, b.right);
      }
      return cut;
    };
    let left = Infinity;
    let right = -Infinity;
    let top = Infinity;
    let bottom = -Infinity;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent.trim() || clipped(node.parentElement)) continue;
      const cut = cutOf(node.parentElement);
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const t of range.getClientRects()) {
        const [from, to] = [Math.max(t.left, cut.left), Math.min(t.right, cut.right)];
        if (to - from <= 1 || t.height <= 1) continue;
        left = Math.min(left, from);
        right = Math.max(right, to);
        top = Math.min(top, t.top);
        bottom = Math.max(bottom, t.bottom);
      }
    }
    return left === Infinity ? null : { left: round(left - r.left), right: round(r.right - right), top: round(top - r.top), bottom: round(r.bottom - bottom) };
  };
  /**
   * Where a tile sits among its siblings: the list or grid (three or more
   * in-flow children) within three levels above it, and the path down from that
   * list's child to the tile, so the same field of each sibling shares a key.
   */
  const cohortOf = (el) => {
    const path = [];
    let node = el;
    for (let depth = 0; depth < 3 && node.parentElement && node.parentElement !== document.body; depth += 1) {
      const parent = node.parentElement;
      if (flowOf(parent).length >= 3) return { key: `${domId(parent)}:${path.join('.')}`, grid: getComputedStyle(parent).display.includes('grid') };
      path.unshift([...parent.children].indexOf(node));
      node = parent;
    }
    return null;
  };
  /**
   * The action beside a heading in a Card, when the two are not items of one
   * flex row (which `center-line` reads): the first button, at the nearest
   * level above the heading that holds one, that starts at the heading's right
   * and shares some of its height.
   */
  const headerActionOf = (el) => {
    if (!el.matches('h1, h2, h3, h4, h5, h6, [role=heading]')) return null;
    const card = el.closest('.plus-container-card');
    if (!card) return null;
    const h = el.getBoundingClientRect();
    for (let node = el.parentElement; node && node !== card.parentElement; node = node.parentElement) {
      const action = [...node.querySelectorAll('button, [role=button], a.plus-btn')].find((b) => {
        if (el.contains(b) || !visible(b)) return false;
        const r = b.getBoundingClientRect();
        return r.left >= h.right - 1 && r.top < h.bottom && r.bottom > h.top;
      });
      if (!action) continue;
      const own = [...node.children].find((c) => c.contains(el));
      const there = [...node.children].find((c) => c.contains(action));
      const cs = getComputedStyle(node);
      const oneRow = own && there && own !== there && /flex/.test(cs.display) && cs.flexDirection === 'row' && cs.flexWrap === 'nowrap';
      return oneRow ? null : { ...boxOf(action), label: labelOf(action) };
    }
    return null;
  };

  /**
   * How the Frame's Page fits: the room it has, how wide its content is, what
   * reaches farthest past it when it scrolls sideways, and each Primary with how
   * much of it lies past the box that cuts it off. Null for anything else.
   */
  const pageFitOf = (el) => {
    if (!SELECTORS.framePage || !el.matches(SELECTORS.framePage)) return null;
    const page = el.getBoundingClientRect();
    // The page's whole box: a scrollbar that takes room on a desktop is not content running past it.
    const room = el.offsetWidth;
    /** The box that cuts `node` off sideways: a scroller of its own, else the page. */
    const cutBy = (node) => {
      for (let box = node.parentElement; box && box !== el; box = box.parentElement) if (getComputedStyle(box).overflowX !== 'visible') return box;
      return el;
    };
    const named = (node) => ({ selector: selectorOf(node), label: labelOf(node) });
    let widest = null;
    if (el.scrollWidth > room) {
      let right = page.left + room;
      for (const node of el.querySelectorAll('*')) {
        const r = node.getBoundingClientRect();
        if (r.right <= right || !visible(node) || node.closest('svg') || cutBy(node) !== el) continue;
        right = r.right;
        widest = named(node);
      }
    }
    const hidden = [...el.querySelectorAll(SELECTORS.primaries)].filter(visible).map((node) => {
      const r = node.getBoundingClientRect();
      const box = cutBy(node).getBoundingClientRect();
      return { ...named(node), cut: Math.max(0, r.right - Math.min(box.right, page.left + room), Math.max(box.left, page.left) - r.left) };
    }).filter((action) => action.cut > 0);
    return { room, content: el.scrollWidth, widest, hidden };
  };

  const STACKED = '.plus-container-section, .plus-container-card';
  const PAGE_BODY = '.plus-container-page, .plus-container-page-content';

  // Icons beside words, and checkboxes and radios beside their labels, by what each draws.
  const MARK = 'i[class*="fa-"], input[type=checkbox], input[type=radio]';
  /** How far, in px, words may start from a mark and still be read with it. */
  const BESIDE = 16;
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const fontAt = (cs, size) => `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`;
  /** Where the capitals' middle sits on a line of text whose rect is `rect`. */
  const capMiddle = (cs, rect) => {
    const size = parseFloat(cs.fontSize);
    // The baseline sits the font's ascent below the text's rect, rounded as the browser lays it out: so it is read at the text's own size.
    pen.font = fontAt(cs, size);
    const baseline = rect.top + pen.measureText('H').fontBoundingBoxAscent;
    // The capitals' height is read large, since at its own size a glyph's edges can round to whole pixels.
    pen.font = fontAt(cs, 1000);
    return baseline - (pen.measureText('H').actualBoundingBoxAscent * size) / 2000;
  };
  const inks = new Map();
  /** The middle of a glyph's drawing from where it starts on its baseline, in px both ways, read from a large drawing: at its own size some systems round a glyph's edges to whole pixels. */
  const glyphMiddle = (font, size, glyph) => {
    const key = `${font}|${glyph}`;
    if (!inks.has(key)) {
      const times = 512 / size;
      const canvas = pen.canvas;
      canvas.width = 1024;
      canvas.height = 1024;
      pen.font = font;
      pen.scale(times, times);
      pen.fillText(glyph, size / 4, size * 1.25);
      const { data } = pen.getImageData(0, 0, 1024, 1024);
      let top = null;
      let bottom = 0;
      let left = 1024;
      let right = 0;
      for (let at = 3; at < data.length; at += 4) {
        if (data[at] < 128) continue;
        const y = Math.floor(at / 4096);
        const x = (at >> 2) % 1024;
        top ??= y;
        bottom = y + 1;
        left = Math.min(left, x);
        right = Math.max(right, x + 1);
      }
      pen.setTransform(1, 0, 0, 1, 0, 0);
      inks.set(key, top === null ? null : { x: (left + right) / 2 / times - size / 4, y: (top + bottom) / 2 / times - size * 1.25 });
    }
    return inks.get(key);
  };
  /** The middle of what an icon draws, `x` and `y` on the page, by standing a real element in for `::before`, or null. */
  const iconCenter = (icon) => {
    const before = getComputedStyle(icon, '::before');
    const glyph = before.content.match(/"((?:[^"\\]|\\.)*)"/)?.[1];
    if (!glyph) return null;
    const size = parseFloat(before.fontSize);
    const font = `${before.fontStyle} ${before.fontWeight} ${before.fontSize} ${before.fontFamily}`;
    if (!document.fonts.check(font, glyph)) return null;
    const standIn = document.createElement('span');
    standIn.textContent = glyph;
    const { left, letterSpacing, lineHeight, position, scale, top: nudge, translate } = before;
    Object.assign(standIn.style, { font: 'inherit', fontSize: before.fontSize, left, letterSpacing, lineHeight, position, scale, top: nudge, translate });
    const baseline = document.createElement('span');
    Object.assign(baseline.style, { display: 'inline-block', width: '0', height: '0' });
    standIn.append(baseline);
    const style = icon.getAttribute('style');
    const { top } = icon.getBoundingClientRect();
    icon.style.cssText += ';--fa: ""';
    icon.append(standIn);
    // Read from the icon's own top: the stand-in can reflow the row, which moves the icon while it is in.
    const line = top + baseline.getBoundingClientRect().bottom - icon.getBoundingClientRect().top;
    const start = standIn.getBoundingClientRect().left;
    standIn.remove();
    if (style === null) icon.removeAttribute('style');
    else icon.setAttribute('style', style);
    const middle = glyphMiddle(font, size, glyph);
    const drawnAt = parseFloat(before.scale) || 1;
    return middle === null ? null : { x: start + middle.x * drawnAt, y: line + middle.y * drawnAt };
  };
  /** Whether words are scrolled or cut out of sight under a box the mark is not in: what is drawn there is something else. */
  const scrolledAway = (holder, rect, mark) => {
    const y = rect.top + rect.height / 2;
    for (let node = holder.parentElement; node && node !== document.body && !node.contains(mark); node = node.parentElement) {
      if (getComputedStyle(node).overflowY === 'visible') continue;
      const box = node.getBoundingClientRect();
      if (y < box.top || y > box.bottom) return true;
    }
    return false;
  };
  /** Whether a mark is turned or flipped, itself or by a part round it: it is not drawn where its font draws it upright. */
  const turned = (el) => {
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      const cs = getComputedStyle(node);
      if (cs.rotate !== 'none') return true;
      if (cs.transform === 'none') continue;
      const { a, b, c, d } = new DOMMatrixReadOnly(cs.transform);
      if (b !== 0 || c !== 0 || a < 0 || d < 0) return true;
    }
    return false;
  };
  /** The first line of the words a mark is read with: the nearest on its row, within three levels up. */
  const wordsBeside = (mark, box) => {
    let node = mark.parentElement;
    for (let up = 0; node && node !== document.body && up < 3; up += 1, node = node.parentElement) {
      let best = null;
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      for (let text = walker.nextNode(); text; text = walker.nextNode()) {
        const holder = text.parentElement;
        // A count riding on a mark is out of flow: it is not words beside it.
        if (!text.textContent.trim() || mark.contains(text) || !visible(holder) || screenReaderOnly(holder) || getComputedStyle(holder.parentElement).position === 'absolute' || getComputedStyle(holder).position === 'absolute') continue;
        const range = document.createRange();
        range.selectNodeContents(text);
        // A label of several lines is read by its first.
        const rect = [...range.getClientRects()].find((r) => r.width > 1);
        if (!rect || scrolledAway(holder, rect, mark)) continue;
        const gap = Math.max(rect.left - box.right, box.left - rect.right);
        if (gap < -0.5 || gap > BESIDE || rect.top >= box.bottom || rect.bottom <= box.top) continue;
        if (!best || gap < best.gap) best = { gap, rect, holder };
      }
      if (best) return best;
    }
    return null;
  };
  /** Whether a mark sits on the middle of the block of lines beside it, the branch of their shared parent that holds its words. */
  const centeredOnBlock = (mark, box, holder) => {
    let block = holder;
    while (block.parentElement && !block.parentElement.contains(mark)) block = block.parentElement;
    // The words' own lines count too: something beside them, centered on the two, joins them into one line of the block.
    if (block.contains(mark) || Math.max(linesOf(block), linesOf(holder)) < 2) return false;
    const r = block.getBoundingClientRect();
    return Math.abs(box.top + box.height / 2 - (r.top + r.height / 2)) <= 2;
  };
  function column(mark, lists, box, words) {
    // A menu or a table holds its whole column, though its rows may sit in several short lists.
    const list = mark.closest('nav, table, [role=menu], [role=listbox], [role=tree]') ?? mark.closest('ul, ol');
    if (!list) return {};
    if (!lists.has(list)) lists.set(list, lists.size + 1);
    return { list: lists.get(list), x: round(box.left + box.width / 2), wordsX: round(words.left) };
  }
  function iconPairs() {
    const found = [];
    const lists = new Map();
    for (const mark of document.body.querySelectorAll(MARK)) {
      if (inChrome(mark) || !visible(mark)) continue;
      const box = mark.getBoundingClientRect();
      if (box.width < 4 || box.height < 4 || turned(mark)) continue;
      const words = wordsBeside(mark, box);
      if (!words) continue;
      // A mark in a tile or a disc taller than the line is centered on its block by design, not on a line.
      const tile = mark.parentElement;
      if (paints(tile) && tile.getBoundingClientRect().height > words.rect.height * 1.5) continue;
      // So is an icon centered on a row of two or more lines. A checkbox or radio still takes its label's first line.
      if (mark.tagName !== 'INPUT' && centeredOnBlock(mark, box, words.holder)) continue;
      const drawnMiddle = mark.tagName === 'INPUT' ? box.top + box.height / 2 : (iconCenter(mark)?.y ?? null);
      if (drawnMiddle === null) continue;
      const cs = getComputedStyle(words.holder);
      found.push({
        icon: mark,
        pair: {
          selector: selectorOf(mark),
          label: labelOf(words.holder),
          mark: round(drawnMiddle),
          words: round(capMiddle(cs, words.rect)),
          box: boxOf(mark),
          // Where a leading mark sits across, for marks in one column of one list.
          ...(box.right <= words.rect.left + 0.5 && column(mark, lists, box, words.rect)),
        },
      });
    }
    return found;
  }
  /** The one icon a button holds and nothing else a reader sees, or null. */
  const onlyIcon = (button) => {
    const icons = button.querySelectorAll('i[class*="fa-"]');
    if (icons.length !== 1) return null;
    const said = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
    for (let text = said.nextNode(); text; text = said.nextNode()) {
      if (text.textContent.trim() && visible(text.parentElement) && !screenReaderOnly(text.parentElement)) return null;
    }
    // A count or a dot beside the icon makes the button a different shape, and off center on purpose.
    const others = [...button.querySelectorAll('*')].filter((el) => !el.contains(icons[0]) && !icons[0].contains(el) && visible(el) && !screenReaderOnly(el));
    return others.length ? null : icons[0];
  };
  /** How far a lone icon's drawing is from the middle of its button. */
  const iconInButton = (button) => {
    const icon = onlyIcon(button);
    if (!icon) return null;
    const cs = getComputedStyle(icon);
    // A turned glyph is not drawn where its font draws it upright.
    if (cs.transform !== 'none' || cs.rotate !== 'none') return null;
    const center = iconCenter(icon);
    if (!center) return null;
    const box = button.getBoundingClientRect();
    return {
      glyph: [...icon.classList].find((c) => /^fa-(?!solid|regular|brands)/.test(c)) ?? '',
      x: Math.round((center.x - (box.left + box.width / 2)) * 100) / 100,
      y: Math.round((center.y - (box.top + box.height / 2)) * 100) / 100,
    };
  };
  /**
   * Which presses 11 from the middle of a button reach it (short of 12, since a press on the line between two stacked areas rounds to the lower one): all four is a press area of 24 by 24, whether
   * the box draws it or a part reaches past its box. It scrolls the button into view, so it runs last.
   */
  const pressReach = (button) => {
    const moved = [];
    for (let node = button.parentElement; node; node = node.parentElement) moved.push([node, node.scrollLeft, node.scrollTop]);
    button.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const box = button.getBoundingClientRect();
    const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
    const reaches = ([across, down]) => button.contains(document.elementFromPoint(x + across, y + down));
    // A button something else covers, a shut drawer's or a toast's, cannot be pressed at all.
    const reached = reaches([0, 0]) ? [[-11, 0], [11, 0], [0, -11], [0, 11]].filter(reaches).length : null;
    for (const [node, left, top] of moved) node.scrollTo({ left, top, behavior: 'instant' });
    return reached;
  };
  // Pass one: what to measure. A control's drawn box stands in for the control.
  const picked = new Map();
  const textOnly = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest('svg') || inChrome(el) || !visible(el)) continue;
    const kind = kindOf(el);
    if (kind) {
      // An input clipped to a pixel (a honeypot, a screen-reader-only control) is no field a reader sees.
      if (kind === 'field' && (clipped(el) || screenReaderOnly(el))) continue;
      const box = kind === 'field' ? frameOf(el) : el;
      if (!picked.has(box) || !picked.get(box).control) picked.set(box, { control: kind, source: el });
      continue;
    }
    if (picked.has(el) || el.matches(WRAPPER)) continue;
    const cs = getComputedStyle(el);
    const wanted =
      el.hasAttribute('data-redline') ||
      /flex|grid/.test(cs.display) ||
      [...el.classList].some((c) => PICK.has(c)) ||
      navOf.has(el) ||
      el.matches(REGION) ||
      el.matches('table, [role=table], [role=grid], [role=treegrid]') ||
      el.matches('h1, h2, h3, h4, h5, h6, [role=heading]') ||
      headings.has(el) ||
      cs.boxShadow !== 'none' ||
      zOf(cs) !== null ||
      isSelected(el);
    if (wanted) picked.set(el, { control: null, source: el });
    else if (ownTextOf(el)) textOnly.push(el);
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
    const nav = navOf.get(el) ?? navOf.get(source);
    const heading = headings.get(el);
    const isTable = el.matches('table, [role=table], [role=grid], [role=treegrid]');
    const said = textFacts(source);
    const isPopup = POPUPS.some((c) => el.classList.contains(c));
    const row = flex && !cs.flexDirection.startsWith('column') && cs.flexWrap === 'nowrap' && !control;
    const filled = !control && !CLEAR.test(cs.backgroundColor);
    const nestedRadius = nestedRadiusOf(el, cs);
    const fileParts = filePartsOf(el) ?? filePartsOf(source);
    out.push({
      id: ids.get(el),
      parent,
      direct,
      selector: selectorOf(el),
      label: labelOf(source),
      tag: source.tagName.toLowerCase(),
      role: source.getAttribute('role'),
      level: source.getAttribute('aria-level'),
      hook: hookOf(el) ?? hookOf(source),
      box: boxOf(el),
      display: cs.display,
      direction: flex ? (cs.flexDirection.startsWith('column') ? 'column' : 'row') : null,
      wrap: flex && cs.flexWrap !== 'nowrap',
      rowGap: px(cs.rowGap),
      columnGap: px(cs.columnGap),
      inset: SIDES.map((side) => round(px(cs[`padding${side}`]) + (framed(cs) ? px(cs[`border${side}Width`]) : 0))),
      // A clear border still takes its width off the padding (InlineEdit's read view), and a choice tile grows its border when selected: the rules read both beside the inset.
      clearBorder: SIDES.map((side) => (parseFloat(cs[`border${side}Width`]) > 0 && cs[`border${side}Style`] !== 'none' && !drawn(cs, side) ? px(cs[`border${side}Width`]) : 0)),
      borderWidth: SIDES.map((side) => (cs[`border${side}Style`] !== 'none' ? px(cs[`border${side}Width`]) : 0)),
      children: inFlowChildren(el),
      positioned: cs.position === 'absolute' || cs.position === 'fixed',
      control,
      classes: [...new Set([...plusClasses(el), ...plusClasses(source)])],
      position: cs.position,
      zIndex: zOf(cs),
      shadow: cs.boxShadow !== 'none' ? cs.boxShadow : null,
      floats: floats(el),
      disabled: isDisabled(source),
      selected: isSelected(source),
      align: /flex|grid/.test(cs.display) ? cs.alignItems : null,
      items: /flex|grid/.test(cs.display) || el.matches(LIST) ? itemsOf(el) : null,
      // A row of a repeated list: the list it sits in and its three axes.
      listId: row && el.parentElement && flowOf(el.parentElement).length >= 3 ? domId(el.parentElement) : null,
      axes: row && el.parentElement && flowOf(el.parentElement).length >= 3 ? axesOf(el) : null,
      // The Page a Section or Card stacks in: the blocks that share it are read as one column.
      stackId: el.matches(STACKED) && el.parentElement?.matches(PAGE_BODY) ? domId(el.parentElement) : null,
      filled,
      cohort: filled && r.width <= 400 ? cohortOf(el)?.key ?? null : null,
      // The tiles are cells of one grid: only then is a shared width or line count meant.
      cohortGrid: filled && r.width <= 400 ? cohortOf(el)?.grid ?? false : false,
      textInset: filled && r.width <= 400 ? textInsetOf(el) : null,
      headerAction: headerActionOf(source),
      nav: nav ? { region: ids.get(nav.region) ?? null, depth: nav.depth, part: nav.part } : null,
      lead: nav ? leadOf(navOf.has(el) ? el : source) : null,
      heading: heading ? { ...boxOf(heading), label: labelOf(heading), id: ids.get(heading) ?? null } : null,
      table: isTable ? tableOf(el) : null,
      popup: isPopup ? popupOf(el) : null,
      pageFit: pageFitOf(el),
      fontWeight: cs.fontWeight,
      fontSize: px(cs.fontSize),
      lineHeight: cs.lineHeight === 'normal' ? null : px(cs.lineHeight),
      fontVariantNumeric: cs.fontVariantNumeric,
      padding: SIDES.map((side) => px(cs[`padding${side}`])),
      // A list item that holds its own list: a group of rows, not a row.
      group: el.tagName === 'LI' && Boolean(el.querySelector(LIST)),
      // A line drawn on one side only, between rows: it adds its width to the box.
      divider: drawn(cs, 'Top') !== drawn(cs, 'Bottom') ? px(drawn(cs, 'Top') ? cs.borderTopWidth : cs.borderBottomWidth) : 0,
      // An inline box does not set the height of the line it sits in.
      inline: cs.display === 'inline',
      padBlock: round((px(cs.paddingTop) + px(cs.paddingBottom)) / 2),
      padX: round((px(cs.paddingLeft) + px(cs.paddingRight)) / 2),
      radius: px(cs.borderTopLeftRadius),
      color: cs.color,
      background: resolveBackground(el),
      whiteSpace: cs.whiteSpace,
      textOverflow: cs.textOverflow,
      ring: ringOf(el, cs),
      isDot: el.classList.contains('plus-count--dot') || source.classList.contains('plus-count--dot'),
      framed: Boolean(paints(el)),
      ownRadius: Boolean(within(el, 'ownRadius')),
      // Where a corner is meant to differ from the control's radius: the Sidebar rounds its rows (not its logo toggle or Inbox bell), a split button's seam is square.
      inSidebar: Boolean(within(el, 'sidebarRows')),
      inSidebarArea: Boolean(within(el, 'sidebarArea')),
      splitJoined: Boolean(el.parentElement?.classList.contains('plus-split-btn') && el.matches(':last-child')),
      inTableRow: Boolean(source.closest('tr, [role=row]') || el.closest('tr, [role=row]')),
      inTableHead: Boolean(source.closest('th, [role=columnheader]')),
      inPagination: Boolean(source.closest('.plus-pagination')),
      inHeaderRow: Boolean(within(source, 'headerRows')),
      inActionBar: Boolean(within(source, 'actionBars')),
      inClipTrack: Boolean(within(source, 'clipTracks')),
      inPopup: Boolean(within(source, 'inlinePopups')),
      bullets: Boolean(nav && getComputedStyle(source.matches('li') ? source : (source.closest('li') ?? source)).listStyleType !== 'none' && source.closest('li')),
      inToolbar: Boolean(source.closest('[role=toolbar]') || el.closest('[role=toolbar]')),
      outline: {
        width: px(cs.outlineWidth),
        offset: px(cs.outlineOffset),
        style: cs.outlineStyle,
      },
      ...(nestedRadius ?? {}),
      ...(fileParts ? { fileParts } : {}),
      text: null,
      ...said,
    });
  }
  // Text-only elements: parented to the nearest element measured above, never one of the layout rules' own.
  textOnly.forEach((el, i) => {
    const cs = getComputedStyle(el);
    let parent = null;
    for (let node = el.parentElement; node && !parent; node = node.parentElement) parent = ids.get(node) ?? null;
    const said = textFacts(el);
    out.push({
      id: `t${i + 1}`,
      parent,
      textOnly: true,
      selector: selectorOf(el),
      label: said.text.slice(0, 60),
      tag: el.tagName.toLowerCase(),
      role: el.getAttribute('role'),
      level: el.getAttribute('aria-level'),
      hook: hookOf(el),
      classes: plusClasses(el),
      disabled: isDisabled(el),
      box: boxOf(el),
      fontWeight: cs.fontWeight,
      fontSize: px(cs.fontSize),
      lineHeight: cs.lineHeight === 'normal' ? null : px(cs.lineHeight),
      fontVariantNumeric: cs.fontVariantNumeric,
      padX: round((px(cs.paddingLeft) + px(cs.paddingRight)) / 2),
      radius: px(cs.borderTopLeftRadius),
      color: cs.color,
      background: resolveBackground(el),
      whiteSpace: cs.whiteSpace,
      textOverflow: cs.textOverflow,
      inline: cs.display === 'inline',
      ...said,
    });
  });
  const byId = new Map(out.map((e) => [e.id, e]));
  for (const [el, { control, source }] of picked) {
    if (control !== 'button') continue;
    const drawn = iconInButton(source);
    if (drawn) byId.get(ids.get(el)).iconDrawn = drawn;
    const closes = source.matches('.plus-close-btn, .plus-tag__remove') || /\bfa-xmark\b/.test(onlyIcon(source)?.className ?? '');
    if (closes && !source.disabled) byId.get(ids.get(el)).pressReach = pressReach(source);
  }
  for (const { icon, pair } of iconPairs()) {
    let owner = null;
    for (let node = icon; node && !owner; node = node.parentElement) owner = ids.get(node) ?? null;
    const entry = out.find((e) => e.id === owner) ?? out.find((e) => !e.textOnly);
    if (entry) (entry.pairs ??= []).push(pair);
  }
  return out;
}
