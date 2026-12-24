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

    it('queues saves one at a time, in order, keeping the handler captured when confirmed', async () => {
        const savesA = [];
        const onSaveA = vi.fn(() => new Promise((resolve) => { savesA.push(resolve); }));
        const savesB = [];
        const onSaveB = vi.fn(() => new Promise((resolve) => { savesB.push(resolve); }));

        const hook = renderHook((props) => useInlineEdit({ enabled: true, multiline: true, ...props }), {
            initialProps: { value: 'A', onSave: onSaveA },
        });

        act(() => hook.result.current.setDraft('A1'));
        await act(async () => { hook.result.current.save(); });
        expect(onSaveA.mock.calls).toEqual([['A1']]);

        act(() => hook.result.current.setDraft('A2'));
        await act(async () => { hook.result.current.save(); });
        expect(onSaveA).toHaveBeenCalledTimes(1);

        hook.rerender({ value: 'A', onSave: onSaveB });
        act(() => hook.result.current.setDraft('A3'));
        await act(async () => { hook.result.current.save(); });
        expect(onSaveB).not.toHaveBeenCalled();

        await act(async () => savesA.shift()());
        expect(onSaveA.mock.calls).toEqual([['A1'], ['A2']]);
        expect(onSaveB).not.toHaveBeenCalled();

        await act(async () => savesA.shift()());
        expect(onSaveB.mock.calls).toEqual([['A3']]);

        await act(async () => savesB.shift()());
        expect(hook.result.current.saving).toBe(false);
    });

    it('never sends the same confirmed text twice across save "ab", type "abc", backspace, save', async () => {
        const saves = [];
        const onSave = vi.fn(() => new Promise((resolve) => { saves.push(resolve); }));
        const hook = renderHook((props) => useInlineEdit({ enabled: true, multiline: true, onSave, ...props }), {
            initialProps: { value: 'a' },
        });

        // While "ab" is in flight
        act(() => hook.result.current.setDraft('ab'));
        await act(async () => { hook.result.current.save(); });
        act(() => hook.result.current.setDraft('abc'));
        act(() => hook.result.current.setDraft('ab'));
        await act(async () => { hook.result.current.save(); });
        expect(onSave.mock.calls).toEqual([['ab']]);

        // After "ab" finishes (even before host updates value prop)
        await act(async () => saves.shift()());
        act(() => hook.result.current.setDraft('abc'));
        act(() => hook.result.current.setDraft('ab'));
        await act(async () => { hook.result.current.save(); });
        expect(onSave.mock.calls).toEqual([['ab']]);

        // Confirming a different text in between allows saving "ab" again later
        act(() => hook.result.current.setDraft('abc'));
        await act(async () => { hook.result.current.save(); });
        await act(async () => saves.shift()());
        act(() => hook.result.current.setDraft('ab'));
        await act(async () => { hook.result.current.save(); });
        await act(async () => saves.shift()());
        expect(onSave.mock.calls).toEqual([['ab'], ['abc'], ['ab']]);
    });

    it('reports a failed save even when a newer one is waiting', async () => {
        const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        try {
            const saves = [];
            const onSave = vi.fn(() => new Promise((resolve, reject) => { saves.push({ resolve, reject }); }));
            const hook = renderHook(() => useInlineEdit({ enabled: true, multiline: true, defaultValue: 'a', onSave }));

            act(() => hook.result.current.setDraft('ab'));
            await act(async () => { hook.result.current.save(); });
            act(() => hook.result.current.setDraft('abc'));
            await act(async () => { hook.result.current.save(); });

            await act(async () => saves.shift().reject(new Error('Offline')));
            expect(hook.result.current.error).toBe('Offline');
            expect(hook.result.current.saving).toBe(true);
            expect(errorSpy).toHaveBeenCalledWith('Offline');
            expect(onSave.mock.calls).toEqual([['ab'], ['abc']]);

            await act(async () => saves.shift().resolve());
            expect(hook.result.current.error).toBeNull();
            expect(hook.result.current.saving).toBe(false);
        } finally {
            errorSpy.mockRestore();
        }
    });

    it('remounts on record switch with React key, while waiting saves on the unmounted field still go out', async () => {
        const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        try {
            const savesA = [];
            const savesB = [];
            const onSaveA = vi.fn(() => new Promise((resolve, reject) => { savesA.push({ resolve, reject }); }));
            const onSaveB = vi.fn(() => new Promise((resolve, reject) => { savesB.push({ resolve, reject }); }));

            const hook = renderHook(
                ({ record, value, onSave }) => useInlineEdit({ enabled: true, multiline: true, value, onSave }),
                { initialProps: { record: 'A', value: 'Open', onSave: onSaveA } },
            );

            act(() => hook.result.current.setDraft('Draft'));
            await act(async () => { hook.result.current.save(); });
            act(() => hook.result.current.setDraft('Absent'));
            await act(async () => { hook.result.current.save(); });
            expect(onSaveA.mock.calls).toEqual([['Draft']]);

            // Unmount A (switching to B via React key means a new hook instance for B)
            hook.unmount();

            const hookB = renderHook(
                ({ value, onSave }) => useInlineEdit({ enabled: true, multiline: true, value, onSave }),
                { initialProps: { value: 'Published', onSave: onSaveB } },
            );
            act(() => hookB.result.current.setDraft('Absent'));
            await act(async () => { hookB.result.current.save(); });
            expect(onSaveB.mock.calls).toEqual([['Absent']]);

            // A's first save fails after unmount; error is reported and A's waiting save still goes out
            await act(async () => savesA.shift().reject(new Error('A1 failed')));
            expect(errorSpy).toHaveBeenCalledWith('A1 failed');
            expect(onSaveA.mock.calls).toEqual([['Draft'], ['Absent']]);
            expect(hookB.result.current.error).toBeNull();
            expect(hookB.result.current.saving).toBe(true);

            await act(async () => savesA.shift().resolve());
            await act(async () => savesB.shift().resolve());
            expect(hookB.result.current.saving).toBe(false);
        } finally {
            errorSpy.mockRestore();
        }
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
