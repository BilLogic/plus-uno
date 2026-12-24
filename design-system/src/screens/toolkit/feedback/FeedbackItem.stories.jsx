import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import FeedbackItem from '@/flows/toolkit/feedback/FeedbackItem.jsx';
import { FEEDBACK_ITEMS } from '@/flows/toolkit/feedback/fixtures.js';
import * as stories from './FeedbackItem.stories.jsx';

const ITEM = '[data-testid="feedback-item"]';

export const ANATOMY = [
    { label: 'Item', selector: ITEM, component: 'Accordion, separated', description: 'A row that opens; each item is its own container, --stack-md apart', side: 'top', at: 'start', holds: true },
    { label: 'Kind icon', selector: `${ITEM} .plus-accordion-elem`, component: 'Icon', description: 'A check for Doing well, a lightbulb for Try next', side: 'start', at: 'start' },
    { label: 'Item text', selector: '[data-testid="feedback-item-text"]', component: 'Page-specific', description: 'One sentence about this tutor’s sessions', side: 'top', at: 'middle' },
    { label: 'Meter', selector: '[data-testid="feedback-item-meter"]', component: 'Page-specific', description: 'One segment per session, filled for the sessions it was seen in, with the count beside it (Doing well has words, no bar)', side: 'top', at: 'end' },
    { label: 'Source', selector: `${ITEM} .plus-tag`, component: 'Tag, agent or person', description: '"AI" with the robot, or the supervisor’s name such as "Sam R."', side: 'end', at: 'start' },
    { label: 'Approved mark', selector: `${ITEM} [aria-label^="Approved by"]`, component: 'Icon', description: 'A supervisor approved the AI item', side: 'end', at: 'start' },
    { label: 'Chevron', selector: `${ITEM} .plus-accordion-chevron`, component: 'Accordion', description: 'Opens and closes the item', side: 'end', at: 'start' },
    { label: 'Why', selector: '[data-testid="feedback-item-why"]', component: 'Page-specific', description: 'Why it matters, in --ds-text-subtle', side: 'start', at: 'middle' },
    { label: 'Evidence', selector: `${ITEM} .plus-evidence`, component: 'EvidenceBlock', description: 'Who, when and the time in the recording, then the lines said, the ones that matter highlighted', side: 'start', at: 'middle' },
    { label: 'Rating', selector: `${ITEM} .plus-feedback-rating`, component: 'FeedbackRating', description: 'Helpful, Not helpful or Inaccurate, with an optional follow-up and Send; AI items only', side: 'end', at: 'middle' },
    { label: 'Learn more', selector: '[data-testid="feedback-item-learn-more"]', component: 'Heading and Button, link', description: 'A lesson and a clip that go with the item', side: 'end', at: 'end' },
];

export const RULES = [
    'Only AI items are rated; supervisor items are shown as theirs and are answered with a reply. A double press on Send reply sends it once and opens no second one.',
    'Helpful folds the item to a "Rated …" tag at once; Not helpful and Inaccurate ask an optional follow-up and fold it on Send. Focus moves to the item’s row.',
    'Folding an item, or looking at another period, keeps the replies sent, the one being written, and a rating or comment not sent yet. Cancel drops the reply being written. A rating is sent once.',
    'The AI tag, the approved mark and the supervisor’s name keep the source clear without relying on color.',
    'At most two AI items appear in a period.',
    'Doing well has words, no bar; Try next items keep their bar.',
];

const DEFAULT_PROPS = {
    item: FEEDBACK_ITEMS.selfTalk,
    supervisor: 'Sam R.',
    tutorName: 'Jordan Diaz',
    defaultOpen: true,
    onOpenChange: fn(),
    onRate: fn(),
    onReply: fn(),
    onLearnMore: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16379:24323"
        part="FeedbackItem"
        flow="Toolkit"
        component={FeedbackItem}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Toolkit/Feedback/Feedback item',
    component: FeedbackItem,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
};

/** The full Part page with the six blocks. */
export const PartPageStory = {
    tags: ['!dev'],
    name: 'Feedback item',
    parameters: {
        redline: { gallery: true },
        a11y: {
            config: {
                // The Part page draws the item several times (the part, anatomy, states), so their open bodies share one name.
                rules: [{ id: 'landmark-unique', enabled: false }],
            },
        },
    },
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector(`section[aria-labelledby="heading-the-part"] ${ITEM}`);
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

export const TryNextClosed = {
    tags: ['!dev'],
    name: 'Try next, closed',
    args: { defaultOpen: false },
    render: (args) => <FeedbackItem {...args} />,
};

export const SupervisorClosed = {
    tags: ['!dev'],
    name: 'Supervisor item, closed',
    args: { item: FEEDBACK_ITEMS.firstStep, defaultOpen: false },
    render: (args) => <FeedbackItem {...args} />,
};

export const TryNextOpen = {
    tags: ['!dev'],
    name: 'Try next, open',
    render: (args) => <FeedbackItem {...args} />,
};

export const DoingWellOpen = {
    tags: ['!dev'],
    name: 'Doing well, open',
    args: { item: FEEDBACK_ITEMS.greetedKiera },
    render: (args) => <FeedbackItem {...args} />,
};

export const SupervisorOpen = {
    tags: ['!dev'],
    name: 'Supervisor item, open',
    args: { item: FEEDBACK_ITEMS.firstStep },
    render: (args) => <FeedbackItem {...args} />,
};

export const ExampleItems = {
    tags: ['!dev'],
    name: 'Example items',
    args: { defaultOpen: false },
    render: (args) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
            <FeedbackItem {...args} item={FEEDBACK_ITEMS.exampleGreeted} />
            <FeedbackItem {...args} item={FEEDBACK_ITEMS.exampleWalkThrough} />
        </div>
    ),
};
