import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import SessionReflectionsTable from '@/flows/admin/session-view/SessionReflectionsTable.jsx';
import { emailOf, JUST_ENDED, LIVE_ID, PAST_DUE, recordOf } from '@/flows/admin/session-view/sessionViewFixtures.js';
import { SESSIONS } from '@/flows/admin/sessions/scheduleFixtures.js';
import { REFLECTIONS } from '@/flows/admin/sessions/reflectionFixtures.js';
import { reflectionRows } from '@/flows/admin/session-view/sessionViewModel.js';
import * as stories from './SessionReflectionsTable.stories.jsx';

const session = SESSIONS.find((s) => s.id === LIVE_ID);
const rowsAt = (now) => reflectionRows(session, { record: recordOf(session, now), reflections: REFLECTIONS, now });
const Q = '[data-testid="session-reflections"]';

export const ANATOMY = [
    { label: 'Summary', selector: `${Q} .plus-container-section-description`, component: 'Page-specific', description: 'How many are submitted, and when they are due', side: 'start', at: 'middle' },
    { label: 'Tutor', selector: `${Q} tbody tr:first-child td:first-child`, component: 'Avatar, DynamicTable', description: 'Opens the reflection in a Panel once it is submitted', side: 'start', at: 'middle' },
    { label: 'Status', selector: `${Q} tbody tr:nth-child(2) td:nth-child(2)`, component: 'StatusTag', description: 'Submitted, Not submitted, or Overdue after 24 hours', side: 'top', at: 'middle' },
    { label: 'Contact', selector: `${Q} tbody tr:nth-child(2) td:last-child`, component: 'LinkButton', description: 'An email to a tutor who still owes theirs', side: 'end', at: 'middle' },
];

export const RULES = [
    'A reflection is due 24 hours after the session ends. After that the row says Overdue.',
    'Tutors who called off or were absent owe nothing, so they are not listed.',
    'Only a submitted reflection opens. It is here to read: the tutor edits their own.',
    'Email shows only for a tutor who still owes one.',
];

const DEFAULT_PROPS = {
    rows: rowsAt(JUST_ENDED),
    isOver: true,
    dueLabel: 'Thu 3:10 PM',
    endsAt: '3:10 PM',
    emailOf,
    onOpenEscalation: fn(),
    onPanelOpenChange: fn(),
    onRetry: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16879:110654"
        part="SessionReflectionsTable"
        statePicker
        flow="Admin"
        component={SessionReflectionsTable}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Admin/Sessions/Session reflections table',
    component: SessionReflectionsTable,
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
    name: 'Session reflections table',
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

export const Due = {
    tags: ['!dev'],
    name: 'Due',
    render: (args) => <SessionReflectionsTable {...args} />,
};

export const Overdue = {
    tags: ['!dev'],
    name: 'Overdue',
    args: { rows: rowsAt(PAST_DUE) },
    render: (args) => <SessionReflectionsTable {...args} />,
};

export const NotEnded = {
    tags: ['!dev'],
    name: 'Not ended yet',
    args: { rows: [], isOver: false },
    render: (args) => <SessionReflectionsTable {...args} />,
};

export const Loading = {
    tags: ['!dev'],
    name: 'Loading',
    args: { status: 'loading' },
    render: (args) => <SessionReflectionsTable {...args} />,
};

export const CouldntLoad = {
    tags: ['!dev'],
    name: 'Couldn’t load',
    args: { status: 'error' },
    render: (args) => <SessionReflectionsTable {...args} />,
};
