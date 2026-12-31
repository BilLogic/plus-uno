import React, { useEffect, useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { AreaStage } from '@/components';
import SessionsPage from '@/flows/admin/sessions/SessionsPage.jsx';
import { expectFlagInWindow, WITHOUT_CHROME } from '@/storybook-docs/lib/flag-in-window.js';
import { clickWhenPointable } from '@/storybook-docs/lib/pick-option.js';
import { expectModalInWindow } from '@/storybook-docs/lib/modal-in-window.js';
import { DECISION_FLAGS } from '@/flows/admin/sessions/ApprovalsTable.jsx';
import { ESCALATIONS } from '@/flows/admin/sessions/escalationFixtures.js';
import { AUTOMATED, CALL_OFFS, DECIDED } from '@/flows/admin/sessions/fixtures.js';
import { REFLECTIONS } from '@/flows/admin/sessions/reflectionFixtures.js';
import { listen } from '@/lib/heard.js';
import { centerOf, pressTwice, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';

const TEST = ['!dev'];

/** The reflection that raised Jalen Thompson's escalation. */
const ESCALATED_REFLECTION = REFLECTIONS.find((r) => r.escalationId === 'jalen-thompson').id;

const rowLinks = (canvas) => within(canvas.getByRole('table', { name: 'Call-offs to decide' }))
    .getAllByRole('link', { name: /, decide$/ });
const namesIn = (canvas) => rowLinks(canvas).map((link) => link.getAttribute('aria-label').replace(/, decide$/, ''));
const rowLink = (canvas, name) => canvas.getByRole('link', { name: `${name}, decide` });
const openRow = async (canvas, name) => userEvent.click(await canvas.findByRole('link', { name: `${name}, decide` }));
/** Picks an answer in the Panel and saves it. */
const answer = async (panel, label) => {
    await userEvent.click(panel.getByRole('radio', { name: label }));
    await userEvent.click(panel.getByRole('button', { name: /^Save( and next)?$/ }));
};
const panelOf = (canvasElement) => within(canvasElement.ownerDocument.body)
    .findByRole('complementary', { name: 'Decide a call-off' });

/**
 * Admin › Sessions: where a supervisor finds what is about to go wrong and
 * settles it, in four tabs. Schedule shows the week and names the sessions that
 * need them. Approvals holds the call-offs and weekly changes to decide,
 * Excused or Unexcused, in a floating Panel. Escalations holds the concerns
 * tutors raised, closed with a note. Reflections is what tutors submitted, to
 * read. Each decision lands as its own Flag with a countdown and Undo, and is
 * reported once: when the Flag's time ends, it is dismissed or the page is
 * left. A record another supervisor settles first is never settled again.
 *
 * One story per state a tab can rest in. Walkthroughs are `Test: …` stories kept out of
 * the sidebar via `TEST`. State lives in memory.
 */
export default {
    title: 'Screens/Admin/Sessions/Overview',
    component: SessionsPage,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: {
        defaultTab: 'approvals',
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
        onTabChange: fn(),
        onRetry: fn(),
        onChangeEscalation: fn(),
        onCloseEscalation: fn(),
        onUndoCloseEscalation: fn(),
        onInbox: fn(),
    },
};

/** A Panel over the page, by its name. */
const openPanel = async (canvasElement, name) => within(await within(canvasElement.ownerDocument.body).findByRole('complementary', { name }));

/** The Schedule's week: how many sessions start each hour, and the ones that need the supervisor by name. */
export const ScheduleWeek = {
    name: 'Schedule, week',
    args: { defaultTab: 'schedule' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 2, name: 'Nov 16 to 20' });
        await expect(canvas.getByText('81 sessions at 14 schools · up to 6 at once · 1 canceled')).toBeInTheDocument();
        const week = within(canvas.getByRole('table', { name: /^Sessions by hour/ }));
        await expect(week.getAllByRole('columnheader', { name: /^(Mon|Tue|Wed|Thu|Fri), Nov/ })).toHaveLength(5);
        await expect(week.getByRole('button', { name: /Garfield 2:10 PM.*No lead/ })).toBeInTheDocument();
        await expect(week.getByRole('button', { name: /Lincoln 3:30 PM.*Call-off/ })).toBeInTheDocument();
        await expect(week.getByRole('button', { name: /Monroe 2:30 PM.*Canceled/ })).toBeInTheDocument();
    },
};

/** One day on a clock, what needs the supervisor named first. */
export const ScheduleDay = {
    name: 'Schedule, day',
    args: { defaultTab: 'schedule', schedule: { defaultView: 'day' } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 2, name: 'Thursday, Nov 19' });
        await expect(within(canvas.getByRole('list', { name: 'Needs you' })).getAllByRole('button')).toHaveLength(3);
        await expect(canvas.getByRole('img', { name: 'Now, 1:52 PM' })).toBeInTheDocument();
    },
};

/** The week as rows, what needs the supervisor first. */
export const ScheduleTable = {
    name: 'Schedule, table',
    args: { defaultTab: 'schedule', schedule: { defaultView: 'table' } },
    play: async ({ canvasElement }) => {
        const table = within(await within(canvasElement).findByRole('table', { name: /^Sessions, / }));
        const statuses = table.getAllByRole('row').slice(1, 4).map((row) => within(row).getAllByRole('cell').map((cell) => cell.textContent).join(' '));
        await expect(statuses.every((text) => /No lead|Call-off/.test(text))).toBe(true);
    },
};

/** A session with no lead, open in the Panel. */
export const SessionWithNoLead = {
    name: 'Session with no lead',
    args: { defaultTab: 'schedule', schedule: { defaultView: 'day', defaultSelectedId: '2026-11-19-1410-garfield' } },
    play: async ({ canvasElement }) => {
        const panel = await openPanel(canvasElement, 'Session');
        await expect(panel.getByRole('heading', { name: 'Garfield Middle' })).toBeInTheDocument();
        await expect(panel.getByRole('button', { name: 'Make Kofi Mensah lead' })).toBeInTheDocument();
        await expect(panel.getByRole('button', { name: 'Decide call-off' })).toBeInTheDocument();
    },
};

