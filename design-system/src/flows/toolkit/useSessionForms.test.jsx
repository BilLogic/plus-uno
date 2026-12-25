import React from 'react';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import useSessionForms from './useSessionForms.js';
import useSubmit from './useSubmit.js';

const answers = { rating: 4 };

describe('a form send', () => {
    it('that lands after Log out brings nothing back', async () => {
        let land;
        const onSend = vi.fn(() => new Promise((resolve) => { land = resolve; }));
        const heard = vi.fn();
        const { result } = renderHook(() => useSessionForms({ onSend }));
        let pending;
        act(() => { pending = result.current.propsOf('write', 's1', heard).onSubmit(answers); });
        act(() => result.current.reset());
        await act(async () => {
            land();
            await pending;
        });
        expect(heard).not.toHaveBeenCalled();
        expect(result.current.propsOf('view', 's1').initialAnswers).not.toBe(answers);
    });

    it('that throws at once is listed as failed, and Try again sends it', async () => {
        const onSend = vi.fn().mockImplementationOnce(() => { throw new Error('offline'); });
        const heard = vi.fn();
        const { result } = renderHook(() => useSessionForms({ onSend }));
        await act(async () => {
            await result.current.propsOf('write', 's1', heard).onSubmit(answers).catch(() => {});
        });
        expect(result.current.failures.map((f) => f.title)).toEqual(['Your reflection didn’t submit']);
        await act(async () => result.current.failures[0].retry());
        expect(onSend).toHaveBeenCalledTimes(2);
        expect(heard).toHaveBeenCalledWith(answers);
    });

    it('that throws at once says so in a form with no host keeping it', async () => {
        const Form = () => {
            const { hasFailed, submit } = useSubmit({ onSubmit: () => { throw new Error('offline'); }, onSent: () => {} });
            return <button type="button" onClick={() => submit(answers)}>{hasFailed ? 'Try again' : 'Submit'}</button>;
        };
        render(<Form />);
        await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Submit' })); });
        expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
    });
});
