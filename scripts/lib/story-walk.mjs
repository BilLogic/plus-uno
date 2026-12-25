/**
 * Visits stories in a real browser, several pages at once, each story settled and
 * its play finished. The loading is the redline runner's; what a visitor does with
 * the page is its own.
 */

import { RECYCLE_EVERY, STORY_LIMIT_MS, beforeLimit, closePage, defaultConcurrency, freshLoadList, loadStory } from '../redline-stories.mjs';
import { DEFAULT_HEIGHT } from './redline/runner.mjs';
import { errorPageOf, readStoryError, settle } from './redline/settle.mjs';

/** The address of one story on its own. */
export const storyUrl = (base, id) => `${base}/iframe.html?id=${encodeURIComponent(id)}&viewMode=story`;

/**
 * @param {{id: string}[]} stories
 * @param {{
 *   base: string,
 *   width?: number,
 *   concurrency?: number,
 *   fresh?: boolean,
 *   prepare?: (page: import('playwright').Page) => Promise<unknown>,
 *   leftChanged?: (result: unknown) => boolean,
 *   limitMs?: number,
 *   visit: (page: import('playwright').Page, story: object, reload: () => Promise<void>) => Promise<unknown>,
 * }} options `fresh` loads every story from its address. Otherwise a page switches from
 *   story to story, which is quicker, and loads afresh after a visit that `leftChanged` it.
 *   `prepare` runs once on each new page, before any story. A story that takes longer than
 *   `limitMs` is an error, and the walk goes on.
 * @returns {Promise<{results: Map<string, unknown>, errors: Map<string, string>}>}
 */
export async function walkStories(stories, { base, width = 1280, concurrency = defaultConcurrency(), fresh = false, prepare = async () => {}, leftChanged = () => false, limitMs = STORY_LIMIT_MS, visit }) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch(process.env.HTTPS_PROXY && !base.startsWith('http://127.') ? { proxy: { server: process.env.HTTPS_PROXY } } : {});
  const results = new Map();
  const errors = new Map();
  const loading = { mode: fresh ? 'fresh' : 'switch', freshLoad: new Set(freshLoadList()) };
  let next = 0;
  const started = Date.now();

  const open = async () => {
    const page = await browser.newPage({ viewport: { width, height: DEFAULT_HEIGHT } });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await prepare(page);
    return page;
  };
  const worker = async () => {
    let page = await open();
    let seen = 0;
    let changed = false;
    while (next < stories.length) {
      const story = stories[next];
      next += 1;
      if (next % 250 === 0) console.log(`  ${next}/${stories.length} stories, ${((Date.now() - started) / 1000).toFixed(0)}s`);
      if (seen >= RECYCLE_EVERY) {
        await page.close();
        page = await open();
        seen = 0;
      }
      const load = async (how) => {
        await loadStory(page, story, storyUrl(base, story.id), how);
        await page.evaluate(settle);
        const problem = errorPageOf(await page.evaluate(readStoryError));
        if (problem) throw new Error(problem);
      };
      try {
        const look = async () => {
          await load(changed ? { ...loading, mode: 'fresh' } : loading);
          return visit(page, story, () => load({ ...loading, mode: 'fresh' }));
        };
        const result = await beforeLimit(look(), limitMs);
        results.set(story.id, result);
        changed = leftChanged(result);
        seen += 1;
      } catch (error) {
        errors.set(story.id, String(error?.message ?? error).split('\n')[0]);
        await closePage(page);
        page = await open();
        seen = 0;
        changed = false;
      }
    }
    await page.close().catch(() => {});
  };

  try {
    await Promise.all(Array.from({ length: Math.min(concurrency, stories.length) }, worker));
  } finally {
    await browser.close();
  }
  return { results, errors };
}
