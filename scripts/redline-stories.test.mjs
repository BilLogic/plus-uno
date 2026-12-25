import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { PROMOTED_FAIL_RULES } from './lib/redline/runner.mjs';
import { switchStory } from './lib/redline/load.mjs';
import {
  beforeLimit,
  failedStories,
  loadStory,
  measureStill,
  parseArgs,
  prepareOutputDirs,
  runStories,
  startStaticServer,
  storiesToRerun,
  writeRunSummary,
  writeStoryArtifact,
} from './redline-stories.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILT_STORYBOOK = path.join(REPO_ROOT, 'dist/storybook');
const FIXTURE_ID = 'get-started-redline-fixtures--reflection-before-redesign';

/**
 * Checks whether Playwright Chromium is installed and usable in this runtime.
 *
 * @returns {Promise<string | null>} reason it is unavailable, or null when ready
 */
const browserMissing = async () => {
  try {
    const { chromium } = await import('playwright');
    const exe = chromium.executablePath?.();
    return exe && !fs.existsSync(exe) ? `no Chromium at ${exe}` : null;
  } catch (error) {
    return `playwright unavailable (${String(error?.message ?? error).slice(0, 100)})`;
  }
};

test('parseArgs returns sensible defaults and parses all flags', () => {
  const defaults = parseArgs([]);
  assert.equal(defaults.dir, 'dist/storybook');
  assert.equal(defaults.out, 'dist/redline');
  assert.equal(defaults.url, null);
  assert.deepEqual(defaults.widths, [1440, 1280, 1024, 768]);
  assert.ok(defaults.concurrency >= 1 && defaults.concurrency <= 8);
  assert.deepEqual(defaults.failRules, []);
  assert.equal(defaults.overlays, 'all');
  assert.equal(defaults.filter, null);
  assert.equal(defaults.load, 'switch');

  const custom = parseArgs([
    '--dir', 'storybook-static',
    '--out', '/tmp/redline-out',
    '--widths', '1440,768',
    '--concurrency', '2',
    '--filter', 'Flows/',
    '--overlays', 'fail',
    '--fail-rule', 'one-primary',
    '--fail-rule', 'control-height',
    '--load', 'fresh',
  ]);
  assert.equal(custom.dir, 'storybook-static');
  assert.equal(custom.out, '/tmp/redline-out');
  assert.deepEqual(custom.widths, [1440, 768]);
  assert.equal(custom.concurrency, 2);
  assert.equal(custom.filter, 'Flows/');
  assert.equal(custom.overlays, 'fail');
  assert.deepEqual(custom.failRules, ['one-primary', 'control-height']);
  assert.equal(custom.load, 'fresh');
});

test('parseArgs rejects invalid widths, concurrency, overlays, and unknown --fail-rule ids', () => {
  assert.throws(() => parseArgs(['--widths', '1440,abc']), /--widths/);
  assert.throws(() => parseArgs(['--concurrency', '0']), /--concurrency/);
  assert.throws(() => parseArgs(['--overlays', 'none']), /--overlays/);
  assert.throws(() => parseArgs(['--load', 'cached']), /--load/);
  assert.throws(
    () => parseArgs(['--fail-rule', 'not-a-real-rule']),
    (err) => {
      assert.match(err.message, /not-a-real-rule/);
      assert.match(err.message, /one-primary/);
      assert.match(err.message, /control-height/);
      return true;
    },
  );
});

/** A page stand-in: a preview after any load, and a switch that does what `switchWorks` says. */
const fakePage = ({ switchWorks, gotoErrors = [] }) => {
  const calls = [];
  return {
    calls,
    goto: async (url) => {
      calls.push(`goto ${url}`);
      const error = gotoErrors.shift();
      if (error) throw new Error(error);
    },
    waitForLoadState: async (state) => { calls.push(`wait ${state}`); },
    waitForFunction: async () => {},
    addStyleTag: async () => {},
    evaluate: async (fn, arg) => {
      if (fn === switchStory) {
        calls.push(`switch ${arg.storyId}`);
        if (!switchWorks) throw new Error('Execution context was destroyed, most likely because of a navigation.');
        return undefined;
      }
      return String(fn).includes('__STORYBOOK_ADDONS_CHANNEL__') ? true : undefined;
    },
  };
};
const loading = { mode: 'switch', freshLoad: new Set() };

