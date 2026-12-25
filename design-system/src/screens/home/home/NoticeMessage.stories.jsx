import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import NoticeMessage from '@/flows/home/NoticeMessage.jsx';
import * as stories from './NoticeMessage.stories.jsx';
import { HOME_NOTICES } from '@/flows/home/fixtures.js';

export const ANATOMY = [
    { label: 'Message', selector: '[data-testid="home-notice"] .plus-section-message', component: 'SectionMessage', description: 'Primary, success or warning appearance; the fill and icon carry it, with no border', side: 'top', at: 'start', holds: true },
    { label: 'Icon', selector: '[data-testid="home-notice"] .plus-section-message-leading-icon', component: 'Icon', description: 'Set per notice to match the update (fill-in, feedback, clip, or cancellation); a confirmation takes the filled success check', side: 'start', at: 'middle' },
    { label: 'Title', selector: '[data-testid="home-notice"] h2', component: 'Heading', description: 'What happened, such as "A fill-in is open"', side: 'top', at: 'middle' },
    { label: 'Description', selector: '[data-testid="home-notice"] .plus-section-message-text', component: 'Page-specific', description: 'Which kind of notice, and where', side: 'bottom', at: 'middle' },
    { label: 'Action', selector: '[data-testid="home-notice"] .plus-section-message-action', component: 'Link', description: 'One link to where it is handled', side: 'end', at: 'middle' },
    { label: 'Dismiss', selector: '[data-testid="home-notice"] .plus-close-btn', component: 'IconButton', description: 'Closes the message; not every notice has one', side: 'end', at: 'top' },
];

export const RULES = [
    'The warning after a cancellation shows at the next login.',
    'The title says what happened; the detail under it names the school, date, or time.',
    'While Take session is sending, another press does nothing.',
];

const renderPage = () => (
    <PartPage
        figmaNode="16393:25950"
        part="NoticeMessage"
        statePicker
        flow="Home"
        component={NoticeMessage}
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
    title: 'Screens/Home/Notice message',
    component: NoticeMessage,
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
    parameters: { redline: { gallery: true } },
    name: 'Notice message',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [data-testid="home-notice"]');
        expect(livePart).not.toBeNull();
    },
};

export const FillInOpen = {
    tags: ['!dev'],
    name: 'Fill-in open',
    args: {
        notice: HOME_NOTICES.fillin,
    },
    render: (args) => <NoticeMessage {...args} />,
    play: async ({ canvas }) => {
        await expect(canvas.getByText('A fill-in is open')).toBeInTheDocument();
        await expect(canvas.getByText('Roosevelt Middle · Wed Nov 25, 10:00–11:00 AM')).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Take session' })).toBeInTheDocument();
    },
};

export const FillInTaken = {
    tags: ['!dev'],
    name: 'Fill-in taken',
    args: {
        notice: HOME_NOTICES.filltaken,
    },
    render: (args) => <NoticeMessage {...args} />,
    play: async ({ canvas, canvasElement }) => {
        await expect(canvas.getByText("You're on Roosevelt Middle, Wed Nov 25")).toBeInTheDocument();
        await expect(canvas.getByText('Fill-in taken · 10:00–11:00 AM')).toBeInTheDocument();
        const icon = canvasElement.querySelector('.plus-section-message-leading-icon');
        await expect(icon).toHaveClass('fa-circle-check');
        await expect(getComputedStyle(icon).fontWeight, 'the check is a filled shape').toBe('900');
    },
};

export const FillInsThisWeek = {
    tags: ['!dev'],
    name: 'Fill-ins picked up this week',
    args: {
        notice: HOME_NOTICES.fillgone,
    },
    render: (args) => <NoticeMessage {...args} />,
    play: async ({ canvas }) => {
        await expect(canvas.getByText('Tutors picked up 14 fill-ins this week')).toBeInTheDocument();
        await expect(canvas.getByText('One is still open: Wed Nov 25, 1:40 PM, Hawthorne Middle')).toBeInTheDocument();
    },
};

export const FeedbackReady = {
    tags: ['!dev'],
    name: 'Feedback ready',
    args: {
        notice: HOME_NOTICES.feedback,
    },
    render: (args) => <NoticeMessage {...args} />,
};

export const NewClip = {
    tags: ['!dev'],
    name: 'New clip',
    args: {
        notice: HOME_NOTICES.clip,
    },
    render: (args) => <NoticeMessage {...args} />,
};

export const AfterCancellation = {
    tags: ['!dev'],
    name: 'After a cancellation',
    args: {
        notice: HOME_NOTICES.canceledlogin,
    },
    render: (args) => <NoticeMessage {...args} />,
};
