import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { Card, StaticTable } from '@/components';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { withForcedPseudo } from '@/storybook-docs/lib/force-pseudo.js';
import Waterfall from './Waterfall';
import { groupArgTypes } from '@/lib/propGroups.js';

/**
 * Waterfall: shows the steps of one run as bars on a shared time axis.
 *
 * The play functions assert row height, bar height, alignment to the 0 tick
 * and parent start, color tokens in every color mode, focus rings, clipping
 * tooltips, keyboard scroll, and narrow stacking.
 */
export default {
    title: 'Components/Text and data display/Waterfall',
    component: Waterfall,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: 'The steps of one run as bars on a shared time axis.',
            },
        },
    },
    argTypes: groupArgTypes(Waterfall, {
        items: { table: { disable: true }, control: false },
        label: { control: 'text', table: { category: 'Content' } },
        value: { table: { disable: true }, control: false },
        defaultValue: { table: { disable: true }, control: false },
        onValueChange: { table: { disable: true }, control: false },
        expanded: { table: { disable: true }, control: false },
        defaultExpanded: { table: { disable: true }, control: false },
        onExpandedChange: { table: { disable: true }, control: false },
        isLoading: { control: 'boolean', table: { category: 'State' } },
        loadingLabel: { control: 'text', table: { category: 'Content' } },
        emptyState: { table: { disable: true }, control: false },
        controller: { table: { disable: true }, control: false },
        className: { table: { disable: true }, control: false },
        ref: { table: { disable: true }, control: false },
    }),
};

const frame = { maxWidth: '600px' /* demo frame */ };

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

export const InUse = () => {
    const [value, setValue] = useState('search');
    return (
        <div style={frame}>
            <Card surface="default">
                <Waterfall
                    label="Answer a question"
                    items={answerItems}
                    value={value}
                    onValueChange={setValue}
                    defaultExpanded={['answer', 'look-up']}
                />
            </Card>
        </div>
    );
};

InUse.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const planRow = canvas.getByRole('row', { name: /^Plan/ });
    const lookUpRow = canvas.getByRole('row', { name: /^Look things up/ });
    const searchRow = canvas.getByRole('row', { name: /^Search blueprint/ });
    const planBar = planRow.querySelector('.plus-waterfall__bar');
    const lookUpBar = lookUpRow.querySelector('.plus-waterfall__bar');
    const searchBar = searchRow.querySelector('.plus-waterfall__bar');
    const zeroTick = canvasElement.querySelector('.plus-waterfall__tick');

    await expect(Math.round(planRow.getBoundingClientRect().height), 'row height is 32').toBe(32);
    await expect(Math.round(planBar.getBoundingClientRect().height), 'bar height is 12').toBe(12);
    await expect(
        planBar.getBoundingClientRect().left,
        'Plan bar lines up with 0 s tick',
    ).toBeCloseTo(zeroTick.getBoundingClientRect().left, 0);
    await expect(
        searchBar.getBoundingClientRect().left,
        'Search blueprint bar starts with Look things up',
    ).toBeCloseTo(lookUpBar.getBoundingClientRect().left, 0);

    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(
            getComputedStyle(planBar).backgroundColor,
            `bar color, ${mode}`,
        ).toBe(token('--chart-brand'));
        await expect(
            getComputedStyle(searchRow).backgroundColor,
            `selected fill, ${mode}`,
        ).toBe(token('--ds-background-selected'));
    });
};

export const Overlapping = () => (
    <div style={frame}>
        <Waterfall
            label="Parallel steps"
            items={[
                { value: 'search-notes', label: 'Search notes', start: 0, duration: 1800 },
                { value: 'search-docs', label: 'Search blueprint', start: 400, duration: 2200 },
                { value: 'check-perms', label: 'Check permissions', start: 1000, duration: 1200 },
            ]}
        />
    </div>
);

export const Closed = () => (
    <div style={frame}>
        <Waterfall
            label="Answer a question"
            items={answerItems}
            defaultExpanded={['answer']}
        />
    </div>
);

export const Hovered = () => (
    <div style={frame}>
        <Waterfall
            label="Answer a question"
            items={answerItems}
            defaultExpanded={['answer']}
        />
    </div>
);

Hovered.play = async ({ canvasElement }) => {
    const row = within(canvasElement).getByRole('row', { name: /^Plan/ });
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(
            withForcedPseudo(row, ':hover', () => getComputedStyle(row).backgroundColor),
            `hover fill, ${mode}`,
        ).toBe(token('--ds-background-neutral-subtle-hovered'));
    });
};

export const Focused = () => (
    <div style={frame}>
        <Waterfall
            label="Answer a question"
            items={answerItems}
            defaultExpanded={['answer']}
        />
    </div>
);

