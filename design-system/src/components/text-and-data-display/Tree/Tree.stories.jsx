import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { Card } from '@/components';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { withForcedPseudo } from '@/storybook-docs/lib/force-pseudo.js';
import Tree from './Tree';

/**
 * `Tree` -- a list where items open to show the items inside them.
 *
 * THE TEST SEAM IS THIS FILE. The plays assert what a person sees: row height,
 * indent step, caret size, selected fill in every color mode, keyboard focus
 * ring, loading and failed messages, and no horizontal overflow on long labels.
 */
export default {
    title: 'Components/Text and data display/Tree',
    component: Tree,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: 'A list where items open to show the items inside them.',
            },
        },
    },
    argTypes: {
        items: { table: { disable: true }, control: false },
        label: { control: 'text', table: { category: 'Content' } },
        checkable: { control: 'boolean', table: { category: 'Behavior' } },
        disabled: { control: 'boolean', table: { category: 'Behavior' } },
        loadingLabel: { control: 'text', table: { category: 'Content' } },
        className: { control: false, table: { disable: true } },
    },
};

const px = (value) => Number.parseFloat(value);

const lessonItems = [
    {
        value: 'motivation-to-learn',
        label: 'Motivation to Learn',
        elemAfter: '3',
        children: [
            { value: 'fostering-curiosity', label: 'Fostering Curiosity' },
            { value: 'goal-setting', label: 'Goal Setting' },
            { value: 'supporting-autonomy', label: 'Supporting Autonomy' },
        ],
    },
    {
        value: 'build-relationships',
        label: 'Build Relationships',
        elemAfter: '4',
        children: [
            { value: 'getting-to-know-students', label: 'Getting to Know Students' },
            { value: 'establishing-norms', label: 'Establishing Norms' },
            { value: 'generating-trust', label: 'Generating Trust' },
            { value: 'engaging-caregivers', label: 'Engaging Caregivers & Families' },
        ],
    },
    {
        value: 'understand-content',
        label: 'Understand Content',
        elemAfter: '7',
        children: [
            { value: 'activating-prior-knowledge', label: 'Activating Prior Knowledge' },
            { value: 'checking-for-understanding', label: 'Checking for Understanding' },
            { value: 'chunking-new-ideas', label: 'Chunking New Ideas' },
            { value: 'modeling-thinking', label: 'Modeling Thinking' },
            { value: 'pacing-explanations', label: 'Pacing Explanations' },
            { value: 'connecting-concepts', label: 'Connecting Concepts' },
            { value: 'summarizing-takeaways', label: 'Summarizing Takeaways' },
        ],
    },
    {
        value: 'understand-bias',
        label: 'Understand Bias',
        elemAfter: '4',
        children: [
            { value: 'noticing-assumptions', label: 'Noticing Assumptions' },
            { value: 'examining-expectations', label: 'Examining Expectations' },
            { value: 'broadening-examples', label: 'Broadening Examples' },
            { value: 'reflecting-on-feedback', label: 'Reflecting on Feedback' },
        ],
    },
];

const frame = { maxWidth: '360px' /* demo frame */ };

export const InUse = () => {
    const [value, setValue] = useState('generating-trust');
    return (
        <Card surface="default">
            <Tree
                label="Lessons by skill"
                items={lessonItems}
                value={value}
                onValueChange={setValue}
                defaultExpanded={['build-relationships']}
            />
        </Card>
    );
};

InUse.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const parentRow = canvas.getByRole('treeitem', { name: /^Build Relationships/ });
    const childRow = canvas.getByRole('treeitem', { name: 'Getting to Know Students' });
    const selectedRow = canvas.getByRole('treeitem', { name: 'Generating Trust' });

    await expect(Math.round(parentRow.getBoundingClientRect().height), 'row height is 32').toBe(32);

    const parentLabel = parentRow.querySelector('.plus-option-row-label');
    const childLabel = childRow.querySelector('.plus-option-row-label');
    await expect(
        childLabel.getBoundingClientRect().left - parentLabel.getBoundingClientRect().left,
        'text steps 20 further in per level',
    ).toBeCloseTo(20, 0);

    const caretIcon = parentRow.querySelector('.plus-option-row-toggle > *');
    await expect(px(getComputedStyle(caretIcon).fontSize), 'caret is 12').toBe(12);

    const indent = childRow.querySelector('.plus-option-row-indent');
    await expect(getComputedStyle(indent).borderLeftStyle, 'no line between levels').toBe('none');

    await expect(selectedRow.querySelector('.plus-option-row-selected-mark'), 'the fill alone marks the row').toBeNull();
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(
            getComputedStyle(selectedRow).backgroundColor,
            `selected fill, ${mode}`,
        ).toBe(token('--ds-background-selected'));
    });
};

