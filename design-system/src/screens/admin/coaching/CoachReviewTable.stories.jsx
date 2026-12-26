import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import CoachReviewTable from '@/flows/admin/coaching/CoachReviewTable.jsx';
import { WRAPS, WRAPS_NOW } from '@/flows/admin/coaching/feedbackFixtures.js';
import { NOW } from '@/flows/admin/coaching/reviewFixtures.js';
import { useFeedback } from '@/flows/admin/coaching/useFeedback.jsx';
import * as stories from './CoachReviewTable.stories.jsx';

/** The Part with what the page keeps for it, so a choice made here shows. */
const HeldCoachReviewTable = (props) => {
    const held = useFeedback({ wraps: WRAPS });
    return <CoachReviewTable {...props} held={held} />;
};
const { held: _held, ...shownPropTypes } = CoachReviewTable.propTypes;
HeldCoachReviewTable.propTypes = shownPropTypes;
HeldCoachReviewTable.__docgenInfo = CoachReviewTable.__docgenInfo;

const Q = '[data-testid="coach-reviews"]';

export const ANATOMY = [
    { label: 'Accept all ready', selector: `${Q} .plus-container-section-header .plus-btn, ${Q} .plus-section-row__actions .plus-btn`, component: 'Button', description: 'Accepts everything that does not need a look', side: 'end', at: 'middle' },
    { label: 'Search', selector: `${Q} .plus-search-field`, component: 'SearchField, compact', description: 'Searches suggestions and tutors', side: 'start', at: 'middle' },
    { label: 'Filters', selector: `${Q} button:has(.plus-filter-btn__label)`, component: 'FilterButton, PopupSelect', description: 'Group by suggestion or tutor, and Status', side: 'top', at: 'middle' },
    { label: 'Row link', selector: `${Q} tbody a`, component: 'DynamicTable row link', description: 'What the tutor would read; opens the Panel', side: 'start', at: 'middle' },
    { label: 'Needs a look', selector: `${Q} tbody .plus-status`, component: 'StatusTag', description: 'The AI is unsure, or the words may land badly', side: 'end', at: 'middle' },
    { label: 'Tutors', selector: `${Q} tbody .plus-avatar-group`, component: 'AvatarGroup', description: 'Who gets this suggestion', side: 'bottom', at: 'middle' },
];

export const RULES = [
    'Nothing reaches a tutor before a supervisor accepts it.',
    'Grouped by suggestion or by tutor, the items are the same, so a choice made in one shows in the other.',
    'Accept all ready leaves out what needs a look, and says how many are left.',
    'Editing a suggestion changes it for everyone who gets it. A tutor can be left out.',
    'Before the drafts are written, the page says when they will be ready and how the last ones went.',
];

const DEFAULT_PROPS = {
    now: WRAPS_NOW,
    onRetry: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16879:176788"
        part="CoachReviewTable"
        statePicker
        flow="Admin"
        component={HeldCoachReviewTable}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Admin/Coaching/Coach review table',
    component: CoachReviewTable,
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
    name: 'Coach review table',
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
    name: 'By suggestion',
    render: (args) => <HeldCoachReviewTable {...args} />,
};

export const ByTutor = {
    tags: ['!dev'],
    name: 'By tutor',
    args: { defaultGroup: 'tutor' },
    render: (args) => <HeldCoachReviewTable {...args} />,
};

export const SuggestionOpen = {
    tags: ['!dev'],
    name: 'One suggestion open',
    args: { defaultSelectedId: 'quiet-minutes' },
    render: (args) => <HeldCoachReviewTable {...args} />,
};

export const TutorOpen = {
    tags: ['!dev'],
    name: 'One tutor open',
    args: { defaultGroup: 'tutor', defaultSelectedId: 'Ben Adler' },
    render: (args) => <HeldCoachReviewTable {...args} />,
};

export const DraftsNotReady = {
    tags: ['!dev'],
    name: 'Drafts not ready',
    args: { now: NOW },
    render: (args) => <HeldCoachReviewTable {...args} />,
};

export const NoMatch = {
    tags: ['!dev'],
    name: 'No match',
    args: { defaultSearch: 'Zebra' },
    render: (args) => <HeldCoachReviewTable {...args} />,
};

export const Loading = {
    tags: ['!dev'],
    name: 'Loading',
    args: { status: 'loading' },
    render: (args) => <HeldCoachReviewTable {...args} />,
};

export const CouldntLoad = {
    tags: ['!dev'],
    name: 'Couldn’t load',
    args: { status: 'error' },
    render: (args) => <HeldCoachReviewTable {...args} />,
};