/** A term with no sessions in it yet. */
export const NoSessions = {
    name: 'No sessions',
    args: { defaultTab: 'schedule', sessions: [] },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { name: 'No sessions the week of Nov 16' });
        await expect(canvas.getByRole('button', { name: 'Next week' })).toBeInTheDocument();
    },
};

/** The records on their way: the tabs, title and filters stay. */
export const Loading = {
    name: 'Loading',
    args: { defaultTab: 'schedule', status: 'loading' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Sessions' });
        await expect(canvas.getAllByRole('tab')).toHaveLength(4);
        await expect(canvas.queryByText(/sessions at/)).toBeNull();
    },
};

/** The records that did not load, with a way to ask again. */
export const CouldntLoad = {
    name: 'Couldn’t load',
    args: { defaultTab: 'schedule', status: 'error' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Try again' }));
        await expect(args.onRetry).toHaveBeenCalledTimes(1);
    },
};

/** Board 1: Call-offs to decide, the supervisor's three under My tutors. */
export const CallOffsToDecide = {
    name: 'Call-offs to decide',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Sessions' });
        await expect(canvas.getByRole('tab', { name: 'Approvals', selected: true })).toBeInTheDocument();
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
        await expect(panel.getByText('5 of 5 tutors without her')).toBeInTheDocument();
        await expect(panel.getByText('Called off at 7:40 AM, 6 hours before')).toBeInTheDocument();
        await expect(panel.getAllByText(/no lead|needs a lead/i).map((el) => el.textContent)).toEqual(['No lead']);
        await expect(panel.getByRole('button', { name: 'Make Kofi lead' })).toBeInTheDocument();
        await expect(panel.getByRole('radio', { name: 'Excused' })).toHaveAccessibleDescription('Count stays at 0');
        await expect(panel.getByRole('radio', { name: 'Unexcused' })).toHaveAccessibleDescription('Count goes to 1');
        await expect(panel.queryByRole('radio', { checked: true })).toBeNull();
        await expect(panel.getByRole('button', { name: 'Save and next' })).toBeInTheDocument();
    },
};

/** A weekly slot change open in the Panel, Diego Alvarez's, decided with Approve or Decline. */
export const DecideAWeeklyChange = {
    name: 'Decide a weekly change in the Panel',
    args: { defaultSelectedId: 'diego-alvarez' },
    play: async ({ canvasElement }) => {
        const panel = within(await panelOf(canvasElement));
        await expect(panel.getByRole('heading', { name: 'Diego Alvarez · weekly change' })).toBeInTheDocument();
        await expect(panel.getByRole('radio', { name: 'Approve' })).toBeInTheDocument();
        await expect(panel.getByRole('radio', { name: 'Decline' })).toBeInTheDocument();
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

/** The open escalations that are the supervisor's: raised by their tutors, or handed to them. */
export const Escalations = {
    name: 'Escalations',
    args: { defaultTab: 'escalations' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const table = within(await canvas.findByRole('table', { name: 'Open escalations' }));
        await expect(table.getByRole('link', { name: /^Jalen Thompson/ })).toBeInTheDocument();
        await expect(canvas.getByText('High is due the next school day, Medium and Low in 2 school days.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Show all tutors' })).toBeInTheDocument();
    },
};

/** One escalation open in the Panel: who has it, by when, what happened and the closing note. */
export const HandleAnEscalation = {
    name: 'Handle an escalation',
    args: { defaultTab: 'escalations', escalationsView: { defaultSelectedId: 'jalen-thompson' } },
    play: async ({ canvasElement }) => {
        const panel = await openPanel(canvasElement, 'Escalation');
        await expect(panel.getByRole('heading', { name: 'Jalen Thompson' })).toBeInTheDocument();
        await expect(panel.getByRole('textbox', { name: /^Closing note/ })).toBeInTheDocument();
        await expect(panel.getByRole('button', { name: 'Close escalation' })).toBeInTheDocument();
    },
};

/** Closed escalations, each with its note, to read. */
export const ClosedEscalations = {
    name: 'Closed escalations',
    args: { defaultTab: 'escalations', escalationsView: { defaultFilters: { status: 'closed' } } },
    play: async ({ canvasElement }) => {
        const table = within(await within(canvasElement).findByRole('table', { name: 'Closed escalations' }));
        await expect(table.getAllByRole('link')).toHaveLength(6);
    },
};

/** Every escalation closed. */
export const NoOpenEscalations = {
    name: 'No open escalations',
    args: { defaultTab: 'escalations', escalations: ESCALATIONS.filter((e) => e.closed) },
    play: async ({ canvasElement }) => {
        await within(canvasElement).findByRole('heading', { name: 'No open escalations' });
    },
};

/** What the supervisor's tutors submitted this week, newest first. */
export const Reflections = {
    name: 'Reflections',
    args: { defaultTab: 'reflections' },
    play: async ({ canvasElement }) => {
        const table = within(await within(canvasElement).findByRole('table', { name: 'Reflections, Nov 16 to 20' }));
        await expect(table.getByRole('columnheader', { name: /^Submitted/ })).toHaveAttribute('aria-sort', 'descending');
        await expect(table.getAllByRole('link')).toHaveLength(12);
    },
};

/** One reflection open in the Panel, to read. */
export const ReadAReflection = {
    name: 'Read a reflection',
    args: { defaultTab: 'reflections', reflectionsView: { defaultSelectedId: ESCALATED_REFLECTION } },
    play: async ({ canvasElement, step }) => {
        const panel = await openPanel(canvasElement, 'Reflection');
        await expect(panel.getByRole('heading', { name: /^Grace Kim/ })).toBeInTheDocument();
        await step('it is read only', async () => {
            await expect(panel.queryByRole('textbox')).toBeNull();
        });
        await expect(panel.getByRole('button', { name: 'Open escalation' })).toBeInTheDocument();
    },
};

/** Nothing submitted yet. */
export const NoReflections = {
    name: 'No reflections yet',
    args: { defaultTab: 'reflections', reflections: [] },
    play: async ({ canvasElement }) => {
        await within(canvasElement).findByRole('heading', { name: 'No reflections submitted yet' });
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
        const flags = within(await body.findByTestId(DECISION_FLAGS));
        await expect(flags.getByText('Excused Amelia Blue')).toBeInTheDocument();
        await expect(flags.getByText('Excused Nina Becker')).toBeInTheDocument();
        await expect(args.onDecide).not.toHaveBeenCalled();
    },
};

/** Select a call-off, mark it Unexcused through the Modal, and land on the next row. */
export const TestBulkUnexcused = {
    name: 'Test: mark several Unexcused',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const table = within(await canvas.findByRole('table', { name: 'Call-offs to decide' }));
        const rowOf = (name) => rowLink(canvas, name).closest('tr');
        await userEvent.click(within(rowOf('Amelia Blue')).getByRole('checkbox'));
        await userEvent.click(within(rowOf('Nina Becker')).getByRole('checkbox'));
        await userEvent.click(table.getByRole('button', { name: 'Unexcused, 2' }));
        const modal = within(await canvas.findByRole('alertdialog', { name: 'Mark 2 call-offs Unexcused?' }));
        await userEvent.click(modal.getByRole('button', { name: 'Unexcused, 2' }));
        await waitFor(() => expect(canvas.queryByRole('alertdialog')).toBeNull());
        await expect(args.onDecide).toHaveBeenCalledTimes(2);
        // Each lands as one person's does, without Undo: the Modal asked first.
        const flags = within(await within(canvasElement.ownerDocument.body).findByTestId(DECISION_FLAGS));
        await expect(flags.getByText('Unexcused Amelia Blue')).toBeInTheDocument();
        await expect(flags.getByText('Unexcused Nina Becker')).toBeInTheDocument();
        await expect(flags.getByText('Makes 2 this term.')).toBeInTheDocument();
        await expect(flags.getByRole('button', { name: 'Make Kofi lead' })).toBeInTheDocument();
        await expect(flags.queryByRole('button', { name: 'Undo' })).toBeNull();
        await expect(namesIn(canvas)).toEqual(['Diego Alvarez']);
        await waitFor(() => expect(rowLink(canvas, 'Diego Alvarez')).toHaveFocus());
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
            await userEvent.click(within(rowLink(canvas, name).closest('tr')).getByRole('checkbox'));
        }
        await userEvent.click(table.getByRole('button', { name: 'Unexcused, 2' }));
        const modal = within(await canvas.findByRole('alertdialog', { name: 'Mark 2 call-offs Unexcused?' }));
        await userEvent.click(modal.getByRole('button', { name: 'Unexcused, 2' }));
        await waitFor(() => expect(canvas.queryByRole('alertdialog')).toBeNull());
        await waitFor(() => expect(canvasElement.querySelector('.plus-container-section-title')).toHaveFocus());
    },
};

