import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import Calendar from './Calendar';

const grid = (size) => {
    const { container } = render(
        <Calendar month="2026-10" onMonthChange={() => {}} onValueChange={() => {}} size={size} />,
    );
    return container.querySelector('.plus-calendar');
};

describe('Calendar size', () => {
    it('takes the day width in pixels and marks the grid with it', () => {
        expect(grid(24)).toHaveAttribute('data-size', '24');
        expect(grid(40)).toHaveAttribute('data-size', '40');
    });

    it('draws 32 when size is left out', () => {
        expect(grid()).toHaveAttribute('data-size', '32');
    });
});

const Held = ({ value = '2026-10-21', ...props }) => {
    const [month, setMonth] = useState('2026-10');
    return <Calendar month={month} onMonthChange={setMonth} value={value} onValueChange={() => {}} {...props} />;
};

const day = (text) => screen.getByRole('gridcell', { name: new RegExp(text) });
const focusDay = async (user, text) => {
    await user.tab();
    await user.tab();
    await user.tab();
    expect(day(text)).toHaveFocus();
};

describe('Calendar keyboard', () => {
    it('puts one day in the tab order: the picked day', async () => {
        render(<Held />);
        const days = screen.getAllByRole('gridcell');
        expect(days.filter((b) => b.tabIndex === 0)).toEqual([day('October 21, 2026')]);
    });

    it('moves by day with the left and right arrows', async () => {
        const user = userEvent.setup();
        render(<Held />);
        await focusDay(user, 'October 21, 2026');
        await user.keyboard('{ArrowRight}');
        expect(day('October 22, 2026')).toHaveFocus();
        await user.keyboard('{ArrowLeft}{ArrowLeft}');
        expect(day('October 20, 2026')).toHaveFocus();
    });

    it('moves by week with the up and down arrows', async () => {
        const user = userEvent.setup();
        render(<Held />);
        await focusDay(user, 'October 21, 2026');
        await user.keyboard('{ArrowDown}');
        expect(day('October 28, 2026')).toHaveFocus();
        await user.keyboard('{ArrowUp}{ArrowUp}');
        expect(day('October 14, 2026')).toHaveFocus();
    });

    it('goes to the start and end of the week with Home and End', async () => {
        const user = userEvent.setup();
        render(<Held />);
        await focusDay(user, 'October 21, 2026');
        await user.keyboard('{Home}');
        expect(day('October 18, 2026')).toHaveFocus();
        await user.keyboard('{End}');
        expect(day('October 24, 2026')).toHaveFocus();
    });

    it('goes by month with Page Up and Page Down, and by year with Shift', async () => {
        const user = userEvent.setup();
        render(<Held />);
        await focusDay(user, 'October 21, 2026');
        await user.keyboard('{PageDown}');
        expect(await screen.findByText('November 2026')).toBeInTheDocument();
        expect(day('November 21, 2026')).toHaveFocus();
        await user.keyboard('{PageUp}{PageUp}');
        expect(day('September 21, 2026')).toHaveFocus();
        await user.keyboard('{Shift>}{PageDown}{/Shift}');
        expect(day('September 21, 2027')).toHaveFocus();
    });

    it('crosses into the next month when an arrow leaves the grid month', async () => {
        const user = userEvent.setup();
        render(<Held value="2026-10-31" />);
        await focusDay(user, 'October 31, 2026');
        await user.keyboard('{ArrowRight}');
        expect(day('November 1, 2026')).toHaveFocus();
    });

    it('stops at min and max', async () => {
        const user = userEvent.setup();
        render(<Held min="2026-10-20" max="2026-10-22" />);
        await focusDay(user, 'October 21, 2026');
        await user.keyboard('{ArrowRight}{ArrowRight}');
        expect(day('October 22, 2026')).toHaveFocus();
        await user.keyboard('{ArrowUp}');
        expect(day('October 20, 2026')).toHaveFocus();
    });

    it('still picks with Enter on the focused day', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<Held onValueChange={onValueChange} />);
        await focusDay(user, 'October 21, 2026');
        await user.keyboard('{ArrowRight}{Enter}');
        expect(onValueChange).toHaveBeenCalledWith('2026-10-22', expect.anything());
    });

    it('picks with Space on the focused day', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<Calendar defaultMonth="2026-10" defaultValue="2026-10-21" onValueChange={onValueChange} />);
        await focusDay(user, 'October 21, 2026');
        await user.keyboard('{ArrowRight} ');
        expect(onValueChange).toHaveBeenCalledWith('2026-10-22', expect.objectContaining({ reason: 'item-press' }));
    });
});

