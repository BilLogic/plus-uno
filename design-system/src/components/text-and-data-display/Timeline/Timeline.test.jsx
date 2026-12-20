import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import Timeline, { TIMELINE_STATUSES } from '.';

const sampleItems = [
    {
        id: 'check-in',
        title: 'Goal check-in',
        date: 'Wed, Nov 25, coming up',
        dateTime: '2026-11-25',
        status: 'upcoming',
    },
    {
        id: 'reflection',
        title: 'Reflection submitted',
        date: 'Wed, Nov 18, by Jordan Diaz',
        dateTime: '2026-11-18',
        description: (
            <>
                Solved two fraction problems without help.{' '}
                <a href="#reflection">Open reflection</a>
            </>
        ),
        status: 'current',
    },
    {
        id: 'missed',
        title: 'Missed the session',
        date: 'Mon, Nov 16',
        dateTime: '2026-11-16',
    },
];

describe('Timeline', () => {
    it('exports the supported timeline statuses', () => {
        expect(TIMELINE_STATUSES).toEqual(['complete', 'current', 'upcoming']);
    });

    it('renders a named list of list items in the order given', () => {
        render(<Timeline items={sampleItems} label="What happened with Iris Calloway" />);
        const list = screen.getByRole('list', { name: 'What happened with Iris Calloway' });
        const items = within(list).getAllByRole('listitem');
        expect(items).toHaveLength(3);
        expect(items[0]).toHaveAccessibleName('Goal check-in');
        expect(items[1]).toHaveAccessibleName('Reflection submitted');
        expect(items[2]).toHaveAccessibleName('Missed the session');
    });

    it('describes each item by its date and optional description, and puts dateTime on <time>', () => {
        render(<Timeline items={sampleItems} label="Student history" />);
        const upcoming = screen.getByRole('listitem', { name: 'Goal check-in' });
        const current = screen.getByRole('listitem', { name: 'Reflection submitted' });
        const past = screen.getByRole('listitem', { name: 'Missed the session' });

        expect(upcoming).toHaveAccessibleDescription('Wed, Nov 25, coming up');
        expect(current).toHaveAccessibleDescription(
            'Wed, Nov 18, by Jordan Diaz Solved two fraction problems without help. Open reflection',
        );
        expect(past).toHaveAccessibleDescription('Mon, Nov 16');

        const time = screen.getByText('Wed, Nov 25, coming up');
        expect(time.tagName).toBe('TIME');
        expect(time).toHaveAttribute('datetime', '2026-11-25');
    });

    it('marks only the current item with aria-current and gives it the first Tab stop', async () => {
        const user = userEvent.setup();
        render(<Timeline items={sampleItems} label="Student history" />);
        const items = screen.getAllByRole('listitem');

        expect(items[0]).not.toHaveAttribute('aria-current');
        expect(items[1]).toHaveAttribute('aria-current', 'step');
        expect(items[2]).not.toHaveAttribute('aria-current');

        await user.tab();
        expect(items[1]).toHaveFocus();
    });

    it('gives no aria-current when status is omitted', () => {
        render(
            <Timeline
                items={[{ id: '1', title: 'First goals set', date: 'Wed, Nov 4' }]}
                label="Student history"
            />,
        );
        expect(screen.getByRole('listitem', { name: 'First goals set' })).not.toHaveAttribute(
            'aria-current',
        );
    });

    it('navigates events with Arrow keys, Home, End, and wraps around', async () => {
        const user = userEvent.setup();
        render(<Timeline items={sampleItems} label="Student history" />);
        const items = screen.getAllByRole('listitem');

        await user.tab();
        expect(items[1]).toHaveFocus();

        await user.keyboard('{ArrowDown}');
        expect(items[2]).toHaveFocus();

        await user.keyboard('{ArrowDown}');
        expect(items[0]).toHaveFocus();

        await user.keyboard('{ArrowUp}');
        expect(items[2]).toHaveFocus();

        await user.keyboard('{Home}');
        expect(items[0]).toHaveFocus();

        await user.keyboard('{End}');
        expect(items[2]).toHaveFocus();
    });

    it('moves from an event to an inner link with Tab and ignores arrows on the link', async () => {
        const user = userEvent.setup();
        render(<Timeline items={sampleItems} label="Student history" />);
        const items = screen.getAllByRole('listitem');
        const link = screen.getByRole('link', { name: 'Open reflection' });

        await user.tab();
        expect(items[1]).toHaveFocus();

        await user.tab();
        expect(link).toHaveFocus();

        await user.keyboard('{ArrowDown}');
        expect(link).toHaveFocus();

        await user.keyboard('{ArrowUp}');
        expect(link).toHaveFocus();
    });

    it('supports feed role, posinset, aria-busy only while loading, and Page Down', async () => {
        const user = userEvent.setup();
        const { rerender } = render(
            <Timeline items={sampleItems} label="Student history" feed />,
        );
        const feed = screen.getByRole('feed', { name: 'Student history' });
        const articles = within(feed).getAllByRole('article');

        expect(articles[0]).toHaveAttribute('aria-posinset', '1');
        expect(articles[0]).toHaveAttribute('aria-setsize', '3');
        expect(articles[2]).toHaveAttribute('aria-posinset', '3');
        expect(feed).not.toHaveAttribute('aria-busy', 'true');

        articles[0].focus();
        await user.keyboard('{PageDown}');
        expect(articles[0]).not.toHaveFocus();
        expect(articles).toContain(document.activeElement);

        rerender(<Timeline items={sampleItems} label="Student history" feed isLoading />);
        expect(feed).toHaveAttribute('aria-busy', 'true');

        rerender(<Timeline items={sampleItems} label="Student history" isLoading />);
        expect(screen.getByRole('list')).not.toHaveAttribute('aria-busy', 'true');
    });

    it('renders the loading status outside the list only when isLoading is true', () => {
        const { rerender } = render(
            <Timeline items={sampleItems} label="Student history" />,
        );
        expect(screen.queryByRole('status')).toBeNull();

        rerender(<Timeline items={sampleItems} label="Student history" isLoading />);
        const list = screen.getByRole('list');
        const status = screen.getByRole('status');
        expect(status).toHaveTextContent('Loading older events');
        expect(list).not.toContainElement(status);

        rerender(
            <Timeline
                items={sampleItems}
                label="Student history"
                isLoading
                loadingLabel="Fetching more"
            />,
        );
        expect(screen.getByRole('status')).toHaveTextContent('Fetching more');
    });

    it('places className on the outer div, and ref and other props on the list', () => {
        const ref = React.createRef();
        const { container } = render(
            <Timeline
                ref={ref}
                items={sampleItems}
                label="Student history"
                className="mine"
                data-testid="student-timeline"
            />,
        );
        const list = screen.getByRole('list');
        expect(container.firstChild).toHaveClass('plus-timeline', 'mine');
        expect(container.firstChild).not.toBe(list);
        expect(ref.current).toBe(list);
        expect(list).toHaveClass('plus-timeline__list');
        expect(list).toHaveAttribute('data-testid', 'student-timeline');
    });
});

