import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { countProblem, loadMethod, readFreshLoad, renderFinished, staleFreshLoad } from './load.mjs';
import { storybookId, storyNameFromExport } from '../storybook-id.mjs';
import { storyMetaTitle } from '../storybook-pages.mjs';

const base = { mode: 'switch', freshLoad: new Set(), storyId: 'a--b', onPreview: true, dirty: false };

test('a story is switched to when the preview is on a clean page', () => {
  assert.equal(loadMethod(base), 'switch');
});

test('a story is loaded fresh when the run asks, the page has no preview, overlay marks are on it, or the story is listed', () => {
  assert.equal(loadMethod({ ...base, mode: 'fresh' }), 'fresh');
  assert.equal(loadMethod({ ...base, onPreview: false }), 'fresh');
  assert.equal(loadMethod({ ...base, dirty: true }), 'fresh');
  assert.equal(loadMethod({ ...base, freshLoad: new Set(['a--b']) }), 'fresh');
});

test('a run that measured every story it selected has no count problem', () => {
  const stories = [{ id: 'a' }, { id: 'b' }];
  assert.equal(countProblem(stories, [{ id: 'a' }, { id: 'b' }]), null);
});

test('a run that lost or swapped a story names it', () => {
  const stories = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  assert.equal(countProblem(stories, [{ id: 'a' }, undefined, { id: 'c' }]), 'measured 2 of 3 stories; missing: b');
  assert.equal(countProblem(stories, [{ id: 'a' }, { id: 'c' }, { id: 'c' }]), 'measured 2 of 3 stories; missing: b');
  assert.equal(countProblem(stories, [{ id: 'a' }]), 'measured 1 of 3 stories; missing: b, c');
});

test('a story counts as rendered only once its play function has finished', () => {
  const at = (phase) => {
    globalThis.window = { __STORYBOOK_PREVIEW__: { currentRender: { phase } } };
    try {
      return renderFinished();
    } finally {
      delete globalThis.window;
    }
  };
  for (const phase of ['preparing', 'loading', 'rendering', 'playing', 'played', 'completing']) assert.equal(at(phase), false, phase);
  for (const phase of ['completed', 'afterEach', 'finished', 'errored']) assert.equal(at(phase), true, phase);
  globalThis.window = {};
  try {
    assert.equal(renderFinished(), true, 'a page with no preview counts as finished');
  } finally {
    delete globalThis.window;
  }
});

test('a fresh-load entry that names no story is stale', () => {
  assert.deepEqual(staleFreshLoad([{ id: 'a' }, { id: 'b' }], ['b', 'gone']), ['gone']);
  assert.deepEqual(staleFreshLoad([{ id: 'a' }], []), []);
});

test('the live fresh-load list reads, and every entry says which story and why', () => {
  assert.ok(readFreshLoad().length > 0);
});

test('a fresh-load entry without a story, without a reason, or listed twice is refused', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fresh-load-'));
  const read = (stories) => {
    const file = path.join(dir, 'fresh-load.json');
    fs.writeFileSync(file, JSON.stringify({ why: 'x', stories }));
    return readFreshLoad(file);
  };
  try {
    const reason = 'its findings differed after a switch';
    assert.deepEqual(read([{ at: 'a--b', reason }]), ['a--b']);
    assert.throws(() => read([{ reason }]), /names no story/);
    assert.throws(() => read([{ at: 'a--b', reason: 'flaky' }]), /at least 20 characters/);
    assert.throws(() => read([{ at: 'a--b', reason }, { at: 'a--b', reason }]), /twice/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('every fresh-load entry names a story in the source, so a renamed or removed one is caught before the whole run', () => {
  const root = fileURLToPath(new URL('../../../design-system/src/', import.meta.url));
  const ids = new Set();
  for (const file of fs.readdirSync(root, { recursive: true })) {
    if (!file.endsWith('.stories.jsx')) continue;
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    const title = storyMetaTitle(source);
    if (!title) continue;
    for (const [, name] of source.matchAll(/^export const (\w+)/gm)) ids.add(storybookId(title, storyNameFromExport(name)));
  }
  assert.deepEqual(readFreshLoad().filter((id) => !ids.has(id)), []);
});
