import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import InboxPanel from '@/flows/home/InboxPanel.jsx';
import * as stories from './InboxPanel.stories.jsx';
import {
    INBOX_ITEMS_LEAD,
    INBOX_ITEMS_SUPERVISOR,
    INBOX_ITEMS_TUTOR,
} from '@/flows/home/fixtures.js';

export const ANATOMY = [
    { label: 'Inbox Panel', selector: '[data-testid="home-inbox"] .plus-panel', component: 'Panel', description: '360 wide (--inbox-width); docked beside the Sidebar, over the page, no Blanket', side: 'top', at: 'start', holds: true },
    { label: 'Panel title', selector: '[data-testid="home-inbox"] .plus-panel-header h2', component: 'Heading', description: '"Inbox"', side: 'start', at: 'top' },
    { label: 'Mark all as read', selector: '[data-testid="home-inbox"] .plus-panel-header button:not(.plus-icon-button)', component: 'Button, subtle, compact', description: 'Marks every row read', side: 'top', at: 'middle' },
    { label: 'Notification settings', selector: '[data-testid="home-inbox"] button[aria-label="Notification settings"]', component: 'IconButton, subtle', description: 'The label is its tooltip', side: 'top', at: 'middle' },
    { label: 'Close', selector: '[data-testid="home-inbox"] button[aria-label="Close"]', component: 'IconButton, subtle', description: 'Also Escape and a click outside', side: 'end', at: 'top' },
    { label: 'Unread and All', selector: '[data-testid="home-inbox"] .plus-tabs-list', component: 'Tabs, pill', description: 'Two views of the same list', side: 'start', at: 'middle' },
    { label: 'Unread count', selector: '[data-testid="home-inbox"] .plus-tabs-list .plus-count', component: 'CountTag', description: 'Beside Unread', side: 'top', at: 'middle' },
    { label: 'Day group', selector: '[data-testid="home-inbox"] section h3', component: 'Page-specific', description: 'Today, Yesterday, Earlier this week', side: 'start', at: 'middle' },
    { label: 'Unread row', selector: '[data-testid="home-inbox"] .plus-notification-item--unread', component: 'NotificationItem', description: 'Selected fill and a medium-weight title; the whole row is one link', side: 'end', at: 'middle' },
    { label: 'Actor', selector: '[data-testid="home-inbox"] .plus-notification-item__start > *', component: 'Tile, or Avatar for a person', description: 'A person who did it, or an icon for the system', side: 'start', at: 'bottom' },
    { label: 'Unread dot', selector: '[data-testid="home-inbox"] .plus-notification-item__dot', component: 'NotificationItem', description: 'Paired with the fill and the weight, so color is not alone', side: 'end', at: 'middle' },
    { label: 'Title', selector: '[data-testid="home-inbox"] .plus-notification-item__label', component: 'Page-specific', description: 'What happened', side: 'end', at: 'middle' },
    { label: 'Source and time', selector: '[data-testid="home-inbox"] .plus-notification-item__description', component: 'Page-specific', description: 'Small subtle text: the area and when', side: 'end', at: 'bottom' },
];

export const RULES = [
    'The Inbox is the same Panel for every role; only the updates differ.',
    'It opens over the page and never reflows it, with no Blanket.',
    'Unread rows combine the fill, a heavier title and the dot.',
    'Rows are grouped by day and each row is one link to where the update lives.',
];

const renderPage = () => (
    <PartPage
        figmaNode="16393:27222"
        part="InboxPanel"
        statePicker
        flow="Home"
        component={InboxPanel}
        stories={stories}
        defaultProps={{
            items: INBOX_ITEMS_TUTOR,
            defaultTab: 'all',
            onMarkAllRead: fn(),
            onClose: fn(),
            onSettings: fn(),
        }}
        partWidth="fill"
        anatomy={ANATOMY}
        anatomyWidth={400}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Home/Inbox panel',
    component: InboxPanel,
    excludeStories: ['ANATOMY', 'RULES'],
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    args: {
        items: INBOX_ITEMS_TUTOR,
        defaultTab: 'all',
        onMarkAllRead: fn(),
        onClose: fn(),
        onSettings: fn(),
    },
};

export const PartPageStory = {
    parameters: { redline: { gallery: true } },
    name: 'Inbox panel',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [data-testid="home-inbox"]');
        expect(livePart).not.toBeNull();
    },
};

export const LeadTutor = {
    tags: ['!dev'],
    name: 'Lead tutor',
    args: {
        items: INBOX_ITEMS_LEAD,
        defaultTab: 'all',
    },
};

export const Supervisor = {
    tags: ['!dev'],
    name: 'Supervisor',
    args: {
        items: INBOX_ITEMS_SUPERVISOR,
        defaultTab: 'all',
    },
};

export const Tutor = {
    tags: ['!dev'],
    name: 'Tutor',
    args: {
        items: INBOX_ITEMS_TUTOR,
        defaultTab: 'unread',
    },
};

export const AllTab = {
    tags: ['!dev'],
    name: 'All tab',
};

export const EmptyUnread = {
    tags: ['!dev'],
    name: 'Empty unread',
    args: {
        items: INBOX_ITEMS_TUTOR.map((item) => ({ ...item, unread: false })),
        defaultTab: 'unread',
    },
};
