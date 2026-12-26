import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import FollowUpsTable from '@/flows/admin/coaching/FollowUpsTable.jsx';
import { FOLLOW_UPS } from '@/flows/admin/coaching/feedbackFixtures.js';
import { NOW } from '@/flows/admin/coaching/reviewFixtures.js';
import { useFollowUps } from '@/flows/admin/coaching/useFollowUps.jsx';
import * as stories from './FollowUpsTable.stories.jsx';

/** The Part with what the page keeps for it, so a choice made here shows. */
const HeldFollowUpsTable = ({ followUps = FOLLOW_UPS, ...props }) => {
    const follow = useFollowUps({ followUps, now: NOW });
    return <FollowUpsTable {...props} follow={follow} />;
};
const { follow: _follow, ...shownPropTypes } = FollowUpsTable.propTypes;
HeldFollowUpsTable.propTypes = shownPropTypes;
HeldFollowUpsTable.__docgenInfo = FollowUpsTable.__docgenInfo;

const Q = '[data-testid="follow-ups"]';

export const ANATOMY = [
    { label: 'Search', selector: `${Q} .plus-search-field`, component: 'SearchField, compact', description: 'Searches tutors and follow-ups', side: 'start', at: 'middle' },
    { label: 'Filters', selector: `${Q} button:has(.plus-filter-btn__label)`, component: 'FilterButton, PopupSelect', description: 'Status and Type', side: 'top', at: 'middle' },
    { label: 'Follow-up', selector: `${Q} tbody td:nth-child(2)`, component: 'DynamicTable', description: 'What to try next, and why', side: 'start', at: 'middle' },
    { label: 'Flags since', selector: `${Q} tbody td:nth-child(6)`, component: 'StatusTag', description: 'Whether the same flags went up, down or stayed since the advice', side: 'bottom', at: 'middle' },
    { label: 'Action', selector: `${Q} tbody td:last-child button`, component: 'RowAction', description: 'Assign, Send or Remind; each opens its Modal', side: 'end', at: 'middle' },
];

export const RULES = [
    'A tutor shows here when the same thing is flagged again after they got advice on it.',
    'A note goes on Slack now, in the Friday digest by email, or with the next coach review. There are no messages in the app.',
    'A tutor gets up to 3 notes a week, and the Modal says how many they have had.',
    'A lesson has a due date, and can go to other tutors with the same flags.',
    'Something sent today needs no reminder yet.',
];

const DEFAULT_PROPS = {
    now: NOW,
    onRetry: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16879:177419"
        part="FollowUpsTable"
        statePicker
        flow="Admin"
        component={HeldFollowUpsTable}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Admin/Coaching/Follow-ups table',
    component: FollowUpsTable,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderPage },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
};

/** The full Part page with the six blocks. */
export const PartPageStory = {
    name: 'Follow-ups table',
    tags: ['!dev'],
    parameters: {
        redline: { gallery: true },
        a11y: {
            config: {
                // The Part page draws the part several times (the part, anatomy, states), so its landmarks share one name.
                rules: [{ id: 'landmark-unique', enabled: false }],
            },
        },
    },
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector(`section[aria-labelledby="heading-the-part"] ${Q}`);
        expect(livePart).not.toBeNull();
        expect(livePart.getBoundingClientRect().width).toBeGreaterThanOrEqual(100);
        expect(canvasElement.querySelector('[data-testid="part-properties"]')).not.toBeNull();
        await anatomyPartsAreWhole(canvasElement, ANATOMY);
    },
};

/* ---------- Declared state stories for the Part ---------- */

export const Default = {
    tags: ['!dev'],
    name: 'All',
    render: (args) => <HeldFollowUpsTable {...args} />,
};

export const AssignALesson = {
    tags: ['!dev'],
    name: 'Assign a lesson',
    args: { defaultOpenId: 'marcus' },
    render: (args) => <HeldFollowUpsTable {...args} />,
};

export const SendANote = {
    tags: ['!dev'],
    name: 'Send a note',
    args: { defaultOpenId: 'ada' },
    render: (args) => <HeldFollowUpsTable {...args} />,
};

export const None = {
    tags: ['!dev'],
    name: 'No follow-ups',
    args: { followUps: [] },
    render: (args) => <HeldFollowUpsTable {...args} />,
};

export const NoMatch = {
    tags: ['!dev'],
    name: 'No match',
    args: { defaultSearch: 'Zebra' },
    render: (args) => <HeldFollowUpsTable {...args} />,
};

export const Loading = {
    tags: ['!dev'],
    name: 'Loading',
    args: { status: 'loading' },
    render: (args) => <HeldFollowUpsTable {...args} />,
};

export const CouldntLoad = {
    tags: ['!dev'],
    name: 'Couldn’t load',
    args: { status: 'error' },
    render: (args) => <HeldFollowUpsTable {...args} />,
};
