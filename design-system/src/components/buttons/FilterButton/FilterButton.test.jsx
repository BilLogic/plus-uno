import { render, screen, fireEvent } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { describe, it, expect, vi } from 'vitest';
import FilterButton from './FilterButton';

describe('FilterButton', () => {
    it('shows the name and an angle by default', () => {
        const { container } = render(<FilterButton text="Status" />);
        expect(screen.getByRole('button', { name: 'Status' })).toBeInTheDocument();
        expect(container.querySelector('.fa-angle-down')).not.toBeNull();
    });

    it('drops the angle when hasChevronDown is false', () => {
        const { container } = render(<FilterButton text="Status" hasChevronDown={false} />);
        expect(container.querySelector('.fa-angle-down')).toBeNull();
    });

    it('shows a count of 0 and hides it when omitted', () => {
        const { container, rerender } = render(<FilterButton text="Status" trailingMetric={0} />);
        expect(container.querySelector('.plus-filter-btn__metric')).toHaveTextContent('0');
        rerender(<FilterButton text="Status" />);
        expect(container.querySelector('.plus-filter-btn__metric')).toBeNull();
    });

    it('takes a formatted count and publishes selection', () => {
        render(<FilterButton text="Grade" trailingMetric="99+" isSelected />);
        const button = screen.getByRole('button');
        expect(button).toHaveTextContent('99+');
        expect(button).toHaveAttribute('aria-pressed', 'true');
    });

    it('reports no aria-pressed and keeps the selected class on a menu trigger', () => {
        const { rerender } = render(<FilterButton text="Status" isSelected aria-expanded="false" aria-haspopup="menu" />);
        const trigger = screen.getByRole('button', { name: 'Status' });
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(trigger).not.toHaveAttribute('aria-pressed');
        expect(trigger).toHaveClass('plus-btn--selected');

        rerender(<FilterButton text="Status" isSelected />);
        const toggle = screen.getByRole('button', { name: 'Status' });
        expect(toggle).toHaveAttribute('aria-pressed', 'true');
        expect(toggle).toHaveClass('plus-btn--selected');
    });

    it('reads "label: text" with the label quiet and the value in ink', () => {
        const { container } = render(<FilterButton label="Status" text="Upcoming" />);
        expect(screen.getByRole('button', { name: 'Status: Upcoming' })).toBeInTheDocument();
        expect(container.querySelector('.plus-filter-btn__label')).toHaveTextContent('Status:');
        expect(container.querySelector('.plus-filter-btn__value')).toHaveTextContent('Upcoming');
    });

    it('keeps a plain name when there is no label', () => {
        const { container } = render(<FilterButton text="Status" />);
        expect(container.querySelector('.plus-filter-btn__label')).toBeNull();
        expect(container.querySelector('.plus-filter-btn__value')).toBeNull();
    });

    it('disables with disabled, and exposes through agent layer', async () => {
        const agent = createAgent();
        const onClick = vi.fn();
        const { rerender } = render(<FilterButton text="Status" onClick={onClick} />);
        await agent.act({ steps: [{ ref: 'Status', action: 'press' }] });
        expect(onClick).toHaveBeenCalledTimes(1);

        rerender(<FilterButton text="Status" disabled onClick={onClick} />);
        const btn = screen.getByRole('button', { name: 'Status' });
        expect(btn).toBeDisabled();
        expect(agent.snapshot().find((c) => c.label === 'Status').actions).toEqual([]);
        fireEvent.click(btn);
        expect(onClick).toHaveBeenCalledTimes(1);
    });
});
