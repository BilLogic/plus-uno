import React, { useCallback, useEffect, useState } from 'react';
import { DocsContainer } from '@storybook/addon-docs/blocks';
import { create } from 'storybook/theming';
import { CacheProvider, createCache } from 'storybook/theming/emotion';
import { COLOR_SCHEME_QUERY, resolveColorScheme } from '../design-system/src/storybook-docs/lib/color-modes.js';
import { landOnSection, sectionInAddress } from '../design-system/src/storybook-docs/lib/section-links.js';

const docsEmotionCache = createCache({ key: 'css', prepend: true });
const docsThemes = {
  light: create({
    base: 'light',
    fontBase: '"Google Sans Flex", "Google Sans Flex Fallback", sans-serif',
    fontCode: '"Google Sans Code", ui-monospace, "SF Mono", Menlo, Consolas, monospace',
  }),
  dark: create({
    base: 'dark',
    fontBase: '"Google Sans Flex", "Google Sans Flex Fallback", sans-serif',
    fontCode: '"Google Sans Code", ui-monospace, "SF Mono", Menlo, Consolas, monospace',
  }),
};

/**
 * The "On this page" rail's four page-side fixes, applied from the docs container.
 *
 * 1. Heading ids. Tocbot links each entry to `#<heading id>`. Many docs pages
 *    render their section headings through components (FoundationSection and
 *    friends) that put the id on a wrapper, so the heading itself has none and
 *    its entry linked to a bare `#` — a click did nothing. The headings the rail
 *    lists get a slug id here, unique on the page, before Tocbot reads them.
 * 2. Entry titles. Entries are one line with an ellipsis (storybook-overrides.css);
 *    the full heading is the native tooltip.
 * 3. Landing. Tocbot measures the jump once, then animates; canvases and fonts
 *    settling mid-animation leave the heading short of the line (measured: 488px
 *    down instead of 96). After a click settles, the heading is nudged onto the
 *    line on whichever element actually scrolls.
 * 4. End space. The last sections can never reach the top of a page that ends
 *    right after them, so their entries could neither land nor become active.
 *    The page gets just enough room below its last heading for that heading to
 *    sit on the line (`--docs-toc-end-space`, consumed in storybook-overrides.css).
 *
 * Headings match the rail's own selectors, so the set stamped is the set of
 * entries listed: inside the prose, outside story canvases.
 */
// Mirrors `unsafeTocbotOptions.headingsOffset` in preview.jsx: the heading's line.
const LINE = 96;
const HEADINGS = '.sbdocs-content h2, .sbdocs-content h3';
// Tocbot's ignoreSelector (preview.jsx): example content, never a section of the page. Inside a
// canvas, inside a Do/Don't card or a figure helper (FigureRow, FigureStack, FigureBox), or marked itself.
export const EXAMPLE_SELECTOR = '.docs-story, .sb-ds-dodont-card, .sb-ds-figure-row, .sb-ds-figure-stack, .sb-ds-figure-box';
export const isSkipped = (h) => h.matches('.skip-toc') || !!h.closest(EXAMPLE_SELECTOR);

const slug = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'section';

/** Gives every listed heading without an id a unique, stable one. */
export function stampHeadingIds(root = document) {
  const taken = new Set([...root.querySelectorAll('[id]')].map((el) => el.id));
  for (const heading of root.querySelectorAll(HEADINGS)) {
    if (heading.id || isSkipped(heading)) continue;
    const base = slug(heading.textContent ?? '');
    let id = base;
    for (let n = 2; taken.has(id); n += 1) id = `${base}-${n}`;
    heading.id = id;
    taken.add(id);
  }
}

/** Sets each rail entry's native tooltip to its full heading text. */
export function titleRailEntries(root = document) {
  for (const link of root.querySelectorAll('.toc-wrapper a.toc-link')) {
    const text = link.textContent ?? '';
    if (link.title !== text) link.title = text;
  }
}

/** The nearest ancestor that scrolls, else the document's scroller. */
export function scrollerOf(el) {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) return node;
  }
  return document.scrollingElement ?? document.documentElement;
}

/** Scrolls the heading's scroller until the heading sits on the line. */
export function settleOnLine(heading) {
  const delta = heading.getBoundingClientRect().top - LINE;
  if (Math.abs(delta) <= 2) return;
  const scroller = scrollerOf(heading);
  scroller.scrollTo({ top: scroller.scrollTop + delta, behavior: 'instant' });
}

/** Room below the last heading so it can reach the line; 0 when it already can. */
export function endSpaceFor(lastHeadingTop, contentBottom, viewport) {
  return Math.max(0, Math.round(viewport - LINE - (contentBottom - lastHeadingTop)));
}

