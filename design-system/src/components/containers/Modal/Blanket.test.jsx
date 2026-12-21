import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Blanket from './Blanket';

describe('Blanket', () => {
    it('starts its exit when show drops in the portaled mode, without going inert', () => {
        const { container, rerender } = render(<Blanket show><p>Inside</p></Blanket>);
        const blanket = container.querySelector('.plus-modal-blanket');
        expect(blanket).not.toHaveAttribute('data-ending-style');

        rerender(<Blanket show={false}><p>Inside</p></Blanket>);
        expect(container.querySelector('.plus-modal-blanket')).toHaveAttribute('data-ending-style');
        // The portaled Blanket holds the focused Dialog: inert would drop focus before ui-sdk returns it.
        expect(container.querySelector('.plus-modal-blanket')).not.toHaveAttribute('inert');
    });

    it('goes inert as well as ending when inline', () => {
        const { container, rerender } = render(<Blanket inline show><p>Inside</p></Blanket>);
        rerender(<Blanket inline show={false}><p>Inside</p></Blanket>);
        const blanket = container.querySelector('.plus-modal-blanket');
        expect(blanket).toHaveAttribute('data-ending-style');
        expect(blanket).toHaveAttribute('inert');
    });

    it('merges a passed ref with its own and passes every other prop to its div', () => {
        const ref = vi.fn();
        const onBeforeToggleCapture = vi.fn();
        const { container } = render(
            <Blanket ref={ref} show popover="manual" data-open="" hidden={false} {...{ 'data-ending-style': 'x', 'data-reduced': 'no' }} onBeforeToggleCapture={onBeforeToggleCapture}><p>Inside</p></Blanket>,
        );
        const blanket = container.querySelector('.plus-modal-blanket');
        expect(ref).toHaveBeenCalledWith(blanket);
        expect(blanket).toHaveAttribute('popover', 'manual');
        expect(blanket).toHaveAttribute('data-open');
        // Its own attributes win: it is showing, and motion is not reduced.
        expect(blanket).not.toHaveAttribute('data-ending-style');
        expect(blanket).not.toHaveAttribute('data-reduced', 'no');
    });
});
