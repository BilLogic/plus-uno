import React from 'react';
import { expect, fn, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import AssignmentsSection from '@/flows/toolkit/session/AssignmentsSection.jsx';
import { firstRooms, groupsOf } from '@/flows/toolkit/session/assignments.js';
import { FILL_IN_TUTOR, LEAD_SESSION, LEAD_SESSION_ABSENT, LEAD_SESSION_BEFORE, LEAD_SESSION_PEAK } from '@/flows/toolkit/session/leadFixtures.js';
import * as stories from './AssignmentsSection.stories.jsx';

/** The section's groups from a session's records. */
const of = (session) => {
    const { groups, needing } = groupsOf({ ...session, lead: session.leadTutor });
    return { groups, needing, rooms: firstRooms({ groups, students: session.students, assigned: session.assigned }) };
};

export const ANATOMY = [
    { label: 'Tutor card', selector: '[data-group]', component: 'Card', description: 'One per tutor who isn’t absent; a fill-in tutor first, the lead last', side: 'top', at: 'start', holds: true },
    { label: 'Tutor', selector: '[data-group-name]', component: 'Heading', description: 'The tutor’s name, beside their avatar; the lead’s own card adds "You"', side: 'top', at: 'middle' },
    { label: 'Here', selector: '.plus-assignment-head-end .plus-status', component: 'StatusTag', description: 'How many of their students are here, of how many they have; the tooltip says it in words', side: 'end', at: 'middle' },
    { label: 'Student', selector: '[data-student]', component: 'Page-specific', description: 'Avatar and full name; students who are here first', side: 'start', at: 'middle' },
    { label: 'Tutor’s rooms', selector: '.plus-assignment-who > .body-sm', component: 'Page-specific', description: 'The breakout rooms kept for this tutor, spare ones included', side: 'top', at: 'end' },
    { label: 'Student’s room', selector: '.plus-assignment-room', component: 'Page-specific', description: 'The breakout room this student goes to', side: 'end', at: 'start' },
    { label: 'Not here', selector: '[data-student] .body-sm', component: 'Page-specific', description: '"Absent" or "Not here yet", with the name fainter', side: 'end', at: 'middle' },
];

export const RULES = [
    'Students no tutor has sit first, in Need a tutor: an absent tutor’s students, and anyone added since.',
    'Moving a student changes only that student. A tutor who joins or comes back starts with nobody.',
    'A student moves by dragging the row to another card, or from its Move menu, which names every tutor and how many they have. Both save at once.',
    'The lead can take students, but nothing gives them any: their card is last, and Reassign leaves it out.',
    'A card has no limit. When a school plans a number of students for each tutor, the page warns above a longer list and blocks nothing.',
    'Once rooms are shared or made, moving a student changes only their room: the lowest free one in the new tutor’s block.',
    'Words, not only a fainter name, say who isn’t here; before anyone is marked, nobody is called missing.',
    'Past six tutors the cards fold with the first open, and all open while editing, so there is somewhere to drop.',
];

const DEFAULT_PROPS = { ...of(LEAD_SESSION), onMove: fn() };

const renderPage = () => (
    <PartPage
        figmaNode="16881:41238"
        part="AssignmentsSection"
        flow="Toolkit"
        component={AssignmentsSection}
        stories={stories}
        defaultProps={DEFAULT_PROPS}
        partWidth="fill"
        anatomy={ANATOMY}
        rules={RULES}
    />
);

/**
 * Toolkit › Parts › Assignments section: who works with whom in a session,
 * one card per tutor. The lead moves students between them; without `onMove`
 * it only reads.
 */
export default {
    title: 'Screens/Toolkit/Sessions/Assignments section',
    component: AssignmentsSection,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderPage },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
    render: (args) => <AssignmentsSection {...args} />,
};

/** The full Part page. */
export const PartPageStory = {
    tags: ['!dev'],
    parameters: { redline: { gallery: true } },
    name: 'Assignments section',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const part = canvasElement.querySelector('section[aria-labelledby="heading-the-part"]');
        await expect(within(part).getByRole('list', { name: 'Jordan Diaz' })).toBeInTheDocument();
    },
};

/* ---------- Declared state stories for the Part ---------- */

/** Editing: a grip and a Move menu on every row. */
export const Editing = {
    tags: ['!dev'],
    name: 'Editing',
    args: { isEditing: true },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getAllByRole('button', { name: /^Move / })).toHaveLength(23);
    },
};

/** An absent tutor's students need one. */
export const NeedATutor = {
    tags: ['!dev'],
    name: 'Students need a tutor',
    args: of(LEAD_SESSION_ABSENT),
};

/** A fill-in tutor with nobody yet: Give students fills their list. */
export const FillInTutor = {
    tags: ['!dev'],
    name: 'A fill-in tutor with nobody',
    args: of({ ...LEAD_SESSION, tutors: [...LEAD_SESSION.tutors, FILL_IN_TUTOR] }),
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('button', { name: 'Give students to Priya Nair' })).toBeEnabled();
    },
};

/** Before the start: nobody is marked, so nobody is called missing. */
export const BeforeTheStart = {
    tags: ['!dev'],
    name: 'Before the start',
    args: of(LEAD_SESSION_BEFORE),
};

/** Eight tutors: the cards fold. */
export const Folded = {
    tags: ['!dev'],
    name: 'More than six tutors',
    args: of(LEAD_SESSION_PEAK),
};

/** Read-only: no `onMove`, so no Move menus and no Give students. */
export const ReadOnly = {
    tags: ['!dev'],
    name: 'Read-only',
    args: { ...of({ ...LEAD_SESSION, tutors: [...LEAD_SESSION.tutors, FILL_IN_TUTOR] }), onMove: undefined },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).queryByRole('button', { name: /^(Move|Give)/ })).toBeNull();
    },
};
