#!/usr/bin/env node
/**
 * `npm run redline -- --url <url>` — the redline check on any page, report-only.
 *
 * Opens the page in Playwright Chromium at each width (1440, 1280, 1024 and
 * 768 unless `--widths` says otherwise), waits for its fonts, measures it in
 * the page (`scripts/lib/redline/measure.mjs`) and judges the measurements
 * against the rule registry (`scripts/lib/redline/judge.mjs`). The spacing
 * steps and control heights come from the token source. Findings are graded
 * `fail` or `report`, but a single page does not gate: the command exits 0 whatever
 * it finds, and 1 only when the page could not be measured. The Storybook
 * runner (`redline-stories.mjs`) is the gate.
 *
 * `--overlay <dir>` draws findings, tags, and guides directly onto the page
 * before taking a full-page screenshot PNG for each measured width.
 *
 * `--json` prints every finding as the judge returns it, one per width, and
 * the folded summary (counts, and each distinct finding with its widths)
 * under its own key.
 *
 * Usage:
 *   npm run redline -- --url http://localhost:4200/iframe.html?id=<story-id>
 *   npm run redline -- --url <url> --widths 1440,768
 *   npm run redline -- --url <url> --overlay <dir>
 *   npm run redline -- --url <url> --json        the per-width findings and the summary as JSON
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { drawOverlay } from './lib/redline/draw-overlay.mjs';
import { judgeWithPasses, summarize } from './lib/redline/judge.mjs';
import { measure } from './lib/redline/measure.mjs';
import { renderFinished } from './lib/redline/load.mjs';
import { overlayOf } from './lib/redline/overlay.mjs';
import { LAYER_LADDER, MEASURE_PARTS } from './lib/redline/parts.mjs';
import { REAL_SCALE_CSS, settle } from './lib/redline/settle.mjs';
import { DEFAULT_HEIGHT, DEFAULT_WIDTHS } from './lib/redline/runner.mjs';
import { CONTAINER_SPECS } from './lib/redline/container-specs.mjs';
import { controlHeights, cornerRadii, layerSteps, modalFit, pageStack, popupPlacement, spacingSteps, tileInset } from './lib/redline/tokens.mjs';

/** Strips internal location, second box and guide fields so published JSON shape stays unchanged. */
export const stripForJson = ({ at, second, guide, ...rest }) => rest;

/**
 * Prints the redline report. When json is true, all non-JSON output (such as overlay
 * lines) goes to stderr so stdout is pure JSON and parses cleanly.
 */
export function printReport({ url, widths, findings, summary, json, overlayPaths = [] }, out = console.log, err = console.error) {
  for (const filePath of overlayPaths) {
    const line = `[redline] overlay ${filePath}`;
    if (json) {
      err(line);
    } else {
      out(line);
    }
  }
  if (json) {
    out(JSON.stringify({ url, widths, findings: findings.map(stripForJson), summary }, null, 2));
  } else {
    const counts = Object.entries(summary.byRule).map(([rule, n]) => `${rule} ${n}`).join(', ') || 'none';
    out(`[redline] ${url}`);
    out(`[redline] ${widths.length} widths, ${summary.distinct.length} distinct findings (${summary.total} across widths: ${counts}); report-only`);
    for (const f of summary.distinct) {
      const sign = f.offset > 0 ? '+' : '';
      out(`  ${f.rule}  ${f.selector}  "${f.label}": measured ${f.measured} (${sign}${f.offset}), expected ${f.expected}  @${f.widths.join('/')}`);
    }
    for (const [rule, note] of Object.entries(summary.conflicts ?? {})) {
      out(`  [conflict] ${rule}: ${note}`);
    }
  }
}

/** Computes a filename-safe slug from a story URL or web URL. */
export function slugOf(pageUrl) {
  try {
    const u = new URL(pageUrl);
    const id = u.searchParams.get('id');
    if (id) return id.replace(/[^a-zA-Z0-9_-]/g, '-');
    return `${u.host}${u.pathname}`.replace(/[^a-zA-Z0-9_-]/g, '-');
  } catch {
    return pageUrl.replace(/[^a-zA-Z0-9_-]/g, '-');
  }
}

/**
 * Loads the design-system token values used by the redline judge.
 *
 * @returns {{ steps: number[], heights: Record<string, number[]>, layers: object[], popup: object, modal: object, radii: object, tileInset: number, pageStack: number, containerSpecs: object }}
 */
export const loadRedlineValues = () => ({
  steps: spacingSteps(),
  heights: controlHeights(),
  layers: layerSteps(LAYER_LADDER),
  popup: popupPlacement(),
  modal: modalFit(),
  radii: cornerRadii(),
  tileInset: tileInset(),
  pageStack: pageStack(),
  containerSpecs: CONTAINER_SPECS,
});

/**
 * Waits for a Storybook story (or standalone page) to finish mounting and for
 * its web fonts to settle before measuring. Rejects on timeout so a story that
 * never renders is recorded as an error rather than empty findings.
 *
 * @param {import('playwright').Page} page
 * @param {{ timeoutMs?: number, settleMs?: number }} [options]
 * @returns {Promise<void>}
 */
