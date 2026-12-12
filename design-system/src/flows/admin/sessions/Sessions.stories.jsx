import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import SessionsPage from './SessionsPage.jsx';
import { CALL_OFFS } from './fixtures.js';

const TEST = ['!dev'];

const decideButtons = (canvas) => within(canvas.getByRole('table', { name: 'Call-offs to decide' }))
    .getAllByRole('button', { name: /^Decide / });
const namesIn = (canvas) => decideButtons(canvas).map((b) => b.textContent.replace(/^Decide\s*/, '').trim());
const panelOf = (canvasElement) => within(canvasElement.ownerDocument.body)
    .findByRole('complementary', { name: 'Decide a call-off' });

/**
 * Admin › Sessions: where a supervisor tracks session schedules and decides
 * late call-offs. This slice builds the Approvals tab: the call-offs and
 * weekly changes to decide, Excused or Unexcused, in a floating Panel. The
 * Schedule, Escalations and Reflections tabs are drawn; choosing one is
 * reported and the page stays on Approvals.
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
        onSelectTab: fn(),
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

/** Board 1: Call-offs to decide, Sam's three under My tutors. */
export const CallOffsToDecide = {
    name: 'Call-offs to decide',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Sessions' });
        await expect(canvas.getByRole('tab', { name: 'Approvals' })).toHaveAttribute('aria-selected', 'true');
        await expect(canvas.getByText('Under 12 h and recurring call-offs you decide. One-time 12 h or more is approved automatically.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Scope: My tutors' })).toBeInTheDocument();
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
        await expect(canvas.queryByRole('table')).toBeNull();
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
        await expect(args.onDecide).toHaveBeenCalledWith(expect.objectContaining({ id: 'amelia-blue' }), 'excused');
        await waitFor(() => expect(body.getByRole('heading', { name: 'Nina Becker · call-off' })).toBeInTheDocument());
        await expect(namesIn(canvas)).toEqual(['Nina Becker', 'Diego Alvarez']);
        await expect(await body.findByText('Excused Amelia Blue')).toBeInTheDocument();
        await expect(body.getByText('Garfield 2:10 pm still needs a lead.')).toBeInTheDocument();
        await userEvent.click(body.getByRole('button', { name: 'Undo' }));
        await waitFor(() => expect(namesIn(canvas)).toEqual(['Amelia Blue', 'Nina Becker', 'Diego Alvarez']));
        await expect(args.onUndo).toHaveBeenCalledWith(expect.objectContaining({ id: 'amelia-blue' }));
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

/** Widen the Scope to All tutors, then search by reason. */
export const TestScopeAndSearch = {
    name: 'Test: scope and search',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        await userEvent.click(await canvas.findByRole('button', { name: 'Scope: My tutors' }));
        await userEvent.click(await body.findByRole('option', { name: /All tutors/ }));
        await waitFor(() => expect(namesIn(canvas)).toHaveLength(6));
        await userEvent.type(canvas.getByRole('searchbox', { name: 'Search requests' }), 'exam');
        await waitFor(() => expect(namesIn(canvas)).toEqual(['Sara Novak', 'Amelia Blue']));
        await expect(canvas.getByText('2 of 6 call-offs')).toBeInTheDocument();
    },
};

/** Another page tab is reported; Approvals stays selected. */
export const TestOtherTabs = {
    name: 'Test: other tabs',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('tab', { name: 'Schedule' }));
        await expect(args.onSelectTab).toHaveBeenCalledWith('schedule');
        await expect(canvas.getByRole('tab', { name: 'Approvals' })).toHaveAttribute('aria-selected', 'true');
    },
};
