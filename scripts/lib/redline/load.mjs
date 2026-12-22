/**
 * How `redline:stories` puts a story on a worker page.
 *
 * A fresh load navigates to the story's `iframe.html`, which downloads and runs
 * the whole preview bundle again. A switch asks the preview already on the page
 * to render the next story (Storybook's `setCurrentStory`) and waits for it to
 * finish, which skips the reload. A story is switched to unless the run asks for
 * fresh loads, the story is on the fresh-load list, or the page holds something
 * a switch would carry over (no preview yet, or overlay marks drawn on it). A
 * switch that fails falls back to a fresh load of the same story, so a story is
 * never skipped and never counted as an error because of how it was loaded.
 *
 *   loadMethod({ mode, freshLoad, storyId, onPreview, dirty })  'switch' | 'fresh'
 *   switchStory({ storyId, timeoutMs })                        runs in the page
 *   renderFinished()                                           runs in the page
 *   countProblem(stories, results)                             the reason a run measured the wrong stories, or null
 *   staleFreshLoad(stories, freshLoad)                         fresh-load entries that name no story the run selected
 *   readFreshLoad(file)                                        the ids in fresh-load.json, each with a reason, or an error
 */

import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Valid `--load` modes. */
export const LOAD_MODES = new Set(['switch', 'fresh']);

/** How long a switch may take before the story is loaded fresh instead: longer than a play function may run (`PLAY_TIMEOUT_MS` in redline.mjs). */
export const SWITCH_TIMEOUT_MS = 70_000;

/**
 * @param {{ mode: 'switch' | 'fresh', freshLoad: Set<string>, storyId: string, onPreview: boolean, dirty: boolean }} state
 * @returns {'switch' | 'fresh'}
 */
export const loadMethod = ({ mode, freshLoad, storyId, onPreview, dirty }) =>
  mode === 'switch' && onPreview && !dirty && !freshLoad.has(storyId) ? 'switch' : 'fresh';

/**
 * Runs in the page: renders `storyId` in the preview already loaded, and
 * resolves once Storybook reports it rendered (after its play function).
 * Rejects when the story errors, is missing, or takes longer than `timeoutMs`.
 *
 * @param {{ storyId: string, timeoutMs: number }} target
 * @returns {Promise<void>}
 */
export function switchStory({ storyId, timeoutMs }) {
  return new Promise((resolve, reject) => {
    const channel = window.__STORYBOOK_ADDONS_CHANNEL__;
    if (!channel) {
      reject(new Error('no Storybook preview on the page'));
      return;
    }
    const events = ['storyErrored', 'storyThrewException', 'storyMissing'];
    let timer;
    const stop = () => {
      clearTimeout(timer);
      channel.off('storyRendered', rendered);
      for (const event of events) channel.off(event, failed);
    };
    function rendered(id) {
      if (id && id !== storyId) return;
      stop();
      window.scrollTo(0, 0);
      resolve();
    }
    function failed(detail) {
      stop();
      reject(new Error(`the switch to ${storyId} failed: ${detail?.title ?? detail?.message ?? detail}`));
    }
    timer = setTimeout(() => failed(`no storyRendered within ${timeoutMs} ms`), timeoutMs);
    channel.on('storyRendered', rendered);
    for (const event of events) channel.on(event, failed);
    channel.emit('setCurrentStory', { storyId, viewMode: 'story' });
  });
}

/**
 * Runs in the page: true once the current story has rendered and its play
 * function has finished, so a measurement never lands while a play function is
 * still opening a menu. A page with no Storybook preview counts as finished.
 *
 * @returns {boolean}
 */
export function renderFinished() {
  const render = window.__STORYBOOK_PREVIEW__?.currentRender;
  if (!render) return true;
  return ['completed', 'afterEach', 'finished', 'errored', 'aborted'].includes(render.phase);
}

/**
 * @param {Array<{ id: string }>} stories - the stories the run selected
 * @param {Array<{ id: string } | undefined>} results - one result per story, in the same order
 * @returns {string | null}
 */
export const countProblem = (stories, results) => {
  const missing = stories.filter((story, i) => results[i]?.id !== story.id).map((story) => story.id);
  if (results.length !== stories.length || missing.length) {
    const measured = results.filter((result, i) => result?.id === stories[i]?.id).length;
    return `measured ${measured} of ${stories.length} stories${missing.length ? `; missing: ${missing.slice(0, 10).join(', ')}${missing.length > 10 ? ', …' : ''}` : ''}`;
  }
  return null;
};

/**
 * @param {Array<{ id: string }>} stories - every story a whole run selected
 * @param {Iterable<string>} freshLoad - the fresh-load list
 * @returns {string[]} entries naming no story, which a renamed or removed story leaves behind
 */
export const staleFreshLoad = (stories, freshLoad) => {
  const ids = new Set(stories.map((story) => story.id));
  return [...freshLoad].filter((id) => !ids.has(id));
};

/** The stories loaded fresh, beside this module. */
export const FRESH_LOAD_FILE = fileURLToPath(new URL('./fresh-load.json', import.meta.url));

/**
 * @param {string} [file] - a fresh-load list; defaults to the live one
 * @returns {string[]} the story ids it names, in file order
 * @throws when an entry has no story id, a reason under 20 characters, or repeats an id
 */
export const readFreshLoad = (file = FRESH_LOAD_FILE) => {
  const { stories } = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(stories)) throw new Error(`${file} has no \`stories\` list`);
  const seen = new Set();
  return stories.map((entry, i) => {
    const where = `${file} entry ${i + 1}`;
    if (typeof entry?.at !== 'string' || !entry.at) throw new Error(`${where} names no story in \`at\``);
    if (typeof entry.reason !== 'string' || entry.reason.trim().length < 20) {
      throw new Error(`${where} ("${entry.at}") needs a reason of at least 20 characters`);
    }
    if (seen.has(entry.at)) throw new Error(`${where} lists "${entry.at}" twice`);
    seen.add(entry.at);
    return entry.at;
  });
};