/** Test: at 1024 and 1440 the page's own toolbar keeps Search at its 240, and the header hides nothing of it. */
export const TestSearchKeepsWidth = {
    name: 'Test: search keeps its width',
    tags: TEST,
    play: async ({ canvasElement }) => {
        if (!window.__vitest_browser__) return;
        const canvas = within(canvasElement);
        for (const width of [1024, 1440]) {
            await withTestViewport(width, 900, async () => {
                const field = (await canvas.findByPlaceholderText('Search')).closest('.plus-search-field');
                await waitFor(() => expect(field.getBoundingClientRect().width, `at ${width}`).toBeCloseTo(240, 0));
            });
        }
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
        await openRow(canvas, 'Amelia Blue');
        const panel = within(await panelOf(canvasElement));
        await answer(panel, 'Excused');
        await waitFor(() => expect(body.getByRole('heading', { name: 'Nina Becker · call-off' })).toBeInTheDocument());
        await expect(namesIn(canvas)).toEqual(['Nina Becker', 'Diego Alvarez']);
        const flags = within(await body.findByTestId(DECISION_FLAGS));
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

/** What each decision's Flag says, by the answer that makes it. */
const DECISIONS = [
    { name: 'Nina Becker', press: 'Unexcused', outcome: 'unexcused', title: 'Unexcused Nina Becker', body: 'Makes 2 this term.' },
    { name: 'Diego Alvarez', press: 'Approve', outcome: 'approved', title: 'Approved Diego Alvarez', body: 'Diego leaves Carver Fridays from Nov 27.' },
    { name: 'Diego Alvarez', press: 'Decline', outcome: 'declined', title: 'Declined Diego Alvarez', body: 'Diego stays on Carver Fridays.' },
];

const decideInPanel = async (canvasElement, name, press) => {
    await openRow(within(canvasElement), name);
    const panel = within(await panelOf(canvasElement));
    await panel.findByRole('heading', { name: new RegExp(`^${name} ·`) });
    await answer(panel, press);
};

/** Unexcused, Approve and Decline each say what happened; Undo takes each one back, and nothing is reported meanwhile. */
export const TestEveryDecisionSaysSo = {
    name: 'Test: every decision says so, with Undo',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('table', { name: 'Call-offs to decide' });
        for (const { name, press, title, body } of DECISIONS) {
            await decideInPanel(canvasElement, name, press);
            const flag = within((await canvas.findByText(title)).closest('.plus-flag'));
            await expect(flag.getByText(body)).toBeInTheDocument();
            await waitFor(() => expect(namesIn(canvas)).toHaveLength(2));
            await expect(args.onDecide).not.toHaveBeenCalled();
            await userEvent.click(flag.getByRole('button', { name: 'Undo' }));
            await waitFor(() => expect(namesIn(canvas)).toEqual(['Amelia Blue', 'Nina Becker', 'Diego Alvarez']));
            await waitFor(() => expect(canvas.queryByText(title)).toBeNull());
        }
        await expect(args.onUndo).toHaveBeenCalledTimes(3);
        await expect(args.onDecide).not.toHaveBeenCalled();
    },
};

/** Takes a request out of the queue from outside, as another supervisor deciding it does. */
let decideElsewhere;
const LiveQueue = ({ callOffs, ...args }) => {
    const [waiting, setWaiting] = useState(callOffs);
    useEffect(() => {
        decideElsewhere = (...ids) => setWaiting((prev) => prev.filter((c) => !ids.includes(c.id)));
    }, []);
    return <SessionsPage {...args} callOffs={waiting} />;
};

const GONE = 'This call-off no longer needs a decision';

/** Another supervisor decides the open call-off: the Panel stays and says why, once, and its way back lands on the next one. */
export const TestDecidedElsewhereWhileOpen = {
    name: 'Test: the open call-off is decided by someone else',
    tags: TEST,
    render: (args) => <LiveQueue {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await openRow(canvas, 'Amelia Blue');
        const panel = await panelOf(canvasElement);
        await waitFor(() => expect(panel).toContainElement(document.activeElement));
        const heard = listen();
        decideElsewhere('amelia-blue');

        await expect(await within(panel).findByRole('heading', { name: GONE })).toBeInTheDocument();
        await expect(within(panel).getByRole('heading', { name: 'Amelia Blue · call-off' })).toBeInTheDocument();
        await expect(within(panel).getByText('Another supervisor decided it, or the tutor withdrew it.')).toBeInTheDocument();
        await expect(within(panel).queryByRole('radio')).toBeNull();
        await waitFor(() => expect(panel, 'focus stays in the Panel, not on the page').toHaveFocus());
        const said = () => heard.said.filter((text) => text.includes('no longer needs a decision'));
        await waitFor(() => expect(said()).toEqual(['Amelia Blue’s call-off no longer needs a decision. Another supervisor decided it, or the tutor withdrew it.']));
        await expect(namesIn(canvas)).toEqual(['Nina Becker', 'Diego Alvarez']);
        await expect(within(canvas.getByRole('navigation', { name: 'Main' })).getByRole('button', { name: /^Sessions\s*,\s*3 sessions$/ }), 'the Sidebar counts what is left').toBeInTheDocument();

        await userEvent.click(within(panel).getByRole('button', { name: 'Back to call-offs' }));
        await waitFor(() => expect(rowLink(canvas, 'Nina Becker')).toHaveFocus());
        await waitFor(() => expect(canvas.queryByRole('complementary', { name: 'Decide a call-off' })).toBeNull());
        await expect(said(), 'it is said once').toHaveLength(1);
        heard.stop();
        await expect(args.onDecide).not.toHaveBeenCalled();
    },
};

/** The last request goes while it is open: Escape closes the Panel onto the section title. */
export const TestLastOneDecidedElsewhere = {
    name: 'Test: the last call-off is decided by someone else',
    tags: TEST,
    args: { callOffs: CALL_OFFS.filter((c) => c.id === 'diego-alvarez'), defaultSelectedId: 'diego-alvarez' },
    render: (args) => <LiveQueue {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const panel = await panelOf(canvasElement);
        await within(panel).findByRole('heading', { name: 'Diego Alvarez · weekly change' });
        decideElsewhere('diego-alvarez');
        await within(panel).findByRole('heading', { name: 'This weekly change no longer needs a decision' });
        await waitFor(() => expect(panel).toHaveFocus());
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(canvasElement.querySelector('.plus-container-section-title')).toHaveFocus());
        await expect(canvas.getByRole('heading', { name: 'Nothing to decide' })).toBeInTheDocument();
    },
};

