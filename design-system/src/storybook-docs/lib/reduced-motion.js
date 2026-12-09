/**
 * Reduced motion for one story, inside that story's own document.
 *
 * The runner could only set `prefers-reduced-motion` for the whole browser
 * page, and story files run side by side on that page, so a story that set it
 * changed the motion of every file running beside it. Each story file renders
 * in its own frame, with its own document, stylesheets and `window`. So the
 * three ways a story reaches reduced motion all stay in that document:
 *
 * - `reduceMotionFor(element)` for CSS motion: rewrites the document's
 *   `prefers-reduced-motion` conditions so `reduce` matches and
 *   `no-preference` does not, leaving the rules as written, and fails unless
 *   one of the rules it switched on applies to `element`. Restore with
 *   `restoreMotionRules` in the story's `beforeEach` cleanup.
 * - `stubReducedMotionQuery(doc)` for the OS setting read in script
 *   (`useMotionReduced`'s `matchMedia` branch): answers the reduce query as
 *   matching. Call it from `beforeEach`, before the story renders; it returns
 *   its own restore, which `beforeEach` takes as its cleanup.
 * - `withReducedMotion`, a decorator, for the in-app Reduced setting, which
 *   `useMotionReduced` reads before the OS setting.
 */
import React from 'react';
import { expect } from 'storybook/test';
import { MotionPreferenceContext } from '@/lib/motionPreference';

/** The in-app Reduced setting, for this story only. */
export const withReducedMotion = (Story) =>
    React.createElement(MotionPreferenceContext.Provider, { value: true }, React.createElement(Story));

/** The query `useMotionReduced` asks; the stub answers only this exact string. */
const REDUCE_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Makes this document's `matchMedia` answer the reduced-motion query as
 * matching; every other query still reaches the browser.
 *
 * @param {Document} doc the story's document
 * @returns {() => void} the restore, for `beforeEach` to return
 */
export function stubReducedMotionQuery(doc) {
    const win = doc.defaultView;
    const original = win.matchMedia;
    win.matchMedia = (query) => {
        if (query !== REDUCE_QUERY) return original.call(win, query);
        return {
            matches: true,
            media: query,
            onchange: null,
            addEventListener() {},
            removeEventListener() {},
            addListener() {},
            removeListener() {},
            dispatchEvent: () => false,
        };
    };
    return () => {
        win.matchMedia = original;
    };
}

const REDUCE = /\(\s*prefers-reduced-motion(?:\s*:\s*reduce)?\s*\)/g;
const NO_PREFERENCE = /\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)/g;
// Always true and always false for any rendered story frame.
// docs-literal: media-query bounds, not a size in the layout; no token is a bound.
export const MATCHES = '(min-width: 0px)';
// docs-literal: media-query bounds, not a size in the layout; no token is a bound.
export const NEVER = '(min-width: 1000000px)';

const swapped = new WeakMap();

// By constructor name: each story document has its own CSSOM constructors.
const isMedia = (rule) => rule.constructor.name === 'CSSMediaRule';
const isStyle = (rule) => rule.constructor.name === 'CSSStyleRule';

export function mediaRules(rules, out) {
    for (const rule of rules) {
        if (isMedia(rule)) out.push(rule);
        if (rule.cssRules) mediaRules(rule.cssRules, out);
    }
    return out;
}

export function styleRules(rules, out) {
    for (const rule of rules) {
        if (isStyle(rule)) out.push(rule);
        if (rule.cssRules) styleRules(rule.cssRules, out);
    }
    return out;
}

/**
 * Whether a rule is written for this element: one of its selectors names a
 * class, id or attribute and matches it. The global `*` reset in main.scss
 * matches every element, so it would make any element look covered.
 */
const writtenFor = (element, selectorText) =>
    selectorText.split(',').some((selector) => {
        if (!/[.#[]/.test(selector)) return false;
        try {
            return element.matches(selector);
        } catch {
            // A selector `matches` cannot take, such as one with a pseudo-element.
            return false;
        }
    });

/** Rewrites the document's conditions once; returns the media rules switched on for reduce. */
function swap(doc) {
    if (swapped.has(doc)) return swapped.get(doc).on;
    const changed = [];
    const on = [];
    for (const sheet of doc.styleSheets) {
        let rules;
        try {
            rules = sheet.cssRules;
        } catch {
            continue;
        }
        for (const rule of mediaRules(rules, [])) {
            const text = rule.media.mediaText;
            const next = text.replace(REDUCE, MATCHES).replace(NO_PREFERENCE, NEVER);
            if (next === text) continue;
            changed.push([rule, text]);
            if (REDUCE.test(text)) on.push(rule);
            REDUCE.lastIndex = 0;
            rule.media.mediaText = next;
        }
    }
    swapped.set(doc, { changed, on });
    return on;
}

/**
 * Applies the stylesheet's reduced-motion rules to `element`'s document, and
 * fails unless one of them applies to `element` itself: a story proving reduced
 * motion for a component with no such rule proves nothing.
 *
 * @param {Element} element the element whose reduced-motion styles the story reads
 */
export async function reduceMotionFor(element) {
    const on = swap(element.ownerDocument);
    const applied = on.flatMap((rule) => styleRules(rule.cssRules, [])).filter((rule) => writtenFor(element, rule.selectorText));
    await expect(applied.length, `a reduced-motion rule applies to ${element.tagName.toLowerCase()}.${[...element.classList].join('.')}`).toBeGreaterThan(0);
}

/** Puts back every condition `reduceMotionFor` rewrote in this document. */
export function restoreMotionRules(doc) {
    for (const [rule, text] of swapped.get(doc)?.changed ?? []) rule.media.mediaText = text;
    swapped.delete(doc);
}
