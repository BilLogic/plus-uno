import React from 'react';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FLAG_AUTO_CLOSE_MS } from '@/components';
import SessionsPage from './SessionsPage.jsx';
import { EXCUSED_FLAGS } from './ApprovalsQueue.jsx';
import { CALL_OFFS } from './fixtures.js';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

const queueTable = () => screen.getByRole('table', { name: 'Call-offs to decide' });
const tutorNames = () => within(queueTable()).getAllByRole('button', { name: /^Decide / })
    .map((button) => button.textContent.replace(/^Decide\s*/, '').trim());
const panel = () => screen.getByRole('complementary', { name: 'Decide a call-off' });
const flags = () => screen.getByTestId(EXCUSED_FLAGS);

const openRequest = async (user, name) => {
    await user.click(screen.getByRole('button', { name: `Decide ${name}` }));
    return within(await screen.findByRole('complementary', { name: 'Decide a call-off' }));
};

describe('Flows › Admin › Sessions page', () => {
    it('opens on Approvals under one Sessions h1, with no strip of unbuilt tabs', () => {
        render(<SessionsPage />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('heading', { level: 1, name: 'Sessions' })).toBeInTheDocument();
        expect(screen.getByText('Schedule, gaps, call-offs and escalations.')).toBeInTheDocument();
        expect(screen.queryByRole('tablist')).toBeNull();
        expect(screen.queryByRole('tab')).toBeNull();
    });

    it('offers Load term and Export this view under More, and no Extend schedule', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        await user.click(screen.getByRole('button', { name: 'More' }));
        expect(await screen.findByRole('menuitem', { name: 'Load term' })).toBeInTheDocument();
        expect(screen.getByRole('menuitem', { name: 'Export this view' })).toBeInTheDocument();
        expect(screen.queryByRole('menuitem', { name: 'Extend schedule' })).toBeNull();
    });

    it('lists Sam’s three call-offs, least notice first, with the rule note', () => {
        render(<SessionsPage />);
        expect(screen.getByRole('heading', { level: 2, name: 'Approvals' })).toBeInTheDocument();
        expect(screen.getByText('Under 12 h and recurring call-offs you decide. One-time 12 h or more is approved automatically.')).toBeInTheDocument();
        expect(screen.getByRole('searchbox', { name: 'Search requests' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Scope: My tutors' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'School: All schools' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Type: All types' })).toBeInTheDocument();

        expect(tutorNames()).toEqual(['Amelia Blue', 'Nina Becker', 'Diego Alvarez']);
        for (const name of ['Tutor', 'Session', 'Notice', 'Unexcused this term', 'Coverage', 'Reason']) {
            expect(within(queueTable()).getByRole('columnheader', { name: new RegExp(`^${name}`) })).toBeInTheDocument();
        }
        expect(within(queueTable()).getByRole('columnheader', { name: /^Notice/ })).toHaveAttribute('aria-sort', 'ascending');
        expect(within(queueTable()).getByText('No lead')).toBeInTheDocument();
        expect(within(queueTable()).getByText('Every Fri 1:40 pm · weekly')).toBeInTheDocument();
        expect(screen.getByText('1–3 of 3')).toBeInTheDocument();
        expect(screen.queryByRole('checkbox')).toBeNull();
    });

    it('widens to every tutor’s call-offs under Scope: All tutors', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        await user.click(screen.getByRole('button', { name: 'Scope: My tutors' }));
        await user.click(await screen.findByRole('option', { name: /All tutors/ }));
        expect(screen.getByRole('button', { name: 'Scope: All tutors' })).toBeInTheDocument();
        expect(tutorNames()).toHaveLength(6);
        expect(tutorNames()).toContain('Lila Richardson');
    });

    it('searches by tutor, school or reason', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        await user.type(screen.getByRole('searchbox', { name: 'Search requests' }), 'family');
        expect(tutorNames()).toEqual(['Nina Becker']);
    });

    it('filters by School and Type, built from the rows, and counts what it keeps', async () => {
        const user = userEvent.setup();
        render(<SessionsPage defaultScope="all" />);
        await user.click(screen.getByRole('button', { name: 'School: All schools' }));
        const schools = await screen.findAllByRole('option');
        expect(schools.map((o) => o.textContent)).toEqual(['All schools', 'Adams Middle', 'Carver Middle', 'Garfield Middle', 'Lincoln Middle']);
        await user.click(screen.getByRole('option', { name: 'Garfield Middle' }));
        expect(tutorNames()).toEqual(['Amelia Blue', 'Rhea Patel']);
        expect(screen.getByText('2 of 6 call-offs')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /^Type: All types/ }));
        await user.click(await screen.findByRole('option', { name: 'Weekly' }));
        expect(tutorNames()).toEqual(['Rhea Patel']);
        expect(screen.getByText('1 of 6 call-offs')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Reset filters' }));
        expect(tutorNames()).toHaveLength(6);
        expect(screen.getByRole('button', { name: 'School: All schools' })).toBeInTheDocument();
    });

    it('shows No match with Reset filters when nothing matches, and one Reset filters only', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        await user.click(screen.getByRole('button', { name: 'School: All schools' }));
        await user.click(await screen.findByRole('option', { name: 'Adams Middle' }));
        expect(screen.getByRole('heading', { name: 'No match in My tutors' })).toBeInTheDocument();
        expect(screen.getAllByRole('button', { name: 'Reset filters' })).toHaveLength(1);
        await user.click(screen.getByRole('button', { name: 'Reset filters' }));
        expect(tutorNames()).toEqual(['Amelia Blue', 'Nina Becker', 'Diego Alvarez']);
    });

    it('sorts Session by when it starts', async () => {
        const user = userEvent.setup();
        render(<SessionsPage defaultScope="all" />);
        await user.click(within(queueTable()).getByRole('button', { name: /^Session/ }));
        expect(tutorNames()).toEqual(['Amelia Blue', 'Lila Richardson', 'Nina Becker', 'Sara Novak', 'Rhea Patel', 'Diego Alvarez']);
    });

    it('opens a call-off in the Panel with its staffing, reason and this term', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        const p = await openRequest(user, 'Amelia Blue');
        expect(p.getByRole('heading', { name: 'Amelia Blue · call-off' })).toBeInTheDocument();
        expect(p.getByText('One-time · asked 7:40 am, 6 hours before')).toBeInTheDocument();
        expect(p.getByText('Thu 2:10 pm · Garfield Middle')).toBeInTheDocument();
        expect(p.getByText('5 of 5 without her · no lead')).toBeInTheDocument();
        expect(p.getByText('Excused or Unexcused, the session still needs a lead')).toBeInTheDocument();
        expect(p.getByText('Stays open, with reminders')).toBeInTheDocument();
        expect(p.getByRole('heading', { level: 3, name: 'Starts in 18 minutes with no lead.' })).toBeInTheDocument();
        expect(p.getByText('Kofi Mensah is signed up and has led before.')).toBeInTheDocument();
        expect(p.getByText('“Exam moved to this afternoon.”')).toBeInTheDocument();
        expect(p.getByText('0 unexcused this term')).toBeInTheDocument();
        expect(p.getByText('Lead at Garfield Thursdays · no late call-offs this term')).toBeInTheDocument();
        expect(p.getByRole('link', { name: "Open Amelia's page" })).toBeInTheDocument();
        // What each decision does is written beside the buttons, and read with them.
        expect(p.getByText('Marked unexcused. Adds 1 this term.')).toBeInTheDocument();
        expect(p.getByText('Excused. Does not count this term.')).toBeInTheDocument();
        expect(p.getByRole('button', { name: 'Unexcused' })).toHaveAccessibleDescription('Marked unexcused. Adds 1 this term.');
        expect(p.getByRole('button', { name: 'Excuse, next' })).toHaveAccessibleDescription('Excused. Does not count this term.');
    });

    it('makes the fill-in lead from the Panel', async () => {
        const user = userEvent.setup();
        const onMakeLead = vi.fn();
        render(<SessionsPage onMakeLead={onMakeLead} />);
        const p = await openRequest(user, 'Amelia Blue');
        await user.click(p.getByRole('button', { name: 'Make Kofi lead' }));
        expect(onMakeLead).toHaveBeenCalledWith(expect.objectContaining({ id: 'amelia-blue' }));
        expect(p.getByText('Kofi Mensah leads this session. Now decide the call-off.')).toBeInTheDocument();
        expect(p.queryByRole('button', { name: 'Make Kofi lead' })).toBeNull();
    });

    it('says a filled call-off is still the supervisor’s to decide', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        const p = await openRequest(user, 'Nina Becker');
        expect(p.getByText('Leah Park fills in. A filled call-off is still yours to decide: Excused or Unexcused.')).toBeInTheDocument();
        expect(p.getByText('1 unexcused this term')).toBeInTheDocument();
    });

    it('excuses a call-off, moves to the next one and flags it with Undo', async () => {
        const user = userEvent.setup();
        const onDecide = vi.fn();
        const onUndo = vi.fn();
        render(<SessionsPage onDecide={onDecide} onUndo={onUndo} />);
        const sidebar = screen.getByRole('navigation', { name: 'Main' });
        expect(within(sidebar).getByRole('button', { name: /^Sessions\s*4 sessions$/ })).toBeInTheDocument();

        const p = await openRequest(user, 'Amelia Blue');
        await user.click(p.getByRole('button', { name: 'Excuse, next' }));

        await waitFor(() => expect(within(panel()).getByRole('heading', { name: 'Nina Becker · call-off' })).toBeInTheDocument());
        expect(tutorNames()).toEqual(['Nina Becker', 'Diego Alvarez']);
        expect(within(sidebar).getByRole('button', { name: /^Sessions\s*3 sessions$/ })).toBeInTheDocument();

        const flag = within(flags()).getByRole('status');
        expect(within(flag).getByText('Excused Amelia Blue')).toBeInTheDocument();
        expect(within(flag).getByText('Garfield 2:10 pm still needs a lead.')).toBeInTheDocument();
        expect(flag.closest('.plus-flag')).toHaveClass('plus-flag--timer');
        // Nothing is reported while Undo is still offered.
        expect(onDecide).not.toHaveBeenCalled();

        await user.click(within(flags()).getByRole('button', { name: 'Undo' }));
        await waitFor(() => expect(tutorNames()).toEqual(['Amelia Blue', 'Nina Becker', 'Diego Alvarez']));
        expect(onUndo).toHaveBeenCalledWith(expect.objectContaining({ id: 'amelia-blue' }));
        expect(onDecide).not.toHaveBeenCalled();
        expect(within(sidebar).getByRole('button', { name: /^Sessions\s*4 sessions$/ })).toBeInTheDocument();
        await waitFor(() => expect(screen.getByRole('button', { name: 'Decide Amelia Blue' })).toHaveFocus());
    });

    it('reports an excuse once, when its Flag is dismissed', async () => {
        const user = userEvent.setup();
        const onDecide = vi.fn();
        render(<SessionsPage onDecide={onDecide} />);
        const p = await openRequest(user, 'Amelia Blue');
        await user.click(p.getByRole('button', { name: 'Excuse, next' }));
        expect(onDecide).not.toHaveBeenCalled();
        await user.click(within(flags()).getByRole('button', { name: /dismiss|close/i }));
        expect(onDecide).toHaveBeenCalledTimes(1);
        expect(onDecide).toHaveBeenCalledWith(expect.objectContaining({ id: 'amelia-blue' }), 'excused');
        expect(tutorNames()).toEqual(['Nina Becker', 'Diego Alvarez']);
    });

    it('stacks a second excuse above the first, each with its own Undo', async () => {
        const user = userEvent.setup();
        const onUndo = vi.fn();
        render(<SessionsPage onUndo={onUndo} />);
        const p = await openRequest(user, 'Amelia Blue');
        await user.click(p.getByRole('button', { name: 'Excuse, next' }));
        await waitFor(() => expect(within(panel()).getByRole('heading', { name: 'Nina Becker · call-off' })).toBeInTheDocument());
        await user.click(within(panel()).getByRole('button', { name: 'Excuse, next' }));

        await waitFor(() => expect(within(flags()).getAllByRole('status')).toHaveLength(2));
        const [newest, oldest] = within(flags()).getAllByRole('status');
        expect(newest).toHaveTextContent('Excused Nina Becker');
        expect(oldest).toHaveTextContent('Excused Amelia Blue');
        expect(tutorNames()).toEqual(['Diego Alvarez']);

        await user.click(within(oldest).getByRole('button', { name: 'Undo' }));
        expect(onUndo).toHaveBeenCalledWith(expect.objectContaining({ id: 'amelia-blue' }));
        await waitFor(() => expect(tutorNames()).toEqual(['Amelia Blue', 'Diego Alvarez']));
        await waitFor(() => expect(within(flags()).getAllByRole('status')).toHaveLength(1));
        expect(within(flags()).getByRole('status')).toHaveTextContent('Excused Nina Becker');
    });

    it('makes the fill-in lead from the excused Flag', async () => {
        const user = userEvent.setup();
        const onMakeLead = vi.fn();
        render(<SessionsPage onMakeLead={onMakeLead} />);
        const p = await openRequest(user, 'Amelia Blue');
        await user.click(p.getByRole('button', { name: 'Excuse, next' }));
        await user.click(within(flags()).getByRole('button', { name: 'Make Kofi lead' }));
        expect(onMakeLead).toHaveBeenCalledWith(expect.objectContaining({ id: 'amelia-blue' }));
        expect(within(flags()).getByText('Kofi Mensah leads Garfield 2:10 pm.')).toBeInTheDocument();
        expect(within(flags()).queryByRole('button', { name: 'Make Kofi lead' })).toBeNull();
    });

    it('marks a call-off Unexcused and closes the Panel', async () => {
        const user = userEvent.setup();
        const onDecide = vi.fn();
        render(<SessionsPage onDecide={onDecide} />);
        const p = await openRequest(user, 'Nina Becker');
        await user.click(p.getByRole('button', { name: 'Unexcused' }));
        expect(onDecide).toHaveBeenCalledWith(expect.objectContaining({ id: 'nina-becker' }), 'unexcused');
        await waitFor(() => expect(screen.queryByRole('complementary', { name: 'Decide a call-off' })).toBeNull());
        expect(tutorNames()).toEqual(['Amelia Blue', 'Diego Alvarez']);
        // No Flag and no Undo for Unexcused.
        expect(screen.queryByTestId(EXCUSED_FLAGS)).toBeNull();
        // Focus lands on the next request's Decide button.
        await waitFor(() => expect(screen.getByRole('button', { name: 'Decide Diego Alvarez' })).toHaveFocus());
    });

    it('puts focus on the section title once the last request is decided', async () => {
        const user = userEvent.setup();
        render(<SessionsPage callOffs={CALL_OFFS.filter((c) => c.id === 'nina-becker')} />);
        const p = await openRequest(user, 'Nina Becker');
        await user.click(p.getByRole('button', { name: 'Unexcused' }));
        expect(await screen.findByRole('heading', { name: 'Nothing to decide' })).toBeInTheDocument();
        await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: 'Approvals' })).toHaveFocus());
    });

    it('moves focus into the Panel on open and back to the row’s Decide button on close', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        const decide = screen.getByRole('button', { name: 'Decide Nina Becker' });
        await openRequest(user, 'Nina Becker');
        await waitFor(() => expect(panel()).toContainElement(document.activeElement));
        await user.click(within(panel()).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(screen.queryByRole('complementary', { name: 'Decide a call-off' })).toBeNull());
        await waitFor(() => expect(decide).toHaveFocus());
    });

    it('closes the Panel on Escape and returns focus to the Decide button', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        const decide = screen.getByRole('button', { name: 'Decide Amelia Blue' });
        await openRequest(user, 'Amelia Blue');
        await waitFor(() => expect(panel()).toContainElement(document.activeElement));
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('complementary', { name: 'Decide a call-off' })).toBeNull());
        await waitFor(() => expect(decide).toHaveFocus());
    });

    it('keeps the Flags clear of the open Panel', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        const p = await openRequest(user, 'Amelia Blue');
        await user.click(p.getByRole('button', { name: 'Excuse, next' }));
        expect(flags().style.insetInlineEnd).toBe('var(--panel-width-default)');
        await user.click(within(panel()).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(screen.queryByRole('complementary', { name: 'Decide a call-off' })).toBeNull());
        expect(flags().style.insetInlineEnd).toBe('');
    });

    it('decides a weekly change with Decline or Approve and next', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        const p = await openRequest(user, 'Diego Alvarez');
        expect(p.getByRole('heading', { name: 'Diego Alvarez · weekly change' })).toBeInTheDocument();
        expect(p.getByText('Asked Nov 17 · from Nov 27')).toBeInTheDocument();
        expect(p.getByText('6 of 6 now · 5 of 6 from Nov 27')).toBeInTheDocument();
        expect(p.getByRole('button', { name: 'Decline' })).toBeInTheDocument();
        expect(p.getByRole('button', { name: 'Approve and next' })).toBeInTheDocument();
    });

    it('steps through the requests with Previous and Next', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        const p = await openRequest(user, 'Amelia Blue');
        await user.click(p.getByRole('button', { name: 'Next request' }));
        expect(within(panel()).getByRole('heading', { name: 'Nina Becker · call-off' })).toBeInTheDocument();
        await user.click(within(panel()).getByRole('button', { name: 'Previous request' }));
        expect(within(panel()).getByRole('heading', { name: 'Amelia Blue · call-off' })).toBeInTheDocument();
    });

    it('never leaves focus on a step button as it disables', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        await openRequest(user, 'Nina Becker');
        await user.click(within(panel()).getByRole('button', { name: 'Next request' }));
        expect(within(panel()).getByRole('heading', { name: 'Diego Alvarez · weekly change' })).toBeInTheDocument();
        expect(within(panel()).getByRole('button', { name: 'Next request' })).toBeDisabled();
        await waitFor(() => expect(within(panel()).getByRole('button', { name: 'Previous request' })).toHaveFocus());
        await user.click(within(panel()).getByRole('button', { name: 'Previous request' }));
        await user.click(within(panel()).getByRole('button', { name: 'Previous request' }));
        expect(within(panel()).getByRole('heading', { name: 'Amelia Blue · call-off' })).toBeInTheDocument();
        await waitFor(() => expect(within(panel()).getByRole('button', { name: 'Next request' })).toHaveFocus());
    });

    it('shows Nothing to decide, keeping the toolbar, once the queue is empty', () => {
        const onSeeAutomated = vi.fn();
        render(<SessionsPage callOffs={CALL_OFFS.filter((c) => !c.isMine)} onSeeAutomated={onSeeAutomated} />);
        expect(screen.getByRole('heading', { name: 'Nothing to decide' })).toBeInTheDocument();
        expect(screen.getByText('Call-offs under 12 hours and recurring call-offs show up here to decide.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'See automated' })).toBeInTheDocument();
        expect(screen.getByRole('searchbox', { name: 'Search requests' })).toBeInTheDocument();
        expect(screen.queryByRole('columnheader')).toBeNull();
    });

    it('never speaks of strikes, check-ins or a tutor’s status', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        await openRequest(user, 'Amelia Blue');
        expect(document.body.textContent).not.toMatch(/\bstrikes?\b|check-in|on watch/i);
        expect(document.body.textContent).not.toMatch(/\b(TIP|PIP)\b/);
    });

    // Last: fake timers here would hold the motion timers of a later test.
    it('reports an excuse once, when its Flag’s time ends', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        try {
            const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
            const onDecide = vi.fn();
            render(<SessionsPage onDecide={onDecide} />);
            const p = await openRequest(user, 'Nina Becker');
            await user.click(p.getByRole('button', { name: 'Excuse, next' }));
            // Hovering or focusing a Flag pauses its countdown: leave it alone.
            await user.unhover(flags());
            screen.getByRole('heading', { level: 1 }).focus();
            expect(onDecide).not.toHaveBeenCalled();
            await act(async () => { vi.advanceTimersByTime(FLAG_AUTO_CLOSE_MS + 100); });
            expect(onDecide).toHaveBeenCalledTimes(1);
            expect(onDecide).toHaveBeenCalledWith(expect.objectContaining({ id: 'nina-becker' }), 'excused');
        } finally {
            vi.useRealTimers();
        }
    });
});
