import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import SessionsPage from './SessionsPage.jsx';
import { EXCUSED_FLAGS } from './ApprovalsQueue.jsx';
import { CALL_OFFS } from './fixtures.js';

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
 * when the Flag's time ends or it is dismissed. The page's other tabs
 * (Schedule, Escalations, Reflections) join a tab strip once they are built.
 *
 * One story per drawn board (Call-offs to decide, Decide a call-off in the
 * Panel, Nothing to decide). Walkthroughs are `Test: …` stories kept out of
 * the sidebar via `TEST`. State lives in memory.
 */
export default {
    title: 'Flows/Admin/Sessions',
    component: SessionsPage,
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: {
        callOffs: CALL_OFFS,
        onLoadTerm: fn(),
        onExportView: fn(),
        onDecide: fn(),
        onUndo: fn(),
        onMakeLead: fn(),
        onOpenTutor: fn(),
        onSeeAutomated: fn(),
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
        await expect(canvas.getByRole('button', { name: 'Scope: My tutors' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'School: All schools' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Type: All types' })).toBeInTheDocument();
        await expect(namesIn(canvas)).toEqual(['Amelia Blue', 'Nina Becker', 'Diego Alvarez']);
        await expect(canvas.getByText('1–3 of 3')).toBeInTheDocument();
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
        await expect(flags.getByText('Garfield 2:10 pm still needs a lead.')).toBeInTheDocument();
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
        await waitFor(() => expect(namesIn(canvas)).toEqual(['Sara Novak', 'Amelia Blue']));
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

/** What the table at hand gets wrong: clipped body cells, headers on more than one line, reasons past two lines. */
const tableFaults = (table) => {
    // Visually hidden text (the Decide buttons' names) is meant to be one pixel wide.
    const clipped = [...table.querySelectorAll('tbody td, tbody td *')]
        .filter((el) => !el.closest('.visually-hidden'))
        .filter((el) => el.scrollWidth > el.clientWidth && getComputedStyle(el).overflowX !== 'visible')
        .map((el) => `clipped: ${el.textContent.trim()}`);
    const headers = [...table.querySelectorAll('thead th')]
        .filter((th) => linesOf(th) > 1)
        .map((th) => `header on ${linesOf(th)} lines: ${th.textContent.trim()}`);
    const reasonColumn = [...table.querySelectorAll('thead th')].findIndex((th) => th.textContent.trim() === 'Reason');
    const reasons = [...table.querySelectorAll('tbody tr')]
        .map((tr) => tr.children[reasonColumn])
        .filter((td) => td && linesOf(td) > 2)
        .map((td) => `reason on ${linesOf(td)} lines: ${td.textContent.trim()}`);
    return [...clipped, ...headers, ...reasons];
};

/**
 * On a 1280 screen with the Panel closed, under both Scopes: every body cell shows its whole text, every
 * header reads on one line, and a reason runs to two lines at most.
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
        const table = () => canvas.getByRole('table', { name: 'Call-offs to decide' });
        await expect(tableFaults(table()), 'My tutors').toEqual([]);
        await userEvent.click(canvas.getByRole('button', { name: 'Scope: My tutors' }));
        await userEvent.click(await body.findByRole('option', { name: /All tutors/ }));
        await waitFor(() => expect(namesIn(canvas)).toHaveLength(6));
        await expect(tableFaults(table()), 'All tutors').toEqual([]);
    },
};
