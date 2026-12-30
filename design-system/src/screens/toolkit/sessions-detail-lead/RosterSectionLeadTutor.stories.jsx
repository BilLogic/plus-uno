import React from 'react';
import { expect, fn, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import RosterSectionLeadTutor from '@/flows/toolkit/session/RosterSectionLeadTutor.jsx';
import { LEAD_SESSION, LEAD_SESSION_ABSENT, LEAD_SESSION_BEFORE } from '@/flows/toolkit/session/leadFixtures.js';
import * as stories from './RosterSectionLeadTutor.stories.jsx';


export const ANATOMY = [
    { label: 'Tutors', selector: '.plus-lead-roster > :nth-child(1) h2', component: 'Section', description: 'Every tutor on the session but the lead, with how many', side: 'top', at: 'start' },
    { label: 'Tutor attendance', selector: '[data-cell="tutor-attendance"]', component: 'StatusTag (menu)', description: 'Present (success), Late (warning) or Absent (danger); "Not set" (neutral) until marked', side: 'top', at: 'end' },
    { label: 'Add tutor', selector: '.plus-lead-roster > :nth-child(1) .plus-container-section-actions button', component: 'Button, default', description: 'Opens Add tutor, for one who joined but isn’t in the list', side: 'start', at: 'start' },
    { label: 'Students', selector: '.plus-lead-roster > :nth-child(2) h2', component: 'Section', description: 'Everyone on the class roster, with how many', side: 'top', at: 'middle' },
    { label: 'Student attendance', selector: '.plus-lead-roster > :nth-child(2) li .body-sm', component: 'Page-specific', description: 'Plain words, since only the student’s tutor marks it', side: 'end', at: 'middle' },
];

export const RULES = [
    'Marking a tutor saves at once and moves nobody’s students.',
    'Late counts as here.',
    'Students are read-only: their own tutor marks them in Work with students.',
    'The lead isn’t in the list. They opened the session, so they are here.',
    'Side by side where both fit; on a phone Tutors come first.',
];

const DEFAULT_PROPS = { tutors: LEAD_SESSION.tutors, students: LEAD_SESSION.students, onMarkTutor: fn(), onAddTutor: fn() };

const renderPage = () => (
    <PartPage
        figmaNode="16881:134727"
        part="RosterSectionLeadTutor"
        flow="Toolkit"
        component={RosterSectionLeadTutor}
        stories={stories}
        defaultProps={DEFAULT_PROPS}
        partWidth="fill"
        anatomy={ANATOMY}
        rules={RULES}
    />
);

/**
 * Toolkit › Parts › Roster section (Lead tutor): everyone on the session. The
 * lead marks each tutor; each student shows as their own tutor marked them.
 */
export default {
    title: 'Screens/Toolkit/Sessions/Roster section (Lead tutor)',
    component: RosterSectionLeadTutor,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderPage },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
    render: (args) => <RosterSectionLeadTutor {...args} />,
};

/** The full Part page. */
export const PartPageStory = {
    tags: ['!dev'],
    parameters: { redline: { gallery: true } },
    name: 'Roster section (Lead tutor)',
    render: renderPage,
    play: async ({ canvasElement }) => {
        // The part opens on its first state; the anatomy draws the default the numbers describe.
        const part = canvasElement.querySelector('section[aria-labelledby="heading-anatomy"]');
        await expect(within(part).getByRole('button', { name: 'Attendance for Sam Okafor: Present' })).toBeEnabled();
    },
};

/* ---------- Declared state stories for the Part ---------- */

/** Before the start: nobody is marked. */
export const BeforeTheStart = {
    tags: ['!dev'],
    name: 'Before the start',
    args: { tutors: LEAD_SESSION_BEFORE.tutors, students: LEAD_SESSION_BEFORE.students },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getAllByRole('button', { name: /Not set$/ })).toHaveLength(5);
    },
};

/** A tutor is absent. */
export const TutorAbsent = {
    tags: ['!dev'],
    name: 'A tutor is absent',
    args: { tutors: LEAD_SESSION_ABSENT.tutors },
};

/** Nobody has signed up, and the class roster is empty. */
export const Empty = {
    tags: ['!dev'],
    name: 'Nobody yet',
    args: { tutors: [], students: [] },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByText('No tutors yet')).toBeInTheDocument();
    },
};
