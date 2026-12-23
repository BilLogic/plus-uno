import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import Waterfall from './Waterfall';

const answerItems = [
    {
        value: 'answer',
        label: 'Answer a question',
        start: 0,
        duration: 5900,
        children: [
            { value: 'plan', label: 'Plan', start: 0, duration: 600 },
            {
                value: 'look-up',
                label: 'Look things up',
                start: 600,
                duration: 1700,
                children: [
                    { value: 'search', label: 'Search blueprint', start: 600, duration: 1700 },
                    { value: 'read', label: 'Read reference', start: 600, duration: 800 },
                ],
            },
            { value: 'write', label: 'Write the answer', start: 2300, duration: 3200 },
            { value: 'slack', label: 'Post to Slack', start: 5500, duration: 400 },
        ],
    },
];

describe('Waterfall', () => {
    it('renders a named treegrid with only the top row at first', () => {
        render(<Waterfall label="Answer trace" items={answerItems} />);

        const grid = screen.getByRole('treegrid', { name: 'Answer trace' });
        expect(grid).toBeInTheDocument();
        expect(screen.getByRole('row', { name: /^Answer a question/ })).toHaveAttribute('aria-level', '1');
        expect(screen.queryByRole('row', { name: /^Plan/ })).toBeNull();
    });

    it('renders expanded levels and aria-level attributes from defaultExpanded', () => {
        render(
            <Waterfall
                label="Answer trace"
                items={answerItems}
                defaultExpanded={['answer', 'look-up']}
            />,
        );

        expect(screen.getByRole('row', { name: /^Answer a question/ })).toHaveAttribute('aria-level', '1');
        expect(screen.getByRole('row', { name: /^Plan/ })).toHaveAttribute('aria-level', '2');
        expect(screen.getByRole('row', { name: /^Search blueprint/ })).toHaveAttribute('aria-level', '3');
    });

    it('renders clean axis ticks in the shared trace unit', () => {
        const { container } = render(
            <Waterfall label="Answer trace" items={answerItems} />,
        );

        const ticks = Array.from(container.querySelectorAll('.plus-waterfall__tick'))
            .map((el) => el.textContent);
        expect(ticks).toEqual(['0 s', '2 s', '4 s', '6 s']);
    });

    it('sets accessible bar labels and includes them in row names for complete, failed, and running steps', () => {
        const items = [
            { value: 'done', label: 'Plan', start: 0, duration: 600, status: 'complete' },
            { value: 'fail', label: 'Read reference', start: 600, duration: 800, status: 'failed' },
            { value: 'run-dur', label: 'Write answer', start: 2300, duration: 3200, status: 'running' },
            { value: 'run-open', label: 'Stream output', start: 2300, status: 'running' },
            { value: 'end', label: 'Finish', start: 5500, duration: 400 },
        ];

        render(<Waterfall label="Status trace" items={items} />);

        const cases = [
            ['Plan', 'Starts at 0 seconds, lasts 0.6 seconds'],
            ['Read reference', 'Failed. Starts at 0.6 seconds, lasts 0.8 seconds'],
            ['Write answer', 'Running. Started at 2.3 seconds, 3.2 seconds so far'],
            ['Stream output', 'Running. Started at 2.3 seconds, 3.6 seconds so far'],
        ];

        for (const [name, barLabel] of cases) {
            const row = screen.getByRole('row', { name: new RegExp(`^${name}`) });
            const barCell = within(row).getByRole('gridcell');
            expect(barCell).toHaveAccessibleName(barLabel);
            expect(row).toHaveAccessibleName(expect.stringContaining(name));
            expect(row).toHaveAccessibleName(expect.stringContaining(barLabel));
        }
    });

    it('displays formatted visible times and Running text', () => {
        const items = [
            { value: 'top', label: 'Total', start: 0, duration: 5900 },
            { value: 'three', label: 'Three', start: 0, duration: 3000 },
            { value: 'run', label: 'Active', start: 1000, status: 'running' },
        ];

        render(<Waterfall label="Times" items={items} />);

        expect(within(screen.getByRole('row', { name: /^Total/ })).getByText('5.9 s')).toBeInTheDocument();
        expect(within(screen.getByRole('row', { name: /^Three/ })).getByText('3.0 s')).toBeInTheDocument();
        expect(within(screen.getByRole('row', { name: /^Active/ })).getByText('Running')).toBeInTheDocument();
    });

    it('handles ms, min, sub-tenth unit drop, and zero-length steps', () => {
        const { container: msContainer } = render(
            <Waterfall
                label="Fast trace"
                items={[{ value: 'fast', label: 'Fast step', start: 0, duration: 920 }]}
            />,
        );
        expect(
            Array.from(msContainer.querySelectorAll('.plus-waterfall__tick')).map((el) => el.textContent),
        ).toEqual(['0 ms', '500 ms', '1,000 ms']);
        expect(within(screen.getByRole('row', { name: /^Fast step/ })).getByText('920 ms')).toBeInTheDocument();

        const { container: minContainer } = render(
            <Waterfall
                label="Long trace"
                items={[{ value: 'slow', label: 'Slow step', start: 0, duration: 90000 }]}
            />,
        );
        expect(
            Array.from(minContainer.querySelectorAll('.plus-waterfall__tick')).map((el) => el.textContent),
        ).toEqual(['0 min', '0.5 min', '1 min', '1.5 min']);
        expect(within(screen.getByRole('row', { name: /^Slow step/ })).getByText('1.5 min')).toBeInTheDocument();

        render(
            <Waterfall
                label="Mixed trace"
                items={[
                    { value: 'main', label: 'Main', start: 0, duration: 5900 },
                    { value: 'tiny', label: 'Tiny', start: 100, duration: 40 },
                    { value: 'zero', label: 'Zero', start: 200, duration: 0 },
                ]}
            />,
        );
        expect(within(screen.getByRole('row', { name: /^Tiny/ })).getByText('40 ms')).toBeInTheDocument();
        expect(within(screen.getByRole('row', { name: /^Zero/ })).getByText('0 s')).toBeInTheDocument();
    });

    it('sets --waterfall-start and --waterfall-size CSS variables against the axis range', () => {
        render(
            <Waterfall
                label="Answer trace"
                items={answerItems}
                defaultExpanded={['answer']}
            />,
        );

        const planRow = screen.getByRole('row', { name: /^Plan/ });
        expect(planRow.style.getPropertyValue('--waterfall-start')).toBe('0%');
        expect(planRow.style.getPropertyValue('--waterfall-size')).toBe('10%');
    });

    it('chooses a row on click and expands without choosing when clicking the caret', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();

        render(
            <Waterfall
                label="Answer trace"
                items={answerItems}
                onValueChange={onValueChange}
            />,
        );

        const topRow = screen.getByRole('row', { name: /^Answer a question/ });
        const toggle = topRow.querySelector('.plus-option-row-toggle');

        await user.click(toggle);
        expect(onValueChange).not.toHaveBeenCalled();

        const planRow = await screen.findByRole('row', { name: /^Plan/ });
        await user.click(planRow);

        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(onValueChange.mock.calls[0][0]).toBe('plan');
        expect(planRow).toHaveAttribute('aria-selected', 'true');
    });

    it('supports keyboard navigation, selection, expanding, collapsing, and cell focus', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();

        render(
            <Waterfall
                label="Answer trace"
                items={answerItems}
                onValueChange={onValueChange}
            />,
        );

        await user.tab();
        const topRow = screen.getByRole('row', { name: /^Answer a question/ });
        expect(topRow).toHaveFocus();

        await user.keyboard('{ArrowRight}');
        const planRow = await screen.findByRole('row', { name: /^Plan/ });

        await user.keyboard('{ArrowDown}');
        expect(planRow).toHaveFocus();

        await user.keyboard('{Enter}');
        expect(onValueChange).toHaveBeenCalledWith('plan', expect.any(Object));
        expect(planRow).toHaveAttribute('aria-selected', 'true');

        await user.keyboard('{ArrowLeft}');
        expect(topRow).toHaveFocus();

        await user.keyboard('{ArrowLeft}');
        await waitFor(() => {
            expect(screen.queryByRole('row', { name: /^Plan/ })).toBeNull();
        });

        await user.keyboard('{ArrowRight}');
        await screen.findByRole('row', { name: /^Plan/ });

        await user.keyboard('{ArrowRight}');
        expect(topRow.querySelector('.plus-waterfall__name')).toHaveFocus();

        await user.keyboard('{ArrowRight}');
        expect(within(topRow).getByRole('gridcell')).toHaveFocus();
    });

    it('respects controlled value and expanded props when parent does not update them', async () => {
        const user = userEvent.setup();

        render(
            <Waterfall
                label="Controlled"
                items={answerItems}
                value="plan"
                expanded={['answer']}
            />,
        );

        const topRow = screen.getByRole('row', { name: /^Answer a question/ });
        const planRow = screen.getByRole('row', { name: /^Plan/ });
        const writeRow = screen.getByRole('row', { name: /^Write the answer/ });

        await user.click(writeRow);
        expect(planRow).toHaveAttribute('aria-selected', 'true');
        expect(writeRow).not.toHaveAttribute('aria-selected', 'true');

        await user.click(topRow.querySelector('.plus-option-row-toggle'));
        expect(screen.getByRole('row', { name: /^Plan/ })).toBeInTheDocument();
    });

    it('allows canceling value and expanded changes via details.cancel()', async () => {
        const user = userEvent.setup();

        render(
            <Waterfall
                label="Cancelable"
                items={answerItems}
                onValueChange={(_, details) => details.cancel()}
                onExpandedChange={(_, details) => details.cancel()}
            />,
        );

        const topRow = screen.getByRole('row', { name: /^Answer a question/ });
        await user.click(topRow.querySelector('.plus-option-row-toggle'));
        expect(screen.queryByRole('row', { name: /^Plan/ })).toBeNull();

        await user.click(topRow);
        expect(topRow).not.toHaveAttribute('aria-selected', 'true');
    });

    it('draws no caret when children is an empty array', () => {
        render(
            <Waterfall
                label="Leaf empty children"
                items={[{ value: 'leaf', label: 'Leaf step', start: 0, duration: 500, children: [] }]}
            />,
        );

        const row = screen.getByRole('row', { name: /^Leaf step/ });
        expect(row).not.toHaveAttribute('aria-expanded');
        expect(row.querySelector('[data-state="collapsed"]')).toBeNull();
        expect(row.querySelector('[data-state="expanded"]')).toBeNull();
    });

    it('shows the failure icon only on failed rows', () => {
        render(
            <Waterfall
                label="Status icons"
                items={[
                    { value: 'ok', label: 'Good', start: 0, duration: 200, status: 'complete' },
                    { value: 'run', label: 'Busy', start: 200, status: 'running' },
                    { value: 'bad', label: 'Broken', start: 100, duration: 300, status: 'failed' },
                ]}
            />,
        );

        expect(screen.getByRole('row', { name: /^Good/ }).querySelector('.plus-waterfall__failed')).toBeNull();
        expect(screen.getByRole('row', { name: /^Busy/ }).querySelector('.plus-waterfall__failed')).toBeNull();
        expect(screen.getByRole('row', { name: /^Broken/ }).querySelector('.plus-waterfall__failed')).not.toBeNull();
    });

    it('renders loading states without and with steps', () => {
        const { rerender } = render(
            <Waterfall label="Loading" items={[]} isLoading />,
        );

        expect(screen.queryByRole('treegrid')).toBeNull();
        expect(screen.queryByText('No steps yet')).toBeNull();
        expect(screen.getByRole('status')).toHaveTextContent('Loading steps');

        rerender(
            <Waterfall
                label="Loading"
                items={answerItems}
                isLoading
                loadingLabel="Loading more steps"
            />,
        );

        expect(screen.getByRole('treegrid', { name: 'Loading' })).toHaveAttribute('aria-busy', 'true');
        expect(screen.getByRole('status')).toHaveTextContent('Loading more steps');
    });

    it('renders the default empty state and a custom empty state', () => {
        const { rerender } = render(<Waterfall label="Empty" items={[]} />);
        expect(screen.getByText('No steps yet')).toBeInTheDocument();

        rerender(
            <Waterfall
                label="Empty"
                items={[]}
                emptyState={<div>Nothing ran yet</div>}
            />,
        );
        expect(screen.getByText('Nothing ran yet')).toBeInTheDocument();
    });

    it('renders 1000 rows when 1000 steps are open', () => {
        const manySteps = Array.from({ length: 1000 }, (_, i) => ({
            value: `step-${i}`,
            label: `Step ${i + 1}`,
            start: i * 10,
            duration: 50,
        }));

        const { container } = render(<Waterfall label="Large trace" items={manySteps} />);
        expect(container.querySelectorAll('.plus-waterfall__row')).toHaveLength(1000);
    });

    it('lists the steps layer by the trace name, loading or empty too, with nothing more to hear', () => {
        const agent = createAgent();
        const steps = () => agent.snapshot().find((entry) => entry.component === 'waterfall-steps');
        const { rerender } = render(<Waterfall label="Answer trace" items={answerItems} />);
        expect(steps()?.label).toBe('Answer trace');
        rerender(<Waterfall label="Answer trace" items={[]} isLoading />);
        expect(steps()?.label).toBe('Answer trace');
        expect(screen.queryAllByText('Answer trace').filter((el) => !el.closest('[hidden]'))).toEqual([]);
    });

    it('exposes waterfall and waterfall-steps agent entries and supports agent expand', async () => {
        const agent = createAgent();
        const find = (component) => agent.snapshot().find((entry) => entry.component === component);
        const { rerender } = render(
            <Waterfall label="Answer trace" items={answerItems} defaultValue="plan" defaultExpanded={['answer']} />,
        );

        const entry = find('waterfall');
        expect(entry).toMatchObject({ label: 'Answer trace', value: 'plan', expanded: ['answer'] });
        expect(entry.actions).toEqual(expect.arrayContaining(['setValue', 'expand', 'collapse']));

        const { trace, steps } = find('waterfall-steps');
        expect(trace).toBe('Answer trace');
        expect(steps).toHaveLength(7);
        expect(steps[0]).toEqual({
            value: 'answer', label: 'Answer a question', parent: null, start: 0, duration: 5900, status: 'complete', hasSteps: true,
        });
        expect(steps.find((step) => step.value === 'search')).toEqual({
            value: 'search', label: 'Search blueprint', parent: 'look-up', start: 600, duration: 1700, status: 'complete', hasSteps: false,
        });

        await act(() => agent.act({
            steps: [
                { ref: entry.ref, action: 'expand', args: ['look-up'] },
                { ref: entry.ref, action: 'setValue', args: ['search'] },
            ],
        }));
        expect(await screen.findByRole('row', { name: /^Search blueprint/ })).toHaveAttribute('aria-selected', 'true');

        rerender(<Waterfall label="Answer trace" items={[]} isLoading />);
        expect(find('waterfall-steps')).toMatchObject({ trace: 'Answer trace', isLoading: true });
    });
});
