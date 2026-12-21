import React from 'react';
import { expect } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ReflectionChartsCard from '@/flows/toolkit/reflections/ReflectionChartsCard.jsx';
import { REFLECTIONS_PAGE } from '@/flows/toolkit/fixtures.js';
import * as stories from './ReflectionChartsCard.stories.jsx';

export const ANATOMY = [
    { label: 'Section', selector: '[data-testid="charts-section"]', component: 'Section', description: 'A span of the page under one heading', side: 'top', at: 'start', holds: true },
    { label: 'Heading', selector: '[data-testid="charts-section"] .plus-container-section-title', component: 'Heading', description: '"Past week"', side: 'start', at: 'middle' },
    { label: 'Date range', selector: '[data-testid="charts-section"] .plus-container-section-description', component: 'Page-specific', description: 'Small subtle text: the period the charts cover', side: 'start', at: 'middle' },
    { label: 'Card', selector: '[data-testid="charts-card"]', component: 'Card, minWidth 304, sunken fill', description: 'One chart per card, three across', side: 'top', at: 'middle', holds: true },
    { label: 'Chart title', selector: '[data-testid="charts-card-title"]', component: 'Heading', description: 'Names the chart: Session ratings, Goal progress, Students who need support. Each card ends with a small subtle line: the count of answers and reflections, or who is not listed', side: 'start', at: 'middle' },
    { label: 'Chart caption', selector: '[data-testid="charts-card"] .plus-container-card-description', component: 'Page-specific', description: 'The question the chart answers, in the form\u2019s own words', side: 'start', at: 'middle' },
    { label: 'Session ratings', selector: '[data-testid="chart-session-ratings"]', component: 'LineChart', description: 'The 1 to 5 rating from each session in the period', side: 'start', at: 'end' },
    { label: 'Goal progress', selector: '[data-testid="chart-goal-progress"]', component: 'StackedBarChart', description: 'One answer per student: ahead of goal, on track, needs support; the legend carries the counts', side: 'middle', at: 'end' },
    { label: 'Students who need support', selector: '[data-testid="chart-needs-support"]', component: 'BarChart', description: 'Each student\u2019s count of sessions with "Needs support", out of their sessions', side: 'end', at: 'end' },
];

export const RULES = [
    "The charts use only the tutor's own submitted answers: the session rating and the goal progress for each student.",
    'Students who need support lists the most sessions first, and a darker bar means more.',
];

const renderPage = () => (
    <PartPage
        figmaNode="16379:19395"
        part="ReflectionChartsCard"
        flow="Toolkit"
        component={ReflectionChartsCard}
        stories={stories}
        partWidth="fill"
        defaultProps={{
            pastWeek: REFLECTIONS_PAGE.owed.pastWeek,
        }}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Toolkit/Reflections/Reflection charts card',
    component: ReflectionChartsCard,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: {
        pastWeek: REFLECTIONS_PAGE.owed.pastWeek,
    },
};

/** The full Part page with the six blocks. */
export const PartPageStory = {
    tags: ['!dev'],
    parameters: { redline: { gallery: true } },
    name: 'Reflection charts card',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [data-testid="charts-section"]');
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

export const WithReflectionsOwed = {
    tags: ['!dev'],
    name: 'With reflections owed',
    args: {
        pastWeek: REFLECTIONS_PAGE.owed.pastWeek,
    },
    render: (args) => <ReflectionChartsCard {...args} />,
};

export const CaughtUp = {
    tags: ['!dev'],
    name: 'Caught up',
    args: {
        pastWeek: REFLECTIONS_PAGE.caughtUp.pastWeek,
    },
    render: (args) => <ReflectionChartsCard {...args} />,
};
