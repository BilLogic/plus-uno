import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import FillInFlag, { TAKE_FILL_IN_FLAGS } from '@/flows/toolkit/sessions/FillInFlag.jsx';
import { SESSIONS_PAGE } from '@/flows/toolkit/fixtures.js';
import * as stories from './FillInFlag.stories.jsx';

const FLAG = `[data-testid="${TAKE_FILL_IN_FLAGS}"] .plus-flag`;

export const ANATOMY = [
    { label: 'Flag', selector: FLAG, component: 'Flag', description: 'Confirms the result of taking a fill-in', side: 'top', at: 'start', holds: true },
    { label: 'Status icon', selector: `${FLAG} .plus-flag-icon`, component: 'Icon', description: 'Success when taken, warning when someone else took it', side: 'start', at: 'middle' },
    { label: 'Title', selector: `${FLAG} .plus-flag-title`, component: 'Flag', description: 'Names the school and date', side: 'top', at: 'middle' },
    { label: 'Description', selector: `${FLAG} .plus-flag-body`, component: 'Flag', description: 'Says what changed', side: 'start', at: 'middle' },
    { label: 'Undo', selector: `${FLAG} .plus-flag-action:first-of-type`, component: 'Button, subtle', description: 'Gives the fill-in back, shown only when taken', side: 'end', at: 'middle' },
    { label: 'Add to calendar', selector: `${FLAG} .plus-flag-action:last-of-type`, component: 'Button, subtle', description: 'Opens Calendar sync', side: 'end', at: 'middle' },
    { label: 'Dismiss', selector: `${FLAG} .plus-close-btn`, component: 'CloseButton', description: 'Closes the flag', side: 'end', at: 'start' },
];

export const RULES = [
    'A first fill-in goes straight through, with no consent form; agreements are accepted at sign-up.',
    'After a take, focus is on a row or block and never on a button: Open to you’s next row, or the session’s own in All sessions and the Calendar. A second press does nothing, F6 moves to the Flag, and Undo is the next Tab.',
];

/** The Lincoln Middle fill-in on Fri, Nov 20, the one every take state is about. */
const LINCOLN = SESSIONS_PAGE.open.open[0];

/** The Westview K-8 Tuesdays, the weekly slot the signed-up state is about. */
const WESTVIEW = SESSIONS_PAGE.open.open.find((row) => row.id === 'westview-k-8-adeyemi-tuesdays');

const DEFAULT_PROPS = {
    results: [{ id: 'taken', result: 'taken', session: LINCOLN }],
    // In its place on the page, not over it.
    containerPosition: 'static',
    // Held in place, as the Part page draws it. A taken Flag stays until it is dismissed on the Sessions page too; a signed-up one leaves on the Flag's own timing unless this is off.
    autohide: false,
    onUndo: fn(),
    onAddToCalendar: fn(),
    onDismiss: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16341:48021"
        statePicker
        part="FillInFlag"
        flow="Toolkit"
        component={FillInFlag}
        stories={stories}
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Toolkit/Sessions/Fill-in flag',
    component: FillInFlag,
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
    parameters: { redline: { gallery: true } },
    name: 'Fill-in flag',
    tags: ['!dev'],
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector(`section[aria-labelledby="heading-the-part"] ${FLAG}`);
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

const TEST = ['!dev'];

/** Taken, with Undo and Add to calendar. Its countdown bar stays full, and the Flag stays until it is dismissed. */
export const Taken = {
    name: 'Taken',
    tags: TEST,
    args: { results: [{ id: 'taken', result: 'taken', session: LINCOLN }] },
    render: (args) => <FillInFlag {...args} />,
    play: async ({ canvasElement }) => {
        const flag = canvasElement.querySelector(FLAG);
        await expect(flag.querySelector('.plus-flag-timer'), 'the countdown bar').not.toBeNull();
        await expect(flag.querySelector('[data-counting]'), 'held still, not counting down').toBeNull();
        const actions = [...flag.querySelectorAll('.plus-flag-action')].map((el) => el.textContent.trim());
        await expect(actions).toEqual(['Undo', 'Add to calendar']);
    },
};

export const TakenBySomeoneElse = {
    name: 'Taken by someone else',
    tags: TEST,
    args: { results: [{ id: 'taken-first', result: 'takenFirst', session: LINCOLN }] },
    render: (args) => <FillInFlag {...args} />,
};

/** Signed up for a weekly slot: the default Flag, no countdown, with View in schedule and Add to calendar, held still so it can be read. */
export const SignedUp = {
    name: 'Signed up',
    tags: TEST,
    args: {
        results: [{ id: 'signed-up', result: 'signedUp', session: WESTVIEW }],
        onViewInSchedule: fn(),
        onAddToCalendar: fn(),
    },
    render: (args) => <FillInFlag {...args} />,
    play: async ({ canvasElement }) => {
        const flag = canvasElement.querySelector(FLAG);
        await expect(flag).toHaveTextContent('You’re signed up for Tuesdays');
        await expect(flag).toHaveTextContent('Westview K-8, 2:15–3:15 PM, from Dec 1. The sessions are in your schedule.');
        await expect(flag.querySelector('.plus-flag-timer'), 'no countdown: nothing to undo').toBeNull();
    },
};