Focused.play = async ({ canvasElement }) => {
    await userEvent.tab();
    const firstRow = within(canvasElement).getByRole('row', { name: /^Answer a question/ });
    await expect(firstRow).toHaveFocus();
    await expect(getComputedStyle(firstRow).outlineStyle, 'ring on keyboard focus').toBe('solid');
};

export const Selected = () => (
    <div style={frame}>
        <Waterfall
            label="Answer a question"
            items={answerItems}
            defaultExpanded={['answer', 'look-up']}
            defaultValue="search"
        />
    </div>
);

Selected.play = async ({ canvasElement }) => {
    const selectedRow = within(canvasElement).getByRole('row', { name: /^Search blueprint/ });
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(
            getComputedStyle(selectedRow).backgroundColor,
            `selected fill, ${mode}`,
        ).toBe(token('--ds-background-selected'));
    });
};

const failedItems = [
    {
        value: 'answer',
        label: 'Answer a question',
        start: 0,
        duration: 5900,
        status: 'failed',
        children: [
            { value: 'plan', label: 'Plan', start: 0, duration: 600 },
            {
                value: 'look-up',
                label: 'Look things up',
                start: 600,
                duration: 3000,
                status: 'failed',
                children: [
                    { value: 'search', label: 'Search blueprint', start: 600, duration: 1700 },
                    { value: 'read', label: 'Read reference', start: 600, duration: 3000, status: 'failed' },
                ],
            },
        ],
    },
];

export const Failed = () => (
    <div style={frame}>
        <Waterfall
            label="Failed trace"
            items={failedItems}
            defaultExpanded={['answer', 'look-up']}
        />
    </div>
);

Failed.play = async ({ canvasElement }) => {
    const failedRow = within(canvasElement).getByRole('row', { name: /^Read reference/ });
    const failedBar = failedRow.querySelector('.plus-waterfall__bar');
    const failedIcon = failedRow.querySelector('.plus-waterfall__failed');

    await expect(failedIcon).not.toBeNull();
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(
            getComputedStyle(failedBar).backgroundColor,
            `failed bar color, ${mode}`,
        ).toBe(token('--chart-danger'));
    });
};

const runningItems = [
    {
        value: 'answer',
        label: 'Answer a question',
        start: 0,
        status: 'running',
        children: [
            { value: 'plan', label: 'Plan', start: 0, duration: 600 },
            { value: 'look-up', label: 'Look things up', start: 600, duration: 1700 },
            { value: 'write', label: 'Write the answer', start: 2300, duration: 1500, status: 'running' },
        ],
    },
];

export const Running = () => (
    <div style={frame}>
        <Waterfall
            label="Running trace"
            items={runningItems}
            defaultExpanded={['answer']}
        />
    </div>
);

export const VeryShort = () => (
    <div style={frame}>
        <Waterfall
            label="Very short step"
            items={[
                { value: 'answer', label: 'Answer a question', start: 0, duration: 5900 },
                { value: 'cache', label: 'Check cache', start: 400, duration: 2 },
            ]}
        />
    </div>
);

VeryShort.play = async ({ canvasElement }) => {
    const shortRow = within(canvasElement).getByRole('row', { name: /^Check cache/ });
    const shortBar = shortRow.querySelector('.plus-waterfall__bar');
    await expect(Math.round(shortBar.getBoundingClientRect().width), 'minimum bar width is 4').toBe(4);
    await expect(within(shortRow).getByText('2 ms')).toBeVisible();
};

export const Loading = () => (
    <div style={frame}>
        <Waterfall label="Loading trace" items={[]} isLoading />
    </div>
);

export const LoadingMore = () => (
    <div style={frame}>
        <Waterfall
            label="Loading more steps"
            items={answerItems}
            defaultExpanded={['answer']}
            isLoading
            loadingLabel="Loading more steps"
        />
    </div>
);

export const Empty = () => (
    <div style={frame}>
        <Waterfall label="Empty trace" items={[]} />
    </div>
);

const longNameItems = [
    {
        value: 'answer',
        label: 'Answer the student question using curriculum references and class notes',
        start: 0,
        duration: 5900,
        children: [
            {
                value: 'search',
                label: 'Search blueprint and recent classroom summaries for matching examples',
                start: 600,
                duration: 2100,
            },
        ],
    },
];

export const LongNames = () => (
    <div style={frame}>
        <Waterfall
            label="Long step names"
            items={longNameItems}
            defaultExpanded={['answer']}
        />
    </div>
);

