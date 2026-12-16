import assert from 'node:assert/strict';
import { test } from 'node:test';

import { printReport, slugOf, stripForJson } from './redline.mjs';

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