export const Hovered = () => (
    <div style={frame}>
        <Tree label="Lessons by skill" items={lessonItems} />
    </div>
);

Hovered.play = async ({ canvasElement }) => {
    const row = within(canvasElement).getByRole('treeitem', { name: /^Motivation to Learn/ });
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(
            withForcedPseudo(row, ':hover', () => getComputedStyle(row).backgroundColor),
            `hover fill, ${mode}`,
        ).toBe(token('--ds-background-neutral-subtle-hovered'));
    });
};

export const Focused = () => (
    <div style={frame}>
        <Tree label="Lessons by skill" items={lessonItems} />
    </div>
);

Focused.play = async ({ canvasElement }) => {
    await userEvent.tab();
    const firstRow = within(canvasElement).getByRole('treeitem', { name: /^Motivation to Learn/ });
    await expect(firstRow).toHaveFocus();
    await expect(getComputedStyle(firstRow).outlineStyle, 'ring on keyboard focus').toBe('solid');
};

export const Selected = () => (
    <div style={frame}>
        <Tree
            label="Lessons by skill"
            items={lessonItems}
            defaultExpanded={['build-relationships']}
            defaultValue="generating-trust"
        />
    </div>
);

Selected.play = async ({ canvasElement }) => {
    const selectedRow = within(canvasElement).getByRole('treeitem', { name: 'Generating Trust' });
    await expect(selectedRow.querySelector('.plus-option-row-selected-mark'), 'the fill alone marks the row').toBeNull();
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(
            getComputedStyle(selectedRow).backgroundColor,
            `selected fill, ${mode}`,
        ).toBe(token('--ds-background-selected'));
    });
};

const disabledItems = [
    { value: 'getting-to-know-students', label: 'Getting to Know Students' },
    { value: 'establishing-norms', label: 'Establishing Norms', disabled: true },
    { value: 'generating-trust', label: 'Generating Trust' },
];

export const Disabled = () => (
    <div style={frame}>
        <Tree label="Lessons by skill" items={disabledItems} />
    </div>
);

Disabled.play = async ({ canvasElement }) => {
    const row = within(canvasElement).getByRole('treeitem', { name: 'Establishing Norms' });
    await expect(row).toHaveAttribute('aria-disabled', 'true');
};

export const LoadingItems = () => (
    <div style={frame}>
        <Tree
            label="Lessons by skill"
            items={[
                { value: 'build-relationships', label: 'Build Relationships', children: [] },
                { value: 'understand-content', label: 'Understand Content' },
            ]}
            loadingLabel="Loading lessons"
            loadChildren={() => new Promise(() => {})}
        />
    </div>
);

// Loading happens on a press, so the docs page runs `play` to show it.
LoadingItems.parameters = { docs: { story: { autoplay: true } } };

LoadingItems.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Docs examples have `pointer-events: none`, so the press skips that check.
    await userEvent.click(canvas.getByRole('treeitem', { name: /^Build Relationships/ }), { pointerEventsCheck: 0 });
    await waitFor(() => expect(canvasElement.querySelector('.plus-tree-message')).toHaveTextContent('Loading lessons'));
    const row = canvas.getByRole('treeitem', { name: /^Build Relationships/ });
    // Measured from the center: the box of a spinning spinner changes with its angle.
    const spinner = canvasElement.querySelector('.plus-spinner');
    const box = spinner.getBoundingClientRect();
    await expect(
        (box.left + box.width / 2 - spinner.offsetWidth / 2) - row.getBoundingClientRect().left,
        'the message steps in one level',
    ).toBeCloseTo(40, 0);
};

export const FailedToLoad = () => (
    <div style={frame}>
        <Tree
            label="Lessons by skill"
            items={[
                { value: 'build-relationships', label: 'Build Relationships', children: [] },
                { value: 'understand-content', label: 'Understand Content' },
            ]}
            loadChildren={() => Promise.reject(new Error('Network error'))}
        />
    </div>
);

FailedToLoad.parameters = { docs: { story: { autoplay: true } } };

