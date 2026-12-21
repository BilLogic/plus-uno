import React from 'react';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import Separator from '.';

afterEach(() => vi.restoreAllMocks());

describe('Separator', () => {
    it('is announced as a horizontal separator by default', () => {
        render(<Separator />);
        expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'horizontal');
    });

    it('announces a vertical line as vertical', () => {
        render(<Separator orientation="vertical" />);
        expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'vertical');
    });

    it('is left out of the accessibility tree when decorative', () => {
        render(<Separator decorative data-testid="line" />);
        expect(screen.queryByRole('separator')).toBeNull();
        expect(screen.getByTestId('line')).not.toHaveAttribute('aria-orientation');
    });

    it('keeps its word as readable text, outside the separator role that would hide it', () => {
        render(<Separator>or</Separator>);
        expect(screen.getByText('or')).toBeInTheDocument();
        expect(screen.queryByRole('separator')).toBeNull();
    });

    it('drops a word on a vertical line and says so', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        render(<Separator orientation="vertical">or</Separator>);
        expect(screen.queryByText('or')).toBeNull();
        expect(screen.getByRole('separator')).toBeInTheDocument();
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('[Separator]'));
    });

    it('passes a ref, a class and attributes to the line', () => {
        const ref = React.createRef();
        render(<Separator ref={ref} className="mine" id="line" />);
        expect(ref.current).toBe(screen.getByRole('separator'));
        expect(ref.current).toHaveClass('plus-separator', 'mine');
        expect(ref.current).toHaveAttribute('id', 'line');
    });
});

describe('Separator — agent layer', () => {
    it('is not listed for an agent, because it has nothing to read or do', () => {
        const agent = createAgent();
        render(
            <>
                <Separator />
                <Separator orientation="vertical" />
                <Separator>or</Separator>
            </>,
        );
        expect(agent.snapshot().filter((entry) => entry.component === 'separator')).toEqual([]);
    });
});
