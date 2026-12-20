import '@testing-library/jest-dom';

// The components barrel loads the chart library, which asks `CSS.supports` on
// load; jsdom has no such function. Setup files run before each test file's
// imports, so every file that reaches the barrel gets it.
globalThis.CSS = globalThis.CSS || {};
if (typeof globalThis.CSS.supports !== 'function') globalThis.CSS.supports = () => false;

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