FailedToLoad.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Docs examples have `pointer-events: none`, so the press skips that check.
    await userEvent.click(canvas.getByRole('treeitem', { name: /^Build Relationships/ }), { pointerEventsCheck: 0 });
    await waitFor(() => expect(canvas.getByText('Didn’t load.')).toBeVisible());
};

export const WithCheckboxes = () => (
    <div style={frame}>
        <Tree
            label="Lessons by skill"
            items={lessonItems}
            checkable
            defaultExpanded={['build-relationships']}
            defaultChecked={['getting-to-know-students']}
        />
    </div>
);

const nestedItems = [
    {
        value: 'lessons',
        label: 'Lessons',
        children: [
            {
                value: 'relationships',
                label: 'Relationships',
                children: [
                    { value: 'norms-and-trust', label: 'Norms and Trust' },
                ],
            },
        ],
    },
];

export const Nested = () => (
    <div style={frame}>
        <Tree
            label="Lessons by skill"
            items={nestedItems}
            defaultExpanded={['lessons', 'relationships']}
        />
    </div>
);

Nested.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const level1 = canvas.getByRole('treeitem', { name: 'Lessons' }).querySelector('.plus-option-row-label');
    const level2 = canvas.getByRole('treeitem', { name: 'Relationships' }).querySelector('.plus-option-row-label');
    const level3 = canvas.getByRole('treeitem', { name: 'Norms and Trust' }).querySelector('.plus-option-row-label');
    await expect(level2.getBoundingClientRect().left - level1.getBoundingClientRect().left).toBeCloseTo(20, 0);
    await expect(level3.getBoundingClientRect().left - level2.getBoundingClientRect().left).toBeCloseTo(20, 0);
};

export const LongText = () => (
    <div style={{ maxWidth: '240px' /* demo frame */ }}>
        <Tree
            label="Lessons by skill"
            items={[
                {
                    value: 'build-relationships',
                    label: 'Build Relationships Across Every Classroom and Advisory Group',
                    children: [
                        {
                            value: 'getting-to-know-students',
                            label: 'Getting to Know Students Through Weekly Check-Ins and Reflections',
                        },
                    ],
                },
            ]}
            defaultExpanded={['build-relationships']}
        />
    </div>
);

LongText.play = async ({ canvasElement }) => {
    const tree = within(canvasElement).getByRole('tree');
    await expect(tree.scrollWidth, 'nothing overflows').toBeLessThanOrEqual(tree.clientWidth);
    const rows = within(tree).getAllByRole('treeitem');
    for (const row of rows) {
        await expect(row.scrollWidth, 'row does not overflow').toBeLessThanOrEqual(row.clientWidth);
    }
};

export const Interactive = (args) => (
    <div style={frame}>
        <Tree
            items={lessonItems}
            defaultExpanded={['build-relationships']}
            {...args}
        />
    </div>
);

Interactive.args = {
    label: 'Lessons by skill',
    checkable: false,
    disabled: false,
    loadingLabel: 'Loading items',
};

export const BranchClosingFocusRecovery = () => {
    const [expanded, setExpanded] = React.useState(['a']);
    const items = [
        {
            value: 'a',
            label: 'Algebra',
            children: [{ value: 's', label: 'Slope' }],
        },
        { value: 'b', label: 'Biology' },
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
            <Tree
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
    const slope = canvas.getByRole('treeitem', { name: /Slope/ });
    const algebra = canvas.getByRole('treeitem', { name: /Algebra/ });

    // Focus starts in the child row
    slope.focus();
    await expect(slope).toHaveFocus();

    // Close the branch
    closeBtn.click();

    // Focus must move to the parent row (its trigger) as soon as it closes
    await waitFor(async () => {
        await expect(algebra).toHaveFocus();
    });

    // Test keyboard navigation on the recovered parent row
    await userEvent.keyboard('{ArrowDown}');
    const biology = canvas.getByRole('treeitem', { name: /Biology/ });
    await expect(biology).toHaveFocus();

    // Someone who has moved on keeps their place when the branch closes under them
    canvas.getByTestId('open-button').click();
    const child = await canvas.findByRole('treeitem', { name: /Slope/ });
    child.focus();
    outside.focus();
    canvas.getByTestId('close-button').click();
    await waitFor(() => expect(canvas.queryByRole('treeitem', { name: /Slope/ })).toBeNull());
    await expect(outside).toHaveFocus();
};

