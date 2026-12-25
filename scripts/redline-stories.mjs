#!/usr/bin/env node
/**
 * `npm run redline:stories` — runs the redline check across every Storybook
 * story in a built Storybook (`index.json`) at 1440, 1280, 1024, and 768. A
 * story that sets `parameters.redline.phone` is measured at 375 and 320 too, by
 * the rules marked `phone`, unless `--widths` names the widths.
 *
 * Reuses `scripts/redline.mjs` for measurement, judgment, and overlay drawing,
 * and `scripts/lib/redline/runner.mjs` for story selection, exception matching,
 * summary aggregation by area and rule, and exit-code calculation.
 *
 * Output (default `dist/redline`, gitignored):
 *   <out>/stories/<story-id>.json    per-story findings JSON (including accepted)
 *   <out>/overlays/<story-id>.png    one overlay PNG per story (or fail-only with `--overlays fail`)
 *   <out>/summary.json               run-level summary by area, rule, and acceptances
 *
 * ## Story exceptions (`parameters.redline.accept`)
 *
 * A story can accept a named finding with a written reason in its parameters:
 *
 * ```js
 * parameters: {
 *   redline: {
 *     accept: [
 *       {
 *         rule: 'one-primary',
 *         selector: 'div.row > button.plus-btn', // exact finding selector
 *         label: 'Save draft',                   // exact label (selector or label required; both = AND)
 *         widths: [768],                         // optional width scope
 *         reason: 'Intentional dual primary action in this comparison.',
 *       },
 *     ],
 *   },
 * }
 * ```
 *
 * Accepted findings are reported with their reason and never cause exit code 1.
 * Unmatched exceptions and exceptions naming an unknown rule are listed per
 * story in the run summary.
 *
 * ## Loading a story
 *
 * Each worker page loads the preview once and then switches stories inside it
 * (`scripts/lib/redline/load.mjs`), which skips reloading the bundle for every
 * story. A switch that fails loads that story fresh and measures it. `--load
 * fresh` loads every story fresh; a story listed in
 * `scripts/lib/redline/fresh-load.json` is always loaded fresh.
 *
 * ## Exit code
 *
 * Exits `1` when it measured a different set of stories than it selected, when any story errors or has an unaccepted finding with
 * `severity: 'fail'` (or when the runner itself cannot load Storybook). The
 * rules in `PROMOTED_FAIL_RULES` run at fail; every other rule is report-only
 * unless passed via `--fail-rule <id>`. The redline fixture stories are left
 * out of the run unless `--filter` names them.
 *
 * Usage:
 *   npm run redline:stories
 *   npm run redline:stories -- --dir dist/storybook --out dist/redline
 *   npm run redline:stories -- --url http://localhost:4200 --out dist/redline
 *   npm run redline:stories -- --filter Flows/ --widths 1440,768
 *   npm run redline:stories -- --overlays fail
 *   npm run redline:stories -- --fail-rule one-primary
 *   npm run redline:stories -- --load fresh
 *   npm run redline:stories -- --shard 1/3        one part of the stories
 *   npm run redline:stories -- --failed-in <summary.json>   only what failed in that run
 */

import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { summarize } from './lib/redline/judge.mjs';
import { LOAD_MODES, SWITCH_TIMEOUT_MS, countProblem, loadMethod, readFreshLoad, staleFreshLoad, switchStory } from './lib/redline/load.mjs';
import { RULES } from './lib/redline/rules/index.mjs';
import {
  DEFAULT_HEIGHT,
  DEFAULT_WIDTHS,
  PHONE_WIDTHS,
  PROMOTED_FAIL_RULES,
  applyExceptions,
  auditExceptions,
  formatSummary,
  normalizeExceptions,
  pickOverlayWidth,
  rulesForRunner,
  selectStories,
  shardOf,
  summarizeRun,
  valuesForStory,
} from './lib/redline/runner.mjs';
import { REAL_SCALE_CSS, errorPageOf, readStoryError, settle } from './lib/redline/settle.mjs';
import {
  drawAndCaptureOverlay,
  loadRedlineValues,
  measureAndJudgeCurrentView,
  stripForJson,
  waitForStoryReady,
} from './redline.mjs';

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.eot': 'application/vnd.ms-fontobject',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

