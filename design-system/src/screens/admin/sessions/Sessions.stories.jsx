import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import SessionsPage from '@/flows/admin/sessions/SessionsPage.jsx';
import { clickWhenPointable } from '@/storybook-docs/lib/pick-option.js';
import { expectModalInWindow } from '@/storybook-docs/lib/modal-in-window.js';
import { EXCUSED_FLAGS } from '@/flows/admin/sessions/ApprovalsTable.jsx';
import { AUTOMATED, CALL_OFFS, DECIDED } from '@/flows/admin/sessions/fixtures.js';

const TEST = ['!dev'];

const decideButtons = (canvas) => within(canvas.getByRole('table', { name: 'Call-offs to decide' }))
    .getAllByRole('button', { name: /^Decide / });
const namesIn = (canvas) => decideButtons(canvas).map((b) => b.textContent.replace(/^Decide\s*/, '').trim());
const panelOf = (canvasElement) => within(canvasElement.ownerDocument.body)
    .findByRole('complementary', { name: 'Decide a call-off' });

/**
 * Admin › Sessions: where a supervisor tracks session schedules and decides
 * late call-offs. This slice builds Approvals: the call-offs and weekly
 * changes to decide, Excused or Unexcused, in a floating Panel. An excused
 * call-off lands as its own Flag with a countdown and Undo, and is reported
 * when the Flag's time ends or it is dismissed. Selected rows are decided
 * together from the bulk bar, Unexcused after one confirming Modal, and the
 * View select switches to this week's Decided and Automated call-offs. The
 * page's other tabs
 * (Schedule, Escalations, Reflections) join a tab strip once they are built.
 *
 * One story per drawn board (Call-offs to decide, Decide a call-off in the
 * Panel, Nothing to decide, Rows selected, Count several as Unexcused,
 * Decided, Automated). Walkthroughs are `Test: …` stories kept out of
 * the sidebar via `TEST`. State lives in memory.
 */
export default {
    title: 'Screens/Admin/Sessions/Overview',
    component: SessionsPage,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: {
        callOffs: CALL_OFFS,
        decided: DECIDED,
        automated: AUTOMATED,
        onLoadTerm: fn(),
        onExportView: fn(),
        onDecide: fn(),
        onUndo: fn(),
        onMakeLead: fn(),
        onOpenTutor: fn(),
        onSeeAutomated: fn(),
        onViewChange: fn(),
        onInbox: fn(),
    },
};