LongNames.play = async ({ canvasElement }) => {
    const grid = within(canvasElement).getByRole('treegrid');
    await expect(grid.scrollWidth, 'nothing wider than frame').toBeLessThanOrEqual(grid.clientWidth);

    const labels = canvasElement.querySelectorAll('.plus-waterfall__label');
    for (const label of labels) {
        await expect(label.scrollWidth, 'label is clipped').toBeGreaterThan(label.clientWidth);
    }

    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => {
        const tooltip = within(document.body).getByRole('tooltip');
        expect(tooltip).toHaveTextContent(longNameItems[0].label);
    });
};

const longTraceItems = Array.from({ length: 10 }, (_, groupIndex) => {
    const groupStart = groupIndex * 600;
    return {
        value: `group-${groupIndex}`,
        label: `Phase ${groupIndex + 1}`,
        start: groupStart,
        duration: 600,
        children: Array.from({ length: 29 }, (__, stepIndex) => ({
            value: `group-${groupIndex}-step-${stepIndex}`,
            label: `Step ${groupIndex + 1}.${stepIndex + 1}`,
            start: groupStart + stepIndex * 18,
            duration: 60,
        })),
    };
});

export const LongTrace = () => (
    <div
        style={{ ...frame, maxHeight: '400px', overflow: 'auto' }}
        tabIndex={0}
        role="region"
        aria-label="Long trace scroll region"
    >
        <Waterfall
            label="Long trace"
            items={longTraceItems}
            defaultExpanded={['group-0', 'group-1']}
        />
    </div>
);

LongTrace.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const region = canvas.getByRole('region', { name: 'Long trace scroll region' });
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.keyboard('{End}');

    const lastRow = canvas.getByRole('row', { name: /^Phase 10/ });
    await expect(lastRow).toHaveFocus();
    await waitFor(() => {
        const regionRect = region.getBoundingClientRect();
        const rowRect = lastRow.getBoundingClientRect();
        expect(rowRect.top).toBeGreaterThanOrEqual(regionRect.top - 1);
        expect(rowRect.bottom).toBeLessThanOrEqual(regionRect.bottom + 1);
    });
    const header = canvasElement.querySelector('.plus-waterfall__header');
    await expect(header.getBoundingClientRect().top, 'the axis stays in view').toBeCloseTo(region.getBoundingClientRect().top, 0);
};

export const Minutes = () => (
    <div style={frame}>
        <Waterfall
            label="Multi-minute batch run"
            items={[
                {
                    value: 'batch',
                    label: 'Import weekly grades',
                    start: 0,
                    duration: 165000,
                    children: [
                        { value: 'fetch', label: 'Fetch rosters', start: 0, duration: 24000 },
                        { value: 'score', label: 'Calculate averages', start: 24000, duration: 96000 },
                        { value: 'sync', label: 'Sync gradebook', start: 120000, duration: 45000 },
                    ],
                },
            ]}
            defaultExpanded={['batch']}
        />
    </div>
);

export const Narrow = () => (
    <div style={{ maxWidth: '320px' /* demo frame */ }}>
        <Waterfall
            label="Narrow trace"
            items={answerItems}
            defaultExpanded={['answer', 'look-up']}
        />
    </div>
);

Narrow.play = async ({ canvasElement }) => {
    const container = canvasElement.querySelector('.plus-waterfall');
    await expect(container.scrollWidth, 'nothing wider than container').toBeLessThanOrEqual(container.clientWidth);

    const planRow = within(canvasElement).getByRole('row', { name: /^Plan/ });
    const nameCell = planRow.querySelector('.plus-waterfall__name');
    const bar = planRow.querySelector('.plus-waterfall__bar');
    const zeroTick = canvasElement.querySelector('.plus-waterfall__tick');

    await expect(bar.getBoundingClientRect().top, 'bar sits under its name').toBeGreaterThanOrEqual(
        nameCell.getBoundingClientRect().bottom - 1,
    );
    await expect(bar.getBoundingClientRect().left, 'bar left is not left of 0 tick').toBeGreaterThanOrEqual(
        zeroTick.getBoundingClientRect().left - 1,
    );
};

export const InStaticTableCell = () => (
    <StaticTable
        headers={['Task', { text: 'Trace', width: '379px' }]}
        rows={[
            ['Answer a question', <Waterfall label="Answer trace" items={answerItems} />],
        ]}
    />
);

/** Waterfall fills a Static table cell instead of collapsing to 0px. */
InStaticTableCell.play = async ({ canvasElement }) => {
    const waterfall = canvasElement.querySelector('.plus-waterfall');
    const cell = canvasElement.querySelectorAll('.plus-table td')[1];
    const inner = cell.querySelector('.plus-table-cell-inner');
    await expect(
        waterfall.getBoundingClientRect().width,
        "Waterfall's width is close to the cell's inner width",
    ).toBeCloseTo(inner.getBoundingClientRect().width, 0);
};