test('loadStory loads the first story fresh, then switches to the next inside the same preview', async () => {
  const page = fakePage({ switchWorks: true });
  assert.equal(await loadStory(page, { id: 'a--one' }, 'url-one', loading), 'fresh');
  assert.equal(await loadStory(page, { id: 'a--two' }, 'url-two', loading), 'switch');
  assert.deepEqual(page.calls, ['goto url-one', 'switch a--two']);
});

test('a fresh load another navigation to the same story interrupts waits for that one instead of failing the story', async () => {
  const interrupted = 'page.goto: Navigation to "url-two" is interrupted by another navigation to "url-two"';
  const page = fakePage({ switchWorks: false, gotoErrors: [undefined, interrupted] });
  await loadStory(page, { id: 'a--one' }, 'url-one', loading);
  assert.equal(await loadStory(page, { id: 'a--two' }, 'url-two', loading), 'fallback');
  assert.deepEqual(page.calls, ['goto url-one', 'switch a--two', 'goto url-two', 'wait domcontentloaded']);
});

test('any other failed navigation still fails the story, including one interrupted for another story', async () => {
  const refused = fakePage({ switchWorks: true, gotoErrors: ['page.goto: net::ERR_CONNECTION_REFUSED'] });
  await assert.rejects(loadStory(refused, { id: 'a--one' }, 'url-one', loading), /ERR_CONNECTION_REFUSED/);
  const elsewhere = fakePage({ switchWorks: true, gotoErrors: ['page.goto: Navigation to "url-one" is interrupted by another navigation to "url-two"'] });
  await assert.rejects(loadStory(elsewhere, { id: 'a--one' }, 'url-one', loading), /interrupted/);
});

test('a failed switch loads the same story fresh, and never fails the story', async () => {
  const page = fakePage({ switchWorks: false });
  await loadStory(page, { id: 'a--one' }, 'url-one', loading);
  assert.equal(await loadStory(page, { id: 'a--two' }, 'url-two', loading), 'fallback');
  assert.deepEqual(page.calls, ['goto url-one', 'switch a--two', 'goto url-two']);
});

test('a story on the fresh-load list, or a run with --load fresh, is never switched to', async () => {
  const listed = fakePage({ switchWorks: true });
  await loadStory(listed, { id: 'a--one' }, 'url-one', loading);
  assert.equal(await loadStory(listed, { id: 'a--two' }, 'url-two', { mode: 'switch', freshLoad: new Set(['a--two']) }), 'fresh');
  const fresh = fakePage({ switchWorks: true });
  await loadStory(fresh, { id: 'a--one' }, 'url-one', { mode: 'fresh', freshLoad: new Set() });
  assert.equal(await loadStory(fresh, { id: 'a--two' }, 'url-two', { mode: 'fresh', freshLoad: new Set() }), 'fresh');
  assert.ok(![...listed.calls, ...fresh.calls].some((call) => call.startsWith('switch')));
});