describe('Calendar weeks', () => {
    const weeksOf = (month) => {
        const { container, unmount } = render(<Calendar month={month} onMonthChange={() => {}} onValueChange={() => {}} />);
        const rows = container.querySelectorAll('[data-slot="calendar-week"]');
        const counts = [rows.length].concat(Array.from(rows, (row) => row.querySelectorAll('td').length));
        unmount();
        return counts;
    };

    it('draws four rows for a month that fills exactly four weeks (February 2026)', () => {
        expect(weeksOf('2026-02')).toEqual([4, 7, 7, 7, 7]);
    });

    it('draws five rows for a month that spans five weeks (October 2026)', () => {
        expect(weeksOf('2026-10')).toEqual([5, 7, 7, 7, 7, 7]);
    });

    it('draws six rows for a month that spans six weeks (August 2026)', () => {
        expect(weeksOf('2026-08')).toEqual([6, 7, 7, 7, 7, 7, 7]);
    });
});

describe('Calendar roles', () => {
    it('is a grid named by the month, with seven column headers and a row of seven cells for each week', () => {
        render(<Held />);
        const grid = screen.getByRole('grid', { name: 'October 2026' });
        const headers = within(grid).getAllByRole('columnheader');
        expect(headers.map((h) => h.textContent)).toEqual(['S', 'M', 'T', 'W', 'T', 'F', 'S']);
        expect(headers.map((h) => h.getAttribute('aria-label'))).toEqual(['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']);
        const rows = within(grid).getAllByRole('row');
        expect(rows).toHaveLength(6);
        rows.slice(1).forEach((row) => expect(row.querySelectorAll('td')).toHaveLength(7));
    });

    it('marks the picked day aria-selected, and the others not', () => {
        render(<Held />);
        expect(day('October 21, 2026')).toHaveAttribute('aria-selected', 'true');
        expect(day('October 22, 2026')).toHaveAttribute('aria-selected', 'false');
    });

    it('marks days outside min and max aria-disabled, and leaves cells outside the month empty', () => {
        render(<Held min="2026-10-10" max="2026-10-25" />);
        expect(day('October 9, 2026')).toHaveAttribute('aria-disabled', 'true');
        expect(day('October 26, 2026')).toHaveAttribute('aria-disabled', 'true');
        expect(day('October 15, 2026')).not.toHaveAttribute('aria-disabled');
        const cells = Array.from(screen.getByRole('grid').querySelectorAll('tbody td'));
        expect(cells).toHaveLength(35);
        const empty = cells.filter((c) => !c.querySelector('.plus-calendar-day'));
        expect(empty).toHaveLength(35 - 31);
        expect(empty.every((c) => c.textContent === '')).toBe(true);
    });
});

describe('Calendar value and month', () => {
    it('shows a value and month by their ui-sdk names and reports a pick as an ISO string', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<Calendar value="2026-10-21" month="2026-10" min="2026-10-10" max="2026-10-25" onValueChange={onValueChange} aria-label="Check-in date" />);
        expect(day('October 21, 2026')).toHaveAttribute('aria-selected', 'true');
        expect(day('October 9, 2026')).toHaveAttribute('aria-disabled', 'true');
        await user.click(day('October 22, 2026'));
        expect(onValueChange).toHaveBeenCalledWith('2026-10-22', expect.objectContaining({ reason: 'item-press' }));
        expect(screen.getByRole('grid')).not.toHaveAttribute('aria-readonly');
    });

    it('turns the month through onMonthChange', async () => {
        const user = userEvent.setup();
        const onMonthChange = vi.fn();
        render(<Calendar defaultMonth="2026-10" onMonthChange={onMonthChange} />);
        await user.click(screen.getByRole('button', { name: 'Next month' }));
        expect(onMonthChange).toHaveBeenCalledWith('2026-11', expect.anything());
        expect(await screen.findByText('November 2026')).toBeInTheDocument();
    });

    it('keeps days named by unavailable out of a pick', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<Calendar defaultMonth="2026-10" unavailable={{ weekday: [0, 6] }} onValueChange={onValueChange} />);
        await user.click(day('October 24, 2026'));
        expect(onValueChange).not.toHaveBeenCalled();
        await user.click(day('October 23, 2026'));
        expect(onValueChange).toHaveBeenCalledWith('2026-10-23', expect.anything());
    });

    it('shows a controlled value until the page changes it', async () => {
        const user = userEvent.setup();
        render(<Held />);
        await user.click(day('October 22, 2026'));
        expect(day('October 21, 2026')).toHaveAttribute('aria-selected', 'true');
        expect(day('October 22, 2026')).toHaveAttribute('aria-selected', 'false');
        expect(screen.getByRole('grid')).not.toHaveAttribute('aria-readonly');
    });

    it('takes no pick when readOnly or disabled', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const { rerender } = render(<Calendar defaultMonth="2026-10" readOnly onValueChange={onValueChange} />);
        await user.click(day('October 22, 2026'));
        rerender(<Calendar defaultMonth="2026-10" disabled onValueChange={onValueChange} />);
        await user.click(day('October 22, 2026'));
        expect(onValueChange).not.toHaveBeenCalled();
    });
});