/** Board 1: Call-offs to decide, the supervisor's three under My tutors. */
export const CallOffsToDecide = {
    name: 'Call-offs to decide',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Sessions' });
        await expect(canvas.queryByRole('tablist')).toBeNull();
        await expect(canvas.getByText('Under 12 h and recurring call-offs you decide. One-time 12 h or more is approved automatically.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'View: To decide' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Scope: My tutors' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'School: All schools' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Type: All types' })).toBeInTheDocument();
        await expect(namesIn(canvas)).toEqual(['Amelia Blue', 'Nina Becker', 'Diego Alvarez']);
        await expect(canvas.getByRole('checkbox', { name: 'Select all rows' })).toBeInTheDocument();
        await expect(canvas.getByText('1–3 of 3')).toBeInTheDocument();
        const table = within(canvas.getByRole('table', { name: 'Call-offs to decide' }));
        await expect(table.getByText('Fridays 1:40 PM')).toBeInTheDocument();
        await expect(table.getByText('From Nov 27')).toBeInTheDocument();
        await expect(table.getAllByText('6 h before')).toHaveLength(2);
        await expect(table.getByText('No lead')).toBeInTheDocument();
        await expect(table.getByText('1 short')).toBeInTheDocument();
        await expect(table.getByText('Covered')).toBeInTheDocument();
    },
};

/** Board 1.1: Decide a call-off in the Panel, Amelia Blue's, with no lead. */
export const DecideInThePanel = {
    name: 'Decide a call-off in the Panel',
    args: { defaultSelectedId: 'amelia-blue' },
    play: async ({ canvasElement }) => {
        const panel = within(await panelOf(canvasElement));
        await expect(panel.getByRole('heading', { name: 'Amelia Blue · call-off' })).toBeInTheDocument();
        await expect(panel.getByText('5 of 5 without her · no lead')).toBeInTheDocument();
        await expect(panel.getByRole('button', { name: 'Make Kofi lead' })).toBeInTheDocument();
        await expect(panel.getByRole('button', { name: 'Unexcused' })).toBeInTheDocument();
        await expect(panel.getByRole('button', { name: 'Excuse, next' })).toBeInTheDocument();
    },
};

/** Board 1.2: Nothing to decide, the toolbar kept. */
export const NothingToDecide = {
    name: 'Nothing to decide',
    args: { callOffs: CALL_OFFS.filter((c) => !c.isMine) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { name: 'Nothing to decide' });
        await expect(canvas.getByText('Call-offs under 12 hours and recurring call-offs show up here to decide.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'See automated' })).toBeInTheDocument();
        await expect(canvas.getByRole('searchbox', { name: 'Search requests' })).toBeInTheDocument();
        await expect(canvas.queryByRole('columnheader')).toBeNull();
    },
};

/** Board 1.3: Rows selected, the bulk bar in place of the head row. */
export const RowsSelected = {
    name: 'Rows selected',
    args: { defaultSelectedIds: ['amelia-blue', 'nina-becker'] },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const table = within(await canvas.findByRole('table', { name: 'Call-offs to decide' }));
        await expect(table.getByText('2 selected')).toBeInTheDocument();
        await expect(table.getByRole('button', { name: 'Excused, 2' })).toBeInTheDocument();
        await expect(table.getByRole('button', { name: 'Unexcused, 2' })).toBeInTheDocument();
    },
};

/** Board 1.4: Count several as Unexcused, the Modal over the page. */
export const CountSeveralAsUnexcused = {
    name: 'Count several as Unexcused',
    args: { defaultSelectedIds: ['amelia-blue', 'nina-becker'] },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const table = within(await canvas.findByRole('table', { name: 'Call-offs to decide' }));
        await userEvent.click(table.getByRole('button', { name: 'Unexcused, 2' }));
        const modal = within(await canvas.findByRole('alertdialog', { name: 'Mark 2 call-offs Unexcused?' }));
        await expect(modal.getByText('Each tutor gets your decision in their Inbox.')).toBeInTheDocument();
        await expect(modal.getByText('Makes 1 this term')).toBeInTheDocument();
        await expect(modal.getByText('Makes 2 this term')).toBeInTheDocument();
        await expect(modal.getByRole('button', { name: 'Not now' })).toBeInTheDocument();
        await waitFor(() => expect(modal.getByRole('button', { name: 'Not now' })).toHaveFocus());
        await expectModalInWindow(canvasElement, () => canvas.getByRole('alertdialog', { name: 'Mark 2 call-offs Unexcused?' }));
    },
};

/** Board 1.5: Decided, this week's decisions with who decided. */
export const Decided = {
    name: 'Decided',
    args: { defaultView: 'decided' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const table = within(await canvas.findByRole('table', { name: 'Decided call-offs' }));
        await expect(canvas.getByRole('button', { name: 'View: Decided' })).toBeInTheDocument();
        await expect(table.getByText('You · Thu 8:02 AM')).toBeInTheDocument();
        await expect(table.getByText('Rule · Thu 1:10 PM')).toBeInTheDocument();
        await expect(table.queryByRole('button', { name: /^Decide/ })).toBeNull();
    },
};

/** Board 1.6: Automated, the rule's approvals, read only. */
export const Automated = {
    name: 'Automated',
    args: { defaultView: 'automated' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const table = within(await canvas.findByRole('table', { name: 'Automated call-offs' }));
        await expect(canvas.getByRole('button', { name: 'View: Automated' })).toBeInTheDocument();
        await expect(table.getAllByText('One-time, 12 h or more').length).toBeGreaterThan(0);
        await expect(canvas.getByText('1–8 of 14')).toBeInTheDocument();
    },
};

/** Select two call-offs and excuse them together: each lands as its own Flag with Undo. */
export const TestBulkExcuse = {
    name: 'Test: excuse several at once',
    tags: TEST,
    args: { defaultSelectedIds: ['amelia-blue', 'nina-becker'] },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        const table = within(await canvas.findByRole('table', { name: 'Call-offs to decide' }));
        await userEvent.click(table.getByRole('button', { name: 'Excused, 2' }));
        await waitFor(() => expect(namesIn(canvas)).toEqual(['Diego Alvarez']));
        const flags = within(await body.findByTestId(EXCUSED_FLAGS));
        await expect(flags.getByText('Excused Amelia Blue')).toBeInTheDocument();
        await expect(flags.getByText('Excused Nina Becker')).toBeInTheDocument();
        await expect(args.onDecide).not.toHaveBeenCalled();
    },
};