test('prepareOutputDirs clears stale files in stories/ and overlays/ before a run', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'redline-prep-'));
  try {
    fs.mkdirSync(path.join(tmp, 'stories'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'overlays'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'stories', 'stale.json'), '{}');
    fs.writeFileSync(path.join(tmp, 'overlays', 'stale.png'), 'png');

    prepareOutputDirs(tmp);
    assert.deepEqual(fs.readdirSync(path.join(tmp, 'stories')), []);
    assert.deepEqual(fs.readdirSync(path.join(tmp, 'overlays')), []);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('startStaticServer serves static files, ignores query strings, and blocks traversal', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'redline-static-'));
  fs.writeFileSync(path.join(tmp, 'iframe.html'), '<!doctype html><h1>ok</h1>');
  fs.writeFileSync(path.join(tmp, 'index.json'), JSON.stringify({ entries: {} }));

  const { base, close } = await startStaticServer(tmp);
  try {
    const html = await fetch(`${base}/iframe.html?id=${FIXTURE_ID}&viewMode=story`);
    assert.equal(html.status, 200);
    assert.match(html.headers.get('content-type') ?? '', /text\/html/);
    assert.match(await html.text(), /<h1>ok<\/h1>/);

    const json = await fetch(`${base}/index.json`);
    assert.equal(json.status, 200);
    assert.match(json.headers.get('content-type') ?? '', /application\/json/);

    const missing = await fetch(`${base}/does-not-exist.js`);
    assert.equal(missing.status, 404);

    // Send a raw encoded traversal path without client-side URL normalization.
    const port = Number(new URL(base).port);
    const traversalStatus = await new Promise((resolve, reject) => {
      const req = http.request({ hostname: '127.0.0.1', port, path: '/%2e%2e/package.json', method: 'GET' }, (res) => {
        res.resume();
        resolve(res.statusCode);
      });
      req.on('error', reject);
      req.end();
    });
    assert.equal(traversalStatus, 403);
  } finally {
    await close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('writeStoryArtifact strips internal fields and preserves accepted reason, and writeRunSummary writes summary.json', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'redline-out-'));
  try {
    const storyResult = {
      id: FIXTURE_ID,
      title: 'Get started/Redline fixtures',
      name: 'Reflection Before Redesign',
      area: 'Get started',
      widths: [1440, 768],
      overlay: `overlays/${FIXTURE_ID}.png`,
      overlayWidth: 1440,
      acceptedRules: [{ rule: 'one-primary', label: 'Save draft', reason: 'Deliberate fixture.' }],
      findings: [
        {
          rule: 'one-primary',
          severity: 'fail',
          selector: 'button.plus-btn',
          label: 'Save draft',
          expected: 'one enabled Primary per area',
          measured: '2 here',
          offset: 1,
          width: 1440,
          source: 'test',
          at: 'r1',
          second: 'r2',
          guide: { axis: 'x', at: 24 },
          accepted: true,
          acceptedReason: 'Deliberate fixture.',
        },
      ],
    };

    const filePath = writeStoryArtifact(tmp, storyResult);
    const written = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    assert.equal(written.id, FIXTURE_ID);
    assert.equal(written.findings.length, 1);
    assert.equal(written.findings[0].at, undefined);
    assert.equal(written.findings[0].second, undefined);
    assert.equal(written.findings[0].guide, undefined);
    assert.equal(written.findings[0].accepted, true);
    assert.equal(written.findings[0].acceptedReason, 'Deliberate fixture.');

    const summaryPath = writeRunSummary(
      tmp,
      { totalStories: 1, exitCode: 0, byArea: [], byRule: [], accepted: [] },
      { elapsedSeconds: 1.5, widths: [1440, 768], failRules: [] },
    );
    const summaryJson = JSON.parse(fs.readFileSync(summaryPath, 'utf8'));
    assert.equal(summaryJson.elapsedSeconds, 1.5);
    assert.equal(summaryJson.exitCode, 0);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

const noBrowser = await browserMissing();
const hasBuild = fs.existsSync(path.join(BUILT_STORYBOOK, 'index.json'));
const liveSkip = noBrowser
  ? `needs Chromium: ${noBrowser}`
  : !hasBuild
    ? 'needs built Storybook at dist/storybook/index.json'
    : false;

test(
  'live fixture switch: reads parameters.redline.accept, exits 0 in report-only, exits 1 when one-primary fails, and clears stale output',
  { skip: liveSkip, timeout: 60_000 },
  async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'redline-live-'));
    try {
      const reportOut = path.join(tmp, 'report-only');
      fs.mkdirSync(path.join(reportOut, 'stories'), { recursive: true });
      fs.writeFileSync(path.join(reportOut, 'stories', 'stale-story.json'), '{}');

      const passRun = await runStories({
        dir: BUILT_STORYBOOK,
        out: reportOut,
        widths: [1440, 768],
        concurrency: 1,
        filter: FIXTURE_ID,
        failRules: [],
        quiet: true,
      });
      assert.equal(passRun.summary.totalStories, 1);
      assert.equal(passRun.summary.errorStories, 0);
      assert.equal(passRun.summary.exitCode, 0, 'report-only run exits 0');
      assert.equal(
        fs.existsSync(path.join(reportOut, 'stories', 'stale-story.json')),
        false,
        'clears stale story artifacts before running',
      );
      assert.ok(
        fs.existsSync(path.join(reportOut, 'stories', `${FIXTURE_ID}.json`)),
        'wrote per-story findings JSON',
      );
      assert.ok(
        fs.existsSync(path.join(reportOut, 'overlays', `${FIXTURE_ID}.png`)),
        'wrote per-story overlay PNG',
      );
      assert.ok(
        fs.existsSync(path.join(reportOut, 'summary.json')),
        'wrote summary JSON',
      );

      // Verify Storybook 10 `parameters.redline.accept` read path end-to-end.
      const acceptedEntry = passRun.summary.accepted.find(
        (item) => item.storyId === FIXTURE_ID && item.rule === 'corner-radius',
      );
      assert.ok(acceptedEntry, 'fixtures story accept entry appears in summary.accepted');
      assert.equal(acceptedEntry.label, 'Submit reflection');
      assert.match(acceptedEntry.reason, /58 px fixture button/);
      assert.deepEqual(acceptedEntry.widths, [1440, 768]);
      assert.deepEqual(passRun.summary.unmatchedExceptions, []);
      assert.deepEqual(passRun.summary.unknownRuleExceptions, []);

      // Verify `--overlays fail` omits overlay PNGs when there are no fail findings.
      const failOnlyReportRun = await runStories({
        dir: BUILT_STORYBOOK,
        out: path.join(tmp, 'fail-overlays-report-only'),
        widths: [1440],
        concurrency: 1,
        filter: FIXTURE_ID,
        failRules: [],
        overlays: 'fail',
        quiet: true,
      });
      assert.equal(failOnlyReportRun.summary.exitCode, 0);
      assert.equal(
        fs.existsSync(path.join(tmp, 'fail-overlays-report-only', 'overlays', `${FIXTURE_ID}.png`)),
        false,
        'skips overlay PNG in fail-only mode when story has no fail findings',
      );

      const failRun = await runStories({
        dir: BUILT_STORYBOOK,
        out: path.join(tmp, 'fail-mode'),
        widths: [1440, 768],
        concurrency: 1,
        filter: FIXTURE_ID,
        failRules: ['one-primary'],
        overlays: 'fail',
        quiet: true,
      });
      assert.equal(failRun.summary.exitCode, 1, 'promoting one-primary to fail makes the known-bad fixture exit 1');
      assert.ok(failRun.summary.failFindings >= 2, 'reports fail-severity findings for both filled buttons');
      assert.ok(
        fs.existsSync(path.join(tmp, 'fail-mode', 'overlays', `${FIXTURE_ID}.png`)),
        'writes overlay PNG in fail-only mode when story has fail findings',
      );

      const backRun = await runStories({
        dir: BUILT_STORYBOOK,
        out: path.join(tmp, 'back-to-report'),
        widths: [1440, 768],
        concurrency: 1,
        filter: FIXTURE_ID,
        failRules: [],
        quiet: true,
      });
      assert.equal(backRun.summary.exitCode, 0, 'switching back to report-only exits 0');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  },
);

