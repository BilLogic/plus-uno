/**
 * What a docs example must be true of, separated from the browser.
 *
 * Two faults every story test passed, both seen only by eye on the docs page: a
 * Dialog on its own sat against its canvas's left edge, and a scaled stage cut a
 * Do and Don't example's shadow in a straight line. A docs page is not a story,
 * so nothing measured either one. `check:docs-example-fit` does, in a browser;
 * this file holds the in-page measurement and the judgment, so `test:scripts` can
 * exercise the judgment without one.
 *
 * A third fault got past both: an open popup or menu is `position: fixed`, so no
 * stage or well clips it, and it painted over the next card and off the page.
 *
 * SCOPE, on purpose. Centering and shadows: Do and Don't examples and canvases
 * that show a Dialog. Measuring every canvas for those would flag examples that sit
 * at a side or clip by design, and a check that cries wolf gets ignored. Open
 * layers (popup, menu, tooltip, picker): every canvas.
 */

/** A centered stage may differ by this much between its two gaps: rounding and a scrollbar's half-px. */
const OFF_CENTER = 2;
/** A box this far past its canvas is not seen to be cut. */
const CUT = 1;
/** An open layer this far out of its picture shows it. */
const SPILL = 2;
/**
 * How dark a shadow may still be where a clip ends it. Over the docs' off-white
 * ground 4% is about ten levels of 255; above it the straight line shows.
 */
const VISIBLE_INK = 0.04;

/**
 * @typedef {{left:number,top:number,right:number,bottom:number}} Box
 *
 * @typedef {object} Stage  the box that should sit centered
 * @property {string} label
 * @property {Box} box
 * @property {Box} canvas  the canvas's content box
 *
 * @typedef {object} Dialog  a Dialog and the canvas that shows it
 * @property {string} label
 * @property {Box} box
 * @property {Box} canvas  the canvas's border box
 *
 * @typedef {object} Shadow
 * @property {string} label
 * @property {string} boxShadow  computed value
 * @property {number} scale  how far a transform scales the element's own px
 * @property {Box} box
 * @property {Partial<Box>} clip  the nearest edge, per side, past which nothing paints
 *
 * @typedef {object} Layer  an open floating layer and the picture that shows it
 * @property {string} label
 * @property {Box} box
 * @property {Box} canvas  the canvas's border box; a side it scrolls along is left out
 *
 * @typedef {object} PageMeasurement
 * @property {string} page
 * @property {number} width
 * @property {Stage[]} stages
 * @property {Dialog[]} dialogs
 * @property {Shadow[]} shadows
 * @property {Layer[]} layers
 */

/** The share of a standard normal below `z` (Abramowitz and Stegun 7.1.26). */
function below(z) {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const erfc = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-x * x);
  return z < 0 ? erfc / 2 : 1 - erfc / 2;
}

/** The layers of a computed `box-shadow` that paint outside the box. */
function layers(value) {
  if (!value || value === 'none') return [];
  return value
    .split(/,(?![^(]*\))/)
    .filter((layer) => !/\binset\b/.test(layer))
    .map((layer) => {
      const color = layer.match(/[a-z-]+\([^)]*\)/i)?.[0] ?? '';
      const stated = color.match(/(?:rgba\([^,]+,[^,]+,[^,]+,|\/)\s*([\d.]+%?)\s*\)/)?.[1];
      const alpha = stated === undefined ? 1 : parseFloat(stated) / (stated.endsWith('%') ? 100 : 1);
      const [x = 0, y = 0, blur = 0, spread = 0] = (layer.replace(color, '').match(/-?[\d.]+px/g) ?? []).map(parseFloat);
      return { alpha, x, y, blur, spread };
    });
}

/**
 * How dark the shadow still is, 0 to 1, at `distance` px past one side of its
 * box. A CSS blur is a Gaussian of half the blur radius; layers add up.
 */
export function shadowInk(value, side, distance) {
  return layers(value).reduce((ink, { alpha, x, y, blur, spread }) => {
    const edge = spread + { left: -x, right: x, top: -y, bottom: y }[side];
    if (!blur) return ink + (distance < edge ? alpha : 0);
    return ink + alpha * below((edge - distance) / (blur / 2));
  }, 0);
}

/** The sides where a clip ends a shadow that is still dark enough to see, with how dark. */
export function cutShadow({ boxShadow, scale = 1, box, clip }) {
  const room = {
    left: clip.left === undefined ? Infinity : box.left - clip.left,
    top: clip.top === undefined ? Infinity : box.top - clip.top,
    right: clip.right === undefined ? Infinity : clip.right - box.right,
    bottom: clip.bottom === undefined ? Infinity : clip.bottom - box.bottom,
  };
  return Object.fromEntries(
    Object.entries(room)
      // A side already past the edge is scrolled or hidden away, not a cut shadow.
      .filter(([, gap]) => gap >= -CUT && gap !== Infinity)
      .map(([side, gap]) => [side, shadowInk(boxShadow, side, Math.max(0, gap) / scale)])
      .filter(([, ink]) => ink > VISIBLE_INK),
  );
}

