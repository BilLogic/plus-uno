import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ReflectionDueCard from '@/flows/toolkit/reflections/ReflectionDueCard.jsx';
import * as stories from './ReflectionDueCard.stories.jsx';

export const ANATOMY = [
    { label: 'Card', selector: '[data-testid="due-banner"]', component: 'Card', description: 'Raised container; the page-specific row inside it is not a DS component', side: 'top', at: 'start', holds: true },
    { label: 'Heading', selector: '[data-testid="due-banner"] .plus-container-card-title', component: 'Heading', description: '"4 reflections to write": the owed count', side: 'start', at: 'middle' },
    { label: 'Oldest date', selector: '[data-testid="due-banner"] .plus-container-card-description', component: 'Page-specific', description: 'Small subtle text: the oldest owed session and its school', side: 'start', at: 'middle' },
    { label: 'Meter label', selector: '[data-testid="due-banner-meter-label"]', component: 'Page-specific', description: '"Written within 24 hours" and the count, "4 of 8"', side: 'top', at: 'middle' },
    { label: 'Meter', selector: '[data-testid="due-banner"] [role="meter"]', component: 'Page-specific', description: 'Share of reflections written within 24 hours', side: 'top', at: 'end' },
    { label: 'Write reflection', selector: '[data-testid="due-banner-write-button"]', component: 'Button, primary', description: 'The one action; opens the reflection form', side: 'end', at: 'middle' },
];

export const RULES = [
    'The meter counts reflections written within 24 hours of the session ending.',
    '90% is the target; below 90% the meter stays neutral, never red.',
    'On Caught up the primary button is removed so the card has no action.',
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
            oldestOwed: { date: 'Tue, Nov 3', school: 'Lincoln Middle' },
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
        oldestOwed: { date: 'Tue, Nov 3', school: 'Lincoln Middle' },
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
        oldestOwed: { date: 'Tue, Nov 3', school: 'Lincoln Middle' },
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
