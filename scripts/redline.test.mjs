import assert from 'node:assert/strict';
import { test } from 'node:test';

import { printReport, slugOf, stripForJson, waitForStoryReady } from './redline.mjs';

test('--overlay with --json: non-JSON lines go to stderr, stdout parses as JSON', () => {
  const url = 'http://localhost:4377/iframe.html?id=get-started-redline-fixtures--reflection-before-redesign';
  const widths = [1280];
  const findings = [
    {
      rule: 'one-primary',
      severity: 'report',
      selector: 'button.plus-btn',
      label: 'Submit reflection',
      expected: 'one enabled Primary per area',
      measured: '2 here',
      offset: 1,
      width: 1280,
      source: 'test',
      at: 'r1',
      guide: { axis: 'x', at: 20 },
    },
  ];
  const summary = {
    total: 1,
    byRule: { 'one-primary': 1 },
    distinct: [
      {
        rule: 'one-primary',
        severity: 'report',
        selector: 'button.plus-btn',
        label: 'Submit reflection',
        expected: 'one enabled Primary per area',
        measured: '2 here',
        offset: 1,
        source: 'test',
        widths: [1280],
      },
    ],
  };

  const overlayPaths = ['/tmp/redline-overlay/reflection-1280.png'];
  const stdoutChunks = [];
  const stderrChunks = [];
  const fakeOut = (str) => stdoutChunks.push(str);
  const fakeErr = (str) => stderrChunks.push(str);

  printReport(
    {
      url,
      widths,
      findings,
      summary,
      json: true,
      overlayPaths,
    },
    fakeOut,
    fakeErr,
  );

  // Stderr receives the overlay log lines
  assert.equal(stderrChunks.length, 1);
  assert.match(stderrChunks[0], /\[redline\] overlay \/tmp\/redline-overlay\/reflection-1280\.png/);

  // Stdout contains pure JSON and parses cleanly
  assert.equal(stdoutChunks.length, 1);
  const parsed = JSON.parse(stdoutChunks[0]);
  assert.equal(parsed.url, url);
  assert.deepEqual(parsed.widths, [1280]);
  assert.equal(parsed.findings.length, 1);
  assert.equal(parsed.findings[0].rule, 'one-primary');
  assert.equal(parsed.findings[0].at, undefined, 'stripped at from json');
  assert.equal(parsed.findings[0].guide, undefined, 'stripped guide from json');
  assert.equal(parsed.summary.total, 1);
});

test('slugOf computes url-safe slugs for storybook and general urls', () => {
  assert.equal(slugOf('http://localhost:4377/iframe.html?id=get-started-redline-fixtures--reflection-before-redesign'), 'get-started-redline-fixtures--reflection-before-redesign');
  assert.equal(slugOf('http://localhost:4377/path/to/page'), 'localhost-4377-path-to-page');
});

test('stripForJson removes internal fields at, second, and guide', () => {
  const finding = {
    rule: 'group-gap',
    severity: 'fail',
    selector: 'div.row',
    label: 'Row',
    expected: 'larger',
    measured: 12,
    offset: 0,
    at: 'r1',
    second: 'r2',
    guide: { axis: 'x', at: 20 },
  };
  const stripped = stripForJson(finding);
  assert.equal(stripped.at, undefined);
  assert.equal(stripped.second, undefined);
  assert.equal(stripped.guide, undefined);
  assert.equal(stripped.rule, 'group-gap');
});

test('printReport surfaces conflict notes in both text and json reports', () => {
  const url = 'http://localhost:4377/iframe.html?id=get-started-redline-fixtures--reflection-before-redesign';
  const findings = [
    {
      rule: 'corner-radius',
      severity: 'report',
      selector: 'button.plus-btn',
      label: 'Save',
      expected: 'control radius = height ÷ 4 (8)',
      measured: 6,
      offset: -2,
      width: 1280,
      source: 'Radius.mdx',
      conflict: 'Buttons doc says 6; sizing spec says height / 4.',
    },
  ];
  const summary = {
    total: 1,
    byRule: { 'corner-radius': 1 },
    conflicts: { 'corner-radius': 'Buttons doc says 6; sizing spec says height / 4.' },
    distinct: [{ ...findings[0], widths: [1280] }],
  };

  const lines = [];
  printReport({ url, widths: [1280], findings, summary, json: false }, (s) => lines.push(s));
  assert.ok(lines.some((l) => l.includes('[conflict] corner-radius: Buttons doc says 6; sizing spec says height / 4.')));

  const jsonOut = [];
  printReport({ url, widths: [1280], findings, summary, json: true }, (s) => jsonOut.push(s));
  const parsed = JSON.parse(jsonOut[0]);
  assert.equal(parsed.summary.conflicts['corner-radius'], 'Buttons doc says 6; sizing spec says height / 4.');
  assert.equal(parsed.findings[0].conflict, 'Buttons doc says 6; sizing spec says height / 4.');
});

test('waitForStoryReady rejects when waiting for the story to render times out', async () => {
  const fakePage = {
    waitForFunction: () => Promise.reject(new Error('page.waitForFunction: Timeout 10000ms exceeded.')),
    waitForTimeout: () => Promise.resolve(),
    evaluate: () => Promise.resolve(),
  };

  await assert.rejects(() => waitForStoryReady(fakePage, { timeoutMs: 50, settleMs: 0 }), /Timeout/);
});
