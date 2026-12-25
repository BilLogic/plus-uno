import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import SubmittedModal from '@/flows/toolkit/reflection/SubmittedModal.jsx';
import { REFLECTION_SESSION } from '@/flows/toolkit/fixtures.js';
import * as stories from './SubmittedModal.stories.jsx';

export const ANATOMY = [
    { label: 'Modal', selector: '[role="dialog"]', component: 'Modal, Active, 4 columns', description: 'Centered over the Blanket', side: 'top', at: 'start', holds: true },
    { label: 'Title', selector: '.plus-dialog-title', component: 'Heading (as="h3")', description: 'Says the reflection is in', side: 'start', at: 'middle' },
    { label: 'Body', selector: '.plus-dialog-body', component: 'Page-specific', description: 'Body copy using --ds-text-subtle; what to know next, with the escalation first if there is one', side: 'start', at: 'middle' },
    { label: 'Edit reflection', selector: '.plus-footer-actions button:first-child', component: 'Button, default', description: 'Closes the modal and returns to the form', side: 'end', at: 'middle' },
    { label: 'Back to Sessions / Reflections', selector: '.plus-footer-actions button:last-child', component: 'Button, primary', description: 'Returns to where the tutor came from', side: 'end', at: 'middle' },
];

export const RULES = [
    'The body never repeats the title.',
    'Answers stay editable after submitting.',
    'The Blanket is static so a stray click cannot close the modal, and a double press on Submit does not close it either.',
    'On enter, it scales from 96% and fades in, or fades in with no scale under reduced motion.',
];

const escalationConcern = {
    choices: ['Well-being concern'],
    description: "Said she hasn't been sleeping because it's loud at home; head down most of the session.",
};

const defaultProps = {
    session: REFLECTION_SESSION,
    flowAnswers: {
        students: {
            concerns: {
                'iris-calloway': escalationConcern,
            },
        },
    },
    leaveLabel: 'Back to Sessions',
    onEdit: fn(),
    onLeave: fn(),
};

const FramedSubmittedModal = (props) => (
    <div inert style={{ position: 'relative', minHeight: 'calc(var(--height-2000) * 2)', width: '100%' }}>
        <SubmittedModal {...props} />
    </div>
);
FramedSubmittedModal.propTypes = SubmittedModal.propTypes;

const renderPage = () => (
    <PartPage
        figmaNode="16379:12361"
        part="SubmittedModal"
        flow="Toolkit"
        component={FramedSubmittedModal}
        stories={stories}
        partWidth="fill"
        defaultProps={defaultProps}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Toolkit/Reflections/Submitted modal',
    component: SubmittedModal,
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
    name: 'Submitted modal',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const title = canvasElement.querySelector('#heading-the-part');
        await expect(title).toBeInTheDocument();
    },
};

export const Submitted = {
    tags: ['!dev'],
    name: 'Submitted',
    args: {
        session: REFLECTION_SESSION,
        flowAnswers: {},
        leaveLabel: 'Back to Sessions',
        onEdit: fn(),
        onLeave: fn(),
    },
    render: (args) => (
        <div inert style={{ position: 'relative', minHeight: 'calc(var(--height-2000) * 2)' }}>
            <SubmittedModal {...args} />
        </div>
    ),
};

export const WithAnEscalation = {
    tags: ['!dev'],
    name: 'With an escalation',
    args: {
        session: REFLECTION_SESSION,
        flowAnswers: {
            students: {
                concerns: {
                    'iris-calloway': escalationConcern,
                },
            },
        },
        leaveLabel: 'Back to Sessions',
        onEdit: fn(),
        onLeave: fn(),
    },
    render: (args) => (
        <div inert style={{ position: 'relative', minHeight: 'calc(var(--height-2000) * 2)' }}>
            <SubmittedModal {...args} />
        </div>
    ),
};

export const FromReflections = {
    tags: ['!dev'],
    name: 'From Reflections',
    args: {
        session: REFLECTION_SESSION,
        flowAnswers: {},
        leaveLabel: 'Back to Reflections',
        onEdit: fn(),
        onLeave: fn(),
    },
    render: (args) => (
        <div inert style={{ position: 'relative', minHeight: 'calc(var(--height-2000) * 2)' }}>
            <SubmittedModal {...args} />
        </div>
    ),
};
