import { render, screen, fireEvent } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { describe, it, expect, vi } from 'vitest';
import Icon from '../../images-and-icons/Icon';
import IconButton from './IconButton';

describe('IconButton', () => {
    it('uses the label as its accessible name and tooltip', () => {
        render(<IconButton icon="trash" label="Delete session" />);
        const button = screen.getByRole('button', { name: 'Delete session' });
        expect(button).toHaveAttribute('title', 'Delete session');
        expect(button).toHaveClass('plus-btn--icon-only');
    });

    it('draws a Font Awesome glyph', () => {
        const { container } = render(<IconButton icon="trash" label="Delete" />);
        expect(container.querySelector('i')).toHaveClass('fa-solid', 'fa-trash');
    });

    it('is square by default and round for shape circle', () => {
        const { rerender } = render(<IconButton icon="bars" label="Menu" />);
        expect(screen.getByRole('button')).not.toHaveClass('plus-btn--circle');
        rerender(<IconButton icon="bars" label="Menu" shape="circle" />);
        expect(screen.getByRole('button')).toHaveClass('plus-btn--circle');
    });

    it('takes spacing and appearance', () => {
        render(<IconButton icon="plus" label="Add" appearance="primary" spacing="compact" />);
        expect(screen.getByRole('button')).toHaveClass('plus-btn--primary', 'plus-btn--compact');
    });

    it('fires onClick', () => {
        const onClick = vi.fn();
        render(<IconButton icon="plus" label="Add" onClick={onClick} />);
        fireEvent.click(screen.getByRole('button', { name: 'Add' }));
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('wraps in a Tooltip when given tooltip content', () => {
        render(<IconButton icon="trash" label="Delete session" tooltip="Remove this session" />);
        const button = screen.getByRole('button', { name: 'Delete session' });
        expect(button).not.toHaveAttribute('title');
    });

    it('drops the tooltip and title while disabled', () => {
        const { rerender } = render(<IconButton icon="trash" label="Delete session" disabled />);
        expect(screen.getByRole('button', { name: 'Delete session' })).not.toHaveAttribute('title');
        rerender(<IconButton icon="trash" label="Delete session" tooltip="Remove this session" disabled />);
        const button = screen.getByRole('button', { name: 'Delete session' });
        expect(button).toBeDisabled();
        expect(button).not.toHaveAttribute('aria-describedby');
    });

    it('suppresses the tooltip and title with isTooltipDisabled', () => {
        render(<IconButton icon="trash" label="Delete session" isTooltipDisabled />);
        const button = screen.getByRole('button', { name: 'Delete session' });
        expect(button).not.toHaveAttribute('title');
    });

    it('adds the applied count to the accessible name and drops the square', () => {
        const { container } = render(<IconButton icon="filter" label="Filters" trailingMetric={2} isSelected />);
        const button = screen.getByRole('button', { name: 'Filters, 2 applied' });
        expect(button).toHaveAttribute('title', 'Filters');
        expect(button).toHaveAttribute('aria-pressed', 'true');
        expect(button).toHaveClass('plus-icon-btn--metric');
        expect(button).not.toHaveClass('plus-btn--icon-only');
        const metric = container.querySelector('.plus-icon-btn__metric');
        expect(metric).toHaveAttribute('aria-hidden', 'true');
        expect(metric).toHaveTextContent('2');
    });

    it('reports aria-pressed only when it is a toggle', () => {
        const { rerender } = render(<IconButton icon="trash" label="Delete" />);
        expect(screen.getByRole('button', { name: 'Delete' })).not.toHaveAttribute('aria-pressed');
        rerender(<IconButton icon="trash" label="Delete" isSelected={false} />);
        expect(screen.getByRole('button', { name: 'Delete' })).toHaveAttribute('aria-pressed', 'false');
    });

    it('draws no count and no count in the name for zero or absent', () => {
        const { rerender } = render(<IconButton icon="filter" label="Filters" trailingMetric={0} />);
        let button = screen.getByRole('button', { name: 'Filters' });
        expect(button).toHaveClass('plus-btn--icon-only');
        expect(button.querySelector('.plus-icon-btn__metric')).toBeNull();
        expect(button).not.toHaveAttribute('aria-pressed', 'true');
        rerender(<IconButton icon="filter" label="Filters" />);
        button = screen.getByRole('button', { name: 'Filters' });
        expect(button.querySelector('.plus-icon-btn__metric')).toBeNull();
    });

    it('stays the same element, with focus, when its count leaves zero', () => {
        const { rerender } = render(<IconButton icon="filter" label="Filters" trailingMetric={0} />);
        const button = screen.getByRole('button', { name: 'Filters' });
        button.focus();
        rerender(<IconButton icon="filter" label="Filters" trailingMetric={1} />);
        expect(screen.getByRole('button', { name: 'Filters, 1 applied' })).toBe(button);
        expect(button).toHaveFocus();
    });

    it('draws the selected fill by itself for a count above zero', () => {
        render(<IconButton icon="filter" label="Filters" trailingMetric={3} />);
        const button = screen.getByRole('button', { name: 'Filters, 3 applied' });
        expect(button).toHaveClass('plus-btn--selected');
    });

    it('reports aria-expanded only on a menu trigger, keeping the selected fill', () => {
        render(<IconButton icon="filter" label="Filters" trailingMetric={2} aria-expanded="false" aria-haspopup="dialog" />);
        const button = screen.getByRole('button', { name: 'Filters, 2 applied' });
        expect(button).toHaveAttribute('aria-expanded', 'false');
        expect(button).not.toHaveAttribute('aria-pressed');
        expect(button).toHaveClass('plus-btn--selected');
    });

    it('swaps the drawn count for a new one when the count changes', () => {
        const { container, rerender } = render(<IconButton icon="filter" label="Filters" trailingMetric={1} />);
        const before = container.querySelector('.plus-icon-btn__metric-value');
        rerender(<IconButton icon="filter" label="Filters" trailingMetric={2} />);
        const after = container.querySelector('.plus-icon-btn__metric-value');
        expect(after).not.toBe(before);
        expect(after).toHaveTextContent('2');
    });

    it('renders an explicit small chevron Icon node with plus-icon--size-12 and leaves string icons at default size', () => {
        const { container, rerender } = render(<IconButton icon={<Icon name="angle-down" size={12} />} label="More options" />);
        expect(container.querySelector('.plus-btn-visual i')).toHaveClass('plus-icon--size-12');
        rerender(<IconButton icon="plus" label="Add" />);
        expect(container.querySelector('.plus-btn-visual i')).not.toHaveClass('plus-icon--size-12');
    });

    it('reads and presses through the agent layer', async () => {
        const agent = createAgent();
        const onClick = vi.fn();
        render(<IconButton icon="plus" label="Add item" onClick={onClick} />);
        const entry = agent.snapshot().find((c) => c.label === 'Add item');
        expect(entry.actions).toContain('press');
        await agent.act({ steps: [{ ref: 'Add item', action: 'press' }] });
        expect(onClick).toHaveBeenCalledTimes(1);
    });
});
