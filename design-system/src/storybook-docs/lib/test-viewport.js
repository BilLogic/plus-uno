/**
 * Resizes the story's viewport from a `play:` function, so a story can assert
 * what a page does at 768, 1024 or 1440 wide. The layout tokens switch on
 * `@media (min-width: …)`, which reads the viewport and nothing else, so a
 * story that only resized its own wrapper would test the wrong width.
 *
 * THIS USES A PRIVATE API. It posts the same message Vitest's own
 * `page.viewport()` posts (`@vitest/browser/context`): `{ event: 'viewport' }`
 * on the `vitest:<sessionId>` BroadcastChannel, answered by
 * `viewport:done` once the orchestrator has resized the test iframe. The
 * documented import cannot be used here, because `vitest/browser` throws when
 * loaded outside Browser Mode and story files also load in plain Storybook.
 * Checked against Vitest 4.1. If an upgrade moves the handle, the stories that
 * call this fail loudly inside the runner rather than skipping.
 */

/**
 * Whether this is the Storybook test runner (Vitest Browser Mode). Vite's
 * `test` mode and Vitest's own browser marker must agree.
 * @returns {boolean}
 */
export const inTestRunner = () => {
    const testMode = import.meta.env.MODE === 'test';
    const marker = typeof window !== 'undefined' && window.__vitest_browser__ === true;
    if (testMode !== marker) {
        throw new Error(
            `test-viewport: the runner signals disagree (Vite mode "${import.meta.env.MODE}", `
            + `window.__vitest_browser__ ${marker ? 'present' : 'absent'}). Check both against the installed Vitest.`,
        );
    }
    return marker;
};

/**
 * Sets the viewport to `width` × `height` and waits for the resize to land.
 * @param {number} width
 * @param {number} height
 * @returns {Promise<boolean>} false only in plain Storybook, where there is no
 *   runner to ask; inside the runner a missing handle throws.
 */
export const setTestViewport = async (width, height) => {
    if (!inTestRunner()) return false;
    const state = window.__vitest_browser_runner__;
    if (!state?.sessionId || !state?.iframeId) {
        throw new Error(
            'setTestViewport: the Vitest runner handle (window.__vitest_browser_runner__.sessionId / iframeId) '
            + 'is missing. Check it against the installed Vitest version.',
        );
    }
    const channel = new BroadcastChannel(`vitest:${state.sessionId}`);
    try {
        await new Promise((resolve, reject) => {
            channel.addEventListener('message', function handler(e) {
                if (e.data?.iframeId !== state.iframeId) return;
                if (e.data.event === 'viewport:done') {
                    channel.removeEventListener('message', handler);
                    resolve();
                }
                if (e.data.event === 'viewport:fail') {
                    channel.removeEventListener('message', handler);
                    reject(new Error(e.data.error));
                }
            });
            channel.postMessage({ event: 'viewport', width, height, iframeId: state.iframeId });
        });
    } finally {
        channel.close();
    }
    // `viewport:done` can arrive before the iframe has laid out at the new
    // size (seen in CI, not locally), and a media-query change that lands after
    // the story's next step undoes it. Wait for the page itself to agree.
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    const deadline = Date.now() + 5000;
    while (!window.matchMedia(`(width: ${width}px) and (height: ${height}px)`).matches) {
        if (Date.now() > deadline) {
            throw new Error(`setTestViewport: the page is ${window.innerWidth}×${window.innerHeight}, not ${width}×${height}.`);
        }
        await frame();
    }
    // Then two frames for media-query listeners and ResizeObservers to run.
    await frame();
    await frame();
    return true;
};

/**
 * Runs `run` at `width` × `height`, then puts the runner's viewport back
 * whatever `run` did, so the next story starts where it expects.
 * @param {number} width
 * @param {number} height
 * @param {() => Promise<void>} run
 */
export const withTestViewport = async (width, height, run) => {
    const before = { w: window.innerWidth, h: window.innerHeight };
    await setTestViewport(width, height);
    try {
        await run();
    } finally {
        await setTestViewport(before.w, before.h);
    }
};

/**
 * Runs one of the runner-side browser commands registered in vite.config.js
 * (`browser.commands`), for what a page cannot do to itself, such as set the
 * OS's color-scheme or contrast preference, which `page.emulateMedia` sets
 * for the whole page; `null` restores a preference. Reduced motion has no
 * command: see `reduced-motion.js`.
 *
 * THIS USES A PRIVATE API. `window.__vitest_browser_runner__.commands` is
 * Vitest's internal handle, checked against Vitest 5.0.4. The documented
 * route, `import { commands } from 'vitest/browser'`, cannot be used here: that
 * module throws when loaded outside Browser Mode, and story files also load in
 * plain Storybook. If a Vitest upgrade moves the handle, the stories that call
 * this fail loudly inside the runner rather than skipping.
 *
 * @param {string} name the command's key in vite.config.js
 * @param {unknown[]} args
 * @returns {Promise<unknown>} what the command answers, or true when it answers
 *   nothing; false only in plain Storybook, where there is no runner to ask.
 *   Inside the runner a missing handle throws.
 */
const runBrowserCommand = async (name, args) => {
    if (!inTestRunner()) return false;
    const commands = window.__vitest_browser_runner__?.commands;
    if (!commands) {
        throw new Error(
            `${name}: the Vitest runner handle (window.__vitest_browser_runner__.commands) `
            + 'is missing. Check it against the installed Vitest version.',
        );
    }
    return (await commands.triggerCommand(name, args)) ?? true;
};

