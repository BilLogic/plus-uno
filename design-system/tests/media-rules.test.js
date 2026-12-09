import { afterEach, describe, expect, it } from 'vitest';
import { writtenFor } from '../src/storybook-docs/lib/media-rules.js';

const mount = (html) => {
    document.body.innerHTML = html;
    return document.body.firstElementChild;
};

afterEach(() => {
    document.body.innerHTML = '';
});

describe('writtenFor', () => {
    it('keeps :is(a, b)[c] as one branch', () => {
        const el = mount('<span class="b" data-c=""></span>');
        expect(writtenFor(':is(.a, .b)[data-c]', el)).toBe(true);
    });

    it('does not let the comma inside :is() split a branch', () => {
        const el = mount('<span class="b"></span>');
        expect(writtenFor(':is(.a, .b)[data-c]', el)).toBe(false);
    });

    it('does not pass an element matched only by * beside an attribute branch', () => {
        const el = mount('<span></span>');
        expect(writtenFor('*, [data-x]', el)).toBe(false);
    });

    it('passes when the attribute branch matches', () => {
        const el = mount('<span data-x=""></span>');
        expect(writtenFor('*, [data-x]', el)).toBe(true);
    });

    it('splits a plain list on its commas', () => {
        const el = mount('<span class="b"></span>');
        expect(writtenFor('.a, .b', el)).toBe(true);
    });

    it('does not count a comma inside an attribute value', () => {
        const el = mount('<span data-x="a,b"></span>');
        expect(writtenFor('[data-x="a,b"]', el)).toBe(true);
    });

    it('leaves out a selector matches cannot take', () => {
        const el = mount('<span class="a"></span>');
        expect(writtenFor('.a::before', el)).toBe(false);
    });
});