/** A call-off a search has already hidden goes quietly: the Panel was closed, and stays closed. */
export const TestDecidedElsewhereWhileHidden = {
    name: 'Test: a hidden call-off is decided by someone else',
    tags: TEST,
    render: (args) => <LiveQueue {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await openRow(canvas, 'Amelia Blue');
        await panelOf(canvasElement);
        await userEvent.type(canvas.getByRole('searchbox', { name: 'Search requests' }), 'nina');
        await waitFor(() => expect(namesIn(canvas)).toEqual(['Nina Becker']));
        await waitFor(() => expect(canvas.queryByRole('complementary', { name: 'Decide a call-off' })).toBeNull());
        decideElsewhere('amelia-blue');
        await userEvent.clear(canvas.getByRole('searchbox', { name: 'Search requests' }));
        await waitFor(() => expect(namesIn(canvas)).toEqual(['Nina Becker', 'Diego Alvarez']));
        await expect(canvas.queryByRole('complementary', { name: 'Decide a call-off' })).toBeNull();
    },
};

/** Excused, then decided by someone else while its Flag still counts down: nothing is recorded, and a Flag says why. */
export const TestDecidedElsewhereWhilePending = {
    name: 'Test: a call-off still counting down is decided by someone else',
    tags: TEST,
    render: (args) => <LiveQueue {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await openRow(canvas, 'Amelia Blue');
        const panel = await panelOf(canvasElement);
        await answer(within(panel), 'Excused');
        await canvas.findByText('Excused Amelia Blue');
        decideElsewhere('amelia-blue');

        const title = await canvas.findByText('Amelia Blue’s call-off no longer needs a decision');
        await expect(canvas.getByText('Another supervisor decided it, or the tutor withdrew it.')).toBeVisible();
        await expect(title.scrollWidth, 'the title is not cut').toBeLessThanOrEqual(title.clientWidth);
        await waitFor(() => expect(canvas.queryByText('Excused Amelia Blue')).toBeNull());
        await expect(canvas.queryByRole('button', { name: /Undo|Make .* lead/ })).toBeNull();
        await expect(args.onDecide).not.toHaveBeenCalled();
        await expect(args.onUndo).not.toHaveBeenCalled();
    },
};

const askUnexcusedForTwo = async (canvasElement) => {
    const canvas = within(canvasElement);
    const table = within(await canvas.findByRole('table', { name: 'Call-offs to decide' }));
    await userEvent.click(table.getByRole('button', { name: 'Unexcused, 2' }));
    const dialog = await canvas.findByRole('alertdialog', { name: 'Mark 2 call-offs Unexcused?' });
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Not now' })).toHaveFocus());
    return dialog;
};

