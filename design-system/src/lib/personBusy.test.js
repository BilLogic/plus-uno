// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { isPersonBusy, oncePersonIsFree } from './personBusy';

const focus = (html) => {
    document.body.innerHTML = html;
    document.body.firstElementChild.focus();
    expect(document.body.firstElementChild).toHaveFocus();
};

afterEach(() => {
    document.body.innerHTML = '';
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('whether a person is busy', () => {
    it.each([
        ['<input>', true],
        ['<input type="search">', true],
        ['<textarea></textarea>', true],
        ['<div contenteditable="true" tabindex="0"></div>', true],
        ['<input type="checkbox">', false],
        ['<button>Save</button>', false],
        ['<a href="#x">Link</a>', false],
    ])('focus in %s: %s', (html, expected) => {
        focus(html);
        expect(isPersonBusy()).toBe(expected);
    });

    it('a tab they are not looking at', () => {
        vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
        expect(isPersonBusy()).toBe(true);
    });

    it('is called back once they stay free, not between two fields', () => {
        vi.useFakeTimers();
        focus('<input>');
        const run = vi.fn();
        oncePersonIsFree(run);
        vi.advanceTimersByTime(1000);
        document.activeElement.blur();
        vi.advanceTimersByTime(200);
        document.body.firstElementChild.focus();
        vi.advanceTimersByTime(1000);
        expect(run).not.toHaveBeenCalled();
        document.activeElement.blur();
        vi.advanceTimersByTime(400);
        expect(run).toHaveBeenCalledTimes(1);
        vi.advanceTimersByTime(1000);
        expect(run).toHaveBeenCalledTimes(1);
    });
});
