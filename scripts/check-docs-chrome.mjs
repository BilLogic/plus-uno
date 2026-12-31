#!/usr/bin/env node
/**
 * `npm run check:docs-chrome` — the docs pages, in a real browser.
 *
 * WHY IT EXISTS. #263 recorded four defects in the docs chrome: the props table
 * spilling out of its column and under the sidebar, a canvas card left hanging
 * open onto whitespace, a demo flush against its own toolbar, and a scrollbar on
 * the tab strip. Every one was found by looking at a rendered page, because
 * nothing could have found them otherwise — `check:storybook`'s 1136 tests are
 * story tests, and a docs page is not a story. That is the thing the four have in
 * common, and it is the thing this fixes.
 *
 * WHAT IT ASSERTS is deliberately narrow, and lives in `scripts/docs-chrome.mjs`
 * with its own unit tests: the docs body never scrolls sideways, no canvas
 * renders an open bottom edge with no panel beneath it, and any props table wider
 * than its wrapper sits in a wrapper that scrolls. Three facts, each one a defect
 * that actually shipped.
 *
 * IT MEASURES THE DOCS DOCUMENT, NOT THE MANAGER. Storybook renders docs in an
 * iframe; the manager around it costs a sidebar and a table-of-contents rail, so
 * the docs column is far narrower than the window. Loading `iframe.html` directly
 * makes the viewport width and the column width the same number, which is what
 * makes these widths readable: 1140 and 468 are the column widths a 1440px and a
 * 768px window actually produce, measured.
 *
 * WHY IT IS NOT PART OF `check:harness`. Same reason as `check:storybook`, and it
 * runs in the same workflow for the same reason: it needs `npm ci`, a Playwright
 * chromium, and a Storybook server. The decision is recorded in `EXCLUDED` in
 * `scripts/check-harness.mjs`, which is where composition decisions live.
 *
 * Usage:
 *   npm run check:docs-chrome                    start a Storybook, measure, assert
 *   npm run check:docs-chrome -- --url http://localhost:4200
 *                                                measure a Storybook already running
 *   npm run check:docs-chrome -- --report        print every measurement and assert
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  chromeFailures,
  managerFailures,
  managerMeasureScript,
  measureScript,
  measureWithReloadRetry,
  openAtTopFailures,
  hiddenDocsFailures,
  sidebarOrderFailures,
  tocFailures,
  tocMeasureScript,
} from './docs-chrome.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/**
 * The pages to look at.
 *
 * Not every docs page — the point is one assertion over docs pages existing at
 * all, and the cost is a browser. Button carries both canvas shapes (one with a
 * source panel, one without) and an interactive playground with a props table,
 * which is every element the three assertions read.
 */
const PAGES = [
  'components-buttons-button--docs',
  'components-forms-and-inputs-checkbox-checkbox--docs',
  'foundations-tokens-library--docs',
  // The prose page. A component page is almost all canvas — one paragraph each —
  // so without this the typography assertions would run over a sample of three
  // and report green having barely looked. This one carries 33.
  'foundations-accessibility--docs',
  // Components drawn in the page itself, outside a story canvas, tables included.
  'foundations-expression-motion-library--docs',
];

/**
 * The column widths a 1440px and a 768px window produce, measured in the manager.
 * 768 is where the props table stopped fitting; 1440 is where it did fit, and is
 * here so a fix that simply hides the table cannot pass.
 */
const WIDTHS = [1140, 468];

/**
 * The long prose page the "On this page" rail is driven against: 15 h2 entries,
 * 15 h3, and headings whose component puts no id on the heading itself.
 */
const TOC_PAGE = 'foundations-visual-typography--docs';

/**
 * The page the manager (sidebar and toolbar) is measured on. Storybook 11 does not
 * expand the sidebar to a docs page that sits under a component node with stories,
 * as the TOC page does, so no row there is selected; a docs-only page opens to a
 * selected row.
 */
const MANAGER_PAGE = 'foundations-overview--docs';

