// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { draftInHand, hasDraft, isPersonBusy, letAgentRun, oncePersonIsFree, watchTyping } from './personBusy';

const focus = (html) => {
    document.body.innerHTML = html;
    document.body.firstElementChild.focus();
    expect(document.body.firstElementChild).toHaveFocus();
};

const key = (type = 'keydown') => document.activeElement.dispatchEvent(new Event(type, { bubbles: true }));

let stop;
beforeEach(() => {
    vi.useFakeTimers();
    stop = watchTyping();
    vi.advanceTimersByTime(5000);
});

afterEach(() => {
    stop();
    document.body.innerHTML = '';
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('whether a person is busy', () => {
    it.each([
        ['<input value="Ben is">', true],
        ['<input type="search" value="Ben">', true],
        ['<textarea>Ben is</textarea>', true],
        ['<div contenteditable="true" tabindex="0">Ben is</div>', true],
        ['<input>', false],
        ['<textarea> </textarea>', false],
        ['<div contenteditable="true" tabindex="0"><br></div>', false],
        ['<input type="checkbox">', false],
        ['<button>Save</button>', false],
        ['<a href="#x">Link</a>', false],
    ])('a key just pressed in %s: %s', (html, expected) => {
        focus(html);
        key();
        expect(isPersonBusy()).toBe(expected);
    });

    it.each(['keydown', 'input'])('text counts until 2 seconds after the last %s', (type) => {
        focus('<textarea>Ben is</textarea>');
        for (let i = 0; i < 5; i += 1) {
            key(type);
            vi.advanceTimersByTime(1500);
            expect(isPersonBusy()).toBe(true);
        }
        vi.advanceTimersByTime(600);
        expect(isPersonBusy()).toBe(false);
    });

    it('text typed before anyone was watching gets the 2 seconds too', () => {
        stop();
        focus('<textarea>Ben is</textarea>');
        stop = watchTyping();
        expect(isPersonBusy()).toBe(true);
        vi.advanceTimersByTime(2100);
        expect(isPersonBusy()).toBe(false);
    });

    it('a word still being composed counts however long it takes', () => {
        focus('<textarea></textarea>');
        key('compositionstart');
        vi.advanceTimersByTime(60000);
        expect(isPersonBusy()).toBe(true);
        key('compositionend');
        expect(isPersonBusy()).toBe(false);
    });

    it('a field that would be covered counts while it holds text, and one that would be removed always', () => {
        focus('<textarea>Ben is</textarea>');
        expect(isPersonBusy({ covers: () => true })).toBe(true);
        focus('<textarea></textarea>');
        expect(isPersonBusy({ covers: () => true })).toBe(false);
        expect(isPersonBusy({ removes: () => true })).toBe(true);
    });

    it('a tab they are not looking at', () => {
        vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
        expect(isPersonBusy()).toBe(true);
    });

    it('is called back once they stay free, not between two fields', () => {
        focus('<input value="Ben">');
        key();
        const run = vi.fn();
        oncePersonIsFree(run);
        vi.advanceTimersByTime(1000);
        document.activeElement.blur();
        vi.advanceTimersByTime(200);
        document.body.firstElementChild.focus();
        key();
        vi.advanceTimersByTime(1000);
        expect(run).not.toHaveBeenCalled();
        document.activeElement.blur();
        vi.advanceTimersByTime(400);
        expect(run).toHaveBeenCalledTimes(1);
        vi.advanceTimersByTime(1000);
        expect(run).toHaveBeenCalledTimes(1);
    });
});

describe('a draft in hand', () => {
    const write = (text) => {
        document.activeElement.value = text;
        key('input');
        vi.advanceTimersByTime(0);
    };

    it('text code put where theirs was is not theirs', () => {
        focus('<textarea></textarea>');
        const field = document.activeElement;
        write('Ben');
        field.blur();
        field.value = '';
        field.value = 'Loaded';
        field.focus();
        vi.advanceTimersByTime(2300);
        expect(draftInHand()).toBeNull();
        write('Loaded, Ben');
        expect(draftInHand()).toBe(field);
    });

    it('words rewritten as they are typed, or trimmed later, are still theirs', () => {
        focus('<textarea></textarea>');
        const field = document.activeElement;
        field.addEventListener('input', () => { field.value = field.value.toUpperCase(); });
        write('ben ');
        expect(draftInHand()).toBe(field);
        field.value = 'BEN';
        expect(draftInHand()).toBe(field);
    });

    it.each(['paste', 'cut', 'drop', 'undo'])('words changed by a %s that sends no input event are still theirs', (how) => {
        focus('<div contenteditable="true" tabindex="0"></div>');
        const field = document.activeElement;
        field.textContent = 'Ben is here';
        key('input');
        vi.advanceTimersByTime(0);
        if (how === 'undo') field.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true }));
        else key(how);
        field.textContent = 'Ben here';
        vi.advanceTimersByTime(0);
        expect(draftInHand()).toBe(field);
    });

    it.each([[true, 'an agent’s step'], [false, 'code']])('focus moved: %s for %s', (isAgent) => {
        focus('<input>');
        const field = document.activeElement;
        write('Ben');
        vi.advanceTimersByTime(5000);
        const button = document.body.appendChild(document.createElement('button'));
        if (isAgent) letAgentRun();
        button.focus();
        vi.advanceTimersByTime(0);
        expect(draftInHand()).toBe(isAgent ? field : null);
    });
});

describe('text nobody has sent yet', () => {
    it.each([
        ['<textarea>Ben is</textarea>', true],
        ['<input value="Ben is">', true],
        ['<div contenteditable="true">Ben is</div>', true],
        ['<textarea></textarea>', false],
        ['<input type="hidden" value="x">', false],
        ['<input readonly value="Ben is">', false],
        ['<textarea readonly>Ben is</textarea>', false],
        ['<input role="combobox" value="Fall 2026">', false],
        ['<textarea aria-hidden="true">x</textarea>', false],
        ['<div hidden><input value="x"></div>', false],
    ])('%s: %s', (html, expected) => {
        document.body.innerHTML = `<div>${html}</div>`;
        expect(hasDraft(document.body)).toBe(expected);
    });
});