/** One of two is decided while the question is open: the question drops it and says so, and only the other is recorded. */
export const TestUnexcusedNeverOverrules = {
    name: 'Test: Unexcused leaves a call-off someone else decided',
    tags: TEST,
    args: { defaultSelectedIds: ['amelia-blue', 'nina-becker'] },
    render: (args) => <LiveQueue {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const dialog = await askUnexcusedForTwo(canvasElement);
        decideElsewhere('amelia-blue');

        await waitFor(() => expect(dialog).toHaveAccessibleName('Mark 1 call-off Unexcused?'));
        const message = within(dialog).getByRole('alert');
        await expect(message).toHaveTextContent('Amelia Blue’s call-off no longer needs a decision');
        await expect(message).toHaveTextContent('Another supervisor decided it, or the tutor withdrew it. It stays as it is.');
        await expect(within(dialog).getAllByRole('listitem').map((item) => item.textContent)).toEqual([expect.stringContaining('Nina Becker')]);
        await expect(within(dialog).getByRole('button', { name: 'Not now' }), 'focus stays put').toHaveFocus();

        await userEvent.click(within(dialog).getByRole('button', { name: 'Unexcused, 1' }));
        await waitFor(() => expect(canvas.queryByRole('alertdialog')).toBeNull());
        await expect(args.onDecide.mock.calls.map(([request, outcome]) => `${request.id} ${outcome}`)).toEqual(['nina-becker unexcused']);
        await expect(await canvas.findByText('Unexcused Nina Becker')).toBeInTheDocument();
        await expect(canvas.queryByText('Unexcused Amelia Blue')).toBeNull();
        await expect(namesIn(canvas)).toEqual(['Diego Alvarez']);
        await waitFor(() => expect(rowLink(canvas, 'Diego Alvarez')).toHaveFocus());
    },
};

/** Both go while focus is on the decision: nothing is left to record, and the one button leads back to the list. */
export const TestUnexcusedWithNoneLeft = {
    name: 'Test: Unexcused with every call-off decided by someone else',
    tags: TEST,
    args: { defaultSelectedIds: ['amelia-blue', 'nina-becker'] },
    render: (args) => <LiveQueue {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const dialog = await askUnexcusedForTwo(canvasElement);
        within(dialog).getByRole('button', { name: 'Unexcused, 2' }).focus();
        decideElsewhere('amelia-blue', 'nina-becker');

        await expect(await within(dialog).findByRole('alert')).toHaveTextContent('2 call-offs no longer need a decision');
        await expect(within(dialog).getByRole('alert')).toHaveTextContent('Another supervisor decided them, or the tutors withdrew them. They stay as they are.');
        await expect(within(dialog).queryByRole('button', { name: /Unexcused|Not now/ })).toBeNull();
        const back = within(dialog).getByRole('button', { name: 'Back to call-offs' });
        await waitFor(() => expect(back).toHaveFocus());
        await userEvent.click(back);
        await waitFor(() => expect(canvas.queryByRole('alertdialog')).toBeNull());
        await expect(args.onDecide).not.toHaveBeenCalled();
        await waitFor(() => expect(rowLink(canvas, 'Diego Alvarez')).toHaveFocus());
    },
};

/** Moves the story to another area, as the app does when a Sidebar row or Log out is pressed. */
let goToAnotherArea;
const AreaHost = (args) => {
    const [area, setArea] = useState('sessions');
    useEffect(() => {
        goToAnotherArea = () => setArea('home');
    }, []);
    return (
        <AreaStage areaKey={area} style={{ blockSize: '100%' }}>
            {area === 'sessions' ? <SessionsPage {...args} /> : <h1>Home</h1>}
        </AreaStage>
    );
};

/** Excuse someone and go to another area before the Flag's time ends: the excuse is still reported, once. */
export const TestLeavingReportsAnExcuse = {
    name: 'Test: leaving the page reports an excuse',
    tags: TEST,
    render: (args) => <AreaHost {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await decideInPanel(canvasElement, 'Amelia Blue', 'Excused');
        await canvas.findByText('Excused Amelia Blue');
        await expect(args.onDecide).not.toHaveBeenCalled();
        goToAnotherArea();
        await canvas.findByRole('heading', { level: 1, name: 'Home' });
        await expect(args.onDecide).toHaveBeenCalledTimes(1);
        await expect(args.onDecide).toHaveBeenCalledWith(expect.objectContaining({ id: 'amelia-blue' }), 'excused');
    },
};

/** Three decisions, the middle one undone, then another area before any Flag's time ends: the other two are reported, once each. */
export const TestLeavingReportsDecisions = {
    name: 'Test: leaving the page reports what was decided',
    tags: TEST,
    render: (args) => <AreaHost {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await decideInPanel(canvasElement, 'Amelia Blue', 'Excused');
        const panel = within(await panelOf(canvasElement));
        await panel.findByRole('heading', { name: 'Nina Becker · call-off' });
        await answer(panel, 'Unexcused');
        await canvas.findByText('Unexcused Nina Becker');
        await decideInPanel(canvasElement, 'Diego Alvarez', 'Approve');
        const flag = within((await canvas.findByText('Unexcused Nina Becker')).closest('.plus-flag'));
        await userEvent.click(flag.getByRole('button', { name: 'Undo' }));
        await waitFor(() => expect(namesIn(canvas)).toEqual(['Nina Becker']));
        await expect(args.onDecide).not.toHaveBeenCalled();

        goToAnotherArea();
        await canvas.findByRole('heading', { level: 1, name: 'Home' });
        await expect(args.onDecide.mock.calls.map(([request, outcome]) => `${request.id} ${outcome}`))
            .toEqual(['amelia-blue excused', 'diego-alvarez approved']);
    },
};

/** On a phone, and beside the Panel on the narrowest page that is wide, the whole Flag is in the window with Undo in reach. */
export const TestFlagStaysInTheWindow = {
    name: 'Test: the Flag and Undo stay in the window',
    tags: TEST,
    parameters: WITHOUT_CHROME,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await decideInPanel(canvasElement, 'Amelia Blue', 'Excused');
        await canvas.findByText('Excused Amelia Blue');
        await expectFlagInWindow(() => canvas.getByText('Excused Amelia Blue'), [[375, 740], [768, 1024]]);
        await userEvent.click(canvas.getByRole('button', { name: 'Undo' }));
        await waitFor(() => expect(namesIn(canvas)).toEqual(['Amelia Blue', 'Nina Becker', 'Diego Alvarez']));
        await expect(args.onDecide).not.toHaveBeenCalled();
    },
};

