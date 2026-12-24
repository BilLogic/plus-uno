import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SAVE_FAILED, useInlineEdit } from './index';

const key = (hook, name, extra = {}) => {
    const event = { key: name, preventDefault: vi.fn(), currentTarget: { blur: vi.fn() }, ...extra };
    act(() => hook.result.current.handlers.onKeyDown(event));
    return event;
};

describe('useInlineEdit through the field module', () => {
    it('is a pass-through when not enabled', () => {
        const { result } = renderHook(() => useInlineEdit({ enabled: false }));
        expect(result.current).toEqual({ enabled: false });
    });

    it('opens the editor once the draft differs from the saved value', () => {
        const hook = renderHook(() => useInlineEdit({ enabled: true, defaultValue: 'Ada' }));
        expect(hook.result.current.editing).toBe(false);
        act(() => hook.result.current.setDraft('Ada L'));
        expect(hook.result.current.editing).toBe(true);
    });

    it('single-line: Enter leaves the field, and leaving it commits the draft', async () => {
        const onSave = vi.fn().mockResolvedValue();
        const hook = renderHook(() => useInlineEdit({ enabled: true, defaultValue: 'Ada', onSave }));
        act(() => hook.result.current.setDraft('Grace'));
        const event = key(hook, 'Enter');
        expect(event.currentTarget.blur).toHaveBeenCalled();
        await act(async () => hook.result.current.handlers.onBlur());
        expect(onSave).toHaveBeenCalledWith('Grace');
        expect(hook.result.current.editing).toBe(false);
    });

    it('Escape cancels: the draft returns to the saved value and nothing is saved', async () => {
        const onSave = vi.fn();
        const hook = renderHook(() => useInlineEdit({ enabled: true, defaultValue: 'Ada', onSave }));
        act(() => hook.result.current.setDraft('Grace'));
        const event = key(hook, 'Escape');
        expect(event.preventDefault).toHaveBeenCalled();
        expect(hook.result.current.draft).toBe('Ada');
        await act(async () => hook.result.current.handlers.onBlur());
        expect(onSave).not.toHaveBeenCalled();
    });

    it('multi-line: Enter alone adds a line, Cmd+Enter commits, blur keeps the field open', async () => {
        const onSave = vi.fn().mockResolvedValue();
        const hook = renderHook(() => useInlineEdit({ enabled: true, multiline: true, defaultValue: 'a', onSave }));
        act(() => hook.result.current.setDraft('b'));
        const plain = key(hook, 'Enter');
        expect(plain.preventDefault).not.toHaveBeenCalled();
        await act(async () => hook.result.current.handlers.onBlur());
        expect(onSave).not.toHaveBeenCalled();
        await act(async () => { key(hook, 'Enter', { metaKey: true }); });
        expect(onSave).toHaveBeenCalledWith('b');
    });

    it('a failed save keeps the draft, stays open and reports the error', async () => {
        const onSave = vi.fn().mockRejectedValue(new Error('Offline'));
        const hook = renderHook(() => useInlineEdit({ enabled: true, defaultValue: 'a', onSave }));
        act(() => hook.result.current.setDraft('b'));
        await act(async () => hook.result.current.handlers.onBlur());
        expect(hook.result.current.error).toBe('Offline');
        expect(hook.result.current.draft).toBe('b');
        expect(hook.result.current.editing).toBe(true);
    });

    it('falls back to the stated message when a failure carries none', async () => {
        const hook = renderHook(() => useInlineEdit({ enabled: true, defaultValue: 'a', onSave: () => Promise.reject() }));
        act(() => hook.result.current.setDraft('b'));
        await act(async () => hook.result.current.handlers.onBlur());
        expect(hook.result.current.error).toBe(SAVE_FAILED);
    });
});