describe('Calendar modes', () => {
    it('multiple toggles each day and reports a sorted list', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<Calendar mode="multiple" defaultMonth="2026-10" defaultValue={['2026-10-20']} onValueChange={onValueChange} />);
        await user.click(day('October 14, 2026'));
        expect(onValueChange).toHaveBeenLastCalledWith(['2026-10-14', '2026-10-20'], expect.anything());
        await user.click(day('October 20, 2026'));
        expect(onValueChange).toHaveBeenLastCalledWith(['2026-10-14'], expect.anything());
        expect(day('October 14, 2026')).toHaveAttribute('aria-selected', 'true');
        expect(day('October 20, 2026')).toHaveAttribute('aria-selected', 'false');
    });

    it('range reports once both ends are chosen and fills the days between', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const { container } = render(<Calendar mode="range" defaultMonth="2026-10" onValueChange={onValueChange} />);
        await user.click(day('October 12, 2026'));
        expect(onValueChange).not.toHaveBeenCalled();
        await user.click(day('October 15, 2026'));
        expect(onValueChange).toHaveBeenCalledWith(['2026-10-12', '2026-10-15'], expect.anything());
        expect(container.querySelectorAll('.plus-calendar-cell--in-range')).toHaveLength(2);
        expect(container.querySelector('.plus-calendar-cell--range-start')).toBe(day('October 12, 2026'));
        expect(container.querySelector('.plus-calendar-cell--range-end')).toBe(day('October 15, 2026'));
        expect(container.querySelectorAll('.plus-calendar-day--selected')).toHaveLength(2);
    });

    it('range takes a day before the start as the start and keeps the ends in order', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<Calendar mode="range" defaultMonth="2026-10" onValueChange={onValueChange} />);
        await user.click(day('October 15, 2026'));
        await user.click(day('October 12, 2026'));
        expect(onValueChange).toHaveBeenCalledWith(['2026-10-12', '2026-10-15'], expect.anything());
    });
});

describe('Calendar month slide', () => {
    it('keeps the month it left on the outgoing pane, with no duplicate-part warning', async () => {
        const user = userEvent.setup();
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const { container } = render(<Held />);
        await user.click(screen.getByRole('button', { name: 'Next month' }));
        const outgoing = container.querySelector('[data-view-role="previous"]');
        expect(outgoing).not.toBeNull();
        expect(within(outgoing).getByRole('grid', { hidden: true })).toHaveAttribute('aria-label', 'October 2026');
        expect(container.querySelector('[data-view-role="current"] [role="grid"]')).toHaveAttribute('aria-label', 'November 2026');
        const messages = [...error.mock.calls, ...warn.mock.calls].map((call) => String(call[0]));
        expect(messages.filter((m) => m.includes('ui-sdk'))).toEqual([]);
        error.mockRestore();
        warn.mockRestore();
    });
});

describe('Calendar for agents', () => {
    it('reads in the snapshot by its aria-label and takes a date from an agent', async () => {
        const { createAgent } = await import('@ui-sdk/react/agent');
        const agent = createAgent();
        const onValueChange = vi.fn();
        render(<Calendar aria-label="Check-in date" defaultMonth="2026-10" defaultValue="2026-10-21" onValueChange={onValueChange} />);
        const entry = agent.snapshot().find((c) => c.label === 'Check-in date');
        expect(entry).toMatchObject({ component: 'calendar', value: '2026-10-21' });
        expect(entry.actions).toContain('setValue');
        await agent.act({ steps: [{ ref: 'Check-in date', action: 'setValue', args: ['2026-10-23'] }] });
        expect(onValueChange).toHaveBeenCalledWith('2026-10-23', expect.objectContaining({ source: 'agent' }));
    });
});