/** Each fact is said once in the Panel's body: who fills in, and that a weekly change opens a seat. */
export const TestPanelSaysEachFactOnce = {
    name: 'Test: the Panel says each fact once',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await openRow(canvas, 'Nina Becker');
        const panel = within(await panelOf(canvasElement));
        await panel.findByRole('heading', { name: 'Nina Becker · call-off' });
        await expect(panel.getAllByText(/Leah Park/).map((el) => el.textContent)).toEqual(['4 of 4 tutors. Leah Park fills in']);
        await expect(panel.queryByText('Staffing is the same either way')).toBeNull();
        await userEvent.click(panel.getByRole('button', { name: 'Next request' }));
        await panel.findByRole('heading', { name: 'Diego Alvarez · weekly change' });
        await userEvent.click(panel.getByRole('button', { name: 'More details' }));
        await expect(panel.getAllByText('The open seat goes to fill-ins')).toHaveLength(1);
        await expect(panel.getByText('0 unexcused')).toBeInTheDocument();
        await expect(panel.getByRole('radio', { name: 'Decline' })).toHaveAccessibleDescription('Diego stays on Carver Fridays');
        await userEvent.click(panel.getByRole('button', { name: 'Previous request' }));
        await userEvent.click(panel.getByRole('button', { name: 'Previous request' }));
        await panel.findByRole('heading', { name: 'Amelia Blue · call-off' });
        await expect(panel.queryByText(/still needs a lead/)).toBeNull();
        await expect(panel.getByRole('heading', { name: 'Starts in 18 minutes' })).toBeInTheDocument();
    },
};

/** Make the fill-in lead, then mark the call-off Unexcused. */
export const TestMakeLeadThenUnexcused = {
    name: 'Test: make lead, then Unexcused',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await openRow(canvas, 'Amelia Blue');
        const panel = within(await panelOf(canvasElement));
        await userEvent.click(panel.getByRole('button', { name: 'Make Kofi lead' }));
        await expect(args.onMakeLead).toHaveBeenCalledWith(expect.objectContaining({ id: 'amelia-blue' }));
        await expect(panel.getByText('Kofi Mensah leads this session.')).toBeInTheDocument();
        await answer(panel, 'Unexcused');
        await expect(await canvas.findByText('Kofi Mensah leads Garfield 2:10 PM.')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Dismiss flag' }));
        await expect(args.onDecide).toHaveBeenCalledWith(expect.objectContaining({ id: 'amelia-blue' }), 'unexcused');
        await expect(panel.getByRole('heading', { name: 'Nina Becker · call-off' })).toBeInTheDocument();
        await expect(namesIn(canvas)).toEqual(['Nina Becker', 'Diego Alvarez']);
    },
};

/** Approve a weekly change, the last request, and the queue empties to Nothing to decide. */
export const TestDecideEverything = {
    name: 'Test: decide every call-off',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await openRow(canvas, 'Amelia Blue');
        let panel = within(await panelOf(canvasElement));
        await answer(panel, 'Excused');
        panel = within(await panelOf(canvasElement));
        await waitFor(() => expect(panel.getByRole('heading', { name: 'Nina Becker · call-off' })).toBeInTheDocument());
        await answer(panel, 'Excused');
        await waitFor(() => expect(panel.getByRole('heading', { name: 'Diego Alvarez · weekly change' })).toBeInTheDocument());
        await answer(panel, 'Approve');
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
    // Visually hidden text (a screen reader's words) is meant to be one pixel wide.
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

/* ---------- Tests: Schedule, Escalations and Reflections ---------- */

/** Rejects the first time and lands the second, as a dropped connection does. */
const failsOnce = () => {
    let sends = 0;
    return fn(() => {
        sends += 1;
        return sends === 1 ? Promise.reject(new Error('offline')) : Promise.resolve();
    });
};

/** A failed send is still reported to the page's error handling; held here so the run doesn't count it as its own. */
const holdReports = () => {
    const report = globalThis.reportError;
    globalThis.reportError = fn();
    return () => { globalThis.reportError = report; };
};

const selectedTab = (canvas) => canvas.getByRole('tab', { selected: true });
/** The control with focus, by name: an empty page body never passes. */
const focused = (canvasElement, name) => {
    const { activeElement, body } = canvasElement.ownerDocument;
    expect(activeElement, 'focus is on a control, not lost to the page').not.toBe(body);
    expect(activeElement).toHaveAccessibleName(name);
};

/** An hour of the week opens its day, on that hour's first session, and its Panel gives focus back. */
export const TestHourOpensItsDay = {
    name: 'Test: an hour opens its day',
    tags: TEST,
    args: { defaultTab: 'schedule' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const hour = await waitFor(() => {
            const found = canvasElement.querySelector('[data-hour-cell="2026-11-19 14"]');
            expect(found).not.toBeNull();
            return found;
        });
        await userEvent.click(hour);
        await canvas.findByRole('heading', { level: 2, name: 'Thursday, Nov 19' });
        await waitFor(() => focused(canvasElement, /^Garfield 2:10 PM/));
        await userEvent.keyboard('{Enter}');
        await openPanel(canvasElement, 'Session');
        await userEvent.keyboard('{Escape}');
        await waitFor(() => focused(canvasElement, /^Garfield 2:10 PM/));
    },
};

/** A lead made and a call-off decided are one record: the Schedule follows both, and the way to Approvals opens the request. */
export const TestScheduleFollowsApprovals = {
    name: 'Test: the Schedule follows what was decided',
    tags: TEST,
    args: { defaultTab: 'schedule', schedule: { defaultView: 'day', defaultSelectedId: '2026-11-19-1410-garfield' } },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const session = await openPanel(canvasElement, 'Session');
        await userEvent.click(session.getByRole('button', { name: 'Make Kofi Mensah lead' }));
        await waitFor(() => expect(session.queryByRole('button', { name: /^Make/ })).toBeNull());
        await expect(args.onMakeLead).toHaveBeenCalledTimes(1);

        await userEvent.click(session.getByRole('button', { name: 'Decide call-off' }));
        await waitFor(() => expect(selectedTab(canvas)).toHaveAccessibleName('Approvals'));
        const request = within(await panelOf(canvasElement));
        await expect(request.getByRole('heading', { name: 'Amelia Blue · call-off' })).toBeInTheDocument();
        await answer(request, 'Excused');
        await canvas.findByText('Excused Amelia Blue');

        await userEvent.click(canvas.getByRole('tab', { name: 'Schedule' }));
        const needs = within(await canvas.findByRole('list', { name: 'Needs you' }));
        await waitFor(() => expect(needs.getAllByRole('button')).toHaveLength(2));
        await expect(needs.queryByText(/Garfield/)).toBeNull();
        await expect(canvas.getByRole('button', { name: 'Undo' }), 'its Undo stays through the change of tab').toBeInTheDocument();
    },
};

