import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ReflectionDueCard from '@/flows/toolkit/reflections/ReflectionDueCard.jsx';
import * as stories from './ReflectionDueCard.stories.jsx';

export const ANATOMY = [
    { label: 'Card', selector: '[data-testid="due-banner"]', component: 'Card', description: 'Raised container; the page-specific row inside it is not a DS component', side: 'top', at: 'start', holds: true },
    { label: 'Heading', selector: '[data-testid="due-banner"] .plus-container-card-title', component: 'Heading', description: '"4 reflections to write": the owed count', side: 'start', at: 'middle' },
    { label: 'Next and oldest', selector: '[data-testid="due-banner"] .plus-container-card-description', component: 'Page-specific', description: 'Small subtle text: the reflection Write reflection opens and when it is due, then the oldest one owed', side: 'start', at: 'middle' },
    { label: 'Meter label', selector: '[data-testid="due-banner-meter-label"]', component: 'Page-specific', description: '"Written within 24 hours" and the count, "4 of 8"', side: 'top', at: 'middle' },
    { label: 'Meter', selector: '[data-testid="due-banner"] [role="meter"]', component: 'Page-specific', description: 'Share of reflections written within 24 hours', side: 'top', at: 'end' },
    { label: 'Write reflection', selector: '[data-testid="due-banner-write-button"]', component: 'Button, primary', description: 'The one action; opens the reflection form', side: 'end', at: 'middle' },
];

export const RULES = [
    'The first sentence names the reflection the button opens; the oldest follows only when it is another one.',
    'The meter counts reflections written within 24 hours of the session ending.',
    '90% is the target; below 90% the meter stays neutral, never red.',
    'On Caught up the primary button is removed so the card has no action, and the title stands alone.',
    'A new tutor sees the card as an example: one reflection, tagged Example, with no meter and no button.',
];

const renderPage = () => (
    <PartPage
        figmaNode="16379:21094"
        part="ReflectionDueCard"
        flow="Toolkit"
        component={ReflectionDueCard}
        stories={stories}
        partWidth="fill"
        defaultProps={{
            owedCount: 4,
            nextOwed: { date: 'Wed, Nov 18', due: 'Due in 5 h' },
            oldestOwed: { date: 'Tue, Nov 3' },
            onTime: { written: 4, of: 8 },
            onWriteReflection: fn(),
        }}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Toolkit/Reflections/Reflection due card',
    component: ReflectionDueCard,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: {
        owedCount: 4,
        nextOwed: { date: 'Wed, Nov 18', due: 'Due in 5 h' },
        oldestOwed: { date: 'Tue, Nov 3' },
        onTime: { written: 4, of: 8 },
        onWriteReflection: fn(),
    },
};

/** The full Part page with the six blocks. */
export const PartPageStory = {
    tags: ['!dev'],
    parameters: { redline: { gallery: true } },
    name: 'Reflection due card',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [data-testid="due-banner"]');
        expect(livePart).not.toBeNull();
        expect(livePart.getBoundingClientRect().width).toBeGreaterThanOrEqual(100);

        const propsBlock = canvasElement.querySelector('[data-testid="part-properties"]');
        expect(propsBlock).not.toBeNull();
        const hasRow = propsBlock.querySelector('tbody tr, tr');
        const hasGapRow = propsBlock.querySelector('.plus-docs-gap-row');
        expect(hasRow || hasGapRow, 'Properties block has either a row or the gap row').toBeTruthy();
    },
};

/* ---------- Declared state stories for the Part ---------- */

export const Owed = {
    tags: ['!dev'],
    name: 'Owed',
    args: {
        owedCount: 4,
        nextOwed: { date: 'Wed, Nov 18', due: 'Due in 5 h' },
        oldestOwed: { date: 'Tue, Nov 3' },
        onTime: { written: 4, of: 8 },
    },
    render: (args) => <ReflectionDueCard {...args} />,
};

export const CaughtUp = {
    tags: ['!dev'],
    name: 'Caught up',
    args: {
        owedCount: 0,
        oldestOwed: null,
        onTime: { written: 5, of: 9 },
    },
    render: (args) => <ReflectionDueCard {...args} />,
};

/** One owed: the oldest is the one the button opens, so it is named once. */
export const OneToWrite = {
    tags: ['!dev'],
    name: 'One to write',
    args: {
        owedCount: 1,
        nextOwed: { date: 'Wed, Nov 18', due: 'Due in 5 h' },
        oldestOwed: { date: 'Wed, Nov 18' },
        onTime: { written: 4, of: 5 },
    },
    render: (args) => <ReflectionDueCard {...args} />,
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('heading', { name: '1 reflection to write' })).toBeInTheDocument();
        await expect(canvas.getByText('Next is Wed, Nov 18, due in 5 h.')).toBeInTheDocument();
    },
};

/** Every one owed is past 24 hours: the button opens the oldest, and the card says it is overdue. */
export const NextIsOverdue = {
    tags: ['!dev'],
    name: 'Next is overdue',
    args: {
        owedCount: 3,
        nextOwed: { date: 'Tue, Nov 3', due: 'Overdue' },
        oldestOwed: { date: 'Tue, Nov 3' },
        onTime: { written: 5, of: 9 },
    },
    render: (args) => <ReflectionDueCard {...args} />,
    play: async ({ canvas }) => {
        await expect(canvas.getByText('Next is Tue, Nov 3, overdue.')).toBeInTheDocument();
    },
};

/** A new tutor's example: tagged, with nothing to press and nothing measured. */
export const Example = {
    tags: ['!dev'],
    name: 'Example, for a new tutor',
    args: {
        owedCount: 1,
        nextOwed: { date: 'Wed, Nov 18', due: 'Due in 5 h' },
        oldestOwed: null,
        onTime: undefined,
        isExample: true,
    },
    render: (args) => <ReflectionDueCard {...args} />,
    play: async ({ canvas }) => {
        await expect(canvas.getByText('Example')).toBeInTheDocument();
        await expect(canvas.queryByRole('button')).toBeNull();
        await expect(canvas.queryByRole('meter')).toBeNull();
    },
};