/** Select a call-off, mark it Unexcused through the Modal, and land on the next Decide button. */
export const TestBulkUnexcused = {
    name: 'Test: mark several Unexcused',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const table = within(await canvas.findByRole('table', { name: 'Call-offs to decide' }));
        const rowOf = (name) => canvas.getByRole('button', { name: `Decide ${name}` }).closest('tr');
        await userEvent.click(within(rowOf('Amelia Blue')).getByRole('checkbox'));
        await userEvent.click(within(rowOf('Nina Becker')).getByRole('checkbox'));
        await userEvent.click(table.getByRole('button', { name: 'Unexcused, 2' }));
        const modal = within(await canvas.findByRole('alertdialog', { name: 'Mark 2 call-offs Unexcused?' }));
        await userEvent.click(modal.getByRole('button', { name: 'Unexcused, 2' }));
        await waitFor(() => expect(canvas.queryByRole('alertdialog')).toBeNull());
        await expect(args.onDecide).toHaveBeenCalledTimes(2);
        await expect(namesIn(canvas)).toEqual(['Diego Alvarez']);
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Decide Diego Alvarez' })).toHaveFocus());
    },
};

/** Mark every call-off Unexcused through the Modal: with no row left, focus lands on the section title. */
export const TestBulkUnexcusedAll = {
    name: 'Test: mark all Unexcused',
    tags: TEST,
    args: { callOffs: CALL_OFFS.filter((c) => c.type !== 'weekly') },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const table = within(await canvas.findByRole('table', { name: 'Call-offs to decide' }));
        for (const name of namesIn(canvas)) {
            await userEvent.click(within(canvas.getByRole('button', { name: `Decide ${name}` }).closest('tr')).getByRole('checkbox'));
        }
        await userEvent.click(table.getByRole('button', { name: 'Unexcused, 2' }));
        const modal = within(await canvas.findByRole('alertdialog', { name: 'Mark 2 call-offs Unexcused?' }));
        await userEvent.click(modal.getByRole('button', { name: 'Unexcused, 2' }));
        await waitFor(() => expect(canvas.queryByRole('alertdialog')).toBeNull());
        await waitFor(() => expect(canvasElement.querySelector('.plus-container-section-title')).toHaveFocus());
    },
};

/** Switch views from the View select, and from See automated once nothing is left to decide. */
export const TestViews = {
    name: 'Test: views',
    tags: TEST,
    args: { callOffs: CALL_OFFS.filter((c) => !c.isMine) },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        await userEvent.click(await canvas.findByRole('button', { name: 'See automated' }));
        await expect(await canvas.findByRole('table', { name: 'Automated call-offs' })).toBeInTheDocument();
        await expect(args.onSeeAutomated).toHaveBeenCalled();
        await userEvent.click(canvas.getByRole('button', { name: 'View: Automated' }));
        await userEvent.click(await body.findByRole('option', { name: 'Decided' }));
        await expect(await canvas.findByRole('table', { name: 'Decided call-offs' })).toBeInTheDocument();
        await expect(args.onViewChange).toHaveBeenLastCalledWith('decided');
    },
};

/** Excuse a call-off, land on the next one, and take it back with Undo. */
export const TestExcuseAndUndo = {
    name: 'Test: excuse, next and undo',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        await userEvent.click(await canvas.findByRole('button', { name: 'Decide Amelia Blue' }));
        const panel = within(await panelOf(canvasElement));
        await userEvent.click(panel.getByRole('button', { name: 'Excuse, next' }));
        await waitFor(() => expect(body.getByRole('heading', { name: 'Nina Becker · call-off' })).toBeInTheDocument());
        await expect(namesIn(canvas)).toEqual(['Nina Becker', 'Diego Alvarez']);
        const flags = within(await body.findByTestId(EXCUSED_FLAGS));
        await expect(flags.getByText('Excused Amelia Blue')).toBeInTheDocument();
        await expect(flags.getByText('Garfield 2:10 PM still needs a lead.')).toBeInTheDocument();
        // The excuse is reported when the Flag's time ends or it is dismissed, not while Undo is offered.
        await expect(args.onDecide).not.toHaveBeenCalled();
        await userEvent.click(flags.getByRole('button', { name: 'Undo' }));
        await waitFor(() => expect(namesIn(canvas)).toEqual(['Amelia Blue', 'Nina Becker', 'Diego Alvarez']));
        await expect(args.onUndo).toHaveBeenCalledWith(expect.objectContaining({ id: 'amelia-blue' }));
        await expect(args.onDecide).not.toHaveBeenCalled();
    },
};