/** A lead that did not save goes back, and the Flag sends it again. */
export const TestLeadNotSaved = {
    name: 'Test: a lead that does not save is told',
    tags: TEST,
    args: { ...SessionWithNoLead.args, onMakeLead: failsOnce() },
    beforeEach: holdReports,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const session = await openPanel(canvasElement, 'Session');
        await userEvent.click(session.getByRole('button', { name: 'Make Kofi Mensah lead' }));
        await userEvent.click(await canvas.findByRole('button', { name: 'Try again' }));
        await waitFor(() => expect(canvas.queryByRole('button', { name: 'Try again' })).toBeNull());
        await waitFor(() => expect(session.queryByRole('button', { name: /^Make/ })).toBeNull());
    },
};

const closingNote = (panel) => panel.getByRole('textbox', { name: /^Closing note/ });
const closeButton = (panel) => panel.getByRole('button', { name: 'Close escalation' });

/** Closing asks for the note, keeps a half-written one through a close and a change of tab, and waits for Undo before it is sent. */
export const TestCloseAnEscalation = {
    name: 'Test: closing an escalation',
    tags: TEST,
    args: HandleAnEscalation.args,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        let panel = await openPanel(canvasElement, 'Escalation');
        await userEvent.click(closeButton(panel));
        await expect(await panel.findByText('Write what you did before closing')).toBeInTheDocument();
        await waitFor(() => expect(closingNote(panel)).toHaveFocus());

        await userEvent.type(closingNote(panel), 'Called home');
        await userEvent.keyboard('{Escape}');
        await waitFor(() => focused(canvasElement, /^Jalen Thompson/));
        await userEvent.click(canvas.getByRole('tab', { name: 'Reflections' }));
        await userEvent.click(canvas.getByRole('tab', { name: 'Escalations' }));
        await userEvent.click(await canvas.findByRole('link', { name: /^Jalen Thompson/ }));
        panel = await openPanel(canvasElement, 'Escalation');
        await expect(closingNote(panel)).toHaveValue('Called home');

        await userEvent.click(panel.getByRole('switch', { name: 'Share this note with Grace' }));
        await userEvent.click(closeButton(panel));
        await canvas.findByText('Closed Jalen Thompson’s escalation');
        await canvas.findByRole('heading', { name: 'No open escalations' });
        await expect(args.onCloseEscalation, 'nothing is sent while Undo is there').not.toHaveBeenCalled();
        await userEvent.click(canvas.getByRole('button', { name: 'Undo' }));
        await waitFor(() => focused(canvasElement, /^Jalen Thompson/));
        await expect(args.onUndoCloseEscalation).toHaveBeenCalledTimes(1);
        await expect(args.onCloseEscalation).not.toHaveBeenCalled();
    },
};

/** A close that did not reach the server opens the escalation again with its note, and Try again closes it. */
export const TestCloseNotSaved = {
    name: 'Test: a close that does not save is told',
    tags: TEST,
    args: { ...HandleAnEscalation.args, onCloseEscalation: failsOnce() },
    beforeEach: holdReports,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const panel = await openPanel(canvasElement, 'Escalation');
        await userEvent.type(closingNote(panel), 'Called home');
        await userEvent.click(closeButton(panel));
        const flag = (await canvas.findByText('Closed Jalen Thompson’s escalation')).closest('.plus-flag');
        await userEvent.click(within(flag).getByRole('button', { name: /^Dismiss/ }));
        await canvas.findByText('Jalen Thompson’s escalation didn’t close');
        await userEvent.click(await canvas.findByRole('link', { name: /^Jalen Thompson/ }));
        await expect(closingNote(await openPanel(canvasElement, 'Escalation'))).toHaveValue('Called home');
        await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
        await canvas.findByText('Closed Jalen Thompson’s escalation');
        await waitFor(() => expect(canvas.queryByText('Jalen Thompson’s escalation didn’t close')).toBeNull());
    },
};

/** A priority that did not save goes back; Try again saves it, and the due day follows it. */
export const TestPriorityNotSaved = {
    name: 'Test: a priority that does not save goes back',
    tags: TEST,
    args: { ...HandleAnEscalation.args, onChangeEscalation: failsOnce() },
    beforeEach: holdReports,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        const panel = await openPanel(canvasElement, 'Escalation');
        const due = panel.getByText('High is due the next school day');
        await userEvent.click(panel.getByRole('combobox', { name: 'Priority' }));
        await userEvent.click(await body.findByRole('option', { name: 'Low' }));
        await canvas.findByText('Jalen Thompson’s priority didn’t save');
        await waitFor(() => expect(panel.getByRole('combobox', { name: 'Priority' })).toHaveTextContent('High'));
        await expect(due).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
        await waitFor(() => expect(panel.getByRole('combobox', { name: 'Priority' })).toHaveTextContent('Low'));
        await waitFor(() => expect(canvas.queryByText('Jalen Thompson’s priority didn’t save')).toBeNull());
        await expect(panel.queryByText('High is due the next school day')).toBeNull();
    },
};

let closeElsewhere = () => {};
/** The page over escalations that another supervisor can close. */
const LiveEscalations = ({ escalations = ESCALATIONS, ...args }) => {
    const [rows, setRows] = useState(escalations);
    useEffect(() => {
        closeElsewhere = (id) => setRows((prev) => prev.map((e) => (e.id === id
            ? { ...e, closed: { by: 'Dana Morris', at: '2026-11-19T13:50', note: 'Spoke with the family.', isShared: false } }
            : e)));
    }, []);
    return <SessionsPage {...args} escalations={rows} />;
};

/** Another supervisor closes it while this one's close waits for its Flag: theirs stands, and this one is told. */
export const TestClosedElsewhereWhilePending = {
    name: 'Test: an escalation is closed by someone else first',
    tags: TEST,
    args: HandleAnEscalation.args,
    render: (args) => <LiveEscalations {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const panel = await openPanel(canvasElement, 'Escalation');
        await userEvent.type(closingNote(panel), 'Called home');
        await userEvent.click(closeButton(panel));
        await canvas.findByText('Closed Jalen Thompson’s escalation');
        closeElsewhere('jalen-thompson');
        await canvas.findByText('Jalen Thompson’s escalation was already closed');
        await waitFor(() => expect(canvas.queryByRole('button', { name: 'Undo' })).toBeNull());
        await expect(args.onCloseEscalation).not.toHaveBeenCalled();
    },
};

