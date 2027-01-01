import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { EXAMPLE_ATTRIBUTE, guardBoundaryMountFocus, isDocsView, keepDocsAtTop } from './docs-open-at-top.js';

const docsWindow = (viewMode) => ({
    HTMLElement: window.HTMLElement,
    addEventListener: (...a) => window.addEventListener(...a),
    removeEventListener: (...a) => window.removeEventListener(...a),
    location: { search: `?viewMode=${viewMode}&id=x` },
});

describe('keepDocsAtTop', () => {
    let original;
    let seen;
    let release;

    beforeEach(() => {
        original = HTMLElement.prototype.focus;
        seen = [];
        HTMLElement.prototype.focus = function (o) { seen.push(o); };
    });
    afterEach(() => {
        release?.();
        HTMLElement.prototype.focus = original;
    });

    it('makes focus() preventScroll on a docs page, overriding preventScroll: false', () => {
        release = keepDocsAtTop(docsWindow('docs'));
        const el = document.createElement('button');
        el.focus();
        el.focus({ focusVisible: true });
        el.focus({ preventScroll: false });
        expect(seen).toEqual([
            { preventScroll: true },
            { focusVisible: true, preventScroll: true },
            { preventScroll: true },
        ]);
    });

    it('leaves a story alone', () => {
        release = keepDocsAtTop(docsWindow('story'));
        document.createElement('button').focus({ preventScroll: false });
        expect(seen).toEqual([{ preventScroll: false }]);
    });

    it('lets go after the reader acts, and holds again when the page changes', () => {
        let rearm;
        release = keepDocsAtTop(docsWindow('docs'), (fn) => { rearm = fn; });
        const el = document.createElement('button');
        window.dispatchEvent(new Event('keydown'));
        el.focus({ preventScroll: false });
        expect(seen.pop()).toEqual({ preventScroll: false });
        rearm();
        el.focus({ preventScroll: false });
        expect(seen.pop()).toEqual({ preventScroll: true });
    });

    it('lets focus() into a component example only while the reader is using it', () => {
        release = keepDocsAtTop(docsWindow('docs'));
        const examples = [0, 1].map(() => {
            const example = document.createElement('div');
            example.setAttribute(EXAMPLE_ATTRIBUTE, '');
            example.appendChild(document.createElement('button'));
            document.body.append(example);
            return example;
        });
        const [first, second] = examples.map((example) => example.firstChild);
        try {
            first.focus();
            expect(seen).toEqual([]);
            first.dispatchEvent(new Event('pointerdown', { bubbles: true }));
            first.focus();
            expect(seen).toEqual([undefined]);
            second.focus();
            expect(seen).toEqual([undefined]);
            // A press in what the example portaled, outside it, does not end its use.
            document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
            first.focus();
            expect(seen).toEqual([undefined, undefined]);
        } finally {
            examples.forEach((example) => example.remove());
        }
    });

    it('takes back focus an example got without focus(), as autofocus does', () => {
        HTMLElement.prototype.focus = original;
        release = keepDocsAtTop(docsWindow('docs'));
        const example = document.createElement('div');
        example.setAttribute(EXAMPLE_ATTRIBUTE, '');
        const inside = example.appendChild(document.createElement('input'));
        document.body.append(example);
        try {
            original.call(inside);
            expect(document.activeElement).toBe(document.body);
        } finally {
            example.remove();
        }
    });

    it('removes the guard on release', () => {
        const stub = HTMLElement.prototype.focus;
        release = keepDocsAtTop(docsWindow('docs'));
        expect(HTMLElement.prototype.focus).not.toBe(stub);
        release();
        expect(HTMLElement.prototype.focus).toBe(stub);
    });
});

describe('isDocsView', () => {
    it('reads viewMode from the URL', () => {
        expect(isDocsView({ location: { search: '?viewMode=docs&id=x' } })).toBe(true);
        expect(isDocsView({ location: { search: '?viewMode=story' } })).toBe(false);
    });
});

describe('guardBoundaryMountFocus', () => {
    it('suppresses initial mount focus inside the boundary and restores focus after release', () => {
        const boundary = document.createElement('div');
        const inside = document.createElement('button');
        const outside = document.createElement('button');
        boundary.appendChild(inside);
        document.body.append(boundary, outside);

        try {
            const release = guardBoundaryMountFocus(boundary);
            inside.focus({ preventScroll: false });
            expect(document.activeElement).not.toBe(inside);

            outside.focus({ preventScroll: false });
            expect(document.activeElement).toBe(outside);

            release();
            inside.focus({ preventScroll: false });
            expect(document.activeElement).toBe(inside);
        } finally {
            boundary.remove();
            outside.remove();
        }
    });

    it('keeps guarding a boundary when an input event targets outside it', () => {
        const boundary = document.createElement('div');
        const inside = document.createElement('button');
        const outside = document.createElement('button');
        boundary.appendChild(inside);
        document.body.append(boundary, outside);

        let release = () => {};
        try {
            release = guardBoundaryMountFocus(boundary);
            outside.dispatchEvent(new Event('keydown', { bubbles: true }));
            inside.focus({ preventScroll: false });
            expect(document.activeElement).not.toBe(inside);

            inside.dispatchEvent(new Event('keydown', { bubbles: true }));
            inside.focus({ preventScroll: false });
            expect(document.activeElement).toBe(inside);
        } finally {
            release();
            boundary.remove();
            outside.remove();
        }
    });
});

