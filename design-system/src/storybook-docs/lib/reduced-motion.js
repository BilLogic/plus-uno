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
import { MATCHES, NEVER, appliedTo, conditionRules, setCondition, stubQuery, switchedOn } from './media-rules.js';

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
    return stubQuery(doc.defaultView, REDUCE_QUERY, true);
}

const REDUCE = /\(\s*prefers-reduced-motion(?:\s*:\s*reduce)?\s*\)/g;
const NO_PREFERENCE = /\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)/g;

const swapped = new WeakMap();

/** Rewrites the document's conditions once; returns the media rules switched on for reduce. */
function swap(doc) {
    if (swapped.has(doc)) return swapped.get(doc).on;
    const changed = [];
    const on = [];
    for (const rule of conditionRules(doc, /prefers-reduced-motion/)) {
        const text = rule.media.mediaText;
        const next = text.replace(REDUCE, MATCHES).replace(NO_PREFERENCE, NEVER);
        if (next === text) continue;
        changed.push([rule, text]);
        if (switchedOn(text, setCondition(rule, next))) on.push(rule);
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
    const applied = appliedTo(swap(element.ownerDocument), element);
    await expect(applied.length, `a reduced-motion rule applies to ${element.tagName.toLowerCase()}.${[...element.classList].join('.')}`).toBeGreaterThan(0);
}

/** Puts back every condition `reduceMotionFor` rewrote in this document. */
export function restoreMotionRules(doc) {
    for (const [rule, text] of swapped.get(doc)?.changed ?? []) rule.media.mediaText = text;
    swapped.delete(doc);
}
