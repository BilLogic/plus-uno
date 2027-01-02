#!/usr/bin/env node
/**
 * `npm run check:docs-example-fit` — no docs example sits off center or loses its shadow,
 * and no docs page fails a serious accessibility rule.
 *
 * WHY IT EXISTS. Story tests passed while a lone Dialog sat against its canvas's
 * left edge and a scaled stage cut a Do and Don't example's shadow in a straight
 * line. Both are faults of the docs page around a story, which no story test reads.
 *
 * It also runs axe on each page (and its Usage tab) at 1440, light and dark
 * (`scripts/docs-a11y.mjs`): the story suite scans stories, never the page around them.
 *
 * WHAT IT DOES. Opens every docs page (and its Usage tab) at 1440, and again at 1024 the pages that had
 * something to measure: Do and Don't examples and canvases that show a Dialog
 * (`scripts/docs-example-fit.mjs`, which says why only those). Needs `npm ci`, a Playwright chromium and a Storybook
 * server, so it runs in the storybook-gate workflow, split over the `docs-examples`
 * parts: a third of the pages takes about 6 minutes on GitHub's runner.
 *
 * Usage:
 *   npm run check:docs-example-fit                    start a Storybook, measure, assert
 *   npm run check:docs-example-fit -- --url http://localhost:4200
 *                                                     measure a Storybook already running
 *   npm run check:docs-example-fit -- --filter modal  only pages whose id holds the word
 *   npm run check:docs-example-fit -- --shard 1/3     every third page, from the first
 */

import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { a11yFailures, axePath, axeScript } from './docs-a11y.mjs';
import { exampleFitFailures, measureScript } from './docs-example-fit.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const WIDTHS = [1440, 1024];
const TABS = 4;

const args = process.argv.slice(2);
// `--shard=1/3` and `--shard 1/3` both.
const flag = (name) => args.find((a) => a.startsWith(`${name}=`))?.slice(name.length + 1) ?? (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const externalBase = flag('--url');
const filter = flag('--filter');
const [part, parts] = (flag('--shard') ?? '1/1').split('/').map(Number);
if (!(part >= 1 && part <= parts)) {
  console.error('--shard needs part/parts, as 1/3');
  process.exit(1);
}

for (const name of ['--url', '--filter', '--shard']) {
  if (args.includes(name) && (!flag(name) || flag(name).startsWith('-'))) {
    console.error(`${name} needs a value`);
    process.exit(1);
  }
}

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  console.error('[docs-example-fit] playwright is not installed here. -> npm ci, then `npx playwright install chromium`.');
  process.exit(1);
}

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
let log = '';
if (!base) {
  const port = 4300 + (process.pid % 200);
  base = `http://localhost:${port}`;
  console.log(`[docs-example-fit] starting Storybook on ${port}…`);
  server = spawn('npm', ['run', 'storybook:preview'], {
    cwd: REPO_ROOT,
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe'],
    // Its own group, so stopping it stops the Storybook under npm too.
    detached: true,
  });
  server.stdout.on('data', (d) => (log += d));
  server.stderr.on('data', (d) => (log += d));
}
const stop = () => {
  if (!server?.pid) return;
  try {
    process.kill(-server.pid, 'SIGTERM');
      } catch {
    server.kill('SIGTERM');
  }
};
process.on('exit', stop);
for (const [sig, code] of [['SIGINT', 130], ['SIGTERM', 143]]) {
  process.on(sig, () => {
    stop();
    process.exit(code);
  });
}

let index;
try {
  index = await waitForStorybook(base, 180_000);
} catch (err) {
  console.error(`[docs-example-fit] ${err.message}`);
  console.error(log.slice(-4000));
  process.exit(1);
}

const pages = Object.values(index.entries)
  .filter((e) => e.type === 'docs' && (!filter || e.id.includes(filter)))
  .map((e) => e.id)
  .filter((_, i) => i % parts === part - 1);
if (!pages.length) {
  console.error('[docs-example-fit] no docs page matched');
  stop();
  process.exit(1);
}

