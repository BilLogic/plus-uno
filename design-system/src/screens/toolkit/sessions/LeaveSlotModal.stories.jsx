import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import { anatomyFigureIsSound } from '@/storybook-docs/lib/anatomy-asserts.js';
import { SESSIONS_PAGE } from '@/flows/toolkit/fixtures.js';
import LeaveSlotModal from '@/flows/toolkit/sessions/LeaveSlotModal.jsx';
import * as stories from './LeaveSlotModal.stories.jsx';

export const ANATOMY = [
    { label: 'Form', selector: '[role="dialog"]', component: 'Modal, 8 columns', description: 'Opened from the row menu; the page behind is covered', side: 'top', at: 'start', holds: true },
    { label: 'Title', selector: '.plus-dialog-title', component: 'Heading', description: 'Names the weekday and the school', side: 'start', at: 'middle' },
    { label: 'Class', selector: '.plus-dialog-description', component: 'Page-specific', description: 'The teacher and time, in subtle text (--ds-text-subtle)', side: 'start', at: 'middle' },
    { label: 'Close', selector: '.plus-close-btn', component: 'CloseButton, subtle', description: 'Closes the form; nothing is sent', side: 'end', at: 'start' },
    { label: 'What leaving means', selector: '.plus-facts', component: 'Facts', description: 'How many sessions the tutor would leave, and who approves it', side: 'end', at: 'middle' },
    { label: 'Reason', selector: '.plus-select-wrapper', component: 'Select', description: 'Labeled Reason; "Choose a reason" until one is picked', side: 'start', at: 'middle' },
    { label: 'Keep slot', selector: '.plus-footer-actions button:first-child', component: 'Button, default', description: 'Closes the form; nothing is sent', side: 'start', at: 'middle' },
    { label: 'Send', selector: '.plus-footer-actions button:last-child', component: 'Button, primary', description: '"Ask to leave", or "Leave slot" when no approval is needed', side: 'end', at: 'middle' },
];

export const RULES = [
    'The supervisor approves it. Until then the tutor stays on every session of the slot.',
    'A slot signed up for by mistake in the last 24 hours is left at once, unless its first session starts in under 12 hours.',
    'A session in under 12 hours needs its own call-off.',
];

/** Tue, Nov 24 at Lincoln Middle, one session of a weekly slot. */
const TUESDAY = SESSIONS_PAGE.open.mine.next[0].rows.find((row) => row.day === '2026-11-24');

const DEFAULT_PROPS = {
    session: TUESDAY,
    show: true,
    left: '23 sessions, Nov 24 to May 25',
    defaultReason: 'class',
    onClose: fn(),
    onSend: fn(),
};

/** The Modal over a stand-in screen, still, as the docs draw it: it covers its positioned container. */
const Framed = (props) => (
    <div inert style={{ position: 'relative', minHeight: 'calc(var(--height-2000) * 2)', width: '100%' }}>
        <LeaveSlotModal {...props} />
    </div>
);
Framed.propTypes = LeaveSlotModal.propTypes;

const renderPage = () => (
    <PartPage
        figmaNode="16881:284563"
        statePicker
        part="LeaveSlotModal"
        flow="Toolkit"
        component={Framed}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Toolkit/Sessions/Leave slot modal',
    component: LeaveSlotModal,
    tags: ['autodocs'],
    parameters: { layout: 'padded', docs: { page: renderPage } },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
};

/** The full Part page. */
export const PartPageStory = {
    parameters: { redline: { gallery: true } },
    name: 'Leave slot modal',
    tags: ['!dev'],
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [role="dialog"]');
        await expect(livePart).toHaveTextContent('Leave Tuesdays at Lincoln Middle?');
        for (const { label, selector } of ANATOMY) {
            expect(livePart.matches(selector) || livePart.querySelector(selector), `anatomy "${label}" resolves`).toBeTruthy();
        }
        await anatomyFigureIsSound(canvasElement, ANATOMY);
    },
};

const TEST = ['!dev'];
const dialogIn = (canvasElement) => canvasElement.querySelector('[role="dialog"]');
const sendIn = (canvasElement) => dialogIn(canvasElement).querySelector('.plus-footer-actions button:last-child');

/** Leave form: the supervisor approves it. */
export const LeaveForm = {
    name: 'Leave form',
    tags: TEST,
    render: (args) => <Framed {...args} />,
    play: async ({ canvasElement }) => {
        await expect(dialogIn(canvasElement)).toHaveTextContent('Sam R. approves it. Until then you stay on every session.');
        await expect(sendIn(canvasElement)).toHaveTextContent('Ask to leave');
    },
};

/** Signed up by mistake in the last 24 hours: no approval, so the button leaves the slot. */
export const Mistake = {
    name: 'Signed up by mistake',
    tags: TEST,
    args: { defaultReason: 'mistake', canUndoSignUp: true },
    render: (args) => <Framed {...args} />,
    play: async ({ canvasElement }) => {
        await expect(dialogIn(canvasElement)).toHaveTextContent('You leave right away. It doesn’t count as a call-off.');
        await expect(sendIn(canvasElement)).toHaveTextContent('Leave slot');
    },
};

/** The next session starts in under 12 hours: the request does not cover it. */
export const NextSessionSoon = {
    name: 'Next session soon',
    tags: TEST,
    args: { nextIsSoon: true },
    render: (args) => <Framed {...args} />,
    play: async ({ canvasElement }) => {
        await expect(dialogIn(canvasElement)).toHaveTextContent('The next session starts in under 12 hours');
    },
};

/** Other: an optional note for the supervisor. */
export const OtherReason = {
    name: 'Other reason',
    tags: TEST,
    args: { defaultReason: 'other' },
    render: (args) => <Framed {...args} />,
    play: async ({ canvasElement }) => {
        await expect(dialogIn(canvasElement)).toHaveTextContent('Note for Sam R.');
    },
};

/** The request failed: the reason is kept, and the button reads Try again. */
export const Failed = {
    name: 'Request failed',
    tags: TEST,
    args: { failed: true },
    render: (args) => <Framed {...args} />,
    play: async ({ canvasElement }) => {
        await expect(dialogIn(canvasElement)).toHaveTextContent('You are still on this slot.');
        await expect(sendIn(canvasElement)).toHaveTextContent('Try again');
    },
};
