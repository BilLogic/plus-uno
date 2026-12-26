import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { WRAPS } from './feedbackFixtures.js';
import { ACCEPTED, SKIPPED, TO_CHECK, useFeedback } from './useFeedback.jsx';

const TUTOR = WRAPS.items[0].tutor;
const OWN = { kind: 'recognition', text: 'Named the goal first', why: '' };
const own = (result) => result.current.items.find((item) => item.text === OWN.text);
const closeFlag = (result) => act(async () => { result.current.flags[0].onDismiss(result.current.flags[0].id); });
const open = (onSend) => renderHook(() => useFeedback({ wraps: WRAPS, onSend })).result;

describe('useFeedback, an item the supervisor adds', () => {
    beforeEach(() => { globalThis.reportError = vi.fn(); });

    it('is sent once its Flag closes', async () => {
        const onSend = vi.fn();
        const result = open(onSend);
        act(() => result.current.add(TUTOR, OWN));
        expect(onSend).not.toHaveBeenCalled();
        await closeFlag(result);
        expect(onSend).toHaveBeenCalledExactlyOnceWith([expect.objectContaining({ tutor: TUTOR, text: OWN.text, status: ACCEPTED })]);
    });

    it('goes away with Undo, or with Remove before it is sent, and sends nothing', () => {
        const onSend = vi.fn();
        const result = open(onSend);
        act(() => result.current.add(TUTOR, OWN));
        act(() => result.current.flags[0].actions[0].onClick());
        expect(own(result)).toBeUndefined();
        act(() => result.current.add(TUTOR, OWN));
        act(() => result.current.remove(own(result).id));
        expect(own(result)).toBeUndefined();
        expect(result.current.flags).toHaveLength(0);
        expect(onSend).not.toHaveBeenCalled();
    });

    it('is taken back from whoever got it when it is removed later, and stays if that fails', async () => {
        const onSend = vi.fn();
        const result = open(onSend);
        act(() => result.current.add(TUTOR, OWN));
        await closeFlag(result);
        onSend.mockRejectedValueOnce(new Error('offline'));
        await act(async () => { result.current.remove(own(result).id); });
        expect(onSend).toHaveBeenLastCalledWith([expect.objectContaining({ text: OWN.text, status: SKIPPED })]);
        expect(own(result).status).toBe(ACCEPTED);
        expect(result.current.flags[0].title).toBe('The item wasn’t removed');
        await act(async () => { result.current.remove(own(result).id); });
        expect(own(result)).toBeUndefined();
    });

    it('keeps its words, back to check, when the send fails, and Try again sends it', async () => {
        const onSend = vi.fn().mockRejectedValueOnce(new Error('offline'));
        const result = open(onSend);
        act(() => result.current.add(TUTOR, OWN));
        await closeFlag(result);
        expect(own(result).status).toBe(TO_CHECK);
        expect(result.current.flags[0].title).toBe('Your choices weren’t saved');
        act(() => result.current.flags[0].actions[0].onClick());
        expect(own(result).status).toBe(ACCEPTED);
        await closeFlag(result);
        expect(onSend).toHaveBeenCalledTimes(2);
    });
});
