import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  parseArgs,
  runStories,
  startStaticServer,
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
  assert.equal(defaults.filter, null);

  const custom = parseArgs([
    '--dir', 'storybook-static',
    '--out', '/tmp/redline-out',
    '--widths', '1440,768',
    '--concurrency', '2',
    '--filter', 'Flows/',
    '--fail-rule', 'one-primary',
    '--fail-rule', 'control-height',
  ]);
  assert.equal(custom.dir, 'storybook-static');
  assert.equal(custom.out, '/tmp/redline-out');
  assert.deepEqual(custom.widths, [1440, 768]);
  assert.equal(custom.concurrency, 2);
  assert.equal(custom.filter, 'Flows/');
  assert.deepEqual(custom.failRules, ['one-primary', 'control-height']);
});

test('parseArgs rejects invalid widths and concurrency values', () => {
  assert.throws(() => parseArgs(['--widths', '1440,abc']), /--widths/);
  assert.throws(() => parseArgs(['--concurrency', '0']), /--concurrency/);
});

test('startStaticServer serves static files, ignores query strings, and blocks traversal', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'redline-static-'));
  fs.writeFileSync(path.join(tmp, 'iframe.html'), '<!doctype html><h1>ok</h1>');
  fs.writeFileSync(path.join(tmp, 'index.json'), JSON.stringify({ entries: {} }));

  const { base, close } = await startStaticServer(tmp);
  try {
    const html = await fetch(`${base}/iframe.html?id=foo--bar&viewMode=story`);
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
  'live fixture switch: report-only exits 0, switching one-primary to fail exits 1, switching back exits 0',
  { skip: liveSkip, timeout: 60_000 },
  async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'redline-live-'));
    try {
      const passRun = await runStories({
        dir: BUILT_STORYBOOK,
        out: path.join(tmp, 'report-only'),
        widths: [1440, 768],
        concurrency: 1,
        filter: FIXTURE_ID,
        failRules: [],
        quiet: true,
      });
      assert.equal(passRun.summary.totalStories, 1);
      assert.equal(passRun.summary.exitCode, 0, 'report-only run exits 0');
      assert.ok(
        fs.existsSync(path.join(tmp, 'report-only', 'stories', `${FIXTURE_ID}.json`)),
        'wrote per-story findings JSON',
      );
      assert.ok(
        fs.existsSync(path.join(tmp, 'report-only', 'overlays', `${FIXTURE_ID}.png`)),
        'wrote per-story overlay PNG',
      );
      assert.ok(
        fs.existsSync(path.join(tmp, 'report-only', 'summary.json')),
        'wrote summary JSON',
      );

      const failRun = await runStories({
        dir: BUILT_STORYBOOK,
        out: path.join(tmp, 'fail-mode'),
        widths: [1440, 768],
        concurrency: 1,
        filter: FIXTURE_ID,
        failRules: ['one-primary'],
        quiet: true,
      });
      assert.equal(failRun.summary.exitCode, 1, 'promoting one-primary to fail makes the known-bad fixture exit 1');
      assert.ok(failRun.summary.failFindings >= 2, 'reports fail-severity findings for both filled buttons');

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
