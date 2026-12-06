import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import Notice from './Notice.jsx';
import * as stories from './Notice.stories.jsx';
import { HOME_NOTICES } from './fixtures.js';

export const ANATOMY = [
    { label: 'Message', selector: '[data-testid="home-notice"] .plus-section-message', component: 'SectionMessage', description: 'Primary, success or warning appearance; the fill and icon carry it, with no border', side: 'top', at: 'start', holds: true },
    { label: 'Icon', selector: '[data-testid="home-notice"] .plus-section-message-icon', component: 'Icon', description: 'Set per notice to match the update (fill-in, feedback, clip, confirmation, or cancellation)', side: 'start', at: 'middle' },
    { label: 'Title', selector: '[data-testid="home-notice"] h2', component: 'Heading', description: 'What and when, such as the date and time', side: 'top', at: 'middle' },
    { label: 'Description', selector: '[data-testid="home-notice"] .plus-section-message-body p', component: 'Page-specific', description: 'Which kind of notice, and where', side: 'bottom', at: 'middle' },
    { label: 'Action', selector: '[data-testid="home-notice"] .plus-section-message-action', component: 'Link', description: 'One link to where it is handled', side: 'end', at: 'middle' },
    { label: 'Dismiss', selector: '[data-testid="home-notice"] .plus-close-button', component: 'IconButton', description: 'Closes the message; not every notice has one', side: 'end', at: 'top' },
];

export const RULES = [
    'The warning after a cancellation shows at the next login (Bill 15 Nov).',
];

const renderPage = () => (
    <PartPage
        part="Notice"
        flow="Home"
        component={Notice}
        stories={stories}
        defaultProps={{
            notice: HOME_NOTICES.fillin,
            onDismiss: fn(),
            onAction: fn(),
        }}
        partWidth="fill"
        anatomy={ANATOMY}
        anatomyWidth={960}
        rules={RULES}
    />
);

export default {
    title: 'Flows/Home/Parts/Notice',
    component: Notice,
    excludeStories: ['ANATOMY', 'RULES'],
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    args: {
        notice: HOME_NOTICES.fillin,
        onDismiss: fn(),
        onAction: fn(),
    },
};

export const PartPageStory = {
    name: 'Notice',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [data-testid="home-notice"]');
        expect(livePart).not.toBeNull();
    },
};

export const FillInOpen = {
    name: 'Fill-in open',
    args: {
        notice: HOME_NOTICES.fillin,
    },
    render: (args) => <Notice {...args} />,
};

export const FillInTaken = {
    name: 'Fill-in taken',
    args: {
        notice: HOME_NOTICES.filltaken,
    },
    render: (args) => <Notice {...args} />,
};

export const FillInsThisWeek = {
    name: 'Fill-ins picked up this week',
    args: {
        notice: HOME_NOTICES.fillgone,
    },
    render: (args) => <Notice {...args} />,
};

export const FeedbackReady = {
    name: 'Feedback ready',
    args: {
        notice: HOME_NOTICES.feedback,
    },
    render: (args) => <Notice {...args} />,
};

export const NewClip = {
    name: 'New clip',
    args: {
        notice: HOME_NOTICES.clip,
    },
    render: (args) => <Notice {...args} />,
};

export const AfterCancellation = {
    name: 'After a cancellation',
    args: {
        notice: HOME_NOTICES.canceledlogin,
    },
    render: (args) => <Notice {...args} />,
};
