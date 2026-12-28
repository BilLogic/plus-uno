/**
 * The icon font for the browser tests, fetched once and served from memory.
 *
 * Each test case launches its own browser, so each one used to fetch the font from the
 * CDN again. One failed fetch left no glyph to draw, the measure found no icon, and the
 * test reported `offset undefined` as if the rule were wrong.
 */

const BASE = 'https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@7.2.0/';

/** The stylesheet Storybook loads (.storybook/preview-head.html). */
export const ICONS = `${BASE}css/all.min.css`;

const cache = new Map();

async function fetched(url, tries = 4) {
  for (let i = 1; !cache.has(url); i++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      if (!response.ok) throw new Error(`${response.status} ${url}`);
      cache.set(url, { contentType: response.headers.get('content-type') ?? undefined, body: Buffer.from(await response.arrayBuffer()) });
    } catch (error) {
      if (i === tries) throw error;
      await new Promise((next) => setTimeout(next, i * 500));
    }
  }
  return cache.get(url);
}

/** False when the font is in hand, else why the tests that need it skip. */
export const noIconFont = () =>
  Promise.all([fetched(ICONS), fetched(`${BASE}webfonts/fa-solid-900.woff2`)]).then(
    () => false,
    () => 'the icon font did not load',
  );

/** Answer the page's requests for the font from memory. Call before `setContent`. */
export const serveIconFont = (page) =>
  page.route(`${BASE}**`, async (route) => {
    const file = await fetched(route.request().url());
    await route.fulfill({ ...file, headers: { 'access-control-allow-origin': '*' } });
  });

/** Wait until the solid face can draw, and say so by name when it cannot. */
export async function iconFontReady(page) {
  const faces = await page.evaluate(() => document.fonts.load('900 16px "Font Awesome 7 Free"').then((f) => f.length, () => 0));
  if (!faces) throw new Error('the icon font did not load in the page');
}
