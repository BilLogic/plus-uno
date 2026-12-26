import React from 'react';
import { expect, fn, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import RequestTutorsPanelLeadTutor from '@/flows/toolkit/session/RequestTutorsPanelLeadTutor.jsx';
import { closingTimes } from '@/flows/toolkit/session/requestTutors.js';
import { REFLECTION_SESSION } from '@/flows/toolkit/fixtures.js';
import * as stories from './RequestTutorsPanelLeadTutor.stories.jsx';


export const ANATOMY = [
    { label: 'How many', selector: '.plus-number-field, input[inputmode], .plus-text-field', component: 'TextField, number', description: 'Starts at how many tutors are absent, or 1', side: 'top', at: 'middle' },
    { label: 'Open until', selector: '[role="radiogroup"]', component: 'RadioGroup', description: '10, 20 and 30 minutes in, or 10 minutes before the end; a time already past can’t be picked', side: 'start', at: 'middle' },
    { label: 'Why', selector: '[role="checkbox"], input[type="checkbox"]', component: 'CheckboxGroup', description: 'One reason or more', side: 'end', at: 'middle' },
    { label: 'Slack message', selector: 'textarea', component: 'TextArea', description: 'Written from the answers until the lead edits it', side: 'start', at: 'middle' },
    { label: 'Send to Slack', selector: '.plus-btn--primary', component: 'Button, primary', description: 'Posts the message and opens the spots under Fill-ins', side: 'bottom', at: 'end' },
];

export const RULES = [
    'The message follows the answers. Once edited it is the lead’s: a later change says it may be out of date and offers the standard one, and never overwrites it.',
    'Closing keeps every answer. Sending clears them.',
    'A request already out can ask for more tutors, never fewer: someone may have taken the spot.',
    'When Slack doesn’t take it, no spot opens and Send becomes Try again.',
    'The app doesn’t message tutors one by one: the request goes to the channel.',
];

const DEFAULT_PROPS = {
    session: REFLECTION_SESSION,
    times: closingTimes(REFLECTION_SESSION, '2026-11-19T15:30:00'),
    max: 5,
    here: { tutors: 4, allTutors: 5, students: 16, allStudents: 23 },
    absent: 1,
    onSend: fn(() => Promise.resolve()),
    onClose: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16881:157397"
        part="RequestTutorsPanelLeadTutor"
        flow="Toolkit"
        component={RequestTutorsPanelLeadTutor}
        stories={stories}
        defaultProps={DEFAULT_PROPS}
        partWidth="fill"
        anatomy={ANATOMY}
        rules={RULES}
    />
);

/**
 * Toolkit › Parts › Request tutors panel (Lead tutor): asks for more tutors
 * in Slack. The answers write the message, and sending it opens the spots.
 */
export default {
    title: 'Screens/Toolkit/Sessions/Request tutors panel (Lead tutor)',
    component: RequestTutorsPanelLeadTutor,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderPage },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
    render: (args) => <RequestTutorsPanelLeadTutor {...args} />,
};

/** The full Part page. */
export const PartPageStory = {
    tags: ['!dev'],
    parameters: { redline: { gallery: true } },
    name: 'Request tutors panel (Lead tutor)',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const part = canvasElement.querySelector('section[aria-labelledby="heading-the-part"]');
        await expect(within(part).getByRole('button', { name: 'Send to Slack' })).toBeEnabled();
    },
};

/* ---------- Declared state stories for the Part ---------- */

/** A request already out, opened again: it can only ask for more. */
export const AlreadySent = {
    tags: ['!dev'],
    name: 'Already sent',
    args: { sent: { count: 2, filled: 1, closes: '4:20 PM', reasons: ['Tutor did not show up'] } },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByText(/1 of 2 spots filled/)).toBeInTheDocument();
    },
};

/** Half an hour in: the times gone by can't be picked. */
export const LateInTheSession = {
    tags: ['!dev'],
    name: 'Late in the session',
    args: { times: closingTimes(REFLECTION_SESSION, '2026-11-19T16:02:00') },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('radio', { name: '4:20 PM, the latest' })).toBeChecked();
    },
};

/** Slack didn't take it. */
export const DidNotSend = {
    tags: ['!dev'],
    name: 'Did not send',
    args: { hasFailed: true },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('button', { name: 'Try again' })).toBeEnabled();
    },
};
