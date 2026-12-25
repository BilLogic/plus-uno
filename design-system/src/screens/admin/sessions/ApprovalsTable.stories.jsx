import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import GonePanel from '@/flows/shared/GonePanel.jsx';
import ApprovalsTable, { DecisionPanel, goneWords, UnexcusedModal } from '@/flows/admin/sessions/ApprovalsTable.jsx';
import { AUTOMATED, CALL_OFFS, DECIDED } from '@/flows/admin/sessions/fixtures.js';
import * as stories from './ApprovalsTable.stories.jsx';

const Q = '[data-testid="approvals-queue"]';
const FIRST_ROW = `${Q} tbody tr:first-child`;
const ROWS = `${Q} tbody`; // every body row: a part takes the first row whose marker fits, so cells of one row do not stack their markers


// Notes in the Part board's anatomy words, kept to the pieces this slice builds.
export const ANATOMY = [
    { label: 'Section', selector: `${Q} .plus-container-section`, component: 'Section, Table', description: 'Search and filters over a table; a visually hidden heading names it for screen readers', side: 'top', at: 'start' },
    { label: 'Rule note', selector: `${Q} .plus-container-section-description`, component: 'Page-specific', description: '"Under 12 h you decide. 12 h or more is approved automatically."', side: 'top', at: 'middle' },
    { label: 'Search', selector: `${Q} .plus-search-field`, component: 'SearchField, compact', description: 'Searches requests by tutor, school, or reason', side: 'start', at: 'middle' },
    { label: 'Filters', selector: `${Q} button:has(.plus-filter-btn__label)`, component: 'FilterButton, PopupSelect', description: 'View (To decide, Decided, Automated), Scope, School, Type, right after Search', side: 'top', at: 'end' },
    { label: 'Header row', selector: `${Q} thead tr`, component: 'DynamicTable, Checkbox', description: 'Select-all checkbox and sortable columns: Tutor, Session, Notice, Unexcused, Coverage, Reason', side: 'end', at: 'start' },
    { label: 'Row', selector: FIRST_ROW, component: 'DynamicTable, Checkbox, Avatar', description: 'One request: select box, tutor, session, notice, unexcused this term, coverage, reason', side: 'start', at: 'middle' },
    { label: 'Notice', selector: `${ROWS} .plus-date-tag`, component: 'DateTag', description: 'How long before the session the tutor asked, or the date a weekly change starts', side: 'top', at: 'middle' },
    { label: 'Coverage', selector: `${ROWS} .plus-status`, component: 'StatusTag or Page-specific', description: '"No lead" or "1 short" in a tag, or a quiet "Covered"', side: 'end', at: 'middle' },
    { label: 'Tutor link', selector: `${ROWS} a`, component: 'DynamicTable row link', description: 'The row opens: a press on it or on the name opens the decision Panel', side: 'end', at: 'middle' },
    { label: 'Footer pager', selector: `${Q} .plus-table-footer`, component: 'DynamicTable, Pagination', description: 'Row range under the table, with page controls once the queue runs past one page', side: 'end', at: 'end' },
];

export const RULES = [
    'Call-offs under 12 hours wait for a decision; 12 hours or more is approved automatically and listed under Automated.',
    'A decision is Excused or Unexcused; Unexcused adds 1 to the tutor’s Unexcused this term count.',
    'Each decision made in the Panel, and each bulk Excused, leaves the queue as its own Flag with Undo. It is recorded once: when the Flag’s time ends, it is dismissed or the page is left. A double press on “Save and next” decides one request: the second half does nothing to the one the Panel has moved on to.',
    'A bulk Unexcused asks first, so it is recorded at once and each call-off’s Flag has no Undo.',
    'A filled call-off is still the supervisor’s to decide.',
    'Nothing is recorded until Save. With no answer picked, Save says to choose one.',
    'Selected call-offs are decided together from the bulk bar: Excused at once, Unexcused after one confirming Modal. A weekly change is decided in the Panel only. Only rows in view count, and a bulk decision clears the selection.',
    'A request another supervisor decides, or the tutor withdraws, is never decided here. If it was open, the Panel stays until it is closed, says so and leads back to the queue. If the Unexcused question was open, the question drops it and says so, and only the rest are recorded. A decision still counting down is dropped with its Flag, and a Flag says why.',
    'A decision that does not save was not made: its request goes back in the queue, and a Flag says so, with Try again. One sent as the supervisor leaves the page has nowhere to say it yet.',
    'Decided and Automated are read only.',
];

const DEFAULT_PROPS = {
    callOffs: CALL_OFFS,
    decided: DECIDED,
    automated: AUTOMATED,
    defaultScope: 'mine',
    onDecide: fn(),
    onUndo: fn(),
    onMakeLead: fn(),
    onOpenTutor: fn(),
    onSeeAutomated: fn(),
    onViewChange: fn(),
    onQueueChange: fn(),
    onCoverChange: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16386:66113"
        part="ApprovalsTable"
        statePicker
        flow="Admin"
        component={ApprovalsTable}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Admin/Sessions/Approvals table',
    component: ApprovalsTable,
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
    name: 'Approvals table',
    tags: ['!dev'],
    parameters: {
        redline: { gallery: true },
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

        await anatomyPartsAreWhole(canvasElement, ANATOMY);
    },
};

