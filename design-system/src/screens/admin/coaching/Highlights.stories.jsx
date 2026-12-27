import React from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import HighlightsView from '@/flows/admin/coaching/HighlightsView.jsx';
import { ME } from '@/flows/admin/coaching/fixtures.js';
import { HIGHLIGHTS } from '@/flows/admin/coaching/highlightFixtures.js';
import { NOW } from '@/flows/admin/coaching/reviewFixtures.js';
import { useHighlights } from '@/flows/admin/coaching/useHighlights.jsx';
import * as stories from './Highlights.stories.jsx';

/** The Part with what the page keeps for it, so a choice made here shows. */
const HeldHighlightsView = ({ highlights = HIGHLIGHTS, ...props }) => {
    const held = useHighlights({ highlights, supervisor: ME, today: NOW.slice(0, 10) });
    return <HighlightsView {...props} held={held} />;
};
const { held: _held, ...shownPropTypes } = HighlightsView.propTypes;
HeldHighlightsView.propTypes = shownPropTypes;
HeldHighlightsView.__docgenInfo = HighlightsView.__docgenInfo;

const Q = '[data-testid="highlights"]';

export const ANATOMY = [
    { label: 'Search', selector: `${Q} .plus-search-field`, component: 'SearchField, compact', description: 'Searches by tutor, title or skill', side: 'start', at: 'middle' },
    { label: 'Filters', selector: `${Q} button:has(.plus-filter-btn__label)`, component: 'FilterButton, PopupSelect', description: 'Status, who suggested it, and the skill', side: 'top', at: 'middle' },
    { label: 'Card', selector: `${Q} [data-highlight]`, component: 'Card', description: 'One moment: its clip, title, session, who suggested it and why. The whole card opens it', side: 'start', at: 'middle' },
];

export const RULES = [
    'Leads, the AI, the research team and the supervisor can suggest a moment. Each card says who did.',
    'Only the tutor sees a clip until they agree to share it. Their own coach review needs no yes.',
    'A tutor has 7 days to answer, with one Slack reminder on day 5. With no answer it is not shared.',
    'AI removes student names and blurs their faces first, and can miss one. The supervisor watches the clip and checks for both before anyone but its tutor can see it.',
    'Approve and Skip land as a Flag with Undo, and nobody is asked until its time ends.',
];

const DEFAULT_PROPS = {
    onGoToFlags: fn(),
    onRetry: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16878:143547"
        part="HighlightsView"
        statePicker
        flow="Admin"
        component={HeldHighlightsView}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Admin/Coaching/Highlights',
    component: HighlightsView,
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
    name: 'Highlights',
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
    name: 'To approve',
    render: (args) => <HeldHighlightsView {...args} />,
};

export const Open = {
    tags: ['!dev'],
    name: 'One open',
    args: { defaultSelectedId: 'grace-check' },
    render: (args) => <HeldHighlightsView {...args} />,
};

export const NotChecked = {
    tags: ['!dev'],
    name: 'Not checked for students',
    args: { defaultSelectedId: 'grace-check' },
    render: (args) => <HeldHighlightsView {...args} />,
    play: async ({ canvasElement }) => {
        const page = within(canvasElement);
        await userEvent.click(await page.findByRole('button', { name: 'Approve and ask Grace' }));
        await expect(await page.findByText('Watch the clip and check this first')).toBeInTheDocument();
    },
};

export const Waiting = {
    tags: ['!dev'],
    name: 'Waiting on tutors',
    args: { defaultStatus: 'waiting' },
    render: (args) => <HeldHighlightsView {...args} />,
};

export const Shared = {
    tags: ['!dev'],
    name: 'Shared',
    args: { defaultStatus: 'shared' },
    render: (args) => <HeldHighlightsView {...args} />,
};

export const NoneToApprove = {
    tags: ['!dev'],
    name: 'None to approve',
    args: { highlights: [] },
    render: (args) => <HeldHighlightsView {...args} />,
};

export const NoMatch = {
    tags: ['!dev'],
    name: 'No match',
    args: { defaultSearch: 'Zebra' },
    render: (args) => <HeldHighlightsView {...args} />,
};

export const Loading = {
    tags: ['!dev'],
    name: 'Loading',
    args: { status: 'loading' },
    render: (args) => <HeldHighlightsView {...args} />,
};

export const CouldntLoad = {
    tags: ['!dev'],
    name: 'Couldn’t load',
    args: { status: 'error' },
    render: (args) => <HeldHighlightsView {...args} />,
};
