#!/usr/bin/env node
/**
 * `npm run redline -- --url <url>` — the redline check on any page, report-only.
 *
 * Opens the page in Playwright Chromium at each width (1440, 1280, 1024 and
 * 768 unless `--widths` says otherwise), waits for its fonts, measures it in
 * the page (`scripts/lib/redline/measure.mjs`) and judges the measurements
 * against the rule registry (`scripts/lib/redline/judge.mjs`). The spacing
 * steps and control heights come from the token source. Findings are graded
 * `fail` or `report`, but the command does not gate yet: it exits 0 whatever
 * it finds, and 1 only when the page could not be measured.
 *
 * `--json` prints every finding as the judge returns it, one per width, and
 * the folded summary (counts, and each distinct finding with its widths)
 * under its own key.
 *
 * Usage:
 *   npm run redline -- --url http://localhost:4200/iframe.html?id=<story-id>
 *   npm run redline -- --url <url> --widths 1440,768
 *   npm run redline -- --url <url> --json        the per-width findings and the summary as JSON
 */

import { judge, summarize } from './lib/redline/judge.mjs';
import { measure } from './lib/redline/measure.mjs';
import { LAYER_LADDER, MEASURE_PARTS } from './lib/redline/parts.mjs';
import { controlHeights, layerSteps, modalFit, popupPlacement, spacingSteps } from './lib/redline/tokens.mjs';

/** The widths a reader's window produces, as the docs hero fit check measures. */
const WIDTHS = [1440, 1280, 1024, 768];

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? null : args[i + 1];
};
const url = flag('--url');
const json = args.includes('--json');
const widthsArg = flag('--widths');

if (!url || url.startsWith('-')) {
  console.error('--url needs a page, e.g. --url "http://localhost:4200/iframe.html?id=<story-id>&viewMode=story"');
  process.exit(1);
}
const widths = widthsArg ? widthsArg.split(',').map(Number) : WIDTHS;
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

/** The viewport height every width is measured at. */
const HEIGHT = 900;

const values = {
  steps: spacingSteps(),
  heights: controlHeights(),
  layers: layerSteps(LAYER_LADDER),
  popup: popupPlacement(),
  modal: modalFit(),
};
const browser = await chromium.launch();
const findings = [];
let measured = 0;
try {
  for (const width of widths) {
    const page = await browser.newPage({ viewport: { width, height: HEIGHT } });
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForLoadState('networkidle').catch(() => {});
    // Storybook mounts the story after load; wait for its root to hold something, then for the fonts it asked for.
    await page.waitForFunction(() => (document.querySelector('#storybook-root') ?? document.body).childElementCount > 0, null, { timeout: 30_000 }).catch(() => {});
    await page.waitForTimeout(300);
    await page.evaluate(() => document.fonts.ready);
    const elements = await page.evaluate(measure, MEASURE_PARTS);
    measured += elements.length;
    findings.push(...judge({ width, height: HEIGHT, elements }, values));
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
if (json) {
  console.log(JSON.stringify({ url, widths, findings, summary }, null, 2));
} else {
  const counts = Object.entries(summary.byRule).map(([rule, n]) => `${rule} ${n}`).join(', ') || 'none';
  console.log(`[redline] ${url}`);
  console.log(`[redline] ${widths.length} widths, ${summary.distinct.length} distinct findings (${summary.total} across widths: ${counts}); report-only`);
  for (const f of summary.distinct) {
    const sign = f.offset > 0 ? '+' : '';
    console.log(`  ${f.rule}  ${f.selector}  "${f.label}": measured ${f.measured} (${sign}${f.offset}), expected ${f.expected}  @${f.widths.join('/')}`);
  }
}
