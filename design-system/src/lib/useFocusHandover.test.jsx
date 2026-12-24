import React, { useRef, useState } from 'react';
import { describe, expect, it } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { useFocusHandover } from './useFocusHandover';

const Swap = ({ swapped = false, getTarget }) => {
    const ref = useRef(null);
    useFocusHandover(ref, getTarget ?? ((lost, container) => container.querySelector('[data-replacement]')));
    return (
        <div ref={ref} data-testid="container">
            {swapped ? (
                <button type="button" data-replacement>
                    Replacement
                </button>
            ) : (
                <button type="button" data-initial>
                    Initial
                </button>
            )}
        </div>
    );
};

describe('useFocusHandover', () => {
    it('moves focus to what took its place when the focused element goes away', async () => {
        const { rerender } = render(<Swap swapped={false} />);
        const initial = screen.getByRole('button', { name: 'Initial' });
        initial.focus();
        expect(initial).toHaveFocus();

        await act(async () => {
            rerender(<Swap swapped={true} />);
        });

        const replacement = screen.getByRole('button', { name: 'Replacement' });
        expect(replacement).toHaveFocus();
    });

    it('does not move focus if the user moved focus outside the container before removal', async () => {
        const { rerender } = render(
            <div>
                <Swap swapped={false} />
                <button type="button">Outside</button>
            </div>,
        );
        const outside = screen.getByRole('button', { name: 'Outside' });
        const initial = screen.getByRole('button', { name: 'Initial' });
        initial.focus();
        outside.focus();
        expect(outside).toHaveFocus();

        await act(async () => {
            rerender(
                <div>
                    <Swap swapped={true} />
                    <button type="button">Outside</button>
                </div>,
            );
        });

        expect(outside).toHaveFocus();
    });

    it('does not move focus if the focused element was blurred before removal', async () => {
        const { rerender } = render(<Swap swapped={false} />);
        const initial = screen.getByRole('button', { name: 'Initial' });
        initial.focus();
        expect(initial).toHaveFocus();

        initial.blur();
        expect(document.activeElement).toBe(document.body);

        await act(async () => {
            rerender(<Swap swapped={true} />);
        });

        const replacement = screen.getByRole('button', { name: 'Replacement' });
        expect(replacement).not.toHaveFocus();
        expect(document.activeElement).toBe(document.body);
    });
});
