import React from 'react';
import { expect } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import FeedbackStreak from '@/flows/toolkit/feedback/FeedbackStreak.jsx';
import { FEEDBACK_PAGE } from '@/flows/toolkit/feedback/fixtures.js';
import * as stories from './FeedbackStreak.stories.jsx';

const STREAK = '[data-testid="feedback-streak"]';

export const ANATOMY = [
    { label: 'Streak', selector: STREAK, component: 'Page-specific', description: 'The first block under the page title, with no card around it', side: 'top', at: 'start', holds: true },
    { label: 'Flame', selector: `${STREAK} > :first-child`, component: 'Icon', description: 'Orange; marks a streak', side: 'start', at: 'start' },
    { label: 'Headline', selector: `${STREAK} h2`, component: 'Heading', description: '"You have 6 on-time reflections in a row"', side: 'top', at: 'middle' },
    { label: 'Session dots', selector: `${STREAK} [role="img"]`, component: 'Page-specific', description: 'One dot per session: a check when the reflection was on time, an outlined clock when it was late', side: 'end', at: 'middle' },
    { label: 'Summary', selector: `${STREAK} p`, component: 'Page-specific', description: 'Sessions and on-time reflections, then whether the last tip was tried', side: 'end', at: 'end' },
];

export const RULES = [
    'The streak names on-time reflections in a row, within 24 hours, and says "ended with" for an earlier period.',
    'Every dot has a mark, a check or a clock, so a late session never relies on color alone.',
];

const DEFAULT_PROPS = FEEDBACK_PAGE.current.streak;

const renderPage = () => (
    <PartPage
        figmaNode="16379:25438"
        part="FeedbackStreak"
        flow="Toolkit"
        component={FeedbackStreak}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Toolkit/Feedback/Feedback streak',
    component: FeedbackStreak,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
};

/** The full Part page with the six blocks. */
export const PartPageStory = {
    tags: ['!dev'],
    name: 'Feedback streak',
    parameters: {
        redline: { gallery: true },
        a11y: {
            config: {
                // The Part page draws the streak several times (the part, anatomy, states), so their regions share one name.
                rules: [{ id: 'landmark-unique', enabled: false }],
            },
        },
    },
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector(`section[aria-labelledby="heading-the-part"] ${STREAK}`);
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

export const OnAStreak = {
    tags: ['!dev'],
    name: 'On a streak',
    render: (args) => <FeedbackStreak {...args} />,
};

export const NoTipTried = {
    tags: ['!dev'],
    name: 'No tip tried',
    args: { ...FEEDBACK_PAGE.earlier.streak, isEarlier: true },
    render: (args) => <FeedbackStreak {...args} />,
};
