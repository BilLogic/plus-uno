/**
 * What a docs page's chrome must be true of, separated from the browser.
 *
 * #263 recorded four defects in the docs chrome and one thing connecting them:
 * none of them could fail a check, because there is no check. `check:storybook`'s
 * 1136 tests are story tests, and a docs page is not a story — so the props table
 * spilling under the sidebar, and a canvas card left hanging open onto
 * whitespace, were both found by looking at the rendered page.
 *
 * These three assertions are the narrow version the ticket asked for. They are
 * kept apart from the Playwright driver so they can be exercised by
 * `test:scripts` without a browser: the measurement is the hard part to fake,
 * the judgment is the part worth testing.
 */

import { COMPONENT } from '../.storybook/fence-docs-styles.js';

/** Sub-pixel slack. Layout widths are fractional; 1px of it is not a defect. */
const EPSILON = 1;

/**
 * What docs prose must be, from the design system's own tokens: it reads
 * `--type-size-100` (16px) and `--type-family-body`, and
 * `--ds-text` in light mode is `#2c2c2b`. They are literals here because this file is
 * asserting the rendered result, and reading the token to compare against the
 * token would assert nothing.
 */
const PROSE_FAMILY = 'Google Sans Flex';
const PROSE_SIZE = '16px';
const PROSE_COLOR = 'rgb(44, 44, 43)';
const ALLOWED_FAMILIES = new Set(['Google Sans Flex', 'Google Sans Code']);
/**
 * 45–75 characters is the comfortable range; the ticket asks for at most 80.
 * The corpus sample's longest paragraph ran 134 before the cap.
 */
const MAX_MEASURE = 80;

/**
 * @typedef {object} Canvas
 * @property {string} label which section it is, for the failure message
 * @property {boolean} hasActions whether a source/actions panel attaches beneath
 * @property {number} borderBottomWidth computed, in px
 *
 * @typedef {object} Table
 * @property {string} label
 * @property {number} intrinsic the table's own scrollWidth
 * @property {number} wrapperClient its wrapper's clientWidth
 * @property {string} wrapperOverflowX the wrapper's computed overflow-x
 *
 * @typedef {object} PageMeasurement
 * @property {string} page the docs id
 * @property {number} width the viewport it was measured at
 * @property {number} bodyScroll documentElement.scrollWidth
 * @property {number} bodyClient documentElement.clientWidth
 * @property {Canvas[]} canvases
 * @property {Table[]} tables
 * @property {string[]} [leaks] component elements Storybook's docs styles reach
 */

/**
 * Everything wrong with the measured pages, as lines for a CI log.
 *
 * Returns every failure rather than the first: one run should report the whole
 * picture, which is the same reason `check:harness` does not stop at the first
 * failing sub-check.
 *
 * @param {PageMeasurement[]} pages
 * @returns {string[]}
 */