/** The sides of a Dialog that hang past its canvas, in px. */
export function overCanvas({ box, canvas }) {
  return Object.fromEntries(
    Object.entries({ left: canvas.left - box.left, right: box.right - canvas.right }).filter(([, past]) => past > CUT),
  );
}

/** The sides of an open layer that hang out of its picture, in px. */
export function spills({ box, canvas }) {
  return Object.fromEntries(
    Object.entries({
      left: canvas.left - box.left,
      top: canvas.top - box.top,
      right: box.right - canvas.right,
      bottom: box.bottom - canvas.bottom,
    }).filter(([, past]) => past > SPILL),
  );
}

/** The two side gaps of a stage that is not centered, or null. */
export function offCenter({ box, canvas }) {
  const left = box.left - canvas.left;
  const right = canvas.right - box.right;
  return Math.abs(left - right) > OFF_CENTER ? { left, right } : null;
}

/**
 * Everything wrong with the measured pages, as lines for a CI log. One line per
 * page and example, naming every width it fails at.
 * @param {PageMeasurement[]} measurements
 */
export function exampleFitFailures(measurements) {
  const found = new Map();
  const add = (key, width, detail) => {
    const entry = found.get(key) ?? { widths: new Set(), detail };
    entry.widths.add(width);
    found.set(key, entry);
  };
  for (const { page, width, stages, dialogs, shadows, layers = [] } of measurements) {
    for (const layer of layers) {
      const past = Object.entries(spills(layer));
      if (past.length) add(`${page}: ${layer.label} spills out of its picture`, width, past.map(([side, px]) => `${Math.round(px)}px past the ${side}`).join(', '));
    }
    for (const dialog of dialogs) {
      const past = Object.entries(overCanvas(dialog));
      if (past.length) add(`${page}: ${dialog.label} is cut off`, width, past.map(([side, px]) => `${Math.round(px)}px past the ${side}`).join(', '));
    }
    for (const stage of stages) {
      const gap = offCenter(stage);
      if (gap) add(`${page}: ${stage.label} sits off center`, width, `${Math.round(gap.left)}px left, ${Math.round(gap.right)}px right`);
    }
    for (const shadow of shadows) {
      const cut = Object.entries(cutShadow(shadow));
      if (cut.length) add(`${page}: ${shadow.label} has its shadow cut off`, width, cut.map(([side, ink]) => `${side}, still ${Math.round(ink * 100)}% dark`).join('; '));
    }
  }
  return [...found].map(([what, { widths, detail }]) => `${what} @${[...widths].sort((a, b) => a - b).join(',')} (${detail})`);
}

/**
 * The in-page script. Returned as a string so Playwright can run it with
 * `page.evaluate`.
 *
 * A canvas is a `.docs-story` or a Do and Don't card's example area. In one that
 * shows a Dialog, the stage is the first box on the way down to the Dialog that
 * is narrower than the canvas, and only while it is alone at every level: two
 * pictures side by side are a row, not a stage. A shadow counts as cut only by a
 * clip the docs draw; a component clipping inside itself is the component's rule.
 */
