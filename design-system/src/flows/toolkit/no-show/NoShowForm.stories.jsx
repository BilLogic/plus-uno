import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import NoShowForm, { EMPTY_NO_SHOW_ANSWERS } from './NoShowForm.jsx';
import { MISSED_SESSION } from '../fixtures.js';
import * as stories from './NoShowForm.stories.jsx';

export const ANATOMY = [
    { label: 'Title and session meta', selector: '[data-testid="no-show-title"]', component: 'Heading and Page-specific', description: '"Missed session" over the school, teacher, date, and session time', side: 'top', at: 'start', holds: true },
    { label: 'Prompt', selector: '[data-testid="no-show-prompt"]', component: 'Page-specific', description: 'Explains why the form is shown and names the supervisor: "You weren\'t marked present. Tell Sam R. what happened."', side: 'start', at: 'middle' },
    { label: 'Reason', selector: '#no-show-reason', component: 'Select', description: 'Required single choice. Placeholder "Choose a reason"; seven reasons, Other last', side: 'end', at: 'middle' },
    { label: 'Anything to add?', selector: '#no-show-notes', component: 'TextArea', description: 'Optional free text, marked "(optional)" in the label', side: 'end', at: 'middle' },
];

export const RULES = [
    'Reason is required. Choosing Other adds What happened?, also required.',
    'Submit marks every blank required field in place and keeps the tutor on the form. Focus moves to the first blank field.',
    "Sent confirmation names the tutor's supervisor: they decide whether the absence is excused.",
];

const renderPage = () => (
    <PartPage
        part="NoShowForm"
        flow="Toolkit"
        component={NoShowForm}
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
    title: 'Flows/Toolkit/Parts/No-show',
    component: NoShowForm,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: {
        session: MISSED_SESSION,
        supervisor: 'Sam R.',
        answers: EMPTY_NO_SHOW_ANSWERS,
        onAnswersChange: fn(),
        gaps: [],
        sent: false,
        onLeave: fn(),
        showHeader: true,
    },
};

/** The full Part page with the six blocks. */
export const PartPageStory = {
    name: 'No-show',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [data-testid="no-show-form"]');
        expect(livePart).not.toBeNull();
        expect(livePart.getBoundingClientRect().width).toBeGreaterThanOrEqual(100);

        const propsBlock = canvasElement.querySelector('[data-testid="part-properties"]');
        expect(propsBlock).not.toBeNull();
        const hasRow = propsBlock.querySelector('tbody tr, tr');
        const hasGapRow = propsBlock.querySelector('.plus-docs-gap-row');
        expect(hasRow || hasGapRow, 'Properties block has either a row or the gap row').toBeTruthy();
    },
};

/* ---------- Declared state stories for the Part ---------- */

export const Form = {
    name: 'Form',
    args: {
        session: MISSED_SESSION,
        answers: EMPTY_NO_SHOW_ANSWERS,
        gaps: [],
        sent: false,
        showHeader: true,
    },
    render: (args) => <NoShowForm {...args} />,
};

export const Other = {
    name: 'Other',
    args: {
        session: MISSED_SESSION,
        answers: { reason: 'Other', other: '', notes: '' },
        gaps: [],
        sent: false,
        showHeader: true,
    },
    render: (args) => <NoShowForm {...args} />,
};

export const ChooseOne = {
    name: 'Choose one',
    args: {
        session: MISSED_SESSION,
        answers: EMPTY_NO_SHOW_ANSWERS,
        gaps: ['no-show-reason'],
        sent: false,
        showHeader: true,
    },
    render: (args) => <NoShowForm {...args} />,
};

export const SayWhatHappened = {
    name: 'Say what happened',
    args: {
        session: MISSED_SESSION,
        answers: { reason: 'Other', other: '', notes: '' },
        gaps: ['no-show-what-happened'],
        sent: false,
        showHeader: true,
    },
    render: (args) => <NoShowForm {...args} />,
};

export const Sent = {
    name: 'Sent',
    args: {
        session: MISSED_SESSION,
        answers: { reason: 'Illness', other: '', notes: '' },
        gaps: [],
        sent: true,
        showHeader: true,
    },
    render: (args) => (
        <div style={{ position: 'relative', minHeight: 440 }}>
            <NoShowForm {...args} />
        </div>
    ),
};