export function chromeFailures(pages) {
  const failures = [];

  for (const p of pages) {
    const where = `${p.page} @ ${p.width}px`;

    // D1's symptom, and the one the ticket names first: whatever a docs page
    // contains, the page itself must not scroll sideways.
    if (p.bodyScroll > p.bodyClient + EPSILON) {
      failures.push(
        `${where}: the docs body scrolls horizontally — scrollWidth ${p.bodyScroll} ` +
          `vs clientWidth ${p.bodyClient}. Something inside is wider than its column and ` +
          `is not scrolling on its own.`,
      );
    }

    // A component on a docs page takes none of Storybook's own element styles:
    // they striped tables and resized badges (.storybook/fence-docs-styles.js).
    if (p.leaks?.length) {
      failures.push(
        `${where}: Storybook's docs styles reach ${p.leaks.length} element(s) inside a component, ` +
          `such as ${p.leaks.slice(0, 3).join(', ')}.`,
      );
    }

    // D2. The open bottom edge is deliberate — the code strip attaches there and
    // completes the card. With no strip it is a card opening onto nothing.
    for (const c of p.canvases) {
      if (!c.hasActions && c.borderBottomWidth <= 0) {
        failures.push(
          `${where}: canvas "${c.label}" has an open bottom edge (border-bottom-width ` +
            `${c.borderBottomWidth}px) and no source panel beneath it. The open edge is for ` +
            `a panel to attach to; with nothing there the card hangs open onto whitespace.`,
        );
      }
    }

    // D1's cause. A table wider than its wrapper is fine — that is what a props
    // table is. A wrapper that does not scroll is not.
    for (const t of p.tables) {
      const overflows = t.intrinsic > t.wrapperClient + EPSILON;
      const scrolls = t.wrapperOverflowX === 'auto' || t.wrapperOverflowX === 'scroll';
      if (overflows && !scrolls) {
        failures.push(
          `${where}: table "${t.label}" is ${t.intrinsic}px inside a ${t.wrapperClient}px ` +
            `wrapper whose overflow-x is "${t.wrapperOverflowX}", so it spills rather than ` +
            `scrolling.`,
        );
      }
    }
    // #252. Docs prose had never rendered in the design system's font: Storybook
    // styles it with `.css-… :where(p:not(…))`, which is a class in front of a
    // zero-specificity `:where()` and so beats an inherited value outright.
    for (const t of p.prose ?? []) {
      const family = t.fontFamily.split(',')[0].replace(/["']/g, '').trim();
      if (family !== PROSE_FAMILY) {
        failures.push(
          `${where}: prose "${t.label}" renders in ${family}, not ${PROSE_FAMILY}. ` +
            `Storybook's own rule out-ranked the docs prose rule.`,
        );
      }
      if (t.fontSize !== PROSE_SIZE) {
        failures.push(`${where}: prose "${t.label}" is ${t.fontSize}, not ${PROSE_SIZE}.`);
      }
      if (t.color !== PROSE_COLOR) {
        failures.push(
          `${where}: prose "${t.label}" is ${t.color}, not ${PROSE_COLOR} — that is ` +
            `Storybook's own text color, not the design system's.`,
        );
      }
      if (t.measure > MAX_MEASURE) {
        failures.push(
          `${where}: prose "${t.label}" runs ${t.measure} characters per line, over ${MAX_MEASURE}. ` +
            `The measure cap is not reaching it.`,
        );
      }
    }

    // Every rendered element in docs must compute to the product's families
    // (Google Sans Flex or Google Sans Code) — never Nunito Sans or a browser fallback.
    for (const f of (p.nonProductFonts ?? []).slice(0, 20)) {
      const family = f.fontFamily.split(',')[0].replace(/["']/g, '').trim();
      if (!ALLOWED_FAMILIES.has(family)) {
        failures.push(
          `${where}: element "${f.label}" renders in ${family}, not Google Sans Flex or Google Sans Code.`,
        );
      }
    }
  }

  return failures;
}

/**
 * The measurement, as a string to evaluate inside the docs document.
 *
 * It lives here rather than in the driver so the shape it produces and the
 * assertions that read it sit in one file and cannot drift apart.
 *
 * @param {string} page the docs id, echoed back into the result
 * @returns {string}
 */
export function measureScript(page) {
  return `(() => {
    // Storybook's own docs-page rules that still reach inside a component.
    const rules = [];
    const walk = (list) => {
      for (const r of list) {
        if (r.cssRules && !r.selectorText) walk(r.cssRules);
        else if (r.selectorText?.includes('.sb-unstyled') && /css-/.test(r.selectorText)) rules.push(r.selectorText);
      }
    };
    for (const s of document.styleSheets) { try { walk(s.cssRules); } catch {} }
    const C = ${JSON.stringify(COMPONENT)};
    const leaks = [...document.querySelectorAll('.sbdocs-content *')]
      .filter((e) => e.closest(C) && !e.closest('.sb-unstyled') && rules.some((r) => e.matches(r)))
      .map((e) => e.tagName.toLowerCase() + '.' + (e.classList[0] || e.parentElement.classList[0] || ''));
    const g = (e) => getComputedStyle(e);
    const label = (el, fallback) => {
      let p = el.closest('.sb-docs-demo') || el;
      let h = p.previousElementSibling;
      while (h && !/^H[1-6]$/.test(h.tagName)) h = h.previousElementSibling;
      return h ? h.textContent.trim().slice(0, 40) : fallback;
    };
    const canvases = [...document.querySelectorAll('.sb-ds-docs-canvas-attached-root')].map((root, i) => {
      const card = root.querySelector('.docs-story > *');
      return {
        label: label(root, 'canvas ' + i),
        hasActions: !!root.querySelector('.sbdocs-preview-actions'),
        borderBottomWidth: card ? parseFloat(g(card).borderBottomWidth) : 0,
      };
    });
    // Prose the fix in #252 owns, and only that: elements carrying no class of
    // their own. A paragraph with an authored class — the Tailwind captions on
    // Get started/About — is that page's decision, not this one's,
    // and asserting over it would turn a typography gate into a content gate.
    // The selector here is deliberately the same population the CSS rule claims.
    const prose = [...document.querySelectorAll('.sbdocs-content p, .sbdocs-content li')]
      .filter((e) => !e.closest('.docs-story'))
      // Text a component owns is styled by the component, not by the page.
      .filter((e) => !e.parentElement.closest(${JSON.stringify(COMPONENT)}))
      .filter((e) => e.textContent.trim().length > 40)
      .filter((e) => e.className === '')
      .map((e, i) => {
        const c = g(e);
        const lines = Math.max(1, Math.round(e.getBoundingClientRect().height / parseFloat(c.lineHeight)));
        return {
          label: e.tagName.toLowerCase() + ' ' + i + ': ' + e.textContent.trim().slice(0, 32),
          fontFamily: c.fontFamily,
          fontSize: c.fontSize,
          color: c.color,
          measure: Math.round(e.textContent.trim().length / lines),
        };
      });
    const tables = [...document.querySelectorAll('.docblock-argstable')].map((t, i) => {
      const w = t.parentElement;
      return {
        label: label(t, 'argstable ' + i),
        intrinsic: t.scrollWidth,
        wrapperClient: w.clientWidth,
        wrapperOverflowX: g(w).overflowX,
      };
    });
    const allowedFamilies = new Set(['Google Sans Flex', 'Google Sans Code']);
    const isIconGlyph = (el) =>
      el.matches('.fa-solid, .fa-regular, .fa-brands, .fas, .far, .fab') ||
      el.closest('svg') !== null;
    const nonProductFonts = [...document.querySelectorAll('.sbdocs, .sbdocs *')]
      .filter((el) => {
        if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || isIconGlyph(el)) return false;
        const c = g(el);
        if (c.display === 'none' || c.visibility === 'hidden') return false;
        const family = c.fontFamily.split(',')[0].replace(/["']/g, '').trim();
        return !allowedFamilies.has(family);
      })
      .slice(0, 20)
      .map((el) => {
        const cls = typeof el.className === 'string' && el.className.trim()
          ? '.' + el.className.trim().split(/\\s+/)[0]
          : '';
        const text = (el.textContent || '').trim().slice(0, 24);
        return {
          label: el.tagName.toLowerCase() + cls + (text ? ': ' + text : ''),
          fontFamily: g(el).fontFamily,
        };
      });
    return {
      page: ${JSON.stringify(page)},
      bodyScroll: document.documentElement.scrollWidth,
      bodyClient: document.documentElement.clientWidth,
      canvases,
      tables,
      prose,
      leaks,
      nonProductFonts,
      tokens: {
        fontFamily: getComputedStyle(document.documentElement).getPropertyValue('--type-family-body').trim(),
        color: getComputedStyle(document.body).getPropertyValue('color'),
      },
    };
  })()`;
}

/**
 * The "On this page" rail. A heading clicked from the rail lands on the line
 * Tocbot is told to use (`headingsOffset` in `.storybook/preview.jsx`, 96px);
 * the band is that line with room either side, wide enough for sub-pixel layout
 * and narrow enough that a heading left at 488px, or hidden under the toolbar,
 * fails.
 */
export const TOC_LINE_BAND = [64, 160];

/**
 * The rail's state, as a string to evaluate in the docs document.
 *
 * @param {string} label the heading text whose position to report ('' for none)
 * @returns {string}
 */
export function tocMeasureScript(label = '') {
  return `(() => {
    const links = [...document.querySelectorAll('.toc-wrapper a.toc-link')];
    const shown = (a) => a.offsetParent !== null;
    const nested = links.filter((a) => a.closest('ul').parentElement.closest('ul'));
    const active = document.querySelector('.toc-wrapper .is-active-li > a');
    const owner = (a) => a.closest('ul').parentElement.closest('li');
    const activeOwner = active && (active.closest('ul').parentElement.closest('ul') ? owner(active) : active.parentElement);
    const want = ${JSON.stringify(label)};
    const heading = want && [...document.querySelectorAll('.sbdocs-content h2, .sbdocs-content h3')]
      .find((h) => !h.closest('.docs-story') && h.textContent.trim() === want);
    return {
      entries: links.length,
      untitled: links.filter((a) => a.title !== a.textContent).map((a) => a.textContent),
      wrapped: links.filter(shown).filter((a) => a.getBoundingClientRect().height > parseFloat(getComputedStyle(a).lineHeight) * 1.5).map((a) => a.textContent),
      strayNested: nested.filter(shown).filter((a) => owner(a) !== activeOwner).map((a) => a.textContent),
      openNested: nested.filter(shown).length,
      active: active ? active.textContent : null,
      top: heading ? heading.getBoundingClientRect().top : null,
    };
  })()`;
}

/**
 * What is wrong with one measured rail: a deep entry clicked, then the last one.
 *
 * @param {{page: string, entries: number, untitled: string[], wrapped: string[],
 *   clicked: {label: string, top: number|null, active: string|null},
 *   strayNested: string[], openNested: number,
 *   last: {label: string, top: number|null, active: string|null}}} t
 * @returns {string[]}
 */
export function tocFailures(t) {
  const failures = [];
  const where = `${t.page} rail`;
  if (t.entries === 0) failures.push(`${where}: no entries were rendered, so nothing else was checked`);
  for (const [name, c] of [['clicked', t.clicked], ['last', t.last]]) {
    if (c.top === null || c.top < TOC_LINE_BAND[0] || c.top > TOC_LINE_BAND[1]) {
      failures.push(
        `${where}: clicking "${c.label}" left its heading ${c.top === null ? 'missing' : `${Math.round(c.top)}px from the top`}, ` +
          `outside ${TOC_LINE_BAND[0]}-${TOC_LINE_BAND[1]}px (${name} entry)`,
      );
    }
    if (c.active !== c.label) failures.push(`${where}: after clicking "${c.label}" the active entry was "${c.active}"`);
  }
  if (t.strayNested.length) {
    failures.push(`${where}: h3 entries of other sections are showing: ${t.strayNested.join(', ')}`);
  }
  if (t.entries > 0 && t.openNested === 0) {
    failures.push(`${where}: the reader's own h3 entries are hidden too — collapsing took the open section with it`);
  }
  if (t.untitled.length) failures.push(`${where}: entries without a full-heading title tooltip: ${t.untitled.join(', ')}`);
  if (t.wrapped.length) failures.push(`${where}: entries wrapping past one line: ${t.wrapped.join(', ')}`);
  return failures;
}

/** The numbers in a CSS color, as `r,g,b[,a]`, so `#141413` and `rgb(20, 20, 19)` compare equal. */
export function colorNumbers(value) {
  const hex = /^#([0-9a-f]{6})$/i.exec(value.trim());
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)).join(',');
  return (value.match(/[\d.]+/g) ?? []).map(Number).join(',');
}

/**
 * The manager's state, as a string to evaluate inside the manager document:
 * mode, sidebar and selected-item background colors, and any visible element in
 * the sidebar or toolbar whose computed font-family is not Google Sans Flex or
 * Google Sans Code (capped at 20 per sample).
 *
 * @param {string} step the step label ('light' | 'dark')
 * @returns {string}
 */
export function managerMeasureScript(step) {
  return `(() => {
    const g = (el) => getComputedStyle(el);
    const paint = (el) => g(el).backgroundColor;
    const allowedFamilies = new Set(['Google Sans Flex', 'Google Sans Code']);
    const isIconGlyph = (el) =>
      el.matches('.fa-solid, .fa-regular, .fa-brands, .fas, .far, .fab') ||
      el.closest('svg') !== null;
    const sample = [
      ...document.querySelectorAll(
        '.sidebar-container, .sidebar-container *, [role="toolbar"], [role="toolbar"] *, .sb-bar, .sb-bar *',
      ),
    ];
    const nonProductFonts = sample
      .filter((el) => {
        if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || isIconGlyph(el)) return false;
        const c = g(el);
        if (c.display === 'none' || c.visibility === 'hidden') return false;
        const family = c.fontFamily.split(',')[0].replace(/["']/g, '').trim();
        return !allowedFamilies.has(family);
      })
      .slice(0, 20)
      .map((el) => {
        const role = el.getAttribute('role');
        const cls = typeof el.className === 'string' && el.className.trim()
          ? '.' + el.className.trim().split(/\\s+/)[0]
          : role
            ? '[role="' + role + '"]'
            : '';
        const text = (el.textContent || '').trim().slice(0, 24);
        return {
          label: el.tagName.toLowerCase() + cls + (text ? ': ' + text : ''),
          fontFamily: g(el).fontFamily,
        };
      });
    return {
      step: ${JSON.stringify(step)},
      mode: document.documentElement.dataset.plusManagerMode,
      sidebar: paint(document.querySelector('.sidebar-container')),
      // Storybook paints the row on its ::before layer, over the row's own background.
      selected: getComputedStyle(document.querySelector('.sidebar-container [data-selected="true"]'), '::before').backgroundColor,
      nonProductFonts,
    };
  })()`;
}

/**
 * The manager's sidebar follows the Color mode toolbar global, and its sidebar
 * and toolbar render in the product font families. `reads` is what the browser
 * painted per step; `expected` the token-resolved literal for it.
 *
 * @param {{step: string, mode: string, sidebar: string, selected: string, nonProductFonts?: {label: string, fontFamily: string}[]}[]} reads
 * @param {Record<string, {mode: string, sidebar: string, selected: string}>} expected  by step
 * @returns {string[]}
 */
export function managerFailures(reads, expected) {
  const failures = [];
  for (const r of reads) {
    const want = expected[r.step];
    if (r.mode !== want.mode) failures.push(`manager ${r.step}: theme is "${r.mode}", expected "${want.mode}"`);
    for (const part of ['sidebar', 'selected']) {
      if (colorNumbers(r[part]) !== colorNumbers(want[part])) {
        failures.push(`manager ${r.step}: ${part} paints ${r[part]}, the ${want.mode} tokens say ${want[part]}`);
      }
    }
    for (const f of (r.nonProductFonts ?? []).slice(0, 20)) {
      const family = f.fontFamily.split(',')[0].replace(/["']/g, '').trim();
      if (!ALLOWED_FAMILIES.has(family)) {
        failures.push(
          `manager ${r.step}: element "${f.label}" renders in ${family}, not Google Sans Flex or Google Sans Code.`,
        );
      }
    }
  }
  if (reads.length >= 2 && colorNumbers(reads[0].sidebar) === colorNumbers(reads[reads.length - 1].sidebar)) {
    failures.push('manager: switching Color mode left the sidebar the same color');
  }
  return failures;
}

/**
 * The sidebar's sections, in the order Storybook's index serves them, against the
 * taxonomy's. Storybook ignores a sort it cannot read without a warning, so this
 * looks at the index and not at the config.
 *
 * @param {{title: string}[]} entries the index's entries, in order
 * @param {unknown[]} order the taxonomy's `storySortOrder`
 * @returns {string[]}
 */
export function sidebarOrderFailures(entries, order) {
  const served = [...new Set(entries.map((e) => e.title.split('/')[0]))];
  const want = order.filter((e) => typeof e === 'string' && served.includes(e));
  const got = served.filter((root) => want.includes(root));
  if (!want.length) return ['sidebar order: the index holds none of the sections the taxonomy lists'];
  if (got.join() === want.join()) return [];
  return [`sidebar order: ${got.join(' · ')}, the taxonomy says ${want.join(' · ')}`];
}

/**
 * Every docs page is in the sidebar. A page attached to a story file takes that file's
 * tags, so a `!dev` there hides the page too unless the page says otherwise.
 *
 * @param {{id: string, type: string, importPath: string, tags?: string[]}[]} entries the index's entries
 * @returns {string[]}
 */
export function hiddenDocsFailures(entries) {
  const docs = entries.filter((e) => e.type === 'docs');
  if (!docs.length) return ['hidden docs: the index holds no docs page'];
  return docs
    .filter((e) => !e.tags?.includes('dev'))
    .map((e) => `hidden docs: ${e.id} is not in the sidebar. Add tags={['dev']} to the <Meta> in ${e.importPath}.`);
}

/**
 * A docs page opens at its top. `rows` is `{ page, scrollY }` for every docs
 * page, read after load; any page below the top is a demo that scrolled itself
 * into view when it mounted (see `keepDocsAtTop` in storybook-docs/lib).
 */
export function openAtTopFailures(rows) {
  return rows
    .filter((r) => typeof r.scrollY !== 'number' || r.scrollY > 0)
    .map((r) => `${r.page}: opened ${typeof r.scrollY === 'number' ? `${Math.round(r.scrollY)}px down the page` : 'with no scroll reading'}; an open-by-default demo scrolled it on mount.`);
}

/**
 * Whether a Playwright error came from a mid-measurement navigation tearing
 * down the document's JS context (for example Vite's dev server reloading the
 * page after optimizing a newly discovered dependency).
 *
 * @param {unknown} err
 * @returns {boolean}
 */
export function isContextDestroyedError(err) {
  const message = String(err?.message ?? err ?? '');
  return (
    message.includes('Execution context was destroyed') ||
    message.includes('Cannot find context with specified id') ||
    message.includes('interrupted by another navigation')
  );
}

/**
 * Runs a page measurement `measure`, retrying up to `retries` times when a
 * navigation destroys the execution context mid-read. Calls `settle` before
 * each retry so the reload finishes before re-measuring; non-reload errors and
 * real measurement mismatches pass straight through.
 *
 * @template T
 * @param {() => Promise<T>} measure
 * @param {() => Promise<void>} settle
 * @param {{ retries?: number }} [options]
 * @returns {Promise<T>}
 */
export async function measureWithReloadRetry(measure, settle, { retries = 2 } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await measure();
    } catch (err) {
      if (attempt >= retries || !isContextDestroyedError(err)) throw err;
      await settle();
    }
  }
}