/**
 * The story's frame as it is drawn now, as pixels.
 * @returns {Promise<{ width: number, height: number, data: Uint8ClampedArray }>} RGBA, row by row. Only inside the runner.
 */
export const pictureOfFrame = async () => {
    const png = await runBrowserCommand('pictureOfFrame', []);
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, image.width, image.height);
};

/**
 * Drags the element at one CSS selector onto another with a real mouse, in the
 * story's frame. Native drag-and-drop needs it; a synthetic pointer sequence
 * never starts one.
 * @param {string} from
 * @param {string} to
 * @returns {Promise<boolean>} false only in plain Storybook.
 */
export const dragAndDrop = (from, to) => runBrowserCommand('dragAndDrop', [from, to]);

/**
 * Presses a key on a real keyboard: it goes to whatever has focus.
 * @param {string} key a Playwright key name, such as `Escape`
 * @returns {Promise<boolean>} false only in plain Storybook.
 */
export const pressKey = (key) => runBrowserCommand('pressKey', [key]);

/**
 * The middle of an element, for the commands below that press at a point.
 * @param {Element} el
 * @returns {[number, number]}
 */
export const centerOf = (el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return [left + width / 2, top + height / 2];
};

/**
 * Presses a real mouse at a point of the story's frame: it lands on whatever is on top there.
 * @param {number} x
 * @param {number} y
 * @param {{ button?: 'left' | 'middle', held?: 'Control' | 'Meta' | 'Shift' | 'Alt' }} [how] the button, and a key held during the press
 * @returns {Promise<boolean>} false only in plain Storybook.
 */
export const pressAt = (x, y, how) => runBrowserCommand('pressAt', [x, y, how]);

/**
 * Moves a real mouse to a point of the story's frame and leaves it there. End with
 * `hoverAt(-1, -1)`, so it hovers nothing in the next story.
 * @param {number} x
 * @param {number} y
 * @returns {Promise<boolean>} false only in plain Storybook.
 */
export const hoverAt = (x, y) => runBrowserCommand('hoverAt', [x, y]);

/**
 * Taps a point of the story's frame as a finger does. During the tap the page is a
 * screen that can't hover, unless `withMouse`: then it is a device that has both.
 * @param {number} x
 * @param {number} y
 * @param {{ withMouse?: boolean }} [device]
 * @returns {Promise<boolean>} false only in plain Storybook.
 */
export const tapAt = (x, y, device) => runBrowserCommand('tapAt', [x, y, device]);

/**
 * Drags the mouse, button down, from one point of the story's frame to another.
 * @param {number} x
 * @param {number} y
 * @param {number} toX
 * @param {number} toY
 * @returns {Promise<boolean>} false only in plain Storybook.
 */
export const dragTo = (x, y, toX, toY) => runBrowserCommand('dragTo', [x, y, toX, toY]);

/**
 * Presses twice in one place, as a double press does.
 * @param {'mouse' | 'tap' | 'key' | 'space'} how `key` is Enter and `space` is Space, where focus is
 * @param {number} gap milliseconds from the start of one press to the start of the next
 * @param {number} x
 * @param {number} y
 * @returns {Promise<boolean>} false only in plain Storybook.
 */
export const pressTwice = (how, gap, x, y) => runBrowserCommand('pressTwice', [how, gap, x, y]);

/**
 * Presses a point, then presses it again `gap` ms later and drags from there.
 * @param {'mouse' | 'tap'} how
 * @param {number} gap milliseconds
 * @param {number} x
 * @param {number} y
 * @param {number} toX
 * @param {number} toY
 * @returns {Promise<boolean>} false only in plain Storybook.
 */
export const pressThenDragAt = (how, gap, x, y, toX, toY) => runBrowserCommand('pressThenDragAt', [how, gap, x, y, toX, toY]);

/**
 * Taps a point twice with one finger. A second finger goes down at another
 * point during the second tap, and lifts first.
 * @param {number} x
 * @param {number} y
 * @param {number} otherX
 * @param {number} otherY
 * @returns {Promise<boolean>} false only in plain Storybook.
 */
export const twoFingers = (x, y, otherX, otherY) => runBrowserCommand('twoFingers', [x, y, otherX, otherY]);

/**
 * Holds a real key down for a while; it repeats, as a held key does.
 * @param {string} key Playwright's name for it, such as `Enter`
 * @param {number} ms
 * @param {number} [repeats] at least this many, however long they take
 * @returns {Promise<boolean>} false only in plain Storybook.
 */
export const holdKey = (key, ms, repeats = 0) => runBrowserCommand('holdKey', [key, ms, repeats]);

/**
 * Turns a real mouse wheel over a point of the story's frame: whatever the browser finds there scrolls.
 * @param {number} x
 * @param {number} y
 * @param {number} deltaX
 * @param {number} deltaY
 * @returns {Promise<boolean>} false only in plain Storybook.
 */
export const wheelAt = (x, y, deltaX, deltaY) => runBrowserCommand('wheelAt', [x, y, deltaX, deltaY]);

/**
 * Reads the focused element from the accessibility tree Chromium computes, the
 * one a screen reader is given, then each element around it, inner to outer.
 * @returns {Promise<{ role: string, name: string, description: string }[] | false>} false only in plain Storybook.
 */
export const readFocused = () => runBrowserCommand('readFocused', []);
