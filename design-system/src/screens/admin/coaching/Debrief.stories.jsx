import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import DebriefView from '@/flows/admin/coaching/DebriefView.jsx';
import { LAST_WEEK, LEADS, POINTS } from '@/flows/admin/coaching/debriefFixtures.js';
import { NOW } from '@/flows/admin/coaching/reviewFixtures.js';
import { useDebrief } from '@/flows/admin/coaching/useDebrief.jsx';
import * as stories from './Debrief.stories.jsx';

/** The Part with what the page keeps for it, so a choice made here shows. */
const HeldDebriefView = ({ defaults, points = POINTS, ...props }) => {
    const held = useDebrief({ lastWeek: LAST_WEEK, points, leads: LEADS, now: NOW, defaults });
    return <DebriefView {...props} held={held} />;
};
const { held: _held, ...shownPropTypes } = DebriefView.propTypes;
HeldDebriefView.propTypes = shownPropTypes;
HeldDebriefView.__docgenInfo = DebriefView.__docgenInfo;

const Q = '[data-testid="debrief"]';

export const ANATOMY = [
    { label: 'Status', selector: `${Q} .plus-status`, component: 'StatusTag', description: 'Draft, Sent, or Changed since it was sent', side: 'top', at: 'middle' },
    { label: 'Send', selector: `${Q} [data-send]`, component: 'Button, primary', description: 'Sends the agenda and each lead’s actions on Slack', side: 'end', at: 'middle' },
    { label: 'Add a talking point', selector: `${Q} [data-add-point]`, component: 'Button', description: 'Adds the supervisor’s own point', side: 'end', at: 'middle' },
    { label: 'Talking point', selector: `${Q} [data-point]`, component: 'Card, BarChart', description: 'One point with its evidence and who it is from', side: 'start', at: 'middle' },
    { label: 'Suggestion', selector: `${Q} [data-point="goodbyes"]`, component: 'Card', description: 'What the AI suggests; it joins the agenda only when added', side: 'start', at: 'middle' },
    { label: 'Actions by lead', selector: `${Q} [data-action]`, component: 'Avatar, Button', description: 'What each lead takes on, and by when', side: 'start', at: 'middle' },
];

export const RULES = [
    'The draft saves itself, and says when it last did.',
    'What is taken off the agenda comes back with Undo.',
    'A clip can be suggested only once its tutor has agreed to show it.',
    'Sending goes to every lead on Slack: the agenda, and each lead’s own actions.',
    'A change after sending reaches no one until the update is sent.',
    'Present shows one step at a time and leaves out where a point came from.',
];

const DEFAULT_PROPS = {
    onPresent: fn(),
    onRetry: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16879:177901"
        part="DebriefView"
        statePicker
        flow="Admin"
        component={HeldDebriefView}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Admin/Coaching/Debrief',
    component: DebriefView,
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
    name: 'Debrief',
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

export const Default = {
    tags: ['!dev'],
    name: 'Draft',
    render: (args) => <HeldDebriefView {...args} />,
};

export const SendModal = {
    tags: ['!dev'],
    name: 'Send',
    args: { defaultModal: 'send' },
    render: (args) => <HeldDebriefView {...args} />,
};

export const Sent = {
    tags: ['!dev'],
    name: 'Sent',
    args: { defaults: { sentAt: '2026-11-19T13:40' } },
    render: (args) => <HeldDebriefView {...args} />,
};

export const Changed = {
    tags: ['!dev'],
    name: 'Changed since it was sent',
    args: { defaults: { sentAt: '2026-11-19T13:40', isChanged: true } },
    render: (args) => <HeldDebriefView {...args} />,
};

export const NotSaved = {
    tags: ['!dev'],
    name: 'Not saved',
    args: { defaults: { saveStatus: 'failed' } },
    render: (args) => <HeldDebriefView {...args} />,
};

export const Empty = {
    tags: ['!dev'],
    name: 'Nothing on the agenda',
    args: { points: [], defaults: { actions: [] } },
    render: (args) => <HeldDebriefView {...args} />,
};

export const Loading = {
    tags: ['!dev'],
    name: 'Loading',
    args: { status: 'loading' },
    render: (args) => <HeldDebriefView {...args} />,
};

export const CouldntLoad = {
    tags: ['!dev'],
    name: 'Couldn’t load',
    args: { status: 'error' },
    render: (args) => <HeldDebriefView {...args} />,
};
