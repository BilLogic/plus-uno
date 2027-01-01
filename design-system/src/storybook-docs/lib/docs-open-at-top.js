/**
 * A docs page opens at its top. A demo that is open by default (a Modal, a
 * Popup, a Filter menu, a Focused state) moves focus into itself when it
 * mounts, and the browser scrolls that element into view: the page then opens
 * partway down and the sticky "On this page" nav sits off at the scroll
 * position. So, until the reader first touches the page, every `focus()` call
 * on a docs page is made with `preventScroll: true`, even where the caller asks
 * for `false` (ui-sdk's focus manager does). That covers our own calls and the
 * ones inside ui-sdk, whichever component makes them.
 *
 * A component example (`EXAMPLE_ATTRIBUTE`) goes further: a `focus()` call into
 * it lands only while it is the example the reader last pressed or typed in. So
 * no demo holds the reader's focus or ring on load, and one that hears Escape
 * from across the page cannot pull the reader to itself.
 *
 * The stories keep real focus behavior: each call checks that the preview is
 * showing a docs page. The manager swaps stories and docs pages inside one
 * iframe without a reload, so the guard stays installed and `onNavigate` hands
 * back a way to re-arm it when the reader moves to another page. After the
 * first pointer, key, wheel or touch event on a page, that page is the
 * reader's and focus moves the way the browser normally moves it.
 */
const INPUT_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'];

/** Marks a component example on a docs page (set by `DocsOverlayBoundary`). */
export const EXAMPLE_ATTRIBUTE = 'data-docs-example';
const exampleOf = (node) => node?.closest?.(`[${EXAMPLE_ATTRIBUTE}]`) ?? null;

/** True when the preview iframe is showing a docs page. */
export const isDocsView = (win = window) => new URLSearchParams(win.location.search).get('viewMode') === 'docs';

/**
 * Installs the guard on `win`. `subscribe(rearm)` is called once; the caller
 * calls `rearm()` whenever the preview moves to another page. Returns a
 * function that removes the guard.
 */
export const keepDocsAtTop = (win = window, subscribe = () => {}) => {
    const proto = win.HTMLElement.prototype;
    const original = proto.focus;
    let touched = false;
    // The example the reader is using. A press elsewhere leaves it, since what an example portals is outside it.
    let engaged = null;

    const guarded = function focus(options) {
        const docs = isDocsView(win);
        const example = docs ? exampleOf(this) : null;
        if (example && example !== engaged) return undefined;
        const hold = !touched && docs;
        return original.call(this, hold ? { ...options, preventScroll: true } : options);
    };
    proto.focus = guarded;

    const onUse = (event) => { engaged = exampleOf(event.target) ?? engaged; };
    const onInput = (event) => { touched = true; onUse(event); };
    for (const type of INPUT_EVENTS) win.addEventListener(type, onInput, true);
    // A screen reader's press can be a click alone.
    win.addEventListener('click', onUse, true);
    // The browser's own `autofocus` calls no `focus()`.
    const onFocusIn = (event) => {
        if (!touched && isDocsView(win) && exampleOf(event.target)) event.target.blur();
    };
    win.addEventListener('focusin', onFocusIn, true);
    subscribe(() => { touched = false; engaged = null; });

    return () => {
        if (proto.focus === guarded) proto.focus = original;
        for (const type of INPUT_EVENTS) win.removeEventListener(type, onInput, true);
        win.removeEventListener('focusin', onFocusIn, true);
        win.removeEventListener('click', onUse, true);
    };
};

const mountingBoundaries = new Set();
let restoreBoundaryFocus = null;

/**
 * Suppresses initial-mount auto-focus inside a `DocsOverlayBoundary` (`containHeight`)
 * before the reader interacts with the page, so open-at-rest overlay pairs neither
 * steal focus nor scroll the page when they mount.
 */
export const guardBoundaryMountFocus = (node) => {
    const win = node?.ownerDocument?.defaultView;
    const proto = win?.HTMLElement?.prototype;
    if (!node || !win || !proto) return () => {};

    if (mountingBoundaries.size === 0) {
        const original = proto.focus;
        const guarded = function focus(options) {
            if (options && 'preventScroll' in options) {
                for (const boundary of mountingBoundaries) {
                    if (boundary.contains(this)) return undefined;
                }
            }
            return original.call(this, options);
        };
        proto.focus = guarded;
        restoreBoundaryFocus = () => {
            if (proto.focus === guarded) proto.focus = original;
            restoreBoundaryFocus = null;
        };
    }
    mountingBoundaries.add(node);

    let active = true;
    let raf = 0;
    const onInput = (event) => {
        if (event?.target instanceof win.Node && node.contains(event.target)) release();
    };
    const release = () => {
        if (!active) return;
        active = false;
        mountingBoundaries.delete(node);
        if (mountingBoundaries.size === 0) restoreBoundaryFocus?.();
        for (const type of INPUT_EVENTS) win.removeEventListener(type, onInput, true);
        if (typeof win.cancelAnimationFrame === 'function') win.cancelAnimationFrame(raf);
    };

    for (const type of INPUT_EVENTS) win.addEventListener(type, onInput, true);
    queueMicrotask(() => {
        queueMicrotask(() => {
            queueMicrotask(() => {
                if (!active) return;
                raf = typeof win.requestAnimationFrame === 'function' ? win.requestAnimationFrame(release) : 0;
                if (!raf) release();
            });
        });
    });

    return release;
};