describe('useInlineEdit during and after a save', () => {
    const start = (props) => {
        const saves = [];
        const onSave = vi.fn(() => new Promise((resolve) => { saves.push(resolve); }));
        const hook = renderHook((next) => useInlineEdit({ enabled: true, multiline: true, onSave, ...props, ...next }));
        return { hook, onSave, finish: () => act(async () => saves.shift()()), type: (text) => act(() => hook.result.current.setDraft(text)), save: () => act(async () => { hook.result.current.save(); }) };
    };

    it('sends one save for one edit, and keeps what was typed meanwhile', async () => {
        const { hook, onSave, finish, type, save } = start({ defaultValue: 'a' });
        type('ab');
        await save();
        await save();
        type('abc');
        act(() => hook.result.current.cancel());
        await finish();
        expect(onSave.mock.calls).toEqual([['ab']]);
        expect(hook.result.current).toMatchObject({ draft: 'abc', editing: true, saving: false });
    });

    it('keeps text typed back to the old value during a save', async () => {
        const { hook, finish, type, save } = start({ defaultValue: 'a' });
        type('ab');
        await save();
        type('a');
        await finish();
        expect(hook.result.current).toMatchObject({ draft: 'a', editing: true });
    });

    it('follows a page that stores the text its own way, and does not send it again', async () => {
        const { hook, onSave, finish, type, save } = start({ value: 'a' });
        type('ab ');
        await save();
        hook.rerender({ value: 'ab' });
        await finish();
        await save();
        expect(hook.result.current).toMatchObject({ draft: 'ab', editing: false });
        expect(onSave).toHaveBeenCalledTimes(1);
    });

    it('does not send the same text again while the page still has the old value', async () => {
        const { hook, onSave, finish, type, save } = start({ value: 'a' });
        type('ab');
        await save();
        await finish();
        await save();
        expect(onSave).toHaveBeenCalledTimes(1);
        expect(hook.result.current.draft).toBe('ab');
    });

    it('a new value from the page never replaces unsaved text', () => {
        const { hook, type } = start({ value: 'a' });
        type('ab');
        hook.rerender({ value: 'z' });
        expect(hook.result.current.draft).toBe('ab');
        act(() => hook.result.current.cancel());
        expect(hook.result.current.draft).toBe('z');
    });

    it('draws nothing of its own in a field that is not subtle', () => {
        let draws = 0;
        const hook = renderHook(({ value }) => { draws += 1; return useInlineEdit({ enabled: false, value }); }, { initialProps: { value: 'a' } });
        hook.rerender({ value: 'ab' });
        expect(draws).toBe(2);
    });

    it('shows the newest value, not an old draft, once it is enabled', () => {
        const hook = renderHook((props) => useInlineEdit(props), { initialProps: { enabled: false, value: 'a' } });
        hook.rerender({ enabled: false, value: 'ab' });
        hook.rerender({ enabled: true, value: 'ab' });
        expect(hook.result.current).toMatchObject({ draft: 'ab', editing: false });
    });

    it('never replaces a confirmed value for one record with another record’s during a slow save with no key', async () => {
        const savesA = [];
        const onSaveA = vi.fn(() => new Promise((resolve) => { savesA.push(resolve); }));
        const savesB = [];
        const onSaveB = vi.fn(() => new Promise((resolve) => { savesB.push(resolve); }));

        const hook = renderHook((props) => useInlineEdit({ enabled: true, multiline: true, ...props }), {
            initialProps: { value: 'A', onSave: onSaveA },
        });

        act(() => hook.result.current.setDraft('A1'));
        await act(async () => { hook.result.current.save(); });
        expect(onSaveA).toHaveBeenCalledWith('A1');

        act(() => hook.result.current.setDraft('A2'));
        await act(async () => { hook.result.current.save(); });
        act(() => hook.result.current.setDraft('A3'));
        await act(async () => { hook.result.current.save(); });

        hook.rerender({ value: 'B', onSave: onSaveB });

        act(() => hook.result.current.setDraft('B1'));
        await act(async () => { hook.result.current.save(); });
        act(() => hook.result.current.setDraft('B2'));
        await act(async () => { hook.result.current.save(); });

        await act(async () => savesA.shift()());
        await act(async () => savesA.shift()());
        await act(async () => savesA.shift()());
        await act(async () => savesB.shift()());
        await act(async () => savesB.shift()());

        expect(onSaveA.mock.calls).toEqual([['A1'], ['A2'], ['A3']]);
        expect(onSaveB.mock.calls).toEqual([['B1'], ['B2']]);
    });

    it('keeps equal waiting values and distinct id slots separate with one stable onSave handler', async () => {
        const saves = [];
        const onSave = vi.fn(() => new Promise((resolve) => { saves.push(resolve); }));

        const hook = renderHook((props) => useInlineEdit({ enabled: true, multiline: true, onSave, ...props }), {
            initialProps: { id: 'record-1', value: 'Open' },
        });

        act(() => hook.result.current.setDraft('Draft'));
        await act(async () => { hook.result.current.save(); });

        act(() => hook.result.current.setDraft('Absent'));
        await act(async () => { hook.result.current.save(); });

        hook.rerender({ id: 'record-2', value: 'Published' });

        act(() => hook.result.current.setDraft('Absent'));
        await act(async () => { hook.result.current.save(); });

        await act(async () => saves.shift()());
        await act(async () => saves.shift()());
        await act(async () => saves.shift()());

        expect(onSave.mock.calls).toEqual([['Draft'], ['Absent'], ['Absent']]);
    });

    it('calls onSave at confirm time across record switches under one id and one stable handler', async () => {
        const saves = [];
        const calls = [];
        let record = 'A';
        const onSave = vi.fn((next) => new Promise((resolve, reject) => {
            calls.push([record, next]);
            saves.push({ resolve, reject });
        }));

        const hook = renderHook((props) => useInlineEdit({ enabled: true, multiline: true, id: 'status', onSave, ...props }), {
            initialProps: { value: 'Open' },
        });

        act(() => hook.result.current.setDraft('Draft'));
        await act(async () => { hook.result.current.save(); });
        expect(calls).toEqual([['A', 'Draft']]);

        // Confirm "Absent" on A while "Draft" is in flight — must hit A immediately, not wait until B.
        act(() => hook.result.current.setDraft('Absent'));
        await act(async () => { hook.result.current.save(); });
        expect(calls).toEqual([['A', 'Draft'], ['A', 'Absent']]);

        // Switch to B under the same id and same stable handler, then confirm "Closed".
        record = 'B';
        hook.rerender({ value: 'Published' });
        expect(hook.result.current.draft).toBe('Published');

        act(() => hook.result.current.setDraft('Closed'));
        await act(async () => { hook.result.current.save(); });
        expect(calls).toEqual([['A', 'Draft'], ['A', 'Absent'], ['B', 'Closed']]);

        // Stale failures from A must not override B's newest save status.
        await act(async () => saves.shift().reject(new Error('Stale A1')));
        await act(async () => saves.shift().reject(new Error('Stale A2')));
        expect(hook.result.current.saving).toBe(true);
        expect(hook.result.current.error).toBeNull();

        await act(async () => saves.shift().resolve());
        expect(hook.result.current.saving).toBe(false);
        expect(hook.result.current.error).toBeNull();
    });

    it('sends B confirming the same text A has in flight under one id and stable handler', async () => {
        const saves = [];
        const calls = [];
        let record = 'A';
        const onSave = vi.fn((next) => new Promise((resolve, reject) => {
            calls.push([record, next]);
            saves.push({ resolve, reject });
        }));

        const hook = renderHook((props) => useInlineEdit({ enabled: true, multiline: true, id: 'status', onSave, ...props }), {
            initialProps: { value: 'Open' },
        });

        act(() => hook.result.current.setDraft('Absent'));
        await act(async () => { hook.result.current.save(); });
        expect(calls).toEqual([['A', 'Absent']]);

        record = 'B';
        hook.rerender({ value: 'Published' });

        act(() => hook.result.current.setDraft('Absent'));
        await act(async () => { hook.result.current.save(); });
        expect(calls).toEqual([['A', 'Absent'], ['B', 'Absent']]);

        await act(async () => saves.shift().reject(new Error('A failed')));
        expect(hook.result.current.saving).toBe(true);
        expect(hook.result.current.error).toBeNull();

        await act(async () => saves.shift().resolve());
        expect(hook.result.current.saving).toBe(false);
        expect(hook.result.current.error).toBeNull();
    });

    it('calls a stable handler at confirm time even when id changes between records', async () => {
        const saves = [];
        const calls = [];
        let record = 'A';
        const onSave = vi.fn((next) => new Promise((resolve) => {
            calls.push([record, next]);
            saves.push(resolve);
        }));

        const hook = renderHook((props) => useInlineEdit({ enabled: true, multiline: true, onSave, ...props }), {
            initialProps: { id: 'record-1', value: 'Open' },
        });

        act(() => hook.result.current.setDraft('Draft'));
        await act(async () => { hook.result.current.save(); });

        act(() => hook.result.current.setDraft('Absent'));
        await act(async () => { hook.result.current.save(); });

        record = 'B';
        hook.rerender({ id: 'record-2', value: 'Published' });

        await act(async () => saves.shift()());
        await act(async () => saves.shift()());

        expect(calls).toEqual([['A', 'Draft'], ['A', 'Absent']]);
    });
});

describe('useInlineEdit while an input method is composing', () => {
    it.each([['composing', { isComposing: true }], ['the last key in Safari', { keyCode: 229 }]])('leaves Enter and Escape to the word: %s', async (_, nativeEvent) => {
        const onSave = vi.fn();
        const hook = renderHook(() => useInlineEdit({ enabled: true, defaultValue: 'Ada', onSave }));
        act(() => hook.result.current.setDraft('日本'));
        const enter = key(hook, 'Enter', { nativeEvent });
        expect(enter.preventDefault).not.toHaveBeenCalled();
        expect(enter.currentTarget.blur).not.toHaveBeenCalled();
        key(hook, 'Escape', { nativeEvent });
        expect(hook.result.current.draft).toBe('日本');
        expect(onSave).not.toHaveBeenCalled();
    });
});