const args = process.argv.slice(2);
const report = args.includes('--report');
const urlFlag = args.indexOf('--url');
const externalBase = urlFlag === -1 ? null : args[urlFlag + 1];

if (urlFlag !== -1 && (!externalBase || externalBase.startsWith('-'))) {
  console.error('--url needs a base URL, e.g. --url http://localhost:4200');
  process.exit(1);
}

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  console.error(
    '[docs-chrome] playwright is not installed here.\n' +
      '  -> npm ci, then `npx playwright install chromium`. This check needs a browser;\n' +
      '     it is excluded from check:harness for exactly that reason.',
  );
  process.exit(1);
}

/** Waits for a Storybook to answer with a story index, or gives up. */
async function waitForStorybook(base, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  let lastErr = 'no attempt made';
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${base}/index.json`);
      if (res.ok) return await res.json();
      lastErr = `HTTP ${res.status}`;
    } catch (err) {
      lastErr = String(err.cause?.code ?? err.message ?? err);
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`no Storybook answered at ${base} within ${timeoutMs / 1000}s (last: ${lastErr})`);
}

let server = null;
let base = externalBase;

if (!base) {
  const port = 4300 + (process.pid % 200);
  base = `http://localhost:${port}`;
  console.log(`[docs-chrome] starting Storybook on ${port}…`);
  server = spawn('npm', ['run', 'storybook:preview'], {
    cwd: REPO_ROOT,
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  // Held rather than streamed: Storybook is loud, and the only time its output
  // matters is when it never came up.
  let log = '';
  server.stdout.on('data', (d) => (log += d));
  server.stderr.on('data', (d) => (log += d));
  server.on('exit', (code) => {
    if (code !== null && code !== 0) console.error(log.slice(-4000));
  });
  try {
    await waitForStorybook(base, 180_000);
  } catch (err) {
    console.error(`[docs-chrome] ${err.message}`);
    console.error(log.slice(-4000));
    server.kill('SIGTERM');
    process.exit(1);
  }
}

const stop = () => {
  if (server && !server.killed) server.kill('SIGTERM');
};
process.on('exit', stop);
process.on('SIGINT', () => {
  stop();
  process.exit(130);
});

/**
 * Waits for an unsolicited dev-server reload to finish across the page and any
 * preview iframe before retrying a measurement. Yielding briefly lets CDP's
 * frameNavigated clear the previous document's 'load' state first.
 */
async function settleReload(page) {
  await page.waitForTimeout(250);
  await Promise.all(page.frames().map((f) => f.waitForLoadState('load').catch(() => {})));
}

/**
 * Clicks a deep h3 entry (opening its section first, as a reader must), then the
 * last section's entry, and reads where each heading landed.
 */
async function measureToc(context, baseUrl) {
  const page = await context.newPage();
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    return await measureWithReloadRetry(
      async () => {
        await page.goto(`${baseUrl}/iframe.html?viewMode=docs&id=${encodeURIComponent(TOC_PAGE)}`, {
          waitUntil: 'load',
        });
        await page.waitForSelector('.toc-wrapper a.toc-link', { timeout: 60_000 });
        await page.waitForLoadState('networkidle').catch(() => {});
        // Tocbot builds the rail ~100ms after mount and the enhancer titles it a frame later.
        await page.waitForTimeout(500);

        const entry = (text) => page.locator('.toc-wrapper a.toc-link', { hasText: new RegExp(`^${text}$`) });
        const settle = () => page.waitForTimeout(1800);
        const read = (label) => page.evaluate(tocMeasureScript(label));

        // A deep entry: the third h3 of the section with the most of them.
        const plan = await page.evaluate(() => {
          const tops = [...document.querySelectorAll('.toc-wrapper > ul > li')];
          if (!tops.length) return null;
          const best = tops.reduce((a, b) => (b.querySelectorAll('ul a').length > a.querySelectorAll('ul a').length ? b : a), tops[0]);
          if (!best.querySelector('ul a')) return null;
          const kids = [...best.querySelectorAll('ul a')];
          const tops2 = [...document.querySelectorAll('.toc-wrapper > ul > li > a')];
          return {
            section: best.querySelector(':scope > a').textContent,
            deep: (kids[2] ?? kids[kids.length - 1]).textContent,
            last: tops2[tops2.length - 1].textContent,
          };
        });
        if (!plan) {
          return tocFailures({ page: TOC_PAGE, entries: 0, untitled: [], wrapped: [], clicked: { label: '', top: null, active: null }, strayNested: [], openNested: 0, last: { label: '', top: null, active: null } });
        }
        const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const entryOf = (t) => entry(esc(t));
        await entryOf(plan.section).click();
        await settle();
        await entryOf(plan.deep).click();
        await settle();
        const clicked = await read(plan.deep);
        await entryOf(plan.last).click();
        await settle();
        const last = await read(plan.last);

        return tocFailures({
          page: TOC_PAGE,
          entries: clicked.entries,
          untitled: clicked.untitled,
          wrapped: clicked.wrapped,
          clicked: { label: plan.deep, top: clicked.top, active: clicked.active },
          strayNested: clicked.strayNested,
          openNested: clicked.openNested,
          last: { label: plan.last, top: last.top, active: last.active },
        });
      },
      () => settleReload(page),
    );
  } finally {
    await page.close();
  }
}

/**
 * Opens the manager (not the iframe), reads the sidebar, switches the toolbar's
 * Color mode to Dark through its menu, and reads again. The expected colors are
 * not taken from our own resolver: they are what the preview iframe, which the
 * same toolbar switch puts into that mode, computes for the same tokens.
 */
async function measureManager(context, baseUrl) {
  const page = await context.newPage();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/?path=/docs/${MANAGER_PAGE}`, { waitUntil: 'load' });
  await page.waitForSelector('.sidebar-container [data-selected="true"]', { timeout: 60_000 });
  const read = async (step, expectedMode) => {
    const painted = await page.evaluate(managerMeasureScript(step));
    // Read inside the wait: if the dev server reloads the preview between the ready
    // check and the read, the read waits for the reloaded document to be ready too.
    const frame = await (await page.waitForSelector('#storybook-preview-iframe')).contentFrame();
    const handle = await frame.waitForFunction(
      ([c]) => {
        const resolved = (token) => {
          const probe = document.createElement('div');
          probe.style.background = `var(${token})`;
          document.body.appendChild(probe);
          const color = getComputedStyle(probe).backgroundColor;
          probe.remove();
          return color;
        };
        const out = { mode: document.documentElement.dataset.colorMode, sidebar: resolved('--ds-surface-sunken'), selected: resolved('--ds-background-selected') };
        const clear = 'rgba(0, 0, 0, 0)';
        return out.mode === c && out.sidebar !== clear && out.selected !== clear && out;
      },
      [expectedMode],
      { timeout: 60_000, polling: 'raf' },
    );
    const tokens = await handle.jsonValue();
    return { painted, tokens };
  };
  // Ready signal, not time. The manager repaints the moment the toolbar flips, but
  // the preview, whose resolved tokens are the expected colors, applies the mode
  // from its own React effect and loads its token stylesheet later, and the dev
  // server can reload it mid-switch. So wait for: the manager's mode attribute,
  // the docs body (a switch sent before it mounts is lost), then in the preview the
  // target data-color-mode, a resolved token (not the other mode's), loaded fonts
  // and no finite animation. waitForFunction re-runs after a reload.
  const settle = async (mode, colorMode, otherModeToken = null) => {
    await page.waitForFunction(
      ([m]) => document.documentElement.dataset.plusManagerMode === m,
      [mode],
      { timeout: 30_000 },
    );
    const frame = await (await page.waitForSelector('#storybook-preview-iframe')).contentFrame();
    await frame.waitForSelector('.sbdocs-content', { timeout: 60_000 });
    await frame.waitForFunction(
      ([c, from]) => {
        const probe = document.createElement('div');
        probe.style.background = 'var(--ds-surface-sunken)';
        document.body.appendChild(probe);
        const color = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return document.documentElement.dataset.colorMode === c
          && color !== 'rgba(0, 0, 0, 0)' && color !== from
          && document.fonts.status === 'loaded'
          && document.getAnimations().every((a) => a.effect?.getTiming().iterations === Infinity);
      },
      [colorMode, otherModeToken],
      { timeout: 60_000, polling: 'raf' },
    );
    // The manager's own sidebar transition, then one painted frame.
    await page.waitForFunction(
      () => document.fonts.status === 'loaded'
        && document.querySelector('.sidebar-container').getAnimations({ subtree: true }).every((a) => a.effect?.getTiming().iterations === Infinity),
      null,
      { timeout: 30_000 },
    );
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  };
  await settle('light-no-preference', 'light');
  const light = await read('light', 'light');
  await page.getByRole('button', { name: /Color mode/i }).click();
  await page.getByRole('option', { name: 'Dark', exact: true }).or(page.getByText('Dark', { exact: true })).first().click();
  await settle('dark-no-preference', 'dark', light.tokens.sidebar);
  const dark = await read('dark', 'dark');
  await page.close();
  const want = (r, mode) => ({ mode, sidebar: r.tokens.sidebar, selected: r.tokens.selected });
  return managerFailures([light.painted, dark.painted], {
    light: want(light, 'light-no-preference'),
    dark: want(dark, 'dark-no-preference'),
  });
}

/**
 * Every docs page, at 1280 wide in light: after load and a settle, the window is
 * still at its top. An open-by-default demo that focuses itself on mount scrolls
 * the page and drags the sticky "On this page" rail off with it.
 */
async function measureOpenAtTop(context, baseUrl, index) {
  const ids = Object.values(index.entries ?? {}).filter((e) => e.type === 'docs').map((e) => e.id);
  const rows = [];
  let next = 0;
  const worker = async () => {
    const page = await context.newPage();
    try {
      await page.setViewportSize({ width: 1280, height: 800 });
      while (next < ids.length) {
        const id = ids[next++];
        const scrollY = await measureWithReloadRetry(
          async () => {
            await page.goto(`${baseUrl}/iframe.html?viewMode=docs&id=${encodeURIComponent(id)}`, { waitUntil: 'load' });
            await page.waitForTimeout(2500);
            return page.evaluate(() => Math.max(window.scrollY, document.documentElement.scrollTop, document.scrollingElement?.scrollTop ?? 0));
          },
          () => settleReload(page),
        );
        rows.push({ page: id, scrollY });
      }
    } finally {
      await page.close();
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  return { pages: ids.length, failures: openAtTopFailures(rows) };
}

/**
 * The manager swaps stories and docs pages inside one preview iframe without a
 * reload, so the fresh-load scan above cannot see two ways to open partway down:
 * a story shown first and a docs page second, and a docs page the reader has
 * already clicked in followed by another. Both are walked here through the
 * manager, with a client-side navigation between them.
 */
const NAV_PAGES = ['components-messaging-spotlight--docs', 'components-forms-and-inputs-filter-menu--docs'];

async function measureNavigation(context, baseUrl, index) {
  const story = Object.values(index.entries ?? {}).find((e) => e.type === 'story');
  if (!story || NAV_PAGES.some((id) => !index.entries?.[id])) return [];
  const page = await context.newPage();
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    return await measureWithReloadRetry(
      async () => {
        await page.goto(`${baseUrl}/?path=/story/${story.id}`, { waitUntil: 'load' });
        const frame = await (await page.waitForSelector('#storybook-preview-iframe')).contentFrame();
        await frame.waitForSelector('#storybook-root, .sbdocs-content', { state: 'attached', timeout: 60_000 });
        const go = (id) => page.evaluate((to) => {
          window.history.pushState({}, '', `/?path=/docs/${to}`);
          window.dispatchEvent(new PopStateEvent('popstate'));
        }, id);
        const read = async () => {
          await frame.waitForSelector('.sbdocs-content', { timeout: 60_000 });
          await page.waitForTimeout(2500);
          return frame.evaluate(() => Math.max(window.scrollY, document.scrollingElement?.scrollTop ?? 0));
        };
        const rows = [];
        await go(NAV_PAGES[0]);
        rows.push({ page: `story to ${NAV_PAGES[0]}`, scrollY: await read() });
        await frame.locator('.sbdocs-content').click({ position: { x: 4, y: 4 }, force: true }).catch(() => {});
        await go(NAV_PAGES[1]);
        rows.push({ page: `docs to ${NAV_PAGES[1]} after a click`, scrollY: await read() });
        return openAtTopFailures(rows);
      },
      () => settleReload(page),
    );
  } finally {
    await page.close();
  }
}

let exitCode = 0;
const browser = await chromium.launch();
try {
  const index = await waitForStorybook(base, 30_000);
  // A page id that no longer exists would otherwise measure an error screen and
  // pass — the "Couldn't find story" page has no tables and no canvases.
  const missing = PAGES.filter((id) => !index.entries?.[id]);
  if (missing.length) {
    console.error(
      `[docs-chrome] ${missing.length} page(s) in PAGES are not in this Storybook: ${missing.join(', ')}.\n` +
        '  -> They were renamed or removed. Update PAGES in scripts/check-docs-chrome.mjs;\n' +
        '     leaving them would measure an error screen, which passes every assertion.',
    );
    exitCode = 1;
  }

  const measurements = [];
  const context = await browser.newContext();
  for (const width of WIDTHS) {
    const page = await context.newPage();
    try {
      await page.setViewportSize({ width, height: 900 });
      for (const id of PAGES.filter((p) => !missing.includes(p))) {
        const m = await measureWithReloadRetry(
          async () => {
            await page.goto(`${base}/iframe.html?viewMode=docs&id=${encodeURIComponent(id)}`, {
              waitUntil: 'load',
            });
            // The docs root, not networkidle: Storybook's dev server keeps a HMR socket
            // open, so networkidle never arrives.
            await page.waitForSelector('.sbdocs-content', { timeout: 60_000 });
            await page.waitForLoadState('networkidle').catch(() => {});
            return page.evaluate(measureScript(id));
          },
          () => settleReload(page),
        );
        measurements.push({ ...m, width });
      }
    } finally {
      await page.close();
    }
  }

  if (report) console.log(JSON.stringify(measurements, null, 2));

  const tocProblems = missing.includes(TOC_PAGE) ? [] : await measureToc(context, base);

  const managerProblems = missing.includes(MANAGER_PAGE) ? [] : await measureManager(context, base);

  const top = await measureOpenAtTop(context, base, index);
  const navigation = await measureNavigation(context, base, index);

  const { storySortOrder } = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'storybook.taxonomy.json'), 'utf8'));
  const entries = Object.values(index.entries);
  const sidebar = [...sidebarOrderFailures(entries, storySortOrder), ...hiddenDocsFailures(entries)];
  const failures = [...chromeFailures(measurements), ...tocProblems, ...managerProblems, ...sidebar, ...top.failures, ...navigation];
  if (failures.length) {
    console.error(`[docs-chrome] ${failures.length} problem(s):`);
    for (const f of failures) console.error(`  -> ${f}`);
    exitCode = 1;
  } else {
    const total = (k) => measurements.reduce((n, m) => n + (m[k]?.length ?? 0), 0);
    console.log(
      `[docs-chrome] ${measurements.length} page render(s) across ${WIDTHS.length} width(s): ` +
        `no horizontal bleed, ${total('canvases')} canvas(es) closed or attached, ` +
        `${top.pages} docs page(s) open at the top, ${total('tables')} table(s) contained, ${total('prose')} prose element(s) in the ` +
        `design system's own type.`,
    );
    if (total('prose') === 0) {
      // A typography gate that measured no typography is a gate that reports
      // green for the wrong reason — the exact failure #263 is about.
      console.error(
        '[docs-chrome] no prose was measured on any page. The MDX component map or the ' +
          'selectors in scripts/docs-chrome.mjs stopped matching; this run asserted nothing ' +
          'about type.',
      );
      exitCode = 1;
    }
  }
} finally {
  await browser.close();
  stop();
}

process.exit(exitCode);
