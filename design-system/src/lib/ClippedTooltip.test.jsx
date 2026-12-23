import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useInPlaceToggletip } from './ClippedTooltip';

const Probe = ({ clipped, children }) => {
    const { toggleable, onFocus, onBlur } = useInPlaceToggletip(clipped);
    return (
        <span data-testid="outer" data-toggleable={String(toggleable)} tabIndex={-1} onFocus={onFocus} onBlur={onBlur}>
            {children}
        </span>
    );
};

describe('useInPlaceToggletip', () => {
    it('is a toggletip while clipped, and not while the text fits', () => {
        const { rerender } = render(<Probe clipped />);
        expect(screen.getByTestId('outer')).toHaveAttribute('data-toggleable', 'in-place');
        rerender(<Probe clipped={false} />);
        expect(screen.getByTestId('outer')).toHaveAttribute('data-toggleable', 'false');
    });

    it('stays one while focused after the text fits, until focus leaves', () => {
        const { rerender } = render(<Probe clipped />);
        act(() => screen.getByTestId('outer').focus());
        rerender(<Probe clipped={false} />);
        expect(screen.getByTestId('outer')).toHaveAttribute('data-toggleable', 'in-place');
        act(() => screen.getByTestId('outer').blur());
        expect(screen.getByTestId('outer')).toHaveAttribute('data-toggleable', 'false');
    });

    it('counts only its own focus, not focus inside it', () => {
        render(<Probe clipped={false}><button type="button">Inner</button></Probe>);
        act(() => screen.getByRole('button', { name: 'Inner' }).focus());
        expect(screen.getByTestId('outer')).toHaveAttribute('data-toggleable', 'false');
    });
});
