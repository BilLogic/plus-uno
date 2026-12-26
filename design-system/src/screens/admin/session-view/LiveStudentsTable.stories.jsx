import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import LiveStudentsTable from '@/flows/admin/session-view/LiveStudentsTable.jsx';
import { LIVE_ID, MIDWAY, recordOf } from '@/flows/admin/session-view/sessionViewFixtures.js';
import { SESSIONS } from '@/flows/admin/sessions/scheduleFixtures.js';
import StudentsPanel from '@/flows/admin/session-view/StudentsPanel.jsx';
import * as stories from './LiveStudentsTable.stories.jsx';

const session = SESSIONS.find((s) => s.id === LIVE_ID);
const groupsAt = (now) => recordOf(session, now).groups.map(({ tutorId, students }) => ({ tutor: session.tutors.find((t) => t.id === tutorId), students }));
const Q = '[data-testid="live-students"]';

export const ANATOMY = [
    { label: 'Summary', selector: `${Q} .plus-container-section-description`, component: 'Page-specific', description: 'Students here out of all of them, and how many are not marked', side: 'start', at: 'middle' },
    { label: 'Tutor', selector: `${Q} tbody tr:nth-child(2) td:first-child`, component: 'Avatar, DynamicTable', description: 'Opens that tutor’s students in a Panel', side: 'start', at: 'middle' },
    { label: 'Marking', selector: `${Q} tbody tr:nth-child(2) td:nth-child(2)`, component: 'StatusTag', description: 'How many students the tutor has not marked, or All marked', side: 'top', at: 'middle' },
    { label: 'Counts', selector: `${Q} tbody tr:nth-child(2) td:nth-child(3)`, component: 'Page-specific', description: 'Here out of all, then late and absent. Late counts as here', side: 'end', at: 'middle' },
];

export const RULES = [
    'Marking comes right after the name, since a tutor who has not marked is what a supervisor looks for. A phone shows it without scrolling.',
    'A student who is late is here too, so Here counts them and Late says how many.',
    'A row opens the tutor’s students: attendance, engagement, goal and note, as far as they are marked.',
    'Before the start, and until the lead assigns students, the table says what will show and when.',
];

const DEFAULT_PROPS = {
    groups: groupsAt(MIDWAY),
    startsAt: '2:10 PM',
    onOpenTutor: fn(),
    onPanelOpenChange: fn(),
    onRetry: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16879:107080"
        part="LiveStudentsTable"
        statePicker
        flow="Admin"
        component={LiveStudentsTable}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Admin/Sessions/Live students table',
    component: LiveStudentsTable,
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
    name: 'Live students table',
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

export const Running = {
    tags: ['!dev'],
    name: 'Running',
    render: (args) => <LiveStudentsTable {...args} />,
};

export const NotAssigned = {
    tags: ['!dev'],
    name: 'Not assigned yet',
    args: { groups: [] },
    render: (args) => <LiveStudentsTable {...args} />,
};

export const BeforeItStarts = {
    tags: ['!dev'],
    name: 'Before it starts',
    args: { groups: [], isBefore: true },
    render: (args) => <LiveStudentsTable {...args} />,
};

export const Loading = {
    tags: ['!dev'],
    name: 'Loading',
    args: { status: 'loading' },
    render: (args) => <LiveStudentsTable {...args} />,
};

export const CouldntLoad = {
    tags: ['!dev'],
    name: 'Couldn’t load',
    args: { status: 'error' },
    render: (args) => <LiveStudentsTable {...args} />,
};

export const TutorsStudents = {
    tags: ['!dev'],
    name: 'A tutor’s students',
    render: () => {
        const { tutor, students } = groupsAt(MIDWAY)[1];
        return <StudentsPanel tutor={tutor} students={students} onOpenTutor={fn()} onPrevious={fn()} onNext={fn()} onClose={fn()} />;
    },
};
