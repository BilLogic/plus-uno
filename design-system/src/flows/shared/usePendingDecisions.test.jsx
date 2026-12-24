import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { usePendingDecisions } from './usePendingDecisions.js';

const DECISIONS = ['first', 'second', 'third'];

/** A page with three decisions waiting. */
const waitingOnThree = (options) => {
    const hook = renderHook((props) => usePendingDecisions(props), { initialProps: options });
    let ids;
    act(() => { ids = DECISIONS.map((decision) => hook.result.current.add(decision)); });
    return { ...hook, ids };
};

const leave = {
    'the page goes away': ({ unmount }) => unmount(),
    'the tab closes or reloads': () => act(() => { window.dispatchEvent(new Event('pagehide')); }),
};

describe('usePendingDecisions', () => {
    let report;
    beforeEach(() => { report = vi.spyOn(globalThis, 'reportError').mockImplementation(() => {}); });
    afterEach(() => report.mockRestore());

    describe.each(Object.entries(leave))('when %s', (_name, go) => {
        it('sends every waiting decision once, in the order they were made', () => {
            const onCommit = vi.fn();
            const hook = waitingOnThree({ onCommit });
            go(hook);
            hook.unmount();
            expect(onCommit.mock.calls.map(([decision]) => decision)).toEqual(DECISIONS);
        });

        it('sends the rest when one throws, and reports the one that failed', () => {
            const failure = new Error('offline');
            const onCommit = vi.fn((decision) => { if (decision === 'first') throw failure; });
            const hook = waitingOnThree({ onCommit });
            go(hook);
            hook.unmount();
            expect(onCommit.mock.calls.map(([decision]) => decision)).toEqual(DECISIONS);
            expect(report.mock.calls).toEqual([[failure]]);
        });

        it('reports a send whose promise is rejected', async () => {
            const failure = new Error('refused');
            const onCommit = vi.fn((decision) => (decision === 'second' ? Promise.reject(failure) : Promise.resolve()));
            go(waitingOnThree({ onCommit }));
            await vi.waitFor(() => expect(report.mock.calls).toEqual([[failure]]));
            expect(onCommit).toHaveBeenCalledTimes(3);
        });
    });

    it('sends the rest of what waited behind a Modal when one throws', () => {
        const failure = new Error('offline');
        const onCommit = vi.fn((decision) => { if (decision === 'first') throw failure; });
        const { ids, rerender, result } = waitingOnThree({ onCommit, isHeld: true });
        act(() => ids.forEach((id) => result.current.commit(id)));
        expect(onCommit).not.toHaveBeenCalled();
        rerender({ onCommit, isHeld: false });
        expect(onCommit.mock.calls.map(([decision]) => decision)).toEqual(DECISIONS);
        expect(report.mock.calls).toEqual([[failure]]);
    });

    it('drops what no longer needs deciding: it is never sent, undone or shown again', () => {
        const onCommit = vi.fn();
        const onUndo = vi.fn();
        const { ids, rerender, result, unmount } = waitingOnThree({ onCommit, onUndo, isHeld: true });
        act(() => result.current.commit(ids[0]));
        let dropped;
        act(() => { dropped = result.current.drop((decision) => decision !== 'second'); });
        expect(dropped).toEqual(['first', 'third']);
        expect(result.current.waiting.map(({ decision }) => decision)).toEqual(['second']);
        rerender({ onCommit, onUndo, isHeld: false });
        act(() => ids.forEach((id) => result.current.commit(id)));
        unmount();
        expect(onCommit.mock.calls).toEqual([['second']]);
        expect(onUndo).not.toHaveBeenCalled();
    });

    it('sends a decision that asked first at once, and only once, and shows it without a wait', () => {
        const failure = new Error('offline');
        const onCommit = vi.fn((decision) => { if (decision === 'first') throw failure; });
        const { result, unmount } = renderHook(() => usePendingDecisions({ onCommit }));
        act(() => DECISIONS.forEach((decision) => result.current.sendNow(decision)));
        expect(onCommit.mock.calls.map(([decision]) => decision)).toEqual(DECISIONS);
        expect(report.mock.calls).toEqual([[failure]]);
        expect(result.current.waiting.map(({ decision, isSent }) => [decision, isSent])).toEqual([['third', true], ['second', true], ['first', true]]);
        act(() => result.current.commit(result.current.waiting[0].id));
        expect(result.current.waiting).toHaveLength(2);
        unmount();
        expect(onCommit).toHaveBeenCalledTimes(3);
    });

    it('reports a failed send when a Flag’s time ends, and leaves the others waiting', () => {
        const failure = new Error('offline');
        const onCommit = vi.fn((decision) => { if (decision === 'first') throw failure; });
        const { ids, result } = waitingOnThree({ onCommit });
        act(() => result.current.commit(ids[0]));
        expect(report.mock.calls).toEqual([[failure]]);
        expect(result.current.waiting.map(({ decision }) => decision)).toEqual(['third', 'second']);
    });
});