/** Make the fill-in lead, then mark the call-off Unexcused. */
export const TestMakeLeadThenUnexcused = {
    name: 'Test: make lead, then Unexcused',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Decide Amelia Blue' }));
        const panel = within(await panelOf(canvasElement));
        await userEvent.click(panel.getByRole('button', { name: 'Make Kofi lead' }));
        await expect(args.onMakeLead).toHaveBeenCalledWith(expect.objectContaining({ id: 'amelia-blue' }));
        await expect(panel.getByText('Kofi Mensah leads this session. Now decide the call-off.')).toBeInTheDocument();
        await userEvent.click(panel.getByRole('button', { name: 'Unexcused' }));
        await expect(args.onDecide).toHaveBeenCalledWith(expect.objectContaining({ id: 'amelia-blue' }), 'unexcused');
        await waitFor(() => expect(within(canvasElement.ownerDocument.body).queryByRole('complementary', { name: 'Decide a call-off' })).toBeNull(), { timeout: 3000 });
        await expect(namesIn(canvas)).toEqual(['Nina Becker', 'Diego Alvarez']);
    },
};

/** Approve a weekly change, the last request, and the queue empties to Nothing to decide. */
export const TestDecideEverything = {
    name: 'Test: decide every call-off',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Decide Amelia Blue' }));
        let panel = within(await panelOf(canvasElement));
        await userEvent.click(panel.getByRole('button', { name: 'Excuse, next' }));
        panel = within(await panelOf(canvasElement));
        await waitFor(() => expect(panel.getByRole('heading', { name: 'Nina Becker · call-off' })).toBeInTheDocument());
        await userEvent.click(panel.getByRole('button', { name: 'Excuse, next' }));
        await waitFor(() => expect(panel.getByRole('heading', { name: 'Diego Alvarez · weekly change' })).toBeInTheDocument());
        await userEvent.click(panel.getByRole('button', { name: 'Approve and next' }));
        await expect(await canvas.findByRole('heading', { name: 'Nothing to decide' })).toBeInTheDocument();
    },
};

/** Widen the Scope to All tutors, search by reason, then narrow by School. */
export const TestScopeAndSearch = {
    name: 'Test: scope, search and filters',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        await userEvent.click(await canvas.findByRole('button', { name: 'Scope: My tutors' }));
        await userEvent.click(await body.findByRole('option', { name: /All tutors/ }));
        await waitFor(() => expect(namesIn(canvas)).toHaveLength(6));
        await userEvent.type(canvas.getByRole('searchbox', { name: 'Search requests' }), 'exam');
        await waitFor(() => expect(namesIn(canvas)).toEqual(['Amelia Blue', 'Sara Novak']));
        await userEvent.click(canvas.getByRole('button', { name: 'School: All schools' }));
        await userEvent.click(await body.findByRole('option', { name: 'Garfield Middle' }));
        await waitFor(() => expect(namesIn(canvas)).toEqual(['Amelia Blue']));
        await expect(canvas.getByText('1 of 6 call-offs')).toBeInTheDocument();
    },
};

/** The lines a cell's visible text runs to: the distinct line boxes its text sits on, hidden text left out. */
const linesOf = (el) => {
    const doc = el.ownerDocument;
    const walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const tops = new Set();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent.trim() || node.parentElement.closest('.visually-hidden')) continue;
        const range = doc.createRange();
        // jsdom lays nothing out, so there it counts no lines; the browser run measures.
        if (typeof range.getClientRects !== 'function') return 0;
        range.selectNodeContents(node);
        [...range.getClientRects()].filter((r) => r.width > 0).forEach((r) => tops.add(Math.round(r.top)));
    }
    return tops.size;
};

/** Free text (a reason or a note) runs to this many lines at most in every table. */
const FREE_TEXT_LINES = 2;

