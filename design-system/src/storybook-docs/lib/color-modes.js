/**
 * The color and contrast modes, as attributes on <html>.
 *
 * The generated color tokens key every mode off `data-color-mode` (light,
 * dark, auto) and `data-contrast-mode` (more, no-preference, auto); no
 * attribute is light at standard contrast. Under `auto` the page follows the
 * OS's `prefers-color-scheme`; `resolveColorScheme` says which one that is now.
 *
 * The Storybook decorator in `.storybook/preview.jsx` calls this with the
 * toolbar's globals, and the Foundations/Visual/Color modes story tests it.
 */

import { tokenColor } from './style-probes.js';

export const COLOR_SCHEME_QUERY = '(prefers-color-scheme: dark)';

/**
 * The scheme a color mode resolves to now: `auto` reads the OS preference.
 * @param {string | null} colorMode light | dark | auto
 * @returns {'light' | 'dark'}
 */
export const resolveColorScheme = (colorMode) => {
    if (colorMode !== 'auto') return colorMode === 'dark' ? 'dark' : 'light';
    const osDark = typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia(COLOR_SCHEME_QUERY).matches
        : false;
    return osDark ? 'dark' : 'light';
};

/**
 * Sets the mode attributes on <html>.
 * @param {string} colorMode light | dark | auto
 * @param {string} contrastMode no-preference | more | auto
 */
export const applyColorModes = (colorMode, contrastMode) => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.setAttribute('data-color-mode', colorMode);
    root.setAttribute('data-contrast-mode', contrastMode);
};

/**
 * Light, dark, and each at more contrast: the four modes a story's play
 * function holds a component in, as `[colorMode, contrastMode]`.
 */
export const COLOR_MODES = [
    ['light', 'no-preference'],
    ['dark', 'no-preference'],
    ['light', 'more'],
    ['dark', 'more'],
];

/**
 * Runs `check` once in each of `COLOR_MODES`, with the mode set on <html>
 * through `applyColorModes`, then puts <html> back as the toolbar left it, so
 * the a11y check and later story files see the page unchanged.
 *
 * @param {(mode: string) => (void | Promise<void>)} check  called with a label
 *   such as "dark, more contrast", for assertion messages
 * @param {typeof COLOR_MODES} [modes]  a part of `COLOR_MODES`, for a check
 *   split over more than one story
 */
export const inEveryColorMode = async (check, modes = COLOR_MODES) => {
    const root = document.documentElement;
    const saved = ['data-color-mode', 'data-contrast-mode'].map((name) => [name, root.getAttribute(name)]);
    try {
        for (const [colorMode, contrastMode] of modes) {
            applyColorModes(colorMode, contrastMode);
            await check(`${colorMode}, ${contrastMode} contrast`);
        }
    } finally {
        saved.forEach(([name, value]) => (value === null ? root.removeAttribute(name) : root.setAttribute(name, value)));
    }
};

/**
 * `inEveryColorMode` for a story that checks computed colors against tokens.
 * `check` gets the mode label and `token(name)`, the color `name` resolves to
 * inside `host` in that mode. Transitions are off for the run, so a value
 * read right after the mode switches is the new one, not a frame of the fade.
 *
 * @param {Element} host  the story's canvas
 * @param {(mode: string, token: (name: string) => string) => (void | Promise<void>)} check
 */
export const inEveryColorModeOf = async (host, check) => {
    const still = document.createElement('style');
    still.textContent = '*, *::before, *::after { transition: none !important; }';
    document.head.appendChild(still);
    try {
        await inEveryColorMode((mode) => check(mode, (name) => tokenColor(host, name)));
    } finally {
        still.remove();
    }
};

const MODE_ATTRIBUTES = ['data-color-mode', 'data-contrast-mode'];

/**
 * A story embedded in a docs page (a Screen's live frame) takes the docs
 * page's modes rather than its own toolbar globals, which an embedded preview
 * never receives and which stay light: it copies the attributes from the page
 * above now and whenever the toolbar changes them. Returns the function that
 * stops following, or null when there is no readable page above to follow.
 *
 * @param {Window} win  the embedded story's window
 * @returns {(() => void) | null}
 */
export const followHostColorModes = (win = window) => {
    let host;
    try {
        host = win.parent !== win ? win.parent.document?.documentElement : null;
    } catch {
        return null; // a page on another origin cannot be read
    }
    if (!host) return null;
    const root = win.document.documentElement;
    const copy = () => MODE_ATTRIBUTES.forEach((name) => {
        const value = host.getAttribute(name);
        if (value === null) root.removeAttribute(name);
        else root.setAttribute(name, value);
    });
    copy();
    const observer = new win.parent.MutationObserver(copy);
    observer.observe(host, { attributes: true, attributeFilter: MODE_ATTRIBUTES });
    const stop = () => observer.disconnect();
    win.addEventListener('pagehide', stop);
    return stop;
};

/**
 * The channel listener that puts the toolbar's modes on <html> from the
 * globals events, taking only the events this preview's own channel sent.
 * A docs page that embeds a story frame (a Screen's or Flow step's live
 * screen) also hears that frame's globals events: the frame is a preview of
 * its own, never hears the toolbar, and announces light. Applying those would
 * switch the docs page back from dark. Storybook calls a listener with the
 * event as `this`, and `from` names the channel that sent it.
 *
 * @param {{ sender: string }} channel  this preview's channel
 * @param {(colorMode: string, contrastMode: string) => void} [apply]
 * @returns {(payload: object) => void}
 */
export const ownGlobalsHandler = (channel, apply = applyColorModes) =>
    function fromOwnChannel(payload) {
        if (this?.from !== undefined && this.from !== channel.sender) return;
        const globals = payload?.globals ?? payload?.userGlobals;
        if (!globals) return;
        apply(globals.plusColorMode || 'light', globals.plusContrastMode || 'no-preference');
    };
