import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ApprovalsQueue, { DecisionPanel } from './ApprovalsQueue.jsx';
import { CALL_OFFS } from './fixtures.js';
import * as stories from './ApprovalsQueue.stories.jsx';

const Q = '[data-testid="approvals-queue"]';
const FIRST_ROW = `${Q} tbody tr:first-child`;

export const ANATOMY = [
    { label: 'Section', selector: `${Q} .plus-template-section`, component: 'Section, Table', description: 'Search and filters over a table; a visually hidden heading names it for screen readers. Under the page tabs it has no views row', side: 'top', at: 'start' },
    { label: 'Rule note', selector: `${Q} .plus-template-section-description`, component: 'Page-specific', description: 'Who decides what: under 12 h and recurring call-offs here, 12 h or more automatically', side: 'top', at: 'middle' },
    { label: 'Search', selector: `${Q} .plus-search-field`, component: 'SearchField, compact', description: 'Searches requests by tutor, school, or reason', side: 'start', at: 'middle' },
    { label: 'Scope', selector: `${Q} button:has(.plus-filter-btn__label)`, component: 'FilterButton, PopupSelect', description: 'My tutors or All tutors, right after Search', side: 'top', at: 'end' },
    { label: 'Header row', selector: `${Q} thead tr`, component: 'DynamicTable', description: 'Sortable columns: Tutor, Session, Notice, Unexcused this term, Coverage, then Reason', side: 'end', at: 'start' },
    { label: 'Row', selector: FIRST_ROW, component: 'DynamicTable, Avatar', description: 'One request: tutor, session, notice, unexcused this term, coverage, reason', side: 'start', at: 'middle' },
    { label: 'Coverage', selector: `${FIRST_ROW} .plus-status`, component: 'StatusTag or Page-specific', description: '"No lead" in a tag, or who covers it as "4 of 4"', side: 'end', at: 'middle' },
    { label: 'Decide', selector: `${FIRST_ROW} td:last-child button`, component: 'Button, default, compact', description: 'Opens the decision Panel for that row; so does a press on the row', side: 'end', at: 'middle' },
    { label: 'Footer pager', selector: `${Q} nav`, component: 'Pagination', description: 'Row range and page controls under the table', side: 'end', at: 'end' },
];

export const RULES = [
    'Call-offs under 12 hours wait for a decision; 12 hours or more is approved automatically and listed under Automated.',
    'A decision is Excused or Unexcused; Unexcused adds 1 to the tutor’s Unexcused this term count.',
    'A filled call-off is still the supervisor’s to decide.',
];

const DEFAULT_PROPS = {
    callOffs: CALL_OFFS,
    defaultScope: 'mine',
    onDecide: fn(),
    onUndo: fn(),
    onMakeLead: fn(),
    onOpenTutor: fn(),
    onSeeAutomated: fn(),
};

const renderPage = () => (
    <PartPage
        part="ApprovalsQueue"
        flow="Admin"
        component={ApprovalsQueue}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Flows/Admin/Parts/Approvals',
    component: ApprovalsQueue,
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
    name: 'Approvals',
    parameters: {
        a11y: {
            config: {
                // The Part page draws the queue several times (the part, anatomy, states), so their pagers share one name, colliding under landmark-unique.
                rules: [{ id: 'landmark-unique', enabled: false }],
            },
        },
    },
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector(`section[aria-labelledby="heading-the-part"] ${Q}`);
        expect(livePart).not.toBeNull();
        expect(livePart.getBoundingClientRect().width).toBeGreaterThanOrEqual(100);

        const propsBlock = canvasElement.querySelector('[data-testid="part-properties"]');
        expect(propsBlock).not.toBeNull();
    },
};

/* ---------- Declared state stories for the Part ---------- */

const request = (id) => CALL_OFFS.find((c) => c.id === id);

export const ToDecide = {
    name: 'To decide',
    render: (args) => <ApprovalsQueue {...args} />,
};

export const AllTutors = {
    name: 'All tutors',
    args: { defaultScope: 'all' },
    render: (args) => <ApprovalsQueue {...args} />,
};

export const DecisionPanelNoLead = {
    name: 'Decision Panel',
    render: () => <DecisionPanel request={request('amelia-blue')} />,
};

export const DecisionPanelFilled = {
    name: 'Unexcused',
    render: () => <DecisionPanel request={request('nina-becker')} />,
};

export const WeeklyChangeRequest = {
    name: 'Weekly change request',
    render: () => <DecisionPanel request={request('diego-alvarez')} />,
};

export const NothingToDecide = {
    name: 'Nothing to decide',
    args: { callOffs: [] },
    render: (args) => <ApprovalsQueue {...args} />,
};