/* ---------- Declared state stories for the Part ---------- */

const request = (id) => CALL_OFFS.find((c) => c.id === id);
const GONE = goneWords([request('amelia-blue')]);

export const ToDecide = {
    tags: ['!dev'],
    name: 'To decide',
    render: (args) => <ApprovalsTable {...args} />,
};

export const AllTutors = {
    tags: ['!dev'],
    name: 'All tutors',
    args: { defaultScope: 'all' },
    render: (args) => <ApprovalsTable {...args} />,
};

export const DecisionPanelNoLead = {
    tags: ['!dev'],
    name: 'Decision Panel',
    render: () => <DecisionPanel request={request('amelia-blue')} />,
};

export const DecisionPanelFilled = {
    tags: ['!dev'],
    name: 'Filled call-off',
    render: () => <DecisionPanel request={request('nina-becker')} />,
};

export const WeeklyChangeRequest = {
    tags: ['!dev'],
    name: 'Weekly change request',
    render: () => <DecisionPanel request={request('diego-alvarez')} />,
};

export const NoLongerNeedsADecision = {
    tags: ['!dev'],
    name: 'No longer needs a decision',
    render: () => (
        <GonePanel title="Amelia Blue · call-off" icon="calendar-xmark" header={GONE.header} description={GONE.why} backText="Back to call-offs" onClose={fn()} />
    ),
};

export const NothingToDecide = {
    tags: ['!dev'],
    name: 'Nothing to decide',
    args: { callOffs: [] },
    render: (args) => <ApprovalsTable {...args} />,
};

export const RowsSelected = {
    tags: ['!dev'],
    name: 'Rows selected',
    args: { defaultSelectedIds: ['amelia-blue', 'nina-becker'] },
    render: (args) => <ApprovalsTable {...args} />,
};

const UNEXCUSED = [request('amelia-blue'), request('nina-becker')];

export const CountSeveralAsUnexcused = {
    tags: ['!dev'],
    name: 'Count several as Unexcused',
    render: () => (
        <div inert style={{ position: 'relative', minHeight: 'calc(var(--height-2000) * 2)', width: '100%' }}>
            <UnexcusedModal requests={UNEXCUSED} onConfirm={fn()} onCancel={fn()} />
        </div>
    ),
};

export const OneWentWhileAsking = {
    tags: ['!dev'],
    name: 'One went while asking',
    render: () => (
        <div inert style={{ position: 'relative', minHeight: 'calc(var(--height-2000) * 2)', width: '100%' }}>
            <UnexcusedModal requests={UNEXCUSED.slice(1)} gone={UNEXCUSED.slice(0, 1)} onConfirm={fn()} onCancel={fn()} />
        </div>
    ),
};

export const NoneLeftToDecide = {
    tags: ['!dev'],
    name: 'None left to decide',
    render: () => (
        <div inert style={{ position: 'relative', minHeight: 'calc(var(--height-2000) * 2)', width: '100%' }}>
            <UnexcusedModal requests={[]} gone={UNEXCUSED} onConfirm={fn()} onCancel={fn()} />
        </div>
    ),
};

export const Decided = {
    tags: ['!dev'],
    name: 'Decided',
    args: { defaultView: 'decided' },
    render: (args) => <ApprovalsTable {...args} />,
};

export const Automated = {
    tags: ['!dev'],
    name: 'Automated',
    args: { defaultView: 'automated' },
    render: (args) => <ApprovalsTable {...args} />,
};

/** A send that fails the first time and lands the second. */
const failsOnce = () => {
    let sends = 0;
    return fn(() => {
        sends += 1;
        return sends === 1
            ? new Promise((resolve, reject) => setTimeout(() => reject(new Error('offline')), 300))
            : Promise.resolve();
    });
};

/** Test: a decision that does not save puts its request back and says so; Try again sends it. */
export const TestDecisionNotSaved = {
    name: 'Test: a decision that does not save is told',
    tags: ['!dev'],
    args: { onDecide: failsOnce(), defaultSelectedIds: [CALL_OFFS.find((c) => c.isMine && c.type !== 'weekly').id] },
    // A failed send is still reported to the page's error handling; held here so the run doesn't count it as its own.
    beforeEach: () => {
        const report = globalThis.reportError;
        globalThis.reportError = fn();
        return () => { globalThis.reportError = report; };
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        const { name } = CALL_OFFS.find((c) => c.id === args.defaultSelectedIds[0]);
        await userEvent.click(await canvas.findByRole('button', { name: /^Unexcused/ }));
        const dialog = await body.findByRole('alertdialog');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Unexcused, 1' }));
        await body.findByText(`${name}’s decision didn’t save`);
        await expect(canvas.getByRole('table')).toHaveTextContent(name);
        await userEvent.click(body.getByRole('button', { name: 'Try again' }));
        await waitFor(() => expect(canvas.getByRole('table')).not.toHaveTextContent(name));
        await waitFor(() => expect(body.queryByText(`${name}’s decision didn’t save`)).toBeNull());
        await expect(args.onDecide).toHaveBeenCalledTimes(2);
    },
};
