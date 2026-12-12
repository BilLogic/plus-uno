import React from 'react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import SessionsPage from './SessionsPage.jsx';
import { CALL_OFFS } from './fixtures.js';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

const queueTable = () => screen.getByRole('table', { name: 'Call-offs to decide' });
const tutorNames = () => within(queueTable()).getAllByRole('button', { name: /^Decide / })
    .map((button) => button.textContent.replace(/^Decide\s*/, '').trim());
const panel = () => screen.getByRole('complementary', { name: 'Decide a call-off' });

const openRequest = async (user, name) => {
    await user.click(screen.getByRole('button', { name: `Decide ${name}` }));
    return within(await screen.findByRole('complementary', { name: 'Decide a call-off' }));
};

describe('Flows › Admin › Sessions page', () => {
    it('opens on the Approvals tab under one Sessions h1', () => {
        render(<SessionsPage />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('heading', { level: 1, name: 'Sessions' })).toBeInTheDocument();
        expect(screen.getByText('Schedule, gaps, call-offs and escalations.')).toBeInTheDocument();

        const tabs = within(screen.getByRole('tablist')).getAllByRole('tab');
        expect(tabs.map((t) => t.textContent)).toEqual(['Schedule', 'Approvals', 'Escalations', 'Reflections']);
        expect(screen.getByRole('tab', { name: 'Approvals' })).toHaveAttribute('aria-selected', 'true');
    });

    it('reports another tab and stays on Approvals, the one tab built', async () => {
        const user = userEvent.setup();
        const onSelectTab = vi.fn();
        render(<SessionsPage onSelectTab={onSelectTab} />);
        await user.click(screen.getByRole('tab', { name: 'Escalations' }));
        expect(onSelectTab).toHaveBeenCalledWith('escalations');
        expect(screen.getByRole('tab', { name: 'Approvals' })).toHaveAttribute('aria-selected', 'true');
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

    it('searches by tutor, school or reason and counts what it keeps', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        await user.type(screen.getByRole('searchbox', { name: 'Search requests' }), 'family');
        expect(tutorNames()).toEqual(['Nina Becker']);
        expect(screen.getByText('1 of 3 call-offs')).toBeInTheDocument();
    });

    it('opens a call-off in the Panel with its staffing, reason and this term', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        const p = await openRequest(user, 'Amelia Blue');
        expect(p.getByRole('heading', { name: 'Amelia Blue · call-off' })).toBeInTheDocument();
        expect(p.getByText('One-time · asked 7:40 am, 6 hours before')).toBeInTheDocument();
        expect(p.getByText('Thu 2:10 pm · Garfield Middle')).toBeInTheDocument();
        expect(p.getByText('5 of 5 without her · no lead')).toBeInTheDocument();
        expect(p.getByText('Stays open, with reminders')).toBeInTheDocument();
        expect(p.getByText(/Starts in 18 minutes with no lead\. Kofi Mensah is signed up and has led before\./)).toBeInTheDocument();
        expect(p.getByText('“Exam moved to this afternoon.”')).toBeInTheDocument();
        expect(p.getByText('0 unexcused this term')).toBeInTheDocument();
        expect(p.getByText('Lead at Garfield Thursdays · no late call-offs this term')).toBeInTheDocument();
        expect(p.getByRole('link', { name: "Open Amelia's page" })).toBeInTheDocument();
        expect(p.getByRole('button', { name: 'Unexcused' })).toBeInTheDocument();
        expect(p.getByRole('button', { name: 'Excuse, next' })).toBeInTheDocument();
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
        render(<SessionsPage onDecide={onDecide} />);
        const sidebar = screen.getByRole('navigation', { name: 'Main' });
        expect(within(sidebar).getByRole('button', { name: /^Sessions\s*4\./ })).toBeInTheDocument();

        const p = await openRequest(user, 'Amelia Blue');
        await user.click(p.getByRole('button', { name: 'Excuse, next' }));

        expect(onDecide).toHaveBeenCalledWith(expect.objectContaining({ id: 'amelia-blue' }), 'excused');
        await waitFor(() => expect(within(panel()).getByRole('heading', { name: 'Nina Becker · call-off' })).toBeInTheDocument());
        expect(tutorNames()).toEqual(['Nina Becker', 'Diego Alvarez']);
        expect(within(sidebar).getByRole('button', { name: /^Sessions\s*3\./ })).toBeInTheDocument();

        const flag = await screen.findByText('Excused Amelia Blue');
        expect(screen.getByText('Garfield 2:10 pm still needs a lead.')).toBeInTheDocument();
        expect(flag).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Undo' }));
        await waitFor(() => expect(tutorNames()).toEqual(['Amelia Blue', 'Nina Becker', 'Diego Alvarez']));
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

    it('shows Nothing to decide, keeping the toolbar, once the queue is empty', () => {
        const onSeeAutomated = vi.fn();
        render(<SessionsPage callOffs={CALL_OFFS.filter((c) => !c.isMine)} onSeeAutomated={onSeeAutomated} />);
        expect(screen.getByRole('heading', { name: 'Nothing to decide' })).toBeInTheDocument();
        expect(screen.getByText('Call-offs under 12 hours and recurring call-offs show up here to decide.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'See automated' })).toBeInTheDocument();
        expect(screen.getByRole('searchbox', { name: 'Search requests' })).toBeInTheDocument();
        expect(screen.queryByRole('table')).toBeNull();
    });

    it('never speaks of strikes, check-ins or a tutor’s status', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        await openRequest(user, 'Amelia Blue');
        expect(document.body.textContent).not.toMatch(/\bstrikes?\b|check-in|on watch/i);
        expect(document.body.textContent).not.toMatch(/\b(TIP|PIP)\b/);
    });
});