describe('Timeline — agent layer', () => {
    it('exposes the label, events with date and status, isLoading, and no actions', () => {
        const agent = createAgent();
        const initial = [
            {
                id: '1',
                title: 'Goal check-in',
                date: 'Wed, Nov 25, coming up',
                dateTime: '2026-11-25',
                status: 'upcoming',
            },
            {
                id: '2',
                title: 'Reflection submitted',
                date: 'Wed, Nov 18',
                status: 'current',
            },
        ];

        const { rerender } = render(
            <Timeline items={initial} label="What happened with Iris Calloway" />,
        );

        const entry = agent.snapshot().find((e) => e.component === 'timeline-events');
        expect(entry).toBeDefined();
        expect(entry.label).toBe('What happened with Iris Calloway');
        expect(entry.isLoading).toBe(false);
        expect(entry.events).toEqual([
            {
                id: '1',
                title: 'Goal check-in',
                date: 'Wed, Nov 25, coming up',
                dateTime: '2026-11-25',
                status: 'upcoming',
            },
            {
                id: '2',
                title: 'Reflection submitted',
                date: 'Wed, Nov 18',
                dateTime: null,
                status: 'current',
            },
        ]);
        expect(entry.actions).toEqual([]);

        const updatedItems = [
            ...initial,
            { id: '3', title: 'First goals set', date: 'Wed, Nov 4' },
        ];
        rerender(
            <Timeline
                items={updatedItems}
                label="What happened with Iris Calloway"
                isLoading
            />,
        );

        const updated = agent.snapshot().find((e) => e.component === 'timeline-events');
        expect(updated.isLoading).toBe(true);
        expect(updated.events).toEqual([
            {
                id: '1',
                title: 'Goal check-in',
                date: 'Wed, Nov 25, coming up',
                dateTime: '2026-11-25',
                status: 'upcoming',
            },
            {
                id: '2',
                title: 'Reflection submitted',
                date: 'Wed, Nov 18',
                dateTime: null,
                status: 'current',
            },
            {
                id: '3',
                title: 'First goals set',
                date: 'Wed, Nov 4',
                dateTime: null,
                status: 'complete',
            },
        ]);
        expect(updated.actions).toEqual([]);
    });
});
