import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import TakeFillInFlag, { TAKE_FILL_IN_FLAGS } from './TakeFillInFlag.jsx';
import { SESSIONS_PAGE } from '../fixtures.js';
import * as stories from './TakeFillInFlag.stories.jsx';

const FLAG = `[data-testid="${TAKE_FILL_IN_FLAGS}"] .plus-flag`;

export const ANATOMY = [
    { label: 'Flag', selector: FLAG, component: 'Flag', description: 'Confirms the result of taking a fill-in', side: 'top', at: 'start', holds: true },
    { label: 'Status icon', selector: `${FLAG} .plus-flag-icon`, component: 'Icon', description: 'Success when taken, warning when someone else took it', side: 'start', at: 'middle' },
    { label: 'Title', selector: `${FLAG} .plus-flag-title`, component: 'Flag', description: 'Names the school and date', side: 'top', at: 'middle' },
    { label: 'Description', selector: `${FLAG} .plus-flag-body`, component: 'Flag', description: 'Says what changed', side: 'start', at: 'middle' },
    { label: 'Undo', selector: `${FLAG} .plus-flag-action`, component: 'Flag action', description: 'Gives the fill-in back, shown only when taken', side: 'end', at: 'middle' },
    { label: 'Dismiss', selector: `${FLAG} .plus-close-btn`, component: 'CloseButton', description: 'Closes the flag', side: 'end', at: 'start' },
];

export const RULES = [
    'A first fill-in goes straight through, with no consent form; agreements are accepted at sign-up.',
];

/** The Lincoln Middle fill-in on Fri, Nov 20, the one every state is about. */
const LINCOLN = SESSIONS_PAGE.open.open[0];

const DEFAULT_PROPS = {
    result: 'taken',
    session: LINCOLN,
    // In its place on the page, not over it.
    containerPosition: 'static',
    onUndo: fn(),
    onDismiss: fn(),
};

const renderPage = () => (
    <PartPage
        part="TakeFillInFlag"
        flow="Toolkit"
        component={TakeFillInFlag}
        stories={stories}
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Flows/Toolkit/Parts/Take a fill-in',
    component: TakeFillInFlag,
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
    name: 'Take a fill-in',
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

export const Taken = {
    name: 'Taken',
    args: { result: 'taken' },
    render: (args) => <TakeFillInFlag {...args} />,
};

export const TakenBySomeoneElse = {
    name: 'Taken by someone else',
    args: { result: 'takenFirst' },
    render: (args) => <TakeFillInFlag {...args} />,
};