test(
  'live gate: the CraftBreaks fixture fails every promoted rule with no --fail-rule',
  { skip: liveSkip, timeout: 60_000 },
  async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'redline-gate-'));
    try {
      const craft = await runStories({
        dir: BUILT_STORYBOOK,
        out: tmp,
        widths: [1440],
        concurrency: 1,
        filter: 'get-started-redline-fixtures--craft-breaks',
        quiet: true,
      });
      assert.equal(craft.summary.exitCode, 1, 'the broken screen exits 1');
      const failing = new Set(craft.summary.byRule.filter((r) => r.fail > 0).map((r) => r.rule));
      for (const rule of PROMOTED_FAIL_RULES) assert.ok(failing.has(rule), `${rule} fails the rendered bad case`);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  },
);

test(
  'live: switching between the fixture stories measures them exactly as fresh loads do',
  { skip: liveSkip, timeout: 120_000 },
  async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'redline-load-'));
    try {
      const run = (load) => runStories({
        dir: BUILT_STORYBOOK,
        out: path.join(tmp, load),
        widths: [1440, 768],
        concurrency: 1,
        filter: 'redline-fixtures',
        overlays: 'fail',
        quiet: true,
        load,
        freshLoad: [],
      });
      const switched = await run('switch');
      const fresh = await run('fresh');
      assert.ok(switched.summary.totalStories > 1, 'more than one fixture story, so a switch happens');
      assert.equal(switched.summary.totalStories, fresh.summary.totalStories);
      assert.equal(fresh.summary.loads.switch ?? 0, 0, '--load fresh never switches');
      assert.ok((switched.summary.loads.switch ?? 0) + (switched.summary.loads.fallback ?? 0) > 0, 'the switch run switched');
      const byStory = (out) => Object.fromEntries(fs.readdirSync(path.join(out, 'stories')).map((file) => {
        const story = JSON.parse(fs.readFileSync(path.join(out, 'stories', file), 'utf8'));
        return [story.id, story.findings.map((f) => `${f.rule} ${f.width} ${f.selector ?? ''} ${f.accepted ? 'accepted' : ''}`).sort()];
      }));
      assert.deepEqual(byStory(path.join(tmp, 'switch')), byStory(path.join(tmp, 'fresh')));
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  },
);

