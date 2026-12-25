import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import { TodayCardLeadTutor } from '@/flows/home/TodayCard.jsx';
import * as stories from './TodayCardLeadTutor.stories.jsx';
import {
    LEAD_DEFAULT_NOW,
    LEAD_HOME_SESSION,
    LEAD_SESSION_NO_SESSION_TODAY,
    NOW_ENDED,
    NOW_LIVE,
    NOW_STARTS_SOON,
} from '@/flows/home/fixtures.js';

export const ANATOMY = [
    { label: 'Next session card', selector: '[data-testid="next-session-card"]', component: 'Card', description: 'Raised card; its label sits inside it', side: 'top', at: 'start', holds: true },
    { label: 'Label', selector: '[data-testid="next-session-card"] h2', component: 'Heading, Icon', description: '"Next session", or "Next session · <date>" when there is none today', side: 'start', at: 'middle' },
    { label: 'Countdown', selector: '[data-testid="countdown"]', component: 'Page-specific', description: 'Large type: "in 50 min", "34 min left", "Done for today"', side: 'start', at: 'middle' },
    { label: 'Place and time', selector: '[data-testid="next-session-card"] span', component: 'Page-specific', description: 'School and teacher in medium weight, then the time range in subtle text', side: 'start', at: 'middle' },
    { label: 'You lead', selector: '[data-testid="you-lead-tag"]', component: 'StatusTag, info', description: 'Marks the session the lead runs', side: 'end', at: 'middle' },
    { label: 'Action', selector: '[data-testid="next-session-card"] .plus-btn', component: 'Button, primary or default', description: 'Open session is primary before and after a session today, and default when there is no session today; when Join Zoom opens it takes primary and Open session becomes default; while live, Back to the session takes primary', side: 'end', at: 'middle' },
    { label: 'Day timeline', selector: '[data-testid="timeline-track"]', component: 'Page-specific', description: 'A track from 8 AM to 5 PM with hour labels under it', side: 'bottom', at: 'start' },
    { label: 'Now marker', selector: '[data-testid="now-marker"]', component: 'Page-specific', description: 'A label and a line at the current time; absent on another day', side: 'bottom', at: 'middle' },
    { label: 'Session bar', selector: '[data-testid="session-bar"]', component: 'Page-specific', description: 'The lead’s session; muted once it is done', side: 'bottom', at: 'middle' },
    { label: 'Next 5 days card', selector: '[data-testid="next-5-days"]', component: 'Card', description: 'Raised card with its title inside', side: 'top', at: 'end', holds: true },
    { label: 'Title', selector: '[data-testid="next-5-days"] h2', component: 'Heading', description: '"Next 5 days"', side: 'start', at: 'top' },
    { label: 'Day', selector: '[data-testid="day-tile-today"]', component: 'Page-specific', description: 'Day label over a tile: the time and teacher, or Free; today is marked', side: 'bottom', at: 'middle' },
    { label: 'Join Zoom', selector: '[data-testid="next-session-card"] .plus-btn', component: 'Button, primary or default', description: 'Beside Open session once the join window is open (primary before start, default while live)', side: 'end', at: 'middle' },
];

export const RULES = [
    'You lead names the session the lead runs and stays on every state that shows a session.',
    'The day timeline runs from 8 AM to 5 PM with hour labels centered under their ticks and shows on every session day.',
];

export const PART_PATTERNS = [];

const renderPage = (context) => (
    <PartPage
        figmaNode="16393:25587"
        part="TodayCardLeadTutor"
        statePicker
        flow="Home"
        component={TodayCardLeadTutor}
        stories={stories}
        defaultProps={{
            now: LEAD_DEFAULT_NOW,
            session: LEAD_HOME_SESSION,
            onOpenSession: fn(),
            onJoinZoom: fn(),
            onBackToSession: fn(),
            onSelectSession: fn(),
        }}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Home/Today card (Lead tutor)',
    component: TodayCardLeadTutor,
    excludeStories: ['ANATOMY', 'RULES', 'PART_PATTERNS'],
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    args: {
        now: LEAD_DEFAULT_NOW,
        session: LEAD_HOME_SESSION,
        onOpenSession: fn(),
        onJoinZoom: fn(),
        onBackToSession: fn(),
        onSelectSession: fn(),
    },
};

export const PartPageStory = {
    parameters: { redline: { gallery: true } },
    name: 'Today card (Lead tutor)',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [data-testid="today-card"]');
        expect(livePart).not.toBeNull();
    },
};

export const LeadJoinOpens = {
    tags: ['!dev'],
    name: 'Lead: join opens',
    args: {
        now: NOW_STARTS_SOON,
        session: LEAD_HOME_SESSION,
    },
    render: (args) => <TodayCardLeadTutor {...args} />,
};

export const LeadLive = {
    tags: ['!dev'],
    name: 'Lead: live',
    args: {
        now: NOW_LIVE,
        session: LEAD_HOME_SESSION,
    },
    render: (args) => <TodayCardLeadTutor {...args} />,
};

export const LeadDoneEarlierToday = {
    tags: ['!dev'],
    name: 'Lead: done earlier today',
    args: {
        now: NOW_ENDED,
        session: LEAD_HOME_SESSION,
    },
    render: (args) => <TodayCardLeadTutor {...args} />,
    play: async ({ canvas }) => {
        await expect(canvas.getByTestId('session-bar').style.backgroundColor).toBe('var(--ds-background-accent-gray-subtler)');
    },
};

export const LeadNoSessionToday = {
    tags: ['!dev'],
    name: 'Lead: no session today',
    args: {
        now: LEAD_DEFAULT_NOW,
        session: LEAD_SESSION_NO_SESSION_TODAY,
    },
    render: (args) => <TodayCardLeadTutor {...args} />,
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('heading', { level: 2, name: 'Next session · Tuesday, Nov 24' })).toBeInTheDocument();
    },
};

export const LeadBeforeTheSession = {
    tags: ['!dev'],
    name: 'Lead: before the session',
    args: {
        now: LEAD_DEFAULT_NOW,
        session: LEAD_HOME_SESSION,
    },
    render: (args) => <TodayCardLeadTutor {...args} />,
};