/** What the table at hand gets wrong: clipped body cells, headers off one line, free text (a reason or a note) past its lines. */
const tableFaults = (table) => {
    // Visually hidden text (the Decide buttons' names) is meant to be one pixel wide.
    const clipped = [...table.querySelectorAll('tbody td, tbody td *')]
        .filter((el) => !el.closest('.visually-hidden'))
        .filter((el) => el.scrollWidth > el.clientWidth && getComputedStyle(el).overflowX !== 'visible')
        .map((el) => `clipped: ${el.textContent.trim()}`);
    // The bulk bar mixes a count and buttons, whose text sits at different heights: it is held to one row below.
    // Every header stays on one line.
    const headers = [...table.querySelectorAll('thead th:not(.plus-dynamic-table-bulk)')]
        .filter((th) => linesOf(th) > 1)
        .map((th) => `header on ${linesOf(th)} lines: ${th.textContent.trim()}`);
    const freeText = [...table.querySelectorAll('thead th')].findIndex((th) => ['Reason', 'Note'].includes(th.textContent.trim()));
    const long = freeText < 0 ? [] : [...table.querySelectorAll('tbody tr')]
        .map((tr) => tr.children[freeText])
        .filter((td) => td && linesOf(td) > FREE_TEXT_LINES)
        .map((td) => `free text on ${linesOf(td)} lines: ${td.textContent.trim()}`);
    // One row: every piece of the bulk bar is centered within half the shortest piece's height of the others.
    const bar = table.querySelector('.plus-table-bulk-actions');
    const boxes = bar ? [...bar.children].map((el) => el.getBoundingClientRect()) : [];
    const middles = boxes.map((r) => r.top + r.height / 2);
    const spread = boxes.length ? Math.max(...middles) - Math.min(...middles) : 0;
    const wrappedBar = boxes.length && spread > Math.min(...boxes.map((r) => r.height)) / 2
        ? [`bulk bar wraps: ${bar.textContent.trim()}`] : [];
    const scroll = table.closest('.plus-table-shell-scroll');
    const scrolls = scroll && scroll.scrollWidth > scroll.clientWidth ? ['table scrolls sideways'] : [];
    return [...clipped, ...headers, ...long, ...wrappedBar, ...scrolls];
};

/**
 * On a 1280 screen with the Panel closed, in every view and under both Scopes: every body cell shows its
 * whole text, every header reads on one line, and a reason or note runs to two lines at most. The queue is measured with its selection column
 * under both Scopes, and with the bulk bar in place of its head row.
 */
export const TestNoClippedCellsAt1280 = {
    name: 'Test: table fits at 1280',
    tags: TEST,
    render: (args) => (
        <div style={{ inlineSize: 1280, blockSize: 800 }}>
            <SessionsPage {...args} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        await waitFor(() => expect(namesIn(canvas)).toHaveLength(3));
        // Measure in the page's own fonts, not a fallback still standing in for them.
        await canvasElement.ownerDocument.fonts?.ready;
        await expect(body.queryByRole('complementary', { name: 'Decide a call-off' })).toBeNull();
        const table = (name) => canvas.getByRole('table', { name });
        const pick = async (label, option) => {
            await userEvent.click(canvas.getByRole('button', { name: label }));
            await clickWhenPointable(await body.findByRole('option', { name: option }));
        };

        await expect(within(table('Call-offs to decide')).getAllByRole('checkbox', { name: /^Select row/ })).toHaveLength(3);
        await expect(tableFaults(table('Call-offs to decide')), 'To decide, My tutors').toEqual([]);
        await userEvent.click(within(table('Call-offs to decide')).getAllByRole('checkbox', { name: /^Select row/ })[0]);
        await waitFor(() => expect(within(table('Call-offs to decide')).getByText('1 selected')).toBeInTheDocument());
        await expect(tableFaults(table('Call-offs to decide')), 'To decide, bulk bar').toEqual([]);
        // Clear the selection, so All tutors is measured with its normal head row and checkboxes.
        await userEvent.click(within(table('Call-offs to decide')).getAllByRole('checkbox', { name: /^Select row/ })[0]);
        await pick('Scope: My tutors', /All tutors/);
        await waitFor(() => expect(namesIn(canvas)).toHaveLength(6));
        await expect(within(table('Call-offs to decide')).queryByText(/selected$/)).toBeNull();
        await expect(within(table('Call-offs to decide')).getByRole('columnheader', { name: /^Tutor/ })).toBeInTheDocument();
        await expect(within(table('Call-offs to decide')).getAllByRole('checkbox', { name: /^Select row/ })).toHaveLength(6);
        await expect(tableFaults(table('Call-offs to decide')), 'To decide, All tutors').toEqual([]);

        await pick('View: To decide', 'Decided');
        await expect(tableFaults(table('Decided call-offs')), 'Decided, All tutors').toEqual([]);
        await pick('Scope: All tutors', /My tutors/);
        await expect(tableFaults(table('Decided call-offs')), 'Decided, My tutors').toEqual([]);

        await pick('View: Decided', 'Automated');
        await expect(tableFaults(table('Automated call-offs')), 'Automated, My tutors').toEqual([]);
        await pick('Scope: My tutors', /All tutors/);
        await expect(tableFaults(table('Automated call-offs')), 'Automated, All tutors').toEqual([]);
    },
};
