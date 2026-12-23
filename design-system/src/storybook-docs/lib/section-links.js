import React from 'react';

/**
 * A link to one section of a docs page, `?path=/docs/<page>--docs#<section>`.
 *
 * A component page draws only its open tab (docs-tabs.jsx), so a section on Usage
 * is not in the document while Examples is open: the browser and Storybook find
 * nothing to scroll to and leave the reader at the top. The page's tabs register an
 * opener here, and whoever has a section to show asks for it by id.
 */
const openers = new Set();

/**
 * Registers a page's opener: `(id) => boolean`, true when it opened the tab that
 * holds the section. Returns the function that removes it.
 */
export function onOpenSection(opener) {
    openers.add(opener);
    return () => openers.delete(opener);
}

/** Opens the tab that holds the section. False when no tab on the page does. */
export const openSection = (id) => [...openers].some((opener) => opener(id));

/** The id an example's heading gets from its title: "On an image" is `on-an-image`. */
export const exampleSlug = (text) => (typeof text === 'string'
    ? text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || undefined
    : undefined);

/** Whether authored content holds the section, read from its elements: a closed tab has no document to search. */
export function holdsSection(node, id) {
    return React.Children.toArray(node).some((child) => React.isValidElement(child)
        && (child.props.id === id
            || (typeof child.type !== 'string' && exampleSlug(child.props.title) === id)
            || holdsSection(child.props.children, id)));
}

/** The key of the authored tab that holds the section, or undefined. */
export const tabHolding = (authored, id) => Object.keys(authored).find((key) => holdsSection(authored[key], id));

/**
 * The section and the tab one address names. Storybook moves the query behind the hash
 * when a page loads, so `&tab=plus-usage#rules` comes back as `#rules&tab=plus-usage`:
 * both forms are read, and what follows the first `&` is never part of a section's id.
 *
 * @param {{ search: string, hash: string }} location
 * @returns {{ section: string | null, tab: string | null }}
 */
export function readAddress({ search, hash }) {
    const [section, ...moved] = hash.slice(1).split('&');
    const tab = new URLSearchParams(search).get('tab') ?? new URLSearchParams(moved.join('&')).get('tab');
    try {
        return { section: decodeURIComponent(section) || null, tab };
    } catch {
        return { section: null, tab }; // a malformed escape
    }
}

/** The section an address names, or null. The manager's address comes first: links write it there. */
export function sectionInAddress(win = window) {
    const read = (from) => {
        try {
            return readAddress(from.location).section;
        } catch {
            return null; // another origin
        }
    };
    return read(win.parent) ?? read(win);
}

/** How long a page may take to draw a section, then to stop moving under it, counted while it is on screen. */
const FIND_MS = 5000;
const SETTLE_MS = 2500;
/** The most one frame counts for: a browser stops the frames of a background tab, and that wait is not the page's. */
const FRAME_MS = 100;
const READER_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'];

/**
 * Brings a section into view: opens its tab, waits for it to be drawn, and keeps it
 * in place while the examples above it finish loading. The first pointer, key, wheel
 * or touch ends it, so a reader who takes over is never pulled back.
 *
 * @param {string} id
 * @param {{ win?: Window, settle?: (section: HTMLElement) => void }} [options]
 * @returns {() => void} stops it
 */
export function landOnSection(id, { win = window, settle = (section) => section.scrollIntoView({ block: 'start' }) } = {}) {
    let last = performance.now();
    let waited = 0;
    let found = false;
    let frame = 0;
    const stop = () => {
        win.cancelAnimationFrame(frame);
        for (const type of READER_EVENTS) win.removeEventListener(type, stop, true);
    };
    const step = () => {
        const now = performance.now();
        waited += Math.min(now - last, FRAME_MS);
        last = now;
        const section = win.document.getElementById(id);
        if (section) {
            if (!found) waited = 0;
            found = true;
            settle(section);
        } else {
            openSection(id);
        }
        if (waited < (found ? SETTLE_MS : FIND_MS)) frame = win.requestAnimationFrame(step);
        else stop();
    };
    for (const type of READER_EVENTS) win.addEventListener(type, stop, true);
    step();
    return stop;
}