export const Interactive = (args) => (
    <div style={frame}>
        <Waterfall
            items={answerItems}
            defaultExpanded={['answer', 'look-up']}
            {...args}
        />
    </div>
);

Interactive.args = {
    label: 'Answer a question',
    isLoading: false,
    loadingLabel: 'Loading steps',
};

export const BranchClosingFocusRecovery = () => {
    const [expanded, setExpanded] = React.useState(['a']);
    const items = [
        {
            value: 'a',
            label: 'Algebra',
            start: 0,
            duration: 9,
            children: [{ value: 's', label: 'Slope', start: 0, duration: 4 }],
        },
        { value: 'b', label: 'Biology', start: 4, duration: 2 },
    ];
    return (
        <div>
            {/* raw-button: a plain control for the focus test */}
            <button type="button" data-testid="open-button" onClick={() => setExpanded(['a'])}>
                Open branch
            </button>
            {/* raw-button: a plain control for the focus test */}
            <button type="button" data-testid="outside-button">
                Outside
            </button>
            <Waterfall
                label="Lessons"
                items={items}
                expanded={expanded}
                onExpandedChange={setExpanded}
            />
            {/* raw-button: a plain control for the focus test */}
            <button type="button" data-testid="close-button" onClick={() => setExpanded([])}>
                Close branch
            </button>
        </div>
    );
};

BranchClosingFocusRecovery.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const outside = canvas.getByTestId('outside-button');
    const closeBtn = canvas.getByTestId('close-button');
    const slope = canvas.getByRole('row', { name: /Slope/ });
    const algebra = canvas.getByRole('row', { name: /Algebra/ });

    slope.focus();
    await expect(slope).toHaveFocus();

    closeBtn.click();

    // Focus must move to the parent row (its trigger) as soon as it closes
    await waitFor(async () => {
        await expect(algebra).toHaveFocus();
    });

    // Test keyboard navigation on the recovered parent row
    await userEvent.keyboard('{ArrowDown}');
    const biology = canvas.getByRole('row', { name: /Biology/ });
    await expect(biology).toHaveFocus();

    // Someone who has moved on keeps their place when the branch closes under them
    canvas.getByTestId('open-button').click();
    const child = await canvas.findByRole('row', { name: /Slope/ });
    child.focus();
    outside.focus();
    canvas.getByTestId('close-button').click();
    await waitFor(() => expect(canvas.queryByRole('row', { name: /Slope/ })).toBeNull());
    await expect(outside).toHaveFocus();
};

export const StepRemovalFocusRecovery = () => {
    const [shown, setShown] = React.useState([1, 2, 3]);
    const items = shown.map((i) => ({
        id: `e${i}`,
        value: `e${i}`,
        label: `Step ${i}`,
        start: i,
        duration: 1,
    }));
    return (
        <div>
            {/* raw-button: a plain control for the focus test */}
            <button type="button" data-testid="outside-button" onClick={() => setShown([])}>
                Outside
            </button>
            <Waterfall label="Run" items={items} />
            {/* raw-button: a plain control for the focus test */}
            <button type="button" data-testid="remove-button" onClick={() => setShown((all) => all.slice(0, -1))}>
                Remove Step 3
            </button>
            {/* raw-button: a plain control for the focus test */}
            <button type="button" data-testid="remove-first-button" onClick={() => setShown((all) => all.slice(1))}>
                Remove Step 1
            </button>
        </div>
    );
};

StepRemovalFocusRecovery.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const outside = canvas.getByTestId('outside-button');
    const removeBtn = canvas.getByTestId('remove-button');
    const step3 = canvas.getByRole('row', { name: /Step 3/ });

    step3.focus();
    await expect(step3).toHaveFocus();

    // Keyboard arrow moves between rows
    await userEvent.keyboard('{ArrowUp}');
    const step2 = canvas.getByRole('row', { name: /Step 2/ });
    await expect(step2).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}');
    await expect(step3).toHaveFocus();

    removeBtn.click();

    // Focus must recover to the remaining step (Step 2)
    await waitFor(async () => {
        await expect(step2).toHaveFocus();
    });

    // Removing the first of two hands focus to the one that followed it
    const step1 = canvas.getByRole('row', { name: /Step 1/ });
    step1.focus();
    canvas.getByTestId('remove-first-button').click();
    await waitFor(async () => {
        await expect(step2).toHaveFocus();
    });

    // Focus outside the waterfall must NOT be taken
    outside.focus();
    await expect(outside).toHaveFocus();
    outside.click();
    await expect(outside).toHaveFocus();
};

