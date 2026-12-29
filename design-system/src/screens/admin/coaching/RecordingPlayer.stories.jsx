import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import RecordingPlayer from '@/flows/admin/coaching/RecordingPlayer.jsx';
import { OPEN_RECORDINGS } from '@/flows/admin/coaching/fixtures.js';
import { reviewOf } from '@/flows/admin/coaching/reviewFixtures.js';
import * as stories from './RecordingPlayer.stories.jsx';

const RECORDING = reviewOf(OPEN_RECORDINGS.find((r) => r.id === 'm1'));

const Q = '[data-testid="recording-player"]';

export const ANATOMY = [
    { label: 'Picture', selector: `${Q} .plus-recording-stage`, component: 'Icon', description: 'The shared screen or the cameras, and the line being said', side: 'start', at: 'start' },
    { label: 'Controls', selector: `${Q} .plus-recording-controls`, component: 'IconButton', description: 'Play, back and forward 10 seconds, then the time and the visit it falls in', side: 'start', at: 'middle' },
    { label: 'Actions', selector: `${Q} .plus-recording-controls__end`, component: 'Button, DropdownMenu', description: 'Add to highlights, Flag moment, speed and lanes', side: 'end', at: 'middle' },
    { label: 'Slider', selector: `${Q} .plus-form-range-track`, component: 'Slider', description: 'Moves through the recording by key or pointer', side: 'end', at: 'middle' },
    { label: 'Flags lane', selector: `${Q} .plus-recording-lane__mark`, component: 'Button', description: 'Each flag on its second, numbered; a decided one takes a tick', side: 'start', at: 'middle' },
    { label: 'Visits lane', selector: `${Q} .plus-recording-lane__span`, component: 'Button', description: 'Which student the tutor was with, and for how long; a press goes there', side: 'start', at: 'middle' },
];

export const RULES = [
    'Every lane shares the slider’s scale, so a flag, a visit and a quiet stretch line up.',
    'A flag is numbered and named, never told by color alone.',
    'Every lane shows at first: flags, visits, the screen, audio, chat and reviews. Lanes hides any but Flags.',
    'When the video does not load, the timeline and the transcript still work, so a flag can be decided.',
    'At phone width a visit shows the student’s initials, and its name says it in full.',
];

const DEFAULT_PROPS = {
    recording: RECORDING,
    flags: RECORDING.flags,
    activeFlagId: RECORDING.flags[0].id,
    time: RECORDING.flags[0].from,
    onSeek: fn(),
    onPlayingChange: fn(),
    onSpeedChange: fn(),
    onLanesChange: fn(),
    onSelectFlag: fn(),
    onAddHighlight: fn(),
    onFlagMoment: fn(),
    onRetryVideo: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16879:135415"
        part="RecordingPlayer"
        statePicker
        flow="Admin"
        component={RecordingPlayer}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Admin/Coaching/Recording player',
    component: RecordingPlayer,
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
    name: 'Recording player',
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
    name: 'At a flag',
    render: (args) => <RecordingPlayer {...args} />,
};

export const Playing = {
    tags: ['!dev'],
    name: 'Playing',
    args: { isPlaying: true },
    render: (args) => <RecordingPlayer {...args} />,
};

export const AllLanes = {
    tags: ['!dev'],
    name: 'Every lane',
    args: { lanes: ['visits', 'screen', 'audio', 'chat', 'reviews'] },
    render: (args) => <RecordingPlayer {...args} />,
};

export const VideoLoading = {
    tags: ['!dev'],
    name: 'Video loading',
    args: { videoStatus: 'loading' },
    render: (args) => <RecordingPlayer {...args} />,
};

export const VideoCouldntLoad = {
    tags: ['!dev'],
    name: 'Video didn’t load',
    args: { videoStatus: 'error' },
    render: (args) => <RecordingPlayer {...args} />,
};