/** How many stories a worker page processes before being recycled to keep memory flat. */
export const RECYCLE_EVERY = 100;

/**
 * Computes the default worker concurrency bounded for stable memory usage.
 *
 * @returns {number}
 */
export const defaultConcurrency = () => Math.min(6, Math.max(2, os.cpus().length));

/** How long one story may take before it counts as stuck; the slowest takes about 20 seconds. */
export const STORY_LIMIT_MS = 120_000;

/**
 * What `work` answers, or an error once it has taken too long. A page whose script never
 * ends answers nothing, not even that it failed, so without this one story hangs the run.
 *
 * @template T
 * @param {Promise<T>} work
 * @param {number} [ms]
 * @returns {Promise<T>}
 */
export const beforeLimit = (work, ms = STORY_LIMIT_MS) => {
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`stuck: no answer after ${ms / 1000} s. Its page never stops working; look for a loop in the story or its play`)), ms);
  });
  return Promise.race([work, limit]).finally(() => clearTimeout(timer));
};

/** Closes a page, without waiting on one that is stuck. */
export const closePage = (page) => beforeLimit(page.close(), 5_000).catch(() => {});

/** The `--shard` that takes every story. */
const WHOLE = '1/1';

/** The stories that turned a run red: an error, or an unaccepted finding at fail. */
export const failedStories = (results) =>
  results
    .filter(({ error, findings = [] }) => error || findings.some((f) => f.severity === 'fail' && !f.accepted))
    .map(({ id }) => id);

/**
 * The stories a rerun of the same commit has to look at again: the ones that failed. It is
 * every story when the last run left no summary, went red for something no story
 * explains, or names a story this Storybook lacks, so a rerun never passes on less than
 * the whole run would have.
 *
 * @template {{ id: string }} T
 * @param {T[]} stories
 * @param {string | null} file the last run's `summary.json`
 * @returns {T[]}
 */
export const storiesToRerun = (stories, file) => {
  if (!file || !fs.existsSync(file)) return stories;
  const last = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!last.failedStories?.length || last.countProblem || last.staleFreshLoad) return stories;
  const failed = new Set(last.failedStories);
  const again = stories.filter(({ id }) => failed.has(id));
  return again.length === failed.size ? again : stories;
};

/** Valid `--overlays` modes. */
const OVERLAY_MODES = new Set(['all', 'fail']);

/**
 * Verifies every `--fail-rule` id exists in `RULES`, throwing a clear error
 * listing all known rule ids if any id is unrecognized.
 *
 * @param {string[]} failRules
 * @param {Array<{ id: string }>} [rules]
 * @returns {void}
 */
export const assertKnownFailRules = (failRules, rules = RULES) => {
  const knownIds = new Set(rules.map((r) => r.id));
  const unknown = failRules.filter((id) => !knownIds.has(id));
  if (unknown.length) {
    const validList = rules.map((r) => r.id).join(', ');
    throw new Error(`unknown --fail-rule id(s): ${unknown.join(', ')}. Valid rule ids: ${validList}`);
  }
};

/**
 * Clears stale `stories/` and `overlays/` subdirectories inside `outDir` and
 * recreates them empty at the start of a run.
 *
 * @param {string} outDir
 * @returns {void}
 */
