import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import useOpenState from './useOpenState';

/** A page that holds `open`, and answers a close with `answer`. */
const setup = (answer) => {
    const onClose = vi.fn();
    const hook = renderHook(({ open }) => useOpenState({ open, onClose, withDetails: true, onOpenChange: (...asked) => answer?.(hook, ...asked) }), { initialProps: { open: true } });
    const ask = (details) => act(() => hook.result.current.closeList(details));
    return { hook, onClose, ask };
};
const escape = () => ({ reason: 'escape-key', canceled: false, cancel() { this.canceled = true; } });

describe('useOpenState, controlled', () => {
    it('tells onClose why, when the page closes as it was asked to', () => {
        const { onClose, ask } = setup((hook, open) => hook.rerender({ open }));
        ask(escape());
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(onClose.mock.calls[0][0]?.reason).toBe('escape-key');
    });

    it.each([
        ['ignored', undefined],
        ['canceled', (_hook, _open, details) => details.cancel()],
    ])('gives no reason for a close the page makes by itself after one it %s', (_name, answer) => {
        const { hook, onClose, ask } = setup(answer);
        ask(escape());
        expect(onClose).not.toHaveBeenCalled();
        hook.rerender({ open: false });
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(onClose.mock.calls[0][0]).toBeUndefined();
    });

    it('gives no old reason to a later close', () => {
        const { hook, onClose, ask } = setup((it, open) => it.rerender({ open }));
        ask(escape());
        hook.rerender({ open: true });
        hook.rerender({ open: false });
        expect(onClose).toHaveBeenCalledTimes(2);
        expect(onClose.mock.calls[1][0]).toBeUndefined();
    });
});
