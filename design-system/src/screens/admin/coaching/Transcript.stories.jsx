import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import Transcript from '@/flows/admin/coaching/Transcript.jsx';
import { OPEN_RECORDINGS } from '@/flows/admin/coaching/fixtures.js';
import { reviewOf } from '@/flows/admin/coaching/reviewFixtures.js';
import * as stories from './Transcript.stories.jsx';

const RECORDING = reviewOf(OPEN_RECORDINGS.find((r) => r.id === 'm1'));

const Q = '[data-testid="transcript"]';

export const ANATOMY = [
    { label: 'All or Flagged', selector: `${Q} .plus-segmented-control`, component: 'SegmentedControl', description: 'Every visit, or only those that hold a flag', side: 'end', at: 'middle' },
    { label: 'Visit', selector: `${Q} .plus-accordion-item:first-of-type`, component: 'Accordion', description: 'One visit: the student, the round and its time', side: 'start', at: 'start' },
    { label: 'Pick box', selector: `${Q} .plus-transcript__line [role="checkbox"]`, component: 'Checkbox', description: 'Picks a line; a second box picks everything between', side: 'start', at: 'middle' },
    { label: 'Time', selector: `${Q} .plus-transcript__time`, component: 'Button, subtle', description: 'Moves the recording to this line', side: 'start', at: 'middle' },
    { label: 'What happened', selector: `${Q} .plus-transcript__event`, component: 'StatusTag', description: 'A shared screen, an iReady answer, a chat or a quiet stretch, between the lines', side: 'end', at: 'middle' },
];

export const RULES = [
    'Lines are grouped by visit, and the visit that holds the open flag opens by itself.',
    'A flagged stretch starts with its flag, which opens the decision.',
    'Two boxes pick everything between them. The picked part can become a flag, or its time can be copied.',
    'Flagged keeps only the visits that hold a flag.',
    'Quiet stretches and events are written in words, so nothing is told by a gap alone.',
];

const DEFAULT_PROPS = {
    recording: RECORDING,
    flags: RECORDING.flags,
    activeFlagId: RECORDING.flags[0].id,
    time: RECORDING.flags[0].from,
    onSeek: fn(),
    onSelectFlag: fn(),
    onFlagLines: fn(),
    onPickedChange: fn(),
    onCopy: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16879:135417"
        part="Transcript"
        statePicker
        flow="Admin"
        component={Transcript}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Admin/Coaching/Transcript',
    component: Transcript,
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
    name: 'Transcript',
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
    name: 'All visits',
    render: (args) => <Transcript {...args} />,
};

export const Flagged = {
    tags: ['!dev'],
    name: 'Flagged only',
    args: { defaultView: 'flagged' },
    render: (args) => <Transcript {...args} />,
};

export const LinesPicked = {
    tags: ['!dev'],
    name: 'Lines picked',
    args: { defaultPicked: [804, 860] },
    render: (args) => <Transcript {...args} />,
};