/** Examples draw in after the page does: wait until its height holds and nothing is still moving. */
const settled = () => {
  const moving = document.getAnimations().some((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations !== Infinity);
  const key = `${document.body.scrollHeight}|${moving}`;
  const held = window.__fitKey === key && !moving;
  window.__fitKey = key;
  return held;
};

const browser = await chromium.launch();
const measurements = [];
const unopened = [];
const scans = [];
try {
  for (const width of WIDTHS) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    // The first width reads every page; the others only those that had something to measure.
    const queue = width === WIDTHS[0] ? [...pages] : [...new Set(measurements.filter((m) => m.stages.length + m.dialogs.length + m.shadows.length + m.layers.length).map((m) => m.id))];
    const worker = async () => {
      let page = await context.newPage();
      for (let id = queue.shift(); id; id = queue.shift()) {
        try {
          await page.goto(`${base}/iframe.html?viewMode=docs&id=${encodeURIComponent(id)}`, { waitUntil: 'load', timeout: 60_000 });
          await page.waitForSelector('.sbdocs-content', { timeout: 60_000 });
          const scan = async (name, mode) => {
            if (!(await page.evaluate(() => Boolean(window.axe)))) await page.addScriptTag({ path: axePath() });
            scans.push({ page: name, mode, found: await page.evaluate(axeScript()) });
          };
          const measure = async (name) => {
            await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
            await page.waitForFunction(settled, null, { polling: 400, timeout: 10_000 }).catch(() => {});
            measurements.push({ page: name, id, width, ...(await page.evaluate(measureScript())) });
            if (width === WIDTHS[0]) await scan(name, 'light');
          };
          await measure(id);
          // A tabbed page mounts only the open tab, and the Do and Don't pairs live in Usage.
          const usage = page.locator('.sb-ds-docs-tabs [role="tab"]', { hasText: /^Usage$/ });
          if (await usage.count()) {
            await usage.first().click();
            const open = usage.first().and(page.locator('[aria-selected="true"]'));
            await open.waitFor({ timeout: 10_000 });
            await measure(`${id} (Usage tab)`);
          }
          if (width === WIDTHS[0]) {
            await page.goto(`${base}/iframe.html?viewMode=docs&id=${encodeURIComponent(id)}&globals=plusColorMode:dark`, { waitUntil: 'load', timeout: 60_000 });
            await page.waitForSelector('.sbdocs-content', { timeout: 60_000 });
            await page.waitForFunction(settled, null, { polling: 400, timeout: 10_000 }).catch(() => {});
            await scan(id, 'dark');
          }
        } catch (err) {
          unopened.push(`${id} @${width}: could not be measured (${err.message.split('\n')[0]})`);
          await page.close().catch(() => {});
          page = await context.newPage();
        }
      }
    };
    await Promise.all(Array.from({ length: TABS }, worker));
    await context.close();
  }
} finally {
  await browser.close();
  stop();
}

const count = (key) => measurements.reduce((n, m) => n + m[key].length, 0);
const failures = [...unopened, ...exampleFitFailures(measurements), ...a11yFailures(scans)];
console.log(`[docs-example-fit] ${pages.length} docs pages at ${WIDTHS.join(' and ')}: ${count('stages')} Dialog stages, ${count('shadows')} shadows and ${count('layers')} open layers measured, ${scans.length} accessibility scans`);
if (failures.length) {
  console.error(`[docs-example-fit] ${failures.length} failing:\n${failures.map((f) => `  - ${f}`).join('\n')}`);
  process.exit(1);
}
// A pass over nothing is not a pass: the selectors have drifted from the docs' own.
if (!filter && (!count('stages') || !count('shadows') || !count('layers'))) {
  console.error('[docs-example-fit] found no Dialog stage, shadow or open layer to measure; the selectors no longer match the docs');
  process.exit(1);
}
console.log('[docs-example-fit] all centered, whole, inside their pictures and accessible');
// Said, not left to the event loop: the server's pipes would hold this process open after a pass.
process.exit(0);