/** The longest a story's play function may run before the story is measured as an error. */
export const PLAY_TIMEOUT_MS = 60_000;

export const waitForStoryReady = async (page, { timeoutMs = 30_000, settleMs = 300, playTimeoutMs = PLAY_TIMEOUT_MS } = {}) => {
  await page.waitForFunction(
    () => {
      const root = document.querySelector('#storybook-root');
      if (root) {
        if (root.childElementCount > 0) return true;
        const render = window.__STORYBOOK_PREVIEW__?.currentRender;
        return Boolean(render && render.notYetRendered === false);
      }
      return document.body.childElementCount > 0;
    },
    null,
    { timeout: timeoutMs },
  );
  // Content can appear before the story's play function has opened what it opens: measure after it ends.
  // A play function can sweep for a while (TagGroup's runs about 14 s), so it gets its own limit.
  await page.waitForFunction(renderFinished, null, { timeout: playTimeoutMs });
  if (settleMs > 0) await page.waitForTimeout(settleMs);
  await page.evaluate(() => document.fonts.ready);
};

/**
 * Measures the currently loaded page at `{ width, height }` and judges it
 * against the configured rule set.
 *
 * @param {import('playwright').Page} page
 * @param {{ width: number, height?: number, values: object, rules?: object[] }} options
 * @returns {Promise<{ elements: object[], findings: object[], passes: object[] }>}
 */
export const measureAndJudgeCurrentView = async (page, { width, height = DEFAULT_HEIGHT, values, rules }) => {
  const elements = await page.evaluate(measure, MEASURE_PARTS);
  const judgeOptions = rules ? { ...values, rules } : values;
  const { findings, passes } = judgeWithPasses({ width, height, elements }, judgeOptions);
  return { elements, findings, passes };
};

/**
 * Draws the redline overlay marks onto the current page and writes a full-page
 * PNG screenshot to `filePath`.
 *
 * @param {import('playwright').Page} page
 * @param {{ findings: object[], passes?: object[], elements: object[], width: number, height?: number, filePath: string }} options
 * @returns {Promise<object[]>}
 */
export const drawAndCaptureOverlay = async (page, { findings, passes = [], elements, width, height = DEFAULT_HEIGHT, filePath }) => {
  const marks = overlayOf(findings, { width, height, elements }, { passes });
  await page.evaluate(drawOverlay, marks);
  await page.screenshot({ path: filePath, fullPage: true });
  return marks;
};

async function main() {
  const args = process.argv.slice(2);
  const flag = (name) => {
    const i = args.indexOf(name);
    return i === -1 ? null : args[i + 1];
  };
  const url = flag('--url');
  const json = args.includes('--json');
  const widthsArg = flag('--widths');
  const overlayDir = flag('--overlay');

  if (!url || url.startsWith('-')) {
    console.error('--url needs a page, e.g. --url "http://localhost:4200/iframe.html?id=<story-id>&viewMode=story"');
    process.exit(1);
  }
  const widths = widthsArg ? widthsArg.split(',').map(Number) : DEFAULT_WIDTHS;
  if (!widths.length || widths.some((w) => !Number.isInteger(w) || w <= 0)) {
    console.error(`--widths is a comma list of whole pixel widths, e.g. 1440,768 (got ${widthsArg})`);
    process.exit(1);
  }

  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch {
    console.error('[redline] playwright is not installed here. -> npm ci, then `npx playwright install chromium`.');
    process.exit(1);
  }

  if (overlayDir) {
    fs.mkdirSync(overlayDir, { recursive: true });
  }

  const values = loadRedlineValues();
  const browser = await chromium.launch();
  const findings = [];
  let measured = 0;
  const slug = slugOf(url);

  try {
    for (const width of widths) {
      const page = await browser.newPage({ viewport: { width, height: DEFAULT_HEIGHT } });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(url, { waitUntil: 'load' });
      await page.waitForLoadState('networkidle').catch(() => {});
      await waitForStoryReady(page);
      await page.addStyleTag({ content: REAL_SCALE_CSS });
      await page.evaluate(settle);
      const { elements, findings: pageFindings, passes: pagePasses } = await measureAndJudgeCurrentView(page, {
        width,
        height: DEFAULT_HEIGHT,
        values,
      });
      measured += elements.length;
      findings.push(...pageFindings);

      if (overlayDir) {
        const filePath = path.join(overlayDir, `${slug}-${width}.png`);
        await drawAndCaptureOverlay(page, {
          findings: pageFindings,
          passes: pagePasses,
          elements,
          width,
          height: DEFAULT_HEIGHT,
          filePath,
        });
        const line = `[redline] overlay ${filePath}`;
        if (json) {
          console.error(line);
        } else {
          console.log(line);
        }
      }

      await page.close();
    }
  } finally {
    await browser.close();
  }

  if (!measured) {
    console.error(`[redline] nothing to measure at ${url}: no flex or grid container and no control rendered`);
    process.exit(1);
  }

  const summary = summarize(findings);
  printReport({ url, widths, findings, summary, json });
}

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isDirectRun) {
  await main();
}
