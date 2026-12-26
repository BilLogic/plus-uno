import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import FlagDecision from '@/flows/admin/coaching/FlagDecision.jsx';
import { ME, OPEN_RECORDINGS } from '@/flows/admin/coaching/fixtures.js';
import { NOW, reviewOf } from '@/flows/admin/coaching/reviewFixtures.js';
import { draftFor, EXCUSED, NOT_A_VIOLATION, UNEXCUSED } from '@/flows/admin/coaching/reviewModel.js';
import * as stories from './FlagDecision.stories.jsx';

const { flags: FLAGS } = reviewOf(OPEN_RECORDINGS.find((r) => r.id === 'm1'));
const [CONDUCT_FLAG, QUIET_FLAG] = FLAGS;

const Q = '[data-testid="flag-decision"]';

export const ANATOMY = [
    { label: 'Position', selector: `${Q} .plus-heading`, component: 'Heading', description: 'Which flag of the recording this is', side: 'start', at: 'middle' },
    { label: 'Flagged part', selector: `${Q} button[aria-label^="Play the flagged part"]`, component: 'Button', description: 'Plays the flagged part', side: 'top', at: 'middle' },
    { label: 'Previous and Next', selector: `${Q} button[aria-label="Next flag"]`, component: 'IconButton', description: 'Steps through the recording’s flags', side: 'end', at: 'middle' },
    { label: 'Decision', selector: `${Q} fieldset, ${Q} [role="radiogroup"]`, component: 'RadioGroup', description: 'Unexcused, Excused or Not a violation, with what each means', side: 'start', at: 'middle' },
    { label: 'Save', selector: `${Q} .plus-btn--primary`, component: 'Button, primary', description: 'Saves and goes to the next flag; says so first when it escalates', side: 'end', at: 'middle' },
];

export const RULES = [
    'No answer is picked at first: the AI’s flag is a question, not a decision.',
    'Area and severity start as the AI’s. Change opens both.',
    'Not a violation asks why, so the AI’s mistakes can be counted.',
    'A High conduct flag goes to Escalations and never becomes coaching. The card says so before it saves.',
    'A decision that does not save stays on the card with every answer kept.',
    'A saved decision can be changed. A flag a colleague decided keeps their decision.',
];

const DEFAULT_PROPS = {
    flag: QUIET_FLAG,
    position: 2,
    count: FLAGS.length,
    draft: draftFor(QUIET_FLAG),
    supervisor: ME,
    now: NOW,
    hasNext: true,
    onDraft: fn(),
    onSave: fn(),
    onDiscard: fn(),
    onChangeDecision: fn(),
    onNextFlag: fn(),
    onPrevious: fn(),
    onNext: fn(),
    onPlay: fn(),
    onOpenEscalation: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16879:135416"
        part="FlagDecision"
        statePicker
        flow="Admin"
        component={FlagDecision}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Admin/Coaching/Flag decision',
    component: FlagDecision,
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
    name: 'Flag decision',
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
    name: 'Nothing chosen yet',
    render: (args) => <FlagDecision {...args} />,
};

export const NotAViolation = {
    tags: ['!dev'],
    name: 'Not a violation',
    args: { draft: { ...draftFor(QUIET_FLAG), decision: NOT_A_VIOLATION } },
    render: (args) => <FlagDecision {...args} />,
};

export const Escalates = {
    tags: ['!dev'],
    name: 'Goes to Escalations',
    args: { flag: CONDUCT_FLAG, position: 1, draft: { ...draftFor(CONDUCT_FLAG), decision: UNEXCUSED } },
    render: (args) => <FlagDecision {...args} />,
};

export const Saving = {
    tags: ['!dev'],
    name: 'Saving',
    args: { draft: { ...draftFor(QUIET_FLAG), decision: EXCUSED }, status: 'saving' },
    render: (args) => <FlagDecision {...args} />,
};

export const DidntSave = {
    tags: ['!dev'],
    name: 'Didn’t save',
    args: { draft: { ...draftFor(QUIET_FLAG), decision: EXCUSED }, status: 'failed' },
    render: (args) => <FlagDecision {...args} />,
};

export const Decided = {
    tags: ['!dev'],
    name: 'Decided',
    args: { decision: { ...draftFor(QUIET_FLAG), decision: UNEXCUSED, by: ME, at: NOW } },
    render: (args) => <FlagDecision {...args} />,
};

export const YourFlag = {
    tags: ['!dev'],
    name: 'A flag you added',
    args: { flag: { ...QUIET_FLAG, id: 'yours', isYours: true, severity: null, why: '' }, draft: { ...draftFor(QUIET_FLAG), severity: null } },
    render: (args) => <FlagDecision {...args} />,
};