export function measureScript() {
  return `(async () => {
    const pick = (r) => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
    const px = (v) => parseFloat(v) || 0;
    const shown = (el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.opacity !== '0' && s.position !== 'fixed';
    };
    const content = (el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return { left: r.left + px(s.borderLeftWidth) + px(s.paddingLeft), right: r.right - px(s.borderRightWidth) - px(s.paddingRight), top: r.top, bottom: r.bottom };
    };
    // A clip a component draws on itself, inside its canvas: the docs page around it is often in plus- Tabs, which is not that.
    const componentClip = (a, canvas) => {
      if (!canvas.contains(a)) return false;
      for (let e = a; e && e !== canvas; e = e.parentElement) if (/(^|\\s)plus-/.test(e.getAttribute('class') || '')) return true;
      return false;
    };
    const names = new Map();
    const label = (canvas, kind) => {
      if (!names.has(canvas)) {
        const id = canvas.querySelector('[id^="story--"]')?.id.replace(/^story--/, '').replace(/(--primary)?-inner$/, '');
        const card = canvas.closest('.sb-ds-dodont-card');
        const caption = card?.querySelector('figcaption')?.textContent.trim().slice(0, 60);
        const n = names.size + 1;
        names.set(canvas, card ? 'Do/Don\\'t example "' + caption + '"' : 'example ' + (id || n));
      }
      return names.get(canvas) + ' ' + kind;
    };
    const pictures = [...document.querySelectorAll('.sbdocs .sb-ds-dodont-card__well, .sbdocs .docs-story')];
    const canvases = pictures.filter((c) => c.matches('.sb-ds-dodont-card__well') || c.querySelector('.plus-dialog'));
    const stages = [];
    const cut = [];
    const shadows = [];
    for (const canvas of canvases) {
      const dialogs = [...canvas.querySelectorAll('.plus-dialog')].filter(shown);
      for (const dialog of dialogs) cut.push({ label: label(canvas, 'Dialog'), box: pick(dialog.getBoundingClientRect()), canvas: pick(canvas.getBoundingClientRect()) });
      if (dialogs.length === 1) {
        const path = [];
        for (let el = dialogs[0]; el && el !== canvas; el = el.parentElement) path.unshift(el);
        const room = content(canvas);
        const scrolls = canvas.scrollWidth > canvas.clientWidth + 1;
        const alone = (el) => [...el.parentElement.children].every((other) => other === el || !shown(other));
        for (const el of path) {
          if (!alone(el)) break;
          const r = el.getBoundingClientRect();
          // A \`display: contents\` wrapper draws no box of its own.
          if (!r.width || r.width >= room.right - room.left - 1) continue;
          if (!scrolls) stages.push({ label: label(canvas, 'Dialog'), box: pick(r), canvas: room });
          break;
        }
      }
      for (const el of canvas.querySelectorAll('*')) {
        const boxShadow = getComputedStyle(el).boxShadow;
        if (boxShadow === 'none' || !shown(el)) continue;
        const clip = {};
        for (let a = el.parentElement; a && !a.matches('.sbdocs-content, body'); a = a.parentElement) {
          // Past a component's own clip the shadow is already gone (a cropper's scrim), so the docs' clips no longer matter.
          if (componentClip(a, canvas) && (getComputedStyle(a).overflowX !== 'visible' || getComputedStyle(a).overflowY !== 'visible')) break;
          const s = getComputedStyle(a);
          const x = s.overflowX !== 'visible';
          const y = s.overflowY !== 'visible';
          if (!x && !y) continue;
          const r = a.getBoundingClientRect();
          const scale = a.offsetWidth ? r.width / a.offsetWidth : 1;
          const margin = s.overflowX === 'clip' || s.overflowY === 'clip' ? px(s.overflowClipMargin.replace(/^[a-z-]+ /, '')) * scale : 0;
          const edge = {
            left: r.left + px(s.borderLeftWidth) - margin,
            right: r.right - px(s.borderRightWidth) + margin,
            top: r.top + px(s.borderTopWidth) - margin,
            bottom: r.bottom - px(s.borderBottomWidth) + margin,
          };
          // A box that does scroll along an axis shows the rest by scrolling.
          const scrollsX = /auto|scroll/.test(s.overflowX) && a.scrollWidth > a.clientWidth + 1;
          const scrollsY = /auto|scroll/.test(s.overflowY) && a.scrollHeight > a.clientHeight + 1;
          if (x && !scrollsX) {
            clip.left = Math.max(clip.left ?? -1e9, edge.left);
            clip.right = Math.min(clip.right ?? 1e9, edge.right);
          }
          if (y && !scrollsY) {
            clip.top = Math.max(clip.top ?? -1e9, edge.top);
            clip.bottom = Math.min(clip.bottom ?? 1e9, edge.bottom);
          }
        }
        if (!Object.keys(clip).length) continue;
        const r = el.getBoundingClientRect();
        const kind = '.' + ([...el.classList].find((c) => c.startsWith('plus-')) || el.tagName.toLowerCase());
        shadows.push({ label: label(canvas, kind), boxShadow, scale: el.offsetWidth ? r.width / el.offsetWidth : 1, box: pick(r), clip });
      }
    }
    // An open layer floats: fixed or absolute with a shadow (popup, menu, picker), or a tooltip.
    const open = [];
    // A layer places itself against the window, so each picture is read where a reader sees it: at the top.
    const held = () => new Promise((done) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(done)), 150));
    const layered = '[role="tooltip"], [class*="popup"], [class*="menu"], [class*="popover"], [class*="tooltip"], [class*="picker"], [role="dialog"], [role="listbox"]';
    for (const canvas of pictures) {
      if (!canvas.querySelector(layered)) continue;
      canvas.scrollIntoView({ block: 'start', behavior: 'instant' });
      await held();
      // A well inside a story canvas, or the reverse, is measured once, against the inner one.
      for (const el of canvas.querySelectorAll('*')) {
        if (el.closest('.sbdocs .sb-ds-dodont-card__well, .sbdocs .docs-story') !== canvas) continue;
        const s = getComputedStyle(el);
        const floats = el.matches('[role="tooltip"]') || ((s.position === 'fixed' || s.position === 'absolute') && s.boxShadow !== 'none');
        // A stage that cuts on purpose shows a layer running off the page, and holds it.
        if (!floats || el.closest('[data-docs-cut]') || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 24 || r.height < 24) continue;
        const c = canvas.getBoundingClientRect();
        const box = pick(c);
        if (canvas.scrollWidth > canvas.clientWidth + 1) { box.left = -1e9; box.right = 1e9; }
        if (canvas.scrollHeight > canvas.clientHeight + 1) { box.top = -1e9; box.bottom = 1e9; }
        const kind = '.' + ([...el.classList].find((c) => c.startsWith('plus-')) || el.tagName.toLowerCase());
        open.push({ label: label(canvas, kind), box: pick(r), canvas: box });
      }
    }
    return { stages, dialogs: cut, shadows, layers: open };
  })()`;
}