export const prepareOutputDirs = (outDir) => {
  for (const sub of ['stories', 'overlays']) {
    const dirPath = path.join(outDir, sub);
    fs.rmSync(dirPath, { recursive: true, force: true });
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

/**
 * Parses CLI arguments for `redline:stories`.
 *
 * @param {string[]} argv
 * @returns {{
 *   dir: string,
 *   url: string | null,
 *   out: string,
 *   widths: number[],
 *   phoneWidths: number[],
 *   concurrency: number,
 *   filter: string | null,
 *   failRules: string[],
 *   overlays: 'all' | 'fail',
 *   quiet: boolean,
 *   shard: string,
 * }}
 */
export const parseArgs = (argv) => {
  const flag = (name) => {
    const i = argv.indexOf(name);
    return i === -1 ? null : (argv[i + 1] ?? null);
  };
  const allFlags = (name) => {
    const values = [];
    for (let i = 0; i < argv.length; i += 1) {
      if (argv[i] === name && argv[i + 1]) values.push(argv[i + 1]);
    }
    return values;
  };

  const dir = flag('--dir') ?? 'dist/storybook';
  const url = flag('--url');
  const out = flag('--out') ?? 'dist/redline';
  const widthsArg = flag('--widths');
  const concurrencyArg = flag('--concurrency');
  const filter = flag('--filter');
  const failRules = allFlags('--fail-rule')
    .flatMap((v) => v.split(','))
    .map((s) => s.trim())
    .filter(Boolean);
  const overlays = flag('--overlays') ?? 'all';
  const quiet = argv.includes('--quiet');
  const load = flag('--load') ?? 'switch';

  const widths = widthsArg ? widthsArg.split(',').map(Number) : [...DEFAULT_WIDTHS];
  if (!widths.length || widths.some((w) => !Number.isInteger(w) || w <= 0)) {
    throw new Error(`--widths must be a comma list of positive whole pixel widths (got ${widthsArg})`);
  }

  const concurrency = concurrencyArg ? Number(concurrencyArg) : defaultConcurrency();
  if (!Number.isInteger(concurrency) || concurrency < 1) {
    throw new Error(`--concurrency must be a positive integer (got ${concurrencyArg})`);
  }

  if (!OVERLAY_MODES.has(overlays)) {
    throw new Error(`--overlays must be "all" or "fail" (got ${overlays})`);
  }

  assertKnownFailRules(failRules);

  if (!LOAD_MODES.has(load)) throw new Error(`--load must be "switch" or "fresh" (got ${load})`);
  const shard = flag('--shard') ?? WHOLE;
  shardOf(shard);
  return { dir, url, out, widths, phoneWidths: widthsArg ? [] : [...PHONE_WIDTHS], concurrency, filter, failRules, overlays, quiet, load, shard, failedIn: flag('--failed-in') };
};

/**
 * Starts a local read-only static HTTP server over a built Storybook directory.
 *
 * @param {string} staticDir
 * @returns {Promise<{ base: string, close: () => Promise<void> }>}
 */
export const startStaticServer = (staticDir) =>
  new Promise((resolve, reject) => {
    const root = path.resolve(staticDir);
    const server = http.createServer((req, res) => {
      try {
        const rawPath = (req.url ?? '/').split('?')[0] || '/';
        const decoded = decodeURIComponent(rawPath === '/' ? '/index.html' : rawPath);
        const target = path.resolve(root, `.${decoded}`);
        if (target !== root && !target.startsWith(`${root}${path.sep}`)) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const ext = path.extname(target).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream' });
        fs.createReadStream(target).pipe(res);
      } catch {
        res.writeHead(400);
        res.end('Bad request');
      }
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const base = `http://127.0.0.1:${addr.port}`;
      const close = () =>
        new Promise((done) => {
          server.close(() => done());
        });
      resolve({ base, close });
    });
  });

/**
 * Computes a filename-safe slug from a Storybook story id.
 *
 * @param {string} storyId
 * @returns {string}
 */
export const storySlug = (storyId) => storyId.replace(/[^a-zA-Z0-9_-]/g, '-');

/**
 * Writes a single story's findings JSON artifact to `<outDir>/stories/<slug>.json`.
 *
 * @param {string} outDir
 * @param {object} storyResult
 * @returns {string} written file path
 */
export const writeStoryArtifact = (outDir, storyResult) => {
  const storiesDir = path.join(outDir, 'stories');
  fs.mkdirSync(storiesDir, { recursive: true });
  const strippedFindings = (storyResult.findings ?? []).map(stripForJson);
  const unaccepted = strippedFindings.filter((f) => !f.accepted);
  const acceptedCount = strippedFindings.length - unaccepted.length;
  const failCount = unaccepted.filter((f) => f.severity === 'fail').length;
  const acceptedRules = storyResult.acceptedRules ?? [];
  const audited = storyResult.error
    ? { unmatched: [], unknownRule: [] }
    : auditExceptions(strippedFindings, acceptedRules);
  const payload = {
    id: storyResult.id,
    title: storyResult.title,
    name: storyResult.name,
    area: storyResult.area,
    widths: storyResult.widths,
    overlay: storyResult.overlay ?? null,
    overlayWidth: storyResult.overlayWidth ?? null,
    ...(storyResult.load ? { load: storyResult.load } : {}),
    acceptedRules,
    unmatchedExceptions: audited.unmatched,
    unknownRuleExceptions: audited.unknownRule,
    ...(storyResult.error ? { error: storyResult.error } : {}),
    findings: strippedFindings,
    summary: {
      ...summarize(unaccepted),
      accepted: acceptedCount,
      fail: failCount,
    },
  };
  const filePath = path.join(storiesDir, `${storySlug(storyResult.id)}.json`);
  fs.writeFileSync(filePath, `${JSON.stringify(payload, null, 2)}\n`);
  return filePath;
};

/**
 * Writes the aggregate run summary JSON to `<outDir>/summary.json`.
 *
 * @param {string} outDir
 * @param {ReturnType<typeof summarizeRun>} summary
 * @param {{ elapsedSeconds: number, widths: number[], failRules: string[] }} meta
 * @returns {string} written file path
 */
export const writeRunSummary = (outDir, summary, meta) => {
  fs.mkdirSync(outDir, { recursive: true });
  const filePath = path.join(outDir, 'summary.json');
  fs.writeFileSync(filePath, `${JSON.stringify({ ...meta, ...summary }, null, 2)}\n`);
  return filePath;
};

/**
 * Reads `parameters.redline` from the active Storybook story rendered in `page`.
 *
 * @param {import('playwright').Page} page
 * @returns {Promise<{ accept?: unknown[] } | null>}
 */
const readRedlineParameters = (page) =>
  page
    .evaluate(() => {
      const params = window.__STORYBOOK_PREVIEW__?.currentRender?.story?.parameters?.redline;
      return params && typeof params === 'object' ? params : null;
    })
    .catch(() => null);

/**
 * Waits for the page to stop moving after a viewport resize: responsive
 * layout and ResizeObserver hooks run, then every finite animation and
 * transition is finished (a resize restarts them), so a rule never measures
 * a box on its way somewhere.
 *
 * @param {import('playwright').Page} page
 * @returns {Promise<void>}
 */
const waitForResizeSettle = async (page) => {
  await page.evaluate(settle);
};

/** How long a failing page gets to come to rest: the Sidebar folds about 130 ms after a resize, moved by script. */
const STILL_MS = 600;

const blocks = (finding) => finding.severity === 'fail' && !finding.accepted;

/**
 * Measures a view, and when a finding would fail the run, waits and measures
 * again: the second reading stands. `settle` sees only the browser's own
 * animations, so a part still moved by script can read as a fault that is gone
 * a moment later. A real fault is still there.
 *
 * @template {{ resolved: object[] }} T
 * @param {() => Promise<T>} measure
 * @param {() => Promise<void>} rest
 * @returns {Promise<T>}
 */
export const measureStill = async (measure, rest) => {
  const first = await measure();
  if (!first.resolved.some(blocks)) return first;
  await rest();
  return measure();
};

/** What each worker page holds: whether it has a preview loaded, and whether overlay marks are drawn on it. */
const pageStates = new WeakMap();
const pageState = (page) => {
  if (!pageStates.has(page)) pageStates.set(page, { onPreview: false, dirty: false });
  return pageStates.get(page);
};

/**
 * Loads the story fresh from its URL, adding the real-scale stage style once per document.
 *
 * @param {import('playwright').Page} page
 * @param {string} storyUrl
 * @returns {Promise<void>}
 */
const loadFresh = async (page, storyUrl) => {
  const state = pageState(page);
  state.onPreview = false;
  state.dirty = false;
  try {
    await page.goto(storyUrl, { waitUntil: 'domcontentloaded', timeout: 20_000 });
  } catch (error) {
    // After a failed switch the preview can already be reloading this same story; wait for that load.
    if (!String(error?.message).includes(`interrupted by another navigation to "${storyUrl}"`)) throw error;
    await page.waitForLoadState('domcontentloaded', { timeout: 20_000 });
  }
  await waitForStoryReady(page, { timeoutMs: 10_000, settleMs: 0 });
  // A docs stage scaled to fit its well is measured at its real size.
  await page.addStyleTag({ content: REAL_SCALE_CSS });
  state.onPreview = await page.evaluate(() => Boolean(window.__STORYBOOK_ADDONS_CHANNEL__)).catch(() => false);
};

/**
 * Puts `story` on `page`: a switch inside the preview already there when
 * `loadMethod` allows one, else a fresh load. A failed switch falls back to a
 * fresh load of the same story.
 *
 * @param {import('playwright').Page} page
 * @param {{ id: string }} story
 * @param {string} storyUrl
 * @param {{ mode: 'switch' | 'fresh', freshLoad: Set<string> }} loading
 * @returns {Promise<'switch' | 'fresh' | 'fallback'>} how the story was loaded
 */
export const loadStory = async (page, story, storyUrl, { mode, freshLoad }) => {
  const state = pageState(page);
  if (loadMethod({ mode, freshLoad, storyId: story.id, onPreview: state.onPreview, dirty: state.dirty }) === 'fresh') {
    await loadFresh(page, storyUrl);
    return 'fresh';
  }
  try {
    await page.evaluate(switchStory, { storyId: story.id, timeoutMs: SWITCH_TIMEOUT_MS });
    await waitForStoryReady(page, { timeoutMs: 10_000, settleMs: 0 });
    return 'switch';
  } catch {
    await loadFresh(page, storyUrl);
    return 'fallback';
  }
};

/**
 * Measures one story across every configured width, applies its
 * `parameters.redline.accept` exceptions, writes its overlay PNG (when enabled
 * for this story) and JSON, and returns the story result for run aggregation.
 *
 * @param {import('playwright').Page} page
 * @param {{ id: string, title: string, name: string, area: string }} story
 * @param {{
 *   base: string,
 *   widths: number[],
 *   values: object,
 *   rules: object[],
 *   outDir: string,
 *   overlays: 'all' | 'fail',
 * }} ctx
 * @returns {Promise<object>}
 */
const evaluateStory = async (page, story, { base, widths: baseWidths, phoneWidths, values, rules, outDir, overlays, loading }) => {
  const storyUrl = `${base}/iframe.html?id=${encodeURIComponent(story.id)}&viewMode=story`;
  const firstWidth = baseWidths[0];

  // Motion is emulated off, so the product's own transitions are short and the settle wait is brief.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: firstWidth, height: DEFAULT_HEIGHT });
  const load = await loadStory(page, story, storyUrl, loading);
  await waitForResizeSettle(page);

  // Storybook's error page is not the story: record the story as an error, not as clean findings on the error page.
  const storyError = errorPageOf(await page.evaluate(readStoryError));
  if (storyError) throw new Error(storyError);

  const redlineParam = await readRedlineParameters(page);
  const acceptList = normalizeExceptions(redlineParam);
  const storyValues = valuesForStory(values, redlineParam);
  const phone = new Set(redlineParam?.phone ? phoneWidths : []);
  const widths = [...baseWidths, ...phone];
  const phoneRules = rules.filter((rule) => rule.phone);

  const allFindings = [];
  const findingsByWidth = new Map();
  const capturesByWidth = new Map();

  for (let i = 0; i < widths.length; i += 1) {
    const width = widths[i];
    if (i > 0) {
      await page.setViewportSize({ width, height: DEFAULT_HEIGHT });
      await waitForResizeSettle(page);
    }
    const { elements, resolved, passes } = await measureStill(
      async () => {
        const { findings, ...view } = await measureAndJudgeCurrentView(page, {
          width,
          height: DEFAULT_HEIGHT,
          values: storyValues,
          rules: phone.has(width) ? phoneRules : rules,
        });
        return { ...view, resolved: applyExceptions(findings, acceptList) };
      },
      async () => {
        await page.waitForTimeout(STILL_MS);
        await waitForResizeSettle(page);
      },
    );
    allFindings.push(...resolved);
    findingsByWidth.set(width, resolved);
    capturesByWidth.set(width, { elements, findings: resolved, passes });
  }

  const hasFailFinding = allFindings.some(blocks);
  const shouldCaptureOverlay = overlays === 'all' || (overlays === 'fail' && hasFailFinding);

  let overlayRel = null;
  let overlayWidth = null;
  if (shouldCaptureOverlay) {
    overlayWidth = pickOverlayWidth(widths, findingsByWidth);
    const lastWidth = widths.at(-1);
    if (overlayWidth !== lastWidth) {
      await page.setViewportSize({ width: overlayWidth, height: DEFAULT_HEIGHT });
      await waitForResizeSettle(page);
    }

    const capture = capturesByWidth.get(overlayWidth);
    if (capture) {
      const slug = storySlug(story.id);
      overlayRel = `overlays/${slug}.png`;
      const overlayAbs = path.join(outDir, overlayRel);
      const activeFindings = capture.findings.filter((f) => !f.accepted);
      // The marks stay in the document, so the next story on this page loads fresh.
      pageState(page).dirty = true;
      await drawAndCaptureOverlay(page, {
        findings: activeFindings,
        passes: capture.passes,
        elements: capture.elements,
        width: overlayWidth,
        height: DEFAULT_HEIGHT,
        filePath: overlayAbs,
      });
    }
  }

  const result = {
    id: story.id,
    title: story.title,
    name: story.name,
    area: story.area,
    widths,
    overlay: overlayRel,
    overlayWidth,
    acceptedRules: acceptList,
    load,
    findings: allFindings,
  };
  writeStoryArtifact(outDir, result);
  return result;
};

/**
 * Loads `index.json` either from a static build directory or from a live URL.
 *
 * @param {{ dir: string, url: string | null }} options
 * @returns {Promise<{ index: object, base: string, close: () => Promise<void> }>}
 */
export const openStorybook = async ({ dir, url }) => {
  if (url) {
    const base = url.replace(/\/$/, '');
    const res = await fetch(`${base}/index.json`);
    if (!res.ok) throw new Error(`failed to fetch ${base}/index.json (HTTP ${res.status})`);
    return { index: await res.json(), base, close: async () => {} };
  }
  const indexPath = path.resolve(dir, 'index.json');
  if (!fs.existsSync(indexPath)) {
    throw new Error(`no Storybook index.json at ${indexPath}. Build Storybook first with \`npm run build-storybook\`.`);
  }
  const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  const { base, close } = await startStaticServer(dir);
  return { index, base, close };
};

/** Story ids always loaded fresh: `scripts/lib/redline/fresh-load.json`. */
export const freshLoadList = () => readFreshLoad();

/** How many stories were switched to, loaded fresh, or loaded fresh after a failed switch. */
export const loadCounts = (results) =>
  results.reduce((counts, result) => {
    if (result?.load) counts[result.load] = (counts[result.load] ?? 0) + 1;
    return counts;
  }, {});

/**
 * Runs the redline check across all selected stories, writes per-story JSON and
 * overlay PNGs plus `summary.json`, and returns the summary and timing.
 *
 * @param {{
 *   dir?: string,
 *   url?: string | null,
 *   out?: string,
 *   widths?: number[],
 *   phoneWidths?: number[],
 *   concurrency?: number,
 *   filter?: string | RegExp | null,
 *   failRules?: string[],
 *   overlays?: 'all' | 'fail',
 *   quiet?: boolean,
 *   load?: 'switch' | 'fresh',
 *   freshLoad?: string[],
 *   shard?: string,
 *   failedIn?: string | null,
 * }} [options]
 * @returns {Promise<{ summary: ReturnType<typeof summarizeRun>, elapsedSeconds: number, outDir: string }>}
 */
export const runStories = async ({
  dir = 'dist/storybook',
  url = null,
  out = 'dist/redline',
  widths = DEFAULT_WIDTHS,
  phoneWidths = [],
  concurrency = defaultConcurrency(),
  filter = null,
  failRules = [],
  overlays = 'all',
  quiet = false,
  load = 'switch',
  freshLoad = freshLoadList(),
  shard = WHOLE,
  failedIn = null,
} = {}) => {
  assertKnownFailRules(failRules);
  if (!OVERLAY_MODES.has(overlays)) {
    throw new Error(`--overlays must be "all" or "fail" (got ${overlays})`);
  }
  if (!LOAD_MODES.has(load)) throw new Error(`load must be "switch" or "fresh" (got ${load})`);
  const loading = { mode: load, freshLoad: new Set(freshLoad) };

  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch {
    throw new Error('playwright is not installed here. Run `npm ci` and `npx playwright install chromium`.');
  }

  const outDir = path.resolve(out);
  prepareOutputDirs(outDir);

  const startedAt = Date.now();
  const { index, base, close } = await openStorybook({ dir, url });
  const selected = selectStories(index, { filter }).filter(shardOf(shard));
  const stories = storiesToRerun(selected, failedIn);
  const rerun = stories.length < selected.length;
  if (!stories.length) {
    await close();
    throw new Error(`no stories matched in Storybook index${filter ? ` (filter: ${filter})` : ''}`);
  }

  const promoted = new Set([...PROMOTED_FAIL_RULES, ...failRules]);
  const rules = rulesForRunner(RULES, promoted);
  const values = loadRedlineValues();

  const results = new Array(stories.length);
  let cursor = 0;
  let completed = 0;
  const workerCount = Math.min(concurrency, stories.length);

  if (!quiet) {
    if (rerun) console.log(`[redline:stories] only what failed last time; the other ${selected.length - stories.length} passed on this commit`);
    console.log(
      `[redline:stories] measuring ${stories.length} stories x ${widths.length} widths (${workerCount} workers)…`,
    );
  }

  const browser = await chromium.launch();
  try {
    const runWorker = async () => {
      let page = await browser.newPage({ viewport: { width: widths[0], height: DEFAULT_HEIGHT } });
      let processedByPage = 0;

      const recycle = async () => {
        await closePage(page);
        page = await browser.newPage({ viewport: { width: widths[0], height: DEFAULT_HEIGHT } });
        processedByPage = 0;
      };

      try {
        while (cursor < stories.length) {
          const idx = cursor;
          cursor += 1;
          const story = stories[idx];
          if (processedByPage >= RECYCLE_EVERY) await recycle();

          try {
            results[idx] = await beforeLimit(evaluateStory(page, story, { base, widths, phoneWidths, values, rules, outDir, overlays, loading }));
            processedByPage += 1;
          } catch (error) {
            const message = String(error?.message ?? error);
            console.error(`[redline:stories] ✗ ${story.id}: ${message.split('\n')[0]}`);
            results[idx] = {
              id: story.id,
              title: story.title,
              name: story.name,
              area: story.area,
              widths,
              overlay: null,
              overlayWidth: null,
              acceptedRules: [],
              error: message,
              findings: [],
            };
            writeStoryArtifact(outDir, results[idx]);
            await recycle();
          }

          completed += 1;
          if (!quiet && (completed % 250 === 0 || completed === stories.length)) {
            const secs = ((Date.now() - startedAt) / 1000).toFixed(1);
            console.log(`[redline:stories] progress ${completed}/${stories.length} (${secs}s)`);
          }
        }
      } finally {
        await page.close().catch(() => {});
      }
    };

    await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  } finally {
    await browser.close();
    await close();
  }

  const elapsedSeconds = Number(((Date.now() - startedAt) / 1000).toFixed(2));
  const summary = summarizeRun(results);
  summary.failedStories = failedStories(results);
  // Every selected story is measured once, however it was loaded.
  const lost = countProblem(stories, results);
  if (lost) {
    summary.countProblem = lost;
    summary.exitCode = 1;
  }
  summary.loads = loadCounts(results);
  // A whole run sees every story, so an entry naming none of them is left from a rename or removal.
  const stale = filter || rerun || shard !== WHOLE ? [] : staleFreshLoad(stories, freshLoad);
  if (stale.length) {
    summary.staleFreshLoad = stale;
    summary.exitCode = 1;
  }
  writeRunSummary(outDir, summary, {
    elapsedSeconds,
    widths,
    failRules: [...promoted],
  });

  if (!quiet) {
    console.log('');
    console.log(formatSummary(summary, { elapsedSeconds, outDir: path.relative(process.cwd(), outDir) || outDir, widths }));
    const { switch: switched = 0, fresh = 0, fallback = 0 } = summary.loads;
    console.log(`[redline:stories] loads: ${switched} switched, ${fresh} fresh, ${fallback} fell back to fresh after a failed switch`);
    if (lost) console.log(`[redline:stories] FAIL: ${lost}`);
    if (stale.length) console.log(`[redline:stories] FAIL: no story matches these entries in scripts/lib/redline/fresh-load.json; remove them: ${stale.join(', ')}`);
  }

  return { summary, elapsedSeconds, outDir };
};

/**
 * CLI entry point.
 */
const main = async () => {
  try {
    const opts = parseArgs(process.argv.slice(2));
    const { summary } = await runStories(opts);
    process.exit(summary.exitCode);
  } catch (error) {
    console.error(`[redline:stories] ${error?.message ?? error}`);
    process.exit(1);
  }
};

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isDirectRun) {
  await main();
}
