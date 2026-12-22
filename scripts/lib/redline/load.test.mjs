import assert from 'node:assert/strict';
import test from 'node:test';

import { countProblem, loadMethod, renderFinished, staleFreshLoad } from './load.mjs';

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
