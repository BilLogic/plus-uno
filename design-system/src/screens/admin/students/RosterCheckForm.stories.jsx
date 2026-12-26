import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import RosterCheckForm from '@/flows/admin/students/RosterCheckForm.jsx';
import { CLASSES, STUDENTS } from '@/flows/admin/students/studentFixtures.js';
import * as stories from './RosterCheckForm.stories.jsx';

const Q = '[data-testid="roster-check-form"]';
const ROSTER = CLASSES.find((c) => c.id === 'whitaker-7');

export const ANATOMY = [
    { label: 'Students', selector: `${Q} ul`, component: 'Page-specific', description: 'Everyone PLUS has in the class', side: 'start', at: 'middle' },
    { label: 'Issue', selector: `${Q} li [role="combobox"]`, component: 'Select, compact', description: 'What is wrong with a student, at No issue until it is changed', side: 'end', at: 'middle' },
    { label: 'Missing', selector: `${Q} textarea`, component: 'TextArea', description: 'Students who are not listed, one name on each line', side: 'start', at: 'middle' },
    { label: 'Send', selector: `${Q} .plus-btn`, component: 'Button', description: 'Roster is right, or how many notes it sends', side: 'end', at: 'middle' },
];

export const RULES = [
    'It opens from a link in the email, with no log-in, and shows each student by the name they go by: no legal name beside a preferred one, no school ID, sessions or notes.',
    'Every student starts at No issue, so a right roster takes one press.',
    'Nothing changes on the roster when it is sent. Each issue becomes a request for the supervisor.',
    'A link stops working after 14 days, and the page says who to ask for a new one.',
    'If it did not send, the answers stay.',
    'Before the link goes live it needs a privacy check: anyone it is forwarded to sees the names until it stops working.',
];

const DEFAULT_PROPS = {
    roster: ROSTER,
    students: STUDENTS.filter((s) => s.classId === ROSTER.id && s.status === 'active'),
    supervisor: 'Sam Rivera',
    onSend: fn(),
    onRetry: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16881:197512"
        part="RosterCheckForm"
        statePicker
        flow="Admin"
        component={RosterCheckForm}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Admin/Students/Roster check form',
    component: RosterCheckForm,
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
    name: 'Roster check form',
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

export const Right = {
    tags: ['!dev'],
    name: 'Nothing to report',
    render: (args) => <RosterCheckForm {...args} />,
};

export const WithIssues = {
    tags: ['!dev'],
    name: 'With issues',
    args: { defaultAnswers: { 'ava-brooks': 'left' }, defaultMissing: 'Nora Bell' },
    render: (args) => <RosterCheckForm {...args} />,
};

export const Sent = {
    tags: ['!dev'],
    name: 'Sent',
    args: { defaultSent: true },
    render: (args) => <RosterCheckForm {...args} />,
};

export const DidNotSend = {
    tags: ['!dev'],
    name: 'Did not send',
    args: { defaultAnswers: { 'ava-brooks': 'left' }, defaultFailed: true },
    render: (args) => <RosterCheckForm {...args} />,
};

export const Expired = {
    tags: ['!dev'],
    name: 'Link expired',
    args: { status: 'expired' },
    render: (args) => <RosterCheckForm {...args} />,
};

export const NoStudents = {
    tags: ['!dev'],
    name: 'No students yet',
    args: { students: [] },
    render: (args) => <RosterCheckForm {...args} />,
};

export const Loading = {
    tags: ['!dev'],
    name: 'Loading',
    args: { status: 'loading' },
    render: (args) => <RosterCheckForm {...args} />,
};

export const CouldntLoad = {
    tags: ['!dev'],
    name: 'Couldn’t load',
    args: { status: 'error' },
    render: (args) => <RosterCheckForm {...args} />,
};
