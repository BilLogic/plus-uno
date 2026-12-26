import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import TutorRosterTable from '@/flows/admin/session-view/TutorRosterTable.jsx';
import { BEFORE_ID, CANCELED_ID, emailOf, LIVE_ID, MIDWAY, recordOf } from '@/flows/admin/session-view/sessionViewFixtures.js';
import { SESSIONS } from '@/flows/admin/sessions/scheduleFixtures.js';
import * as stories from './TutorRosterTable.stories.jsx';

const session = (id) => SESSIONS.find((s) => s.id === id);
const Q = '[data-testid="tutor-roster"]';

export const ANATOMY = [
    { label: 'Summary', selector: `${Q} .plus-container-section-description`, component: 'Page-specific', description: 'Tutors coming out of the seats, how many called off, and who leads', side: 'start', at: 'middle' },
    { label: 'Tutor', selector: `${Q} tbody tr:first-child td:first-child`, component: 'Avatar, DynamicTable', description: 'Each tutor on the session, a called-off one included', side: 'start', at: 'middle' },
    { label: 'Role', selector: `${Q} tbody tr:first-child td:nth-child(2)`, component: 'StatusTag', description: 'Lead, Called off, or Can lead while nobody leads; Tutor otherwise', side: 'top', at: 'middle' },
    { label: 'Contact', selector: `${Q} tbody tr:first-child td:last-child`, component: 'LinkButton', description: 'Opens an email to that tutor', side: 'end', at: 'middle' },
];

export const RULES = [
    'Attendance shows once the session starts, as the lead marks it. A supervisor reads it and changes nothing.',
    'A tutor who called off stays in the list, so the gap has a name. They have no attendance.',
    'Can lead shows only while nobody leads. Making one lead is the page’s message, not a row’s button.',
    'Contact is by email or Slack, outside the app. A tutor with no address shows a dash.',
];

const DEFAULT_PROPS = {
    session: session(BEFORE_ID),
    needsLead: true,
    emailOf,
    onRetry: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16879:104037"
        part="TutorRosterTable"
        statePicker
        flow="Admin"
        component={TutorRosterTable}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Admin/Sessions/Tutor roster table',
    component: TutorRosterTable,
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
    name: 'Tutor roster table',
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

export const BeforeItStarts = {
    tags: ['!dev'],
    name: 'Before it starts, no lead',
    render: (args) => <TutorRosterTable {...args} />,
};

export const Running = {
    tags: ['!dev'],
    name: 'Running',
    args: { session: session(LIVE_ID), needsLead: false, attendance: recordOf(session(LIVE_ID), MIDWAY).attendance },
    render: (args) => <TutorRosterTable {...args} />,
};

export const PartlyMarked = {
    tags: ['!dev'],
    name: 'Partly marked',
    args: { session: session(LIVE_ID), needsLead: false, attendance: Object.fromEntries(Object.entries(recordOf(session(LIVE_ID), MIDWAY).attendance).slice(0, 2)) },
    render: (args) => <TutorRosterTable {...args} />,
};

export const Canceled = {
    tags: ['!dev'],
    name: 'Canceled',
    args: { session: session(CANCELED_ID), needsLead: false },
    render: (args) => <TutorRosterTable {...args} />,
};

export const Loading = {
    tags: ['!dev'],
    name: 'Loading',
    args: { status: 'loading' },
    render: (args) => <TutorRosterTable {...args} />,
};

export const CouldntLoad = {
    tags: ['!dev'],
    name: 'Couldn’t load',
    args: { status: 'error' },
    render: (args) => <TutorRosterTable {...args} />,
};
