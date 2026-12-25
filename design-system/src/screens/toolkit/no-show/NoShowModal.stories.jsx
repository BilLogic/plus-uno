import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import NoShowModal, { EMPTY_NO_SHOW_ANSWERS, REASON_ID, WHAT_HAPPENED_ID } from '@/flows/toolkit/no-show/NoShowModal.jsx';
import { MISSED_SESSION } from '@/flows/toolkit/fixtures.js';
import * as stories from './NoShowModal.stories.jsx';

export const ANATOMY = [
    { label: 'Title and session meta', selector: '[data-testid="no-show-title"]', component: 'Heading and Page-specific', description: '"Missed session" over the school, teacher, date, and session time', side: 'top', at: 'start', holds: true },
    { label: 'Prompt', selector: '[data-testid="no-show-prompt"]', component: 'Page-specific', description: "Tells the tutor they were not marked present and names their supervisor", side: 'start', at: 'middle' },
    { label: 'Reason', selector: '[id^="no-show-reason-"]', component: 'Select', description: 'Single-select dropdown with canned reasons plus "Other"', side: 'start', at: 'middle' },
    { label: 'Anything to add?', selector: '[id^="no-show-notes-"]', component: 'TextArea', description: 'Optional open notes field', side: 'start', at: 'middle' },
];

export const RULES = [
    'A tutor who was not marked present sees this short explanation form instead of the full reflection, and submits it to their supervisor.',
    "The tutor's supervisor reviews the submission and decides whether it is Excused or Unexcused.",
    'Only the optional field is marked "(optional)"; required fields carry no asterisks.',
    'Save and exit and the Sidebar back arrow keep every answer until it is sent. What happened is asked for under Other only: another reason hides it, and it is not sent while it is hidden.',
    'Submitting with a required field blank keeps the tutor on the form and marks each blank field in place.',
    'A double press on Submit sends once, and the confirmation stays until the tutor answers it.',
];

const renderPage = () => (
    <PartPage
        figmaNode="16379:32244"
        part="NoShowModal"
        flow="Toolkit"
        component={NoShowModal}
        stories={stories}
        partWidth="fill"
        defaultProps={{
            session: MISSED_SESSION,
            supervisor: 'Sam R.',
            answers: EMPTY_NO_SHOW_ANSWERS,
            onAnswersChange: fn(),
            gaps: [],
            sent: false,
            onLeave: fn(),
            showHeader: true,
        }}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Toolkit/Reflections/No-show modal',
    component: NoShowModal,
    excludeStories: ['ANATOMY', 'RULES'],
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
};

export const PartPageStory = {
    tags: ['!dev'],
    parameters: { redline: { gallery: true } },
    name: 'No-show modal',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const title = canvasElement.querySelector('#heading-the-part');
        await expect(title).toBeInTheDocument();
    },
};

export const Form = {
    tags: ['!dev'],
    name: 'Form',
    args: {
        session: MISSED_SESSION,
        supervisor: 'Sam R.',
        answers: EMPTY_NO_SHOW_ANSWERS,
        gaps: [],
        sent: false,
        showHeader: false,
    },
    render: (args) => <NoShowModal {...args} />,
};

export const ReasonOpen = {
    tags: ['!dev'],
    name: 'Reason open',
    args: {
        session: MISSED_SESSION,
        supervisor: 'Sam R.',
        answers: EMPTY_NO_SHOW_ANSWERS,
        gaps: [],
        sent: false,
        showHeader: false,
        reasonOpen: true,
    },
    render: (args) => <NoShowModal {...args} />,
};

export const Other = {
    tags: ['!dev'],
    name: 'Other',
    args: {
        session: MISSED_SESSION,
        supervisor: 'Sam R.',
        answers: {
            reason: 'Other',
            other: 'Arrived 10 minutes late due to traffic; student had already been reassigned by the time I entered the room.',
            notes: '',
        },
        gaps: [],
        sent: false,
        showHeader: false,
    },
    render: (args) => <NoShowModal {...args} />,
};

export const Error = {
    tags: ['!dev'],
    name: 'Error',
    args: {
        session: MISSED_SESSION,
        supervisor: 'Sam R.',
        answers: EMPTY_NO_SHOW_ANSWERS,
        gaps: [REASON_ID],
        sent: false,
        showHeader: false,
    },
    render: (args) => <NoShowModal {...args} />,
};

export const Sent = {
    tags: ['!dev'],
    name: 'Sent',
    args: {
        session: MISSED_SESSION,
        supervisor: 'Sam R.',
        answers: { reason: 'Schedule conflict', other: '', notes: '' },
        gaps: [],
        sent: true,
        showHeader: false,
    },
    render: (args) => (
        <div style={{ position: 'relative', minHeight: 'calc(var(--height-2000) * 1.5)' }}>
            <NoShowModal {...args} />
        </div>
    ),
};
