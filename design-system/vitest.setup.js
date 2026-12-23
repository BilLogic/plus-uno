import '@testing-library/jest-dom';
import { configure } from '@testing-library/react';
import { configure as configureStoryPlays } from 'storybook/test';

// ui-sdk throws its warnings here instead of printing them, so a test fails on a
// new one. What an app meant to happen, such as an action that failed, is a note
// and never throws.
globalThis.__UI_SDK_STRICT__ = true;

// How long `findBy*` and `waitFor` keep looking before they fail. A page change
// waits for the old page to fade out, and on a busy CI machine that can pass the
// library's one second. It stays under Vitest's five seconds a test, so a real
// failure still names what was missing. `storybook/test` carries its own copy of
// the library, and story plays run in this suite too, so both are set.
const ASYNC_WAIT_MS = 3000;
configure({ asyncUtilTimeout: ASYNC_WAIT_MS });
configureStoryPlays({ asyncUtilTimeout: ASYNC_WAIT_MS });

// The components barrel loads the chart library, which asks `CSS.supports` on
// load; jsdom has no such function. Setup files run before each test file's
// imports, so every file that reaches the barrel gets it.
globalThis.CSS = globalThis.CSS || {};
if (typeof globalThis.CSS.supports !== 'function') globalThis.CSS.supports = () => false;

// jsdom has no `DragEvent` or `ClipboardEvent`, so a test's drop or paste arrives as a plain
// event, and ui-sdk (rightly) refuses one: a browser always hands over these two.
if (typeof window !== 'undefined' && typeof window.DragEvent !== 'function') {
    window.DragEvent = class DragEvent extends MouseEvent {
        constructor(type, init = {}) {
            super(type, init);
            this.dataTransfer = init.dataTransfer ?? null;
        }
    };
}
if (typeof window !== 'undefined' && typeof window.ClipboardEvent !== 'function') {
    window.ClipboardEvent = class ClipboardEvent extends Event {
        constructor(type, init = {}) {
            super(type, init);
            this.clipboardData = init.clipboardData ?? null;
        }
    };
}

// jsdom has no `scrollIntoView`; ui-sdk scrolls the focused menu row into view.
if (typeof Element !== 'undefined' && typeof Element.prototype.scrollIntoView !== 'function') {
    Element.prototype.scrollIntoView = () => {};
}

// jsdom hides every `[popover]` as browsers do, but has no `showPopover` to
// show one, so an open ui-sdk popup would read as hidden. ui-sdk unmounts a
// closed popup, so an element that is there is open.
if (typeof document !== 'undefined' && typeof HTMLElement.prototype.showPopover !== 'function') {
    const shown = document.createElement('style');
    shown.textContent = '[popover] { display: block; }';
    document.head.append(shown);
}

// jsdom has no `ResizeObserver`; a ui-sdk scroll area watches its size with one.
if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
        observe() {}

        unobserve() {}

        disconnect() {}
    };
}

// jsdom has no `Element.scrollTo`; a ui-sdk scroll area scrolls to the end with it.
if (typeof Element !== 'undefined' && typeof Element.prototype.scrollTo !== 'function') {
    Element.prototype.scrollTo = function scrollTo(options) {
        if (options && typeof options.top === 'number') this.scrollTop = options.top;
    };
}