function updateEndSpace() {
  const headings = [...document.querySelectorAll(HEADINGS)].filter((h) => !isSkipped(h));
  const last = headings[headings.length - 1];
  const content = document.querySelector('.sbdocs-content');
  if (!last || !content) return;
  const root = document.documentElement;
  // Below 768px Storybook hides the rail, so there is nothing to land on.
  const rail = document.querySelector('.toc-wrapper')?.closest('aside');
  const railShown = !rail || getComputedStyle(rail).display !== 'none';
  const current = parseFloat(root.style.getPropertyValue('--docs-toc-end-space')) || 0;
  const rect = content.getBoundingClientRect();
  // `content` ends where its spacer begins, so the spacer is not counted twice.
  const next = railShown
    ? endSpaceFor(last.getBoundingClientRect().top, rect.bottom - current, window.innerHeight)
    : 0;
  if (next !== current) root.style.setProperty('--docs-toc-end-space', `${next}px`);
}

/** The entries the rail should list now, as one string. */
export const listedHeadings = (root = document) => [...root.querySelectorAll(HEADINGS)]
    .filter((h) => !isSkipped(h))
    .map((h) => h.textContent)
    .join('\n');

function TocEnhancer({ onHeadingsChange }) {
  // The page opens on the section its address names, whichever tab holds it.
  useEffect(() => {
    const id = sectionInAddress();
    return id ? landOnSection(id, { settle: settleOnLine }) : undefined;
  }, []);

  useEffect(() => {
    let listed = null;
    const refresh = () => {
      stampHeadingIds();
      // The rail reads the page once, when it is built. A tab that opens, or a tab's
      // file that arrives late, changes the headings, and the rail is built again.
      const next = listedHeadings();
      if (listed !== null && next !== listed) onHeadingsChange();
      listed = next;
      titleRailEntries();
      updateEndSpace();
    };
    refresh();
    // Late-rendering MDX and the rail itself (Tocbot builds it ~100ms after mount). A heading that
    // appears after that still links to `#`: the rail reads ids once, when it is built.
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(refresh);
    };
    const mutations = new MutationObserver(schedule);
    mutations.observe(document.body, { childList: true, subtree: true });
    const sizes = new ResizeObserver(schedule);
    sizes.observe(document.body);

    const timers = [];
    const onClick = (event) => {
      const link = event.target instanceof Element ? event.target.closest('.toc-wrapper a.toc-link') : null;
      const id = link?.getAttribute('href')?.slice(1);
      if (!id) return;
      timers.forEach(clearTimeout);
      // Tocbot's animation is 420ms; settle after it, then once more for late layout.
      for (const ms of [500, 1100]) {
        timers.push(setTimeout(() => {
          let key = id;
          try {
            key = decodeURIComponent(id);
          } catch {
            // a malformed escape: use the raw id
          }
          const heading = document.getElementById(key);
          if (heading) settleOnLine(heading);
        }, ms));
      }
    };
    document.addEventListener('click', onClick);
    // A reader who takes over the scroll is not nudged back.
    const cancel = () => timers.forEach(clearTimeout);
    window.addEventListener('wheel', cancel, { passive: true });
    window.addEventListener('touchstart', cancel, { passive: true });
    return () => {
      window.removeEventListener('wheel', cancel);
      window.removeEventListener('touchstart', cancel);
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
      mutations.disconnect();
      sizes.disconnect();
      document.removeEventListener('click', onClick);
      document.documentElement.style.removeProperty('--docs-toc-end-space');
    };
  }, [onHeadingsChange]);
  return null;
}

/**
 * The resolved color mode, light or dark, from `data-color-mode` on <html>.
 * The Color mode toolbar writes it through `applyColorModes`; under auto it
 * resolves to the OS preference, so the hook also follows the OS.
 */
function useResolvedColorMode() {
  const read = () => (typeof document === 'undefined'
    ? 'light'
    : resolveColorScheme(document.documentElement.getAttribute('data-color-mode')));
  const [mode, setMode] = useState(read);
  useEffect(() => {
    const update = () => setMode(read());
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-color-mode'] });
    const query = window.matchMedia?.(COLOR_SCHEME_QUERY);
    query?.addEventListener('change', update);
    update();
    return () => {
      observer.disconnect();
      query?.removeEventListener('change', update);
    };
  }, []);
  return mode;
}

/**
 * Storybook's docs container with the rail enhancer mounted beside the page.
 * Its theme follows the Color mode: Storybook's own docs blocks (tables, the
 * props table, code blocks and their syntax colors, the Show code bar) are
 * themed by it, and a light theme left them white, or dark-on-dark, in dark mode.
 */
export function TocDocsContainer({ children, ...props }) {
  const mode = useResolvedColorMode();
  const [, setBuild] = useState(0);
  // Storybook builds the rail again when this options object is a new one.
  const rebuildRail = useCallback(() => {
    const toc = props.context?.projectAnnotations?.parameters?.docs?.toc;
    if (!toc) return;
    toc.unsafeTocbotOptions = { ...toc.unsafeTocbotOptions };
    setBuild((n) => n + 1);
  }, [props.context]);
  return (
    <CacheProvider value={docsEmotionCache}>
      <DocsContainer {...props} theme={mode === 'dark' ? docsThemes.dark : docsThemes.light}>
        <TocEnhancer onHeadingsChange={rebuildRail} />
        {children}
      </DocsContainer>
    </CacheProvider>
  );
}
