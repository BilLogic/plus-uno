import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import SignUpModal from './SignUpModal.jsx';
import TakeFillInFlag, { TAKE_FILL_IN_FLAGS } from './TakeFillInFlag.jsx';
import { SESSIONS_PAGE, TUTOR_WEEKLY } from '../fixtures.js';
import * as stories from './SignUpModal.stories.jsx';

const FACT = (n) => `.plus-facts__row:nth-child(${n})`;

export const ANATOMY = [
    { label: 'Modal', selector: '[role="dialog"]', component: 'Modal, 6 columns', description: 'Opened from Sign up on a weekly slot; the page behind is covered by the Blanket', side: 'top', at: 'start', holds: true },
    { label: 'Title', selector: '.plus-dialog-title', component: 'Heading', description: 'Asks the question with the day: "Sign up for Tuesdays?"', side: 'start', at: 'middle' },
    { label: 'Slot line', selector: '.plus-dialog-description', component: 'Page-specific', description: 'School, teacher and period, as the Open to you row names them, in --ds-text-subtle', side: 'start', at: 'middle' },
    { label: 'Close', selector: '.plus-close-btn', component: 'CloseButton, subtle', description: 'Closes the Modal; the tutor is not signed up', side: 'end', at: 'start' },
    { label: 'Slot facts', selector: '.plus-facts', component: 'Facts', description: 'When, Dates and Tutors: label at the left, value at the right', side: 'end', at: 'start' },
    { label: 'Fit line', selector: FACT(4), component: 'Facts row', description: '"Your Tuesdays": the tutor’s other sessions that day and whether they overlap', side: 'end', at: 'middle' },
    { label: 'Held back', selector: FACT(5), component: 'Facts row', description: 'Students and Zoom are shown only after the tutor signs up', side: 'start', at: 'middle' },
    { label: 'Not now', selector: '.plus-footer-actions button:first-child', component: 'Button, default', description: 'Closes the Modal; nothing changes', side: 'start', at: 'middle' },
    { label: 'Sign up for Tuesdays', selector: '.plus-footer-actions button:last-child', component: 'Button, primary', description: 'Signs the tutor up in one step; the footer runs on FooterActions', side: 'end', at: 'middle' },
];

export const RULES = [
    'One step: the Modal shows every fact once and signs the tutor up from the primary Button. No second confirm step.',
    'The slot line names the teacher: it repeats what the Open to you row says, so the tutor knows it is the same slot.',
    'Say whether it fits: "Your Tuesdays" lists the tutor’s other sessions that day and says whether they overlap.',
    'Hold back student and Zoom details: they show only after the tutor signs up.',
    'A filled slot never signs the tutor up: the same Modal says "This slot just filled" and offers See other slots, which closes it and returns to Open to you.',
    'After sign-up the slot leaves Open to you; its Tuesdays show in the Schedule tagged New; View in schedule shows them.',
    'The secondary Button reads "Not now", never "Cancel" or "Go back".',
];

/** The Westview K-8 Tuesdays, the slot every state is about. */
const WESTVIEW = SESSIONS_PAGE.open.open.find((row) => row.id === 'westview-k-8-adeyemi-tuesdays');

const DEFAULT_PROPS = {
    slot: WESTVIEW,
    show: true,
    week: TUTOR_WEEKLY,
    onClose: fn(),
    onSignUp: fn(),
    onSeeOtherSlots: fn(),
};

/** The Modal over a stand-in screen, still, as the docs draw it: it covers its positioned container. */
const Framed = (props) => (
    <div inert style={{ position: 'relative', minHeight: 'var(--size-4000)', width: '100%' }}>
        <SignUpModal {...props} />
    </div>
);
Framed.propTypes = SignUpModal.propTypes;

const renderPage = () => (
    <PartPage
        part="SignUpModal"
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
    title: 'Flows/Toolkit/Parts/Sign up',
    component: SignUpModal,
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
    name: 'Sign up',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [role="dialog"]');
        expect(livePart).not.toBeNull();
        expect(livePart.getBoundingClientRect().width).toBeGreaterThanOrEqual(100);
        expect(livePart).toHaveTextContent('Sign up for Tuesdays?');
        for (const { label, selector } of ANATOMY) {
            expect(livePart.matches(selector) || livePart.querySelector(selector), `anatomy "${label}" resolves`).toBeTruthy();
        }

        const propsBlock = canvasElement.querySelector('[data-testid="part-properties"]');
        expect(propsBlock).not.toBeNull();
        const hasRow = propsBlock.querySelector('tbody tr, tr');
        const hasGapRow = propsBlock.querySelector('.plus-docs-gap-row');
        expect(hasRow || hasGapRow, 'Properties block has either a row or the gap row').toBeTruthy();
    },
};

/* ---------- Declared state stories for the Part ---------- */

/** One step: when, the dates, who is on it, and whether it fits the tutor's week. */
export const SignUp = {
    name: 'Sign up',
    render: (args) => <Framed {...args} />,
    play: async ({ canvasElement }) => {
        const dialog = canvasElement.querySelector('[role="dialog"]');
        await expect(dialog).toHaveTextContent('Your Tuesdays');
        await expect(dialog.querySelector('.plus-footer-actions button:last-child')).toHaveTextContent('Sign up for Tuesdays');
    },
};

/** Slot filled while deciding: someone was first; the tutor is not signed up. */
export const SlotFilled = {
    name: 'Slot filled while deciding',
    args: { filled: true },
    render: (args) => <Framed {...args} />,
    play: async ({ canvasElement }) => {
        const dialog = canvasElement.querySelector('[role="dialog"]');
        await expect(dialog).toHaveTextContent('This slot just filled');
        await expect(dialog).toHaveTextContent('5 of 5 · full');
        await expect(dialog.querySelector('.plus-footer-actions button:last-child')).toHaveTextContent('See other slots');
    },
};

/** Signed up: the Flag with the next actions, held still so it can be read. */
export const SignedUp = {
    name: 'Signed up',
    render: () => (
        <TakeFillInFlag
            results={[{ id: 'signed-up', result: 'signedUp', session: WESTVIEW }]}
            containerPosition="static"
            autohide={false}
            onViewInSchedule={fn()}
            onDismiss={fn()}
        />
    ),
    play: async ({ canvasElement }) => {
        const flag = canvasElement.querySelector(`[data-testid="${TAKE_FILL_IN_FLAGS}"] .plus-flag`);
        await expect(flag).toHaveTextContent('You’re signed up for Tuesdays');
        await expect(flag).toHaveTextContent('Westview K-8, 2:15 to 3:15, from Dec 1. The sessions are in your schedule.');
    },
};
