/**
 * What the Storybook runner does to a story before it measures: let it settle,
 * lay it out at real scale, and notice when Storybook drew its error page.
 *
 * `settle` and `readStoryError` run in the page (pass them to Playwright's
 * `page.evaluate`), so each is self-contained. They read nothing but the
 * browser's own globals, which is how the tests stub them without a browser.
 */

/**
 * Lays a scaled docs stage out at its real size. The docs scale a page to fit
 * its well with an inline `transform: scale(...)` (the PageView's page, and a
 * fit stage's inner box) and clamp the well's height to the scaled page; a rule
 * judging pixels must see the page the product draws. Only those two are
 * unscaled: a prototype's own inline scale is the product's. Injected as a
 * stylesheet, so it holds through every resize.
 */
export const REAL_SCALE_CSS = [
  '.plus-page-view__page[style*="transform"][style*="scale("], [data-stage-layout][style*="transform"][style*="scale("] { transform: none !important; }',
  '[data-fit-stage], .plus-page-view__well { block-size: auto !important; overflow: visible !important; }',
].join('\n');

/**
 * Waits until the page has stopped moving: runs every finite CSS animation and
 * transition to its end and waits two frames, repeating until none is left
 * (one can start another). Looping animations, a spinner or a shimmer, never
 * end and are left alone. Emulate `prefers-reduced-motion` first, so the
 * product's own motion is already short.
 *
 * @returns {Promise<number>} the rounds it took
 */
export async function settle() {
  const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const pending = () =>
    document.getAnimations().filter((animation) => {
      if (animation.playState !== 'running' && animation.playState !== 'pending') return false;
      const end = animation.effect?.getComputedTiming?.().endTime;
      return Number.isFinite(end);
    });
  let rounds = 0;
  for (; rounds < 8; rounds += 1) {
    await frames();
    const running = pending();
    if (!running.length) break;
    for (const animation of running) {
      try {
        animation.finish();
      } catch {
        animation.cancel();
      }
    }
  }
  return rounds;
}

/**
 * Reads whether Storybook is showing its error page or its "no preview" page
 * instead of the story. Storybook marks the preview body and writes the title
 * into `#error-message`.
 *
 * @returns {{ mode: 'error' | 'nopreview' | null, message: string }}
 */
export function readStoryError() {
  const classes = document.body?.classList;
  const mode = classes?.contains('sb-show-errordisplay') ? 'error' : classes?.contains('sb-show-nopreview') ? 'nopreview' : null;
  const message = (document.getElementById('error-message')?.textContent ?? '').replace(/\s+/g, ' ').trim();
  return { mode, message };
}

/**
 * The error a story's render deserves, or null when it rendered: Storybook's
 * error page is not a page to judge, and its findings would be the error
 * page's own.
 *
 * @param {{ mode: 'error' | 'nopreview' | null, message?: string } | null | undefined} display
 * @returns {string | null}
 */
export const errorPageOf = (display) => {
  if (!display?.mode) return null;
  const what = display.mode === 'error' ? 'Storybook error page' : 'Storybook "no preview" page';
  return display.message ? `${what}: ${display.message.slice(0, 240)}` : what;
};