/** Another supervisor closes the one that is open in the Panel: it says so, and the note can't be sent. */
export const TestClosedElsewhereWhileOpen = {
    name: 'Test: the open escalation is closed by someone else',
    tags: TEST,
    args: HandleAnEscalation.args,
    render: (args) => <LiveEscalations {...args} />,
    play: async ({ canvasElement }) => {
        const panel = await openPanel(canvasElement, 'Escalation');
        await userEvent.type(closingNote(panel), 'Called home');
        closeElsewhere('jalen-thompson');
        await waitFor(() => expect(panel.queryByRole('button', { name: 'Close escalation' })).toBeNull());
        await expect(panel.getByText('Spoke with the family.')).toBeInTheDocument();
        await expect(panel.getByText(/^Dana Morris, Nov 19/)).toBeInTheDocument();
        await waitFor(() => expect(canvasElement.ownerDocument.activeElement.closest('[role="complementary"]'), 'focus stays in the Panel').not.toBeNull());
    },
};

/** The links between the tabs: a reflection's escalation, then its session, each open in the Panel. */
export const TestFromReflectionToSession = {
    name: 'Test: from a reflection to its escalation and session',
    tags: TEST,
    args: ReadAReflection.args,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click((await openPanel(canvasElement, 'Reflection')).getByRole('button', { name: 'Open escalation' }));
        await waitFor(() => expect(selectedTab(canvas)).toHaveAccessibleName('Escalations'));
        const escalation = await openPanel(canvasElement, 'Escalation');
        await userEvent.click(escalation.getByRole('button', { name: 'Open the session, Wed, Nov 18, 2:10 PM' }));
        await waitFor(() => expect(selectedTab(canvas)).toHaveAccessibleName('Schedule'));
        const session = await openPanel(canvasElement, 'Session');
        await expect(session.getByRole('heading', { name: 'Carver Middle' })).toBeInTheDocument();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => focused(canvasElement, /^Carver 2:10 PM/));
    },
};

/** One handed to the supervisor about someone else's tutor shows without a change of filter. */
export const TestHandedToMeShows = {
    name: 'Test: an escalation handed to me shows',
    tags: TEST,
    args: { defaultTab: 'escalations', escalations: ESCALATIONS.map((e) => (e.id === 'noor-haddad' ? { ...e, owner: 'Sam Rivera' } : e)) },
    play: async ({ canvasElement }) => {
        const table = within(await within(canvasElement).findByRole('table', { name: 'Open escalations' }));
        await expect(table.getByRole('link', { name: /^Noor Haddad/ })).toBeInTheDocument();
        await expect(table.queryByRole('link', { name: /^Theo Lang/ })).toBeNull();
    },
};

/** On a phone: a double tap closes one escalation, and its Flag and Undo stay in the window. */
export const TestCloseOnAPhone = {
    name: 'Test: closing an escalation on a phone',
    tags: TEST,
    parameters: WITHOUT_CHROME,
    args: { ...HandleAnEscalation.args, escalations: ESCALATIONS.map((e) => ({ ...e, isMine: true })) },
    play: async ({ canvasElement, args }) => {
        if (!window.__vitest_browser__) return;
        const canvas = within(canvasElement);
        await withTestViewport(375, 740, async () => {
            const panel = await openPanel(canvasElement, 'Escalation');
            await userEvent.type(closingNote(panel), 'Called home');
            const [x, y] = centerOf(closeButton(panel));
            await pressTwice('tap', 120, x, y);
        });
        await canvas.findByText('Closed Jalen Thompson’s escalation');
        await expectFlagInWindow(() => canvas.getByText('Closed Jalen Thompson’s escalation'), [[375, 740], [768, 1024]]);
        await expect(canvas.getAllByText(/^Closed .*’s escalation$/)).toHaveLength(1);
        await expect(args.onCloseEscalation).not.toHaveBeenCalled();
    },
};

/** On a phone each table pins the column its rows are triaged by, inside the page. */
const expectKeptOnAPhone = (canvasElement, table, header) => withTestViewport(375, 740, async () => {
    const canvas = within(canvasElement);
    await waitFor(async () => {
        const head = within(canvas.getByRole('table', { name: table })).getByRole('columnheader', { name: header });
        await expect(head.getBoundingClientRect().right).toBeLessThanOrEqual(window.innerWidth);
    });
});

/** On a phone: an escalation's Priority and Due show without scrolling sideways. */
export const TestEscalationsOnAPhone = {
    name: 'Test: Escalations on a phone shows Priority and Due',
    tags: TEST,
    parameters: WITHOUT_CHROME,
    args: { defaultTab: 'escalations', escalations: ESCALATIONS.map((e) => ({ ...e, isMine: true })) },
    play: async ({ canvasElement }) => {
        if (!window.__vitest_browser__) return;
        await expectKeptOnAPhone(canvasElement, 'Open escalations', /^Due/);
    },
};

/** On a phone: the Schedule's table shows what each session needs. */
export const TestScheduleOnAPhone = {
    name: 'Test: the Schedule table on a phone shows what a session needs',
    tags: TEST,
    parameters: WITHOUT_CHROME,
    args: { defaultTab: 'schedule', schedule: { defaultView: 'table' } },
    play: async ({ canvasElement }) => {
        if (!window.__vitest_browser__) return;
        await expectKeptOnAPhone(canvasElement, /^Sessions/, 'Status');
    },
};

/** On a phone: a reflection's row says who needs support. */
export const TestReflectionsOnAPhone = {
    name: 'Test: Reflections on a phone says who needs support',
    tags: TEST,
    parameters: WITHOUT_CHROME,
    args: { defaultTab: 'reflections' },
    play: async ({ canvasElement }) => {
        if (!window.__vitest_browser__) return;
        await expectKeptOnAPhone(canvasElement, /^Reflections/, 'Students');
    },
};
