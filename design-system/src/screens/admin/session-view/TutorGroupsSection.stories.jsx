import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import TutorGroupsSection from '@/flows/admin/session-view/TutorGroupsSection.jsx';
import { LIVE_ID, MIDWAY, recordOf } from '@/flows/admin/session-view/sessionViewFixtures.js';
import { SESSIONS } from '@/flows/admin/sessions/scheduleFixtures.js';
import * as stories from './TutorGroupsSection.stories.jsx';

const session = SESSIONS.find((s) => s.id === LIVE_ID);
const groupsAt = (now) => recordOf(session, now).groups.map(({ tutorId, students }) => ({ tutor: session.tutors.find((t) => t.id === tutorId), students }));
const Q = '[data-testid="tutor-groups"]';

export const ANATOMY = [
    { label: 'Summary', selector: `${Q} .plus-container-section-description`, component: 'Page-specific', description: 'Students, tutors, and the lead who assigned them', side: 'start', at: 'middle' },
    { label: 'Tutor', selector: `${Q} li[data-tutor-group]:first-child .plus-container-card`, component: 'Card', description: 'One card for each tutor, named, with how many of their students are here', side: 'start', at: 'middle' },
    { label: 'Student', selector: `${Q} li[data-tutor-group]:first-child ul li:first-child`, component: 'Page-specific', description: 'A student, with Late, Absent or Not marked when it applies', side: 'end', at: 'middle' },
];

export const RULES = [
    'The lead assigns students in their own view. Here a supervisor reads them.',
    'A student who is here on time shows only a name. Late, Absent and Not marked are said in words.',
    'While nobody in a group is marked, the card says so once and its rows stay plain.',
    'Cards keep one height in a row and take the width they have: five in a row on a wide screen, one on a phone.',
];

const DEFAULT_PROPS = {
    groups: groupsAt(MIDWAY),
    lead: 'Kofi Mensah',
    startsAt: '2:10 PM',
    onRetry: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16879:106707"
        part="TutorGroupsSection"
        statePicker
        flow="Admin"
        component={TutorGroupsSection}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Admin/Sessions/Tutor groups section',
    component: TutorGroupsSection,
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
    name: 'Tutor groups section',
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

export const Assigned = {
    tags: ['!dev'],
    name: 'Assigned',
    render: (args) => <TutorGroupsSection {...args} />,
};

export const NotAssigned = {
    tags: ['!dev'],
    name: 'Not assigned yet',
    args: { groups: [] },
    render: (args) => <TutorGroupsSection {...args} />,
};

export const BeforeItStarts = {
    tags: ['!dev'],
    name: 'Before it starts',
    args: { groups: [], isBefore: true },
    render: (args) => <TutorGroupsSection {...args} />,
};

export const NoLead = {
    tags: ['!dev'],
    name: 'No lead',
    args: { lead: undefined },
    render: (args) => <TutorGroupsSection {...args} />,
};

export const Loading = {
    tags: ['!dev'],
    name: 'Loading',
    args: { status: 'loading' },
    render: (args) => <TutorGroupsSection {...args} />,
};

export const CouldntLoad = {
    tags: ['!dev'],
    name: 'Couldn’t load',
    args: { status: 'error' },
    render: (args) => <TutorGroupsSection {...args} />,
};