test('work that never answers is given up on, and what it answers or throws in time comes through', async () => {
  await assert.rejects(beforeLimit(new Promise(() => {}), 10), /stuck/);
  assert.equal(await beforeLimit(Promise.resolve('done'), 1000), 'done');
  await assert.rejects(beforeLimit(Promise.reject(new Error('its own')), 1000), /its own/);
});

test('--shard takes one part of the stories, and a part that does not exist is refused', () => {
  assert.equal(parseArgs([]).shard, '1/1');
  assert.equal(parseArgs(['--shard', '2/3']).shard, '2/3');
  assert.throws(() => parseArgs(['--shard', '4/3']), /--shard/);
});

test('a rerun looks only at what failed, and at everything when the last run cannot say', (t) => {
  const fail = { rule: 'page-fits', severity: 'fail' };
  const results = [
    { id: 'a', findings: [{ rule: 'left-edge', severity: 'warn' }] },
    { id: 'b', findings: [fail] },
    { id: 'c', findings: [{ ...fail, accepted: true }] },
    { id: 'd', error: 'did not load' },
  ];
  assert.deepEqual(failedStories(results), ['b', 'd']);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'redline-rerun-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'summary.json');
  const rerun = (last) => {
    fs.writeFileSync(file, JSON.stringify(last));
    return storiesToRerun(results, file).map(({ id }) => id).join('');
  };
  assert.equal(rerun({ failedStories: ['b', 'd'] }), 'bd');
  assert.equal(rerun({ failedStories: [] }), 'abcd');
  assert.equal(rerun({ failedStories: ['b', 'gone'] }), 'abcd');
  assert.equal(rerun({ failedStories: ['b'], countProblem: 'one story was measured twice' }), 'abcd');
  assert.equal(rerun({ failedStories: ['b'], staleFreshLoad: ['gone'] }), 'abcd');
  assert.equal(storiesToRerun(results, path.join(dir, 'none.json')).length, 4);
  assert.equal(storiesToRerun(results, null).length, 4);
});

test('a finding that would fail the run counts only when it is still there once the page is at rest', async () => {
  const fault = { rule: 'page-fits', severity: 'fail' };
  const read = async (...readings) => {
    let rests = 0;
    const view = await measureStill(async () => ({ resolved: readings.shift() }), async () => { rests += 1; });
    return { found: view.resolved.length, rests };
  };
  assert.deepEqual(await read([fault], []), { found: 0, rests: 1 });
  assert.deepEqual(await read([fault], [fault]), { found: 1, rests: 1 });
  assert.deepEqual(await read([{ ...fault, severity: 'report' }]), { found: 1, rests: 0 });
  assert.deepEqual(await read([{ ...fault, accepted: true }]), { found: 1, rests: 0 });
});
