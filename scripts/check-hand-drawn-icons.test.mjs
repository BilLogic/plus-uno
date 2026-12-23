// The hand-drawn icon check, mutation-tested: each rule proven by a fixture that breaks it.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { run, scan } from './check-hand-drawn-icons.mjs';

test('Font Awesome classes on an element count, however they are written', () => {
  assert.deepEqual(scan('\n<i className="fa-solid fa-robot" />\n'), [2]);
  assert.deepEqual(scan('<span className="fas fa-robot" />\n'), [1]);
  assert.deepEqual(scan('<i className={`fa-solid ${on ? `fa-${a}` : "fa-minus"} mark`} />\n'), [1]);
  assert.deepEqual(scan("<i className={iconClass('robot')} />\n"), [1]);
  assert.deepEqual(scan("<i className={clsx('mark', { a: 1 }, iconClass(name))} />\n"), [1]);
  assert.deepEqual(scan('<i\n    aria-hidden="true"\n    className="fa-regular fa-user"\n/>\n'), [3]);
  assert.deepEqual(scan('const html = `<i class="fa-solid fa-robot"></i>`;\n'), [1]);
});

test('Icon, a named icon and another class do not count', () => {
  assert.deepEqual(scan('<Icon name="robot" className="plus-x__icon" />\n'), []);
  assert.deepEqual(scan('<Icon name="fa-brands fa-slack" />\n<Tile icon="fa-brands fa-figma" className="a" />\n'), []);
  assert.deepEqual(scan('<i className="plus-swatch" />\n'), []);
  assert.deepEqual(scan('<div className="sofas far-left" />\n'), []);
});

test('a comment mark inside a string hides nothing', () => {
  const icon = '<i className="fa-solid fa-robot" />\n';
  assert.deepEqual(scan(`<input accept="image/*" />\n${icon}/* later */\n`), [2]);
  assert.deepEqual(scan(`const kinds = ['image/*'];\n${icon}/* later */\n`), [2]);
  assert.deepEqual(scan(`/* it's "quoted" */\n${icon}`), [2]);
});

test('comments and inline code in MDX do not count', () => {
  assert.deepEqual(scan('/* <i className="fa-solid fa-robot" /> */\n// <i className="fa-solid fa-robot" />\n'), []);
  assert.deepEqual(scan('Do not write `<i className="fa-solid fa-robot" />`.\n', { mdx: true }), []);
});

test('a reason on the line above the element excuses it, and only it', () => {
  const icon = '<i\n  className="fa-solid fa-robot"\n/>\n';
  assert.deepEqual(scan(`// hand-drawn-icon: the chart takes a string\n${icon}`), []);
  assert.deepEqual(scan(`// hand-drawn-icon:\n${icon}`), [3]);
  assert.deepEqual(scan(`// hand-drawn-icon: the chart takes a string\n${icon}${icon}`), [6]);
});

test('run names the file and line, and fails on a corpus under the floor', () => {
  const sources = [{ path: 'design-system/src/A.jsx', text: '\n<i className="fa-solid fa-robot" />\n' }];
  assert.deepEqual(run({ sources, minFiles: 1 }).map(({ file, line }) => [file, line]), [['design-system/src/A.jsx', 2]]);
  assert.match(run({ sources: [], minFiles: 5 })[0].message, /fewer than/);
});
