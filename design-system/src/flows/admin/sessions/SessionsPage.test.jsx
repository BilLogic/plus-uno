import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AreaStage, FLAG_AUTO_CLOSE_MS } from '@/components';
import Page from './SessionsPage.jsx';
import { DECISION_FLAGS, coverageOf } from './ApprovalsTable.jsx';
import { CALL_OFFS } from './fixtures.js';
import { ALL_TUTORS } from '../tutors/fixtures.js';
import { listen } from '@/lib/heard.js';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

/** The page on Approvals, the tab these tests are about. */
const SessionsPage = (props) => <Page defaultTab="approvals" {...props} />;

// Test-only queues: more one-time call-offs than the fixtures hold, copied from Nina Becker's.
const NINA = CALL_OFFS.find((c) => c.id === 'nina-becker');
const copyOfNina = (name) => ({ ...NINA, id: name.toLowerCase().replace(' ', '-'), name, isMine: true });
const EXTRA_NAMES = ['Omar Reyes', 'Ivy Chen', 'Paul Ortiz', 'Rosa Diaz', 'Tom Hart', 'Uma Rao', 'Vic Lowe'];
/** Five one-time call-offs and one weekly change, all under My tutors. */
const FIVE_CALL_OFFS = [
    ...CALL_OFFS.filter((c) => c.type === 'one-time').map((c) => ({ ...c, isMine: true })),
    copyOfNina(EXTRA_NAMES[0]),
    CALL_OFFS.find((c) => c.id === 'diego-alvarez'),
];
const FIVE_IDS = FIVE_CALL_OFFS.filter((c) => c.type === 'one-time').map((c) => c.id);
/** Ten under My tutors (nine one-time, one weekly), thirteen under All tutors: two pages. */
const TEN_CALL_OFFS = [...CALL_OFFS, ...EXTRA_NAMES.map(copyOfNina)];

const queueTable = () => screen.getByRole('table', { name: 'Call-offs to decide' });
const rowLink = (name) => screen.getByRole('link', { name: `${name}, decide` });
const tutorNames = () => within(queueTable()).getAllByRole('link', { name: /, decide$/ })
    .map((link) => link.getAttribute('aria-label').replace(/, decide$/, ''));
const panel = () => screen.getByRole('complementary', { name: 'Decide a call-off' });
const flags = () => screen.getByTestId(DECISION_FLAGS);
const saveButton = (within_) => within_.getByRole('button', { name: /^Save( and next)?$/ });
/** Picks an answer in the Panel and saves it. */
const answer = async (user, within_, label) => {
    await user.click(within_.getByRole('radio', { name: label }));
    await user.click(saveButton(within_));
};

const openRequest = async (user, name) => {
    await user.click(rowLink(name));
    return within(await screen.findByRole('complementary', { name: 'Decide a call-off' }));
};

describe('Flows › Admin › Sessions page', () => {
    it('opens on Schedule under one Sessions h1, with its four tabs', () => {
        render(<Page />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('heading', { level: 1, name: 'Sessions' })).toBeInTheDocument();
        expect(screen.getByText('Schedule, gaps, call-offs and escalations.')).toBeInTheDocument();
        expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Schedule', 'Approvals', 'Escalations', 'Reflections']);
        expect(screen.getByRole('tab', { name: 'Schedule' })).toHaveAttribute('aria-selected', 'true');
    });

    it('offers Load term and Export this view under More, and no Extend schedule', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        await user.click(screen.getByRole('button', { name: 'More' }));
        expect(await screen.findByRole('menuitem', { name: 'Load term' })).toBeInTheDocument();
        expect(screen.getByRole('menuitem', { name: 'Export this view' })).toBeInTheDocument();
        expect(screen.queryByRole('menuitem', { name: 'Extend schedule' })).toBeNull();
    });

    it('lists Sam’s three call-offs, soonest session first, with the rule note', () => {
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
        expect(within(queueTable()).getByRole('columnheader', { name: /^Session/ })).toHaveAttribute('aria-sort', 'ascending');
        expect(within(queueTable()).getByText('No lead')).toBeInTheDocument();
        expect(within(queueTable()).getByText('Fridays 1:40 PM')).toBeInTheDocument();
        expect(within(queueTable()).queryByText(/weekly$/)).toBeNull();
        expect(within(queueTable()).queryByText(/^Every/)).toBeNull();
        const sixHours = within(queueTable()).getAllByText('6 h before');
        expect(sixHours).toHaveLength(2);
        sixHours.forEach((tag) => expect(tag.closest('.plus-date-tag')).toHaveClass('plus-date-tag--neutral'));
        expect(within(queueTable()).getByText('From Nov 27').closest('.plus-date-tag')).toHaveClass('plus-date-tag--neutral');
        expect(screen.getByText('1–3 of 3')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'View: To decide' })).toBeInTheDocument();
        expect(within(queueTable()).getByRole('checkbox', { name: 'Select all rows' })).toBeInTheDocument();
        expect(within(queueTable()).getAllByRole('checkbox', { name: /^Select row/ })).toHaveLength(3);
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

    it('names the search in No match', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        await user.type(screen.getByRole('searchbox', { name: 'Search requests' }), 'zzz');
        expect(screen.getByRole('heading', { name: 'No match in My tutors' })).toBeInTheDocument();
        expect(screen.getByText('“zzz” is not one of your 3 tutors.')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Scope: My tutors' }));
        await user.click(await screen.findByRole('option', { name: /All tutors/ }));
        expect(screen.getByRole('heading', { name: 'No match in All tutors' })).toBeInTheDocument();
        expect(screen.getByText('“zzz” is not one of the 6 tutors.')).toBeInTheDocument();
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

    it('sorts Session by when it starts, soonest first, and back the other way', async () => {
        const user = userEvent.setup();
        render(<SessionsPage defaultScope="all" />);
        expect(tutorNames()).toEqual(['Amelia Blue', 'Lila Richardson', 'Nina Becker', 'Sara Novak', 'Rhea Patel', 'Diego Alvarez']);
        await user.click(within(queueTable()).getByRole('button', { name: /^Session/ }));
        expect(tutorNames()).toEqual(['Diego Alvarez', 'Rhea Patel', 'Nina Becker', 'Sara Novak', 'Lila Richardson', 'Amelia Blue']);
    });

    it('sorts Notice with the least notice first', async () => {
        const user = userEvent.setup();
        render(<SessionsPage defaultScope="all" />);
        await user.click(within(queueTable()).getByRole('button', { name: /^Notice/ }));
        expect(within(queueTable()).getByRole('columnheader', { name: /^Notice/ })).toHaveAttribute('aria-sort', 'ascending');
        expect(tutorNames()).toEqual(['Lila Richardson', 'Sara Novak', 'Amelia Blue', 'Nina Becker', 'Diego Alvarez', 'Rhea Patel']);
    });

    it('works Coverage out from the seats, and sorts problems first', async () => {
        const user = userEvent.setup();
        render(<SessionsPage defaultScope="all" />);
        const table = within(queueTable());
        const coverageOfRow = (name) => {
            const row = rowLink(name).closest('tr');
            return within(row).getByText(/^(No lead|\d+ short|Covered)$/);
        };
        expect(coverageOfRow('Amelia Blue')).toHaveTextContent('No lead');
        expect(coverageOfRow('Amelia Blue').closest('.plus-status')).toHaveClass('plus-status--warning');
        for (const name of ['Diego Alvarez', 'Rhea Patel']) {
            expect(coverageOfRow(name)).toHaveTextContent('1 short');
            expect(coverageOfRow(name).closest('.plus-status')).toHaveClass('plus-status--warning');
        }
        for (const name of ['Nina Becker', 'Sara Novak', 'Lila Richardson']) {
            expect(coverageOfRow(name)).toHaveTextContent('Covered');
            expect(coverageOfRow(name).closest('.plus-status')).toBeNull();
        }
        await user.click(table.getByRole('button', { name: /^Coverage/ }));
        expect(tutorNames()).toEqual(['Amelia Blue', 'Diego Alvarez', 'Rhea Patel', 'Nina Becker', 'Sara Novak', 'Lila Richardson']);
    });

    it('reads coverage with no lead first, then the most seats short', () => {
        const noLeadAndShort = coverageOf({ noLead: true, seats: 6, filled: 4 });
        expect(noLeadAndShort.label).toBe('No lead');
        const twoShort = coverageOf({ seats: 6, filled: 4 });
        const oneShort = coverageOf({ seats: 6, filled: 5 });
        const covered = coverageOf({ seats: 4, filled: 4 });
        expect(twoShort.label).toBe('2 short');
        expect(twoShort.rank).toBeLessThan(oneShort.rank);
        expect(noLeadAndShort.rank).toBeLessThan(twoShort.rank);
        expect(oneShort.rank).toBeLessThan(covered.rank);
        expect(covered).toEqual(expect.objectContaining({ label: 'Covered', warns: false }));
        expect(Number.isFinite(noLeadAndShort.rank)).toBe(true);
    });

    it('shows a weekly tutor’s real unexcused count in the Panel and the row', async () => {
        const user = userEvent.setup();
        render(<SessionsPage callOffs={CALL_OFFS.map((c) => (c.id === 'diego-alvarez' ? { ...c, unexcused: 2 } : c))} />);
        const row = rowLink('Diego Alvarez').closest('tr');
        expect(within(row).getByText('2')).toBeInTheDocument();
        const p = await openRequest(user, 'Diego Alvarez');
        expect(p.getByText('2 unexcused')).toBeInTheDocument();
    });

    it('opens a call-off in the Panel with its staffing, reason and this term', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        const p = await openRequest(user, 'Amelia Blue');
        expect(p.getByRole('heading', { name: 'Amelia Blue · call-off' })).toBeInTheDocument();
        expect(p.getByRole('heading', { level: 3, name: 'Thu 2:10 PM, Garfield Middle' })).toBeInTheDocument();
        expect(p.getByText('Called off at 7:40 AM, 6 hours before')).toBeInTheDocument();
        expect(p.getByText('5 of 5 tutors without her')).toBeInTheDocument();
        expect(p.getByRole('heading', { level: 3, name: 'Starts in 18 minutes' })).toBeInTheDocument();
        expect(p.getByText('No lead')).toBeInTheDocument();
        expect(p.getByText('Kofi Mensah is signed up and has led before')).toBeInTheDocument();
        expect(p.getByText('“Exam moved to this afternoon.”')).toBeInTheDocument();
        expect(p.getByText('0 unexcused')).toBeInTheDocument();
        expect(p.getByText('Sep 14 · Lead at Garfield Thursdays · no late call-offs this term')).toBeInTheDocument();
        expect(p.getByRole('link', { name: "Open Amelia's page" })).toBeInTheDocument();
        // Each answer says what it does to the count, and nothing is picked yet.
        expect(p.getByRole('radio', { name: 'Excused' })).toHaveAccessibleDescription('Count stays at 0');
        expect(p.getByRole('radio', { name: 'Unexcused' })).toHaveAccessibleDescription('Count goes to 1');
        expect(p.queryByRole('radio', { checked: true })).toBeNull();
    });

    it('makes the fill-in lead from the Panel', async () => {
        const user = userEvent.setup();
        const onMakeLead = vi.fn();
        render(<SessionsPage onMakeLead={onMakeLead} />);
        const p = await openRequest(user, 'Amelia Blue');
        await user.click(p.getByRole('button', { name: 'Make Kofi lead' }));
        expect(onMakeLead).toHaveBeenCalledWith(expect.objectContaining({ id: 'amelia-blue' }));
        expect(p.getByText('Kofi Mensah leads this session.')).toBeInTheDocument();
        expect(p.queryByRole('button', { name: 'Make Kofi lead' })).toBeNull();
    });

    it('updates the row’s Coverage and the Panel’s Staffing once the fill-in leads, and keeps both after Undo', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        const row = () => within(rowLink('Amelia Blue').closest('tr'));
        const p = await openRequest(user, 'Amelia Blue');
        expect(row().getByText('No lead')).toBeInTheDocument();
        await user.click(p.getByRole('button', { name: 'Make Kofi lead' }));
        expect(row().getByText('Covered')).toBeInTheDocument();
        expect(row().queryByText('No lead')).toBeNull();
        // Said once, by the line that takes the warning's place.
        expect(p.getAllByText(/Kofi Mensah/)).toHaveLength(1);
        expect(p.getByText('Kofi Mensah leads this session.')).toBeInTheDocument();
        expect(p.queryByText(/still needs a lead/)).toBeNull();

        // Undo takes back the excuse, not the new lead: the row comes back covered.
        await answer(user, p, 'Excused');
        await user.click(within(flags()).getByRole('button', { name: 'Undo' }));
        await waitFor(() => expect(row().getByText('Covered')).toBeInTheDocument());
    });

    it('still says a session is short once it has a lead, and sorts it so', async () => {
        const user = userEvent.setup();
        render(<SessionsPage defaultScope="all" callOffs={CALL_OFFS.map((c) => (c.id === 'amelia-blue' ? { ...c, filled: 4, staffing: '4 of 5 without her' } : c))} />);
        await user.click(within(queueTable()).getByRole('button', { name: /^Coverage/ }));
        expect(tutorNames()[0]).toBe('Amelia Blue');
        const p = await openRequest(user, 'Amelia Blue');
        await user.click(p.getByRole('button', { name: 'Make Kofi lead' }));
        const row = within(rowLink('Amelia Blue').closest('tr'));
        expect(row.getByText('1 short').closest('.plus-status')).toHaveClass('plus-status--warning');
        expect(p.getByText('4 of 5 tutors without her')).toBeInTheDocument();
    });

    it('sorts a session with a new lead among the covered ones', async () => {
        const user = userEvent.setup();
        render(<SessionsPage defaultScope="all" />);
        await user.click(within(queueTable()).getByRole('button', { name: /^Coverage/ }));
        const p = await openRequest(user, 'Amelia Blue');
        await user.click(p.getByRole('button', { name: 'Make Kofi lead' }));
        expect(tutorNames()).toEqual(['Diego Alvarez', 'Rhea Patel', 'Amelia Blue', 'Nina Becker', 'Sara Novak', 'Lila Richardson']);
    });

    it('says once who fills in, and still offers both decisions', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        const p = await openRequest(user, 'Nina Becker');
        expect(p.getAllByText(/Leah Park/)).toHaveLength(1);
        expect(p.getByText('4 of 4 tutors. Leah Park fills in')).toBeInTheDocument();
        expect(p.queryByText('Staffing is the same either way')).toBeNull();
        expect(p.getByRole('radio', { name: 'Unexcused' })).toBeInTheDocument();
        expect(p.getByRole('radio', { name: 'Excused' })).toBeInTheDocument();
        expect(p.getByText('1 unexcused')).toBeInTheDocument();
    });

    it('excuses a call-off, moves to the next one and flags it with Undo', async () => {
        const user = userEvent.setup();
        const onDecide = vi.fn();
        const onUndo = vi.fn();
        render(<SessionsPage onDecide={onDecide} onUndo={onUndo} />);
        const sidebar = screen.getByRole('navigation', { name: 'Main' });
        expect(within(sidebar).getByRole('button', { name: /^Sessions,4 sessions$/ })).toBeInTheDocument();

        const p = await openRequest(user, 'Amelia Blue');
        await answer(user, p, 'Excused');

        await waitFor(() => expect(within(panel()).getByRole('heading', { name: 'Nina Becker · call-off' })).toBeInTheDocument());
        expect(tutorNames()).toEqual(['Nina Becker', 'Diego Alvarez']);
        expect(within(sidebar).getByRole('button', { name: /^Sessions,3 sessions$/ })).toBeInTheDocument();

        const flag = within(flags()).getByRole('listitem');
        expect(within(flag).getByText('Excused Amelia Blue')).toBeInTheDocument();
        expect(within(flag).getByText('Garfield 2:10 PM still needs a lead.')).toBeInTheDocument();
        expect(flag.closest('.plus-flag')).toHaveClass('plus-flag--timer');
        // Nothing is reported while Undo is still offered.
        expect(onDecide).not.toHaveBeenCalled();

        await user.click(within(flags()).getByRole('button', { name: 'Undo' }));
        await waitFor(() => expect(tutorNames()).toEqual(['Amelia Blue', 'Nina Becker', 'Diego Alvarez']));
        expect(onUndo).toHaveBeenCalledWith(expect.objectContaining({ id: 'amelia-blue' }));
        expect(onDecide).not.toHaveBeenCalled();
        expect(within(sidebar).getByRole('button', { name: /^Sessions,4 sessions$/ })).toBeInTheDocument();
        await waitFor(() => expect(rowLink('Amelia Blue')).toHaveFocus());
    });

    it('reports an excuse once, when its Flag is dismissed', async () => {
        const user = userEvent.setup();
        const onDecide = vi.fn();
        render(<SessionsPage onDecide={onDecide} />);
        const p = await openRequest(user, 'Amelia Blue');
        await answer(user, p, 'Excused');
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
        await answer(user, p, 'Excused');
        await waitFor(() => expect(within(panel()).getByRole('heading', { name: 'Nina Becker · call-off' })).toBeInTheDocument());
        await answer(user, within(panel()), 'Excused');

        await waitFor(() => expect(within(flags()).getAllByRole('listitem')).toHaveLength(2));
        const [newest, oldest] = within(flags()).getAllByRole('listitem');
        expect(newest).toHaveTextContent('Excused Nina Becker');
        expect(oldest).toHaveTextContent('Excused Amelia Blue');
        expect(tutorNames()).toEqual(['Diego Alvarez']);

        await user.click(within(oldest).getByRole('button', { name: 'Undo' }));
        expect(onUndo).toHaveBeenCalledWith(expect.objectContaining({ id: 'amelia-blue' }));
        await waitFor(() => expect(tutorNames()).toEqual(['Amelia Blue', 'Diego Alvarez']));
        await waitFor(() => expect(within(flags()).getAllByRole('listitem')).toHaveLength(1));
        expect(within(flags()).getByRole('listitem')).toHaveTextContent('Excused Nina Becker');
    });

    it('makes the fill-in lead from the excused Flag', async () => {
        const user = userEvent.setup();
        const onMakeLead = vi.fn();
        render(<SessionsPage onMakeLead={onMakeLead} />);
        const p = await openRequest(user, 'Amelia Blue');
        await answer(user, p, 'Excused');
        await user.click(within(flags()).getByRole('button', { name: 'Make Kofi lead' }));
        expect(onMakeLead).toHaveBeenCalledWith(expect.objectContaining({ id: 'amelia-blue' }));
        expect(within(flags()).getByText('Kofi Mensah leads Garfield 2:10 PM.')).toBeInTheDocument();
        expect(within(flags()).queryByRole('button', { name: 'Make Kofi lead' })).toBeNull();
    });

    it('marks a call-off Unexcused, moves on and flags it with Undo', async () => {
        const user = userEvent.setup();
        const onDecide = vi.fn();
        render(<SessionsPage onDecide={onDecide} />);
        const p = await openRequest(user, 'Nina Becker');
        await answer(user, p, 'Unexcused');
        await waitFor(() => expect(within(panel()).getByRole('heading', { name: 'Diego Alvarez · weekly change' })).toBeInTheDocument());
        expect(tutorNames()).toEqual(['Amelia Blue', 'Diego Alvarez']);
        expect(within(flags()).getByRole('button', { name: 'Undo' })).toBeInTheDocument();
        // Nothing is reported while Undo is still offered.
        expect(onDecide).not.toHaveBeenCalled();
        await user.click(within(flags()).getByRole('button', { name: 'Dismiss flag' }));
        expect(onDecide).toHaveBeenCalledTimes(1);
        expect(onDecide).toHaveBeenCalledWith(expect.objectContaining({ id: 'nina-becker' }), 'unexcused');
    });

    it('puts focus on the section title once the last request is decided', async () => {
        const user = userEvent.setup();
        render(<SessionsPage callOffs={CALL_OFFS.filter((c) => c.id === 'nina-becker')} />);
        const p = await openRequest(user, 'Nina Becker');
        await answer(user, p, 'Unexcused');
        expect(await screen.findByRole('heading', { name: 'Nothing to decide' })).toBeInTheDocument();
        await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: 'Approvals' })).toHaveFocus());
    });

    it('moves focus into the Panel on open and back to the row’s link on close', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        const decide = rowLink('Nina Becker');
        await openRequest(user, 'Nina Becker');
        await waitFor(() => expect(panel()).toContainElement(document.activeElement));
        await user.click(within(panel()).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(screen.queryByRole('complementary', { name: 'Decide a call-off' })).toBeNull());
        await waitFor(() => expect(decide).toHaveFocus());
    });

    it('closes the Panel on Escape and returns focus to the row’s link', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        const decide = rowLink('Amelia Blue');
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
        await answer(user, p, 'Excused');
        expect(flags().style.insetInlineEnd).toContain('var(--panel-width-default)');
        await user.click(within(panel()).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(screen.queryByRole('complementary', { name: 'Decide a call-off' })).toBeNull());
        expect(flags().style.insetInlineEnd).toBe('');
    });

    it.each([
        ['Amelia Blue', 'Excused', 'excused', 'Excused Amelia Blue', 'Garfield 2:10 PM still needs a lead.'],
        ['Amelia Blue', 'Unexcused', 'unexcused', 'Unexcused Amelia Blue', 'Garfield 2:10 PM still needs a lead.'],
        ['Nina Becker', 'Unexcused', 'unexcused', 'Unexcused Nina Becker', 'Makes 2 this term.'],
        ['Diego Alvarez', 'Approve', 'approved', 'Approved Diego Alvarez', 'Diego leaves Carver Fridays from Nov 27.'],
        ['Diego Alvarez', 'Decline', 'declined', 'Declined Diego Alvarez', 'Diego stays on Carver Fridays.'],
    ])('%s, %s: says so with Undo, and reports %s once', async (name, press, outcome, title, body) => {
        const user = userEvent.setup();
        const onDecide = vi.fn();
        const onUndo = vi.fn();
        render(<SessionsPage onDecide={onDecide} onUndo={onUndo} />);
        const decide = async () => {
            const p = await openRequest(user, name);
            await answer(user, p, press);
            return within((await screen.findByText(title)).closest('.plus-flag'));
        };
        const first = await decide();
        expect(first.getByText(body)).toBeInTheDocument();
        expect(tutorNames()).not.toContain(name);
        await user.click(first.getByRole('button', { name: 'Undo' }));
        await waitFor(() => expect(tutorNames()).toContain(name));
        expect(onUndo).toHaveBeenCalledTimes(1);
        expect(onDecide).not.toHaveBeenCalled();

        await waitFor(() => expect(screen.queryByText(title)).toBeNull());
        const second = await decide();
        await user.click(second.getByRole('button', { name: 'Dismiss flag' }));
        expect(onDecide.mock.calls.map(([request, as]) => [request.name, as])).toEqual([[name, outcome]]);
    });

    describe('leaving before a Flag’s time ends', () => {
        const reported = (onDecide) => onDecide.mock.calls.map(([request, outcome]) => `${request.id} ${outcome}`);
        const press = async (user, name, action) => {
            const p = await openRequest(user, name);
            await answer(user, p, action);
        };
        /** Excuses Amelia, marks Nina Unexcused and declines Diego, all inside one Flag's time. */
        const decideThree = async (user) => {
            await press(user, 'Amelia Blue', 'Excused');
            await answer(user, within(panel()), 'Unexcused');
            await press(user, 'Diego Alvarez', 'Decline');
        };
        const ALL_THREE = ['amelia-blue excused', 'nina-becker unexcused', 'diego-alvarez declined'];

        it('reports each decision once, in the order they were made, when the page goes away', async () => {
            const user = userEvent.setup();
            const onDecide = vi.fn();
            const { unmount } = render(<SessionsPage onDecide={onDecide} />);
            await decideThree(user);
            expect(onDecide).not.toHaveBeenCalled();
            unmount();
            expect(reported(onDecide)).toEqual(ALL_THREE);
        });

        it('reports them when the app moves to another area', async () => {
            const user = userEvent.setup();
            const onDecide = vi.fn();
            const app = (area) => (
                <AreaStage areaKey={area}>{area === 'sessions' ? <SessionsPage onDecide={onDecide} /> : <h1>Elsewhere</h1>}</AreaStage>
            );
            const { rerender } = render(app('sessions'));
            await decideThree(user);
            rerender(app('home'));
            await screen.findByRole('heading', { name: 'Elsewhere' });
            expect(reported(onDecide)).toEqual(ALL_THREE);
        });

        it('reports them when the browser tab closes or reloads, and not again after', async () => {
            const user = userEvent.setup();
            const onDecide = vi.fn();
            const { unmount } = render(<SessionsPage onDecide={onDecide} />);
            await decideThree(user);
            act(() => { window.dispatchEvent(new Event('pagehide')); });
            expect(reported(onDecide)).toEqual(ALL_THREE);
            unmount();
            expect(onDecide).toHaveBeenCalledTimes(3);
        });

        it('leaves out what Undo took back, and only that', async () => {
            const user = userEvent.setup();
            const onDecide = vi.fn();
            const { unmount } = render(<SessionsPage onDecide={onDecide} />);
            await decideThree(user);
            const nina = within(screen.getByText('Unexcused Nina Becker').closest('.plus-flag'));
            await user.click(nina.getByRole('button', { name: 'Undo' }));
            await waitFor(() => expect(tutorNames()).toEqual(['Nina Becker']));
            unmount();
            expect(reported(onDecide)).toEqual(['amelia-blue excused', 'diego-alvarez declined']);
        });

        it('reports a decision whose Flag still waits its turn', async () => {
            const user = userEvent.setup();
            const onDecide = vi.fn();
            const { unmount } = render(<SessionsPage callOffs={FIVE_CALL_OFFS} onDecide={onDecide} />);
            await user.click(within(queueTable()).getByRole('checkbox', { name: 'Select all rows' }));
            await user.click(within(queueTable()).getByRole('button', { name: 'Excused, 5' }));
            unmount();
            expect(reported(onDecide).sort()).toEqual(FIVE_IDS.map((id) => `${id} excused`).sort());
        });
    });

    describe('a request that leaves the queue while its decision still waits', () => {
        const without = (list, ...ids) => list.filter((c) => !ids.includes(c.id));
        const NEWS = /no longer needs? a decision$/;
        const news = () => within(flags()).queryAllByText(NEWS).map((title) => title.textContent);
        const excuseNina = async (user) => {
            const p = await openRequest(user, 'Nina Becker');
            await answer(user, p, 'Excused');
        };

        it('is not sent when its Flag’s time ends: the Flag and its actions go, and one Flag says why', async () => {
            vi.useFakeTimers({ shouldAdvanceTime: true });
            try {
                const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
                const onDecide = vi.fn();
                const onUndo = vi.fn();
                const page = (callOffs) => <SessionsPage callOffs={callOffs} onDecide={onDecide} onUndo={onUndo} />;
                const { rerender } = render(page(CALL_OFFS));
                const p = await openRequest(user, 'Amelia Blue');
                await answer(user, p, 'Excused');
                await user.unhover(flags());
                screen.getByRole('heading', { level: 1 }).focus();
                rerender(page(without(CALL_OFFS, 'amelia-blue')));
                await waitFor(() => expect(within(flags()).queryByText('Excused Amelia Blue')).toBeNull());
                expect(within(flags()).queryByRole('button', { name: /Undo|Make .* lead/ })).toBeNull();
                expect(news()).toEqual(['Amelia Blue’s call-off no longer needs a decision']);
                expect(within(flags()).getByText('Another supervisor decided it, or the tutor withdrew it.')).toBeInTheDocument();
                rerender(page(without(CALL_OFFS, 'amelia-blue')));
                expect(news()).toHaveLength(1);
                await act(async () => { vi.advanceTimersByTime(FLAG_AUTO_CLOSE_MS + 100); });
                expect(onDecide).not.toHaveBeenCalled();
                expect(onUndo).not.toHaveBeenCalled();
            } finally {
                vi.useRealTimers();
            }
        });

        it.each([
            ['the page goes away', (unmount) => unmount()],
            ['the tab closes or reloads', () => act(() => { window.dispatchEvent(new Event('pagehide')); })],
        ])('is not sent when %s, a weekly change included', async (_, leave) => {
            const user = userEvent.setup();
            const onDecide = vi.fn();
            const { rerender, unmount } = render(<SessionsPage onDecide={onDecide} />);
            await excuseNina(user);
            const p = await openRequest(user, 'Diego Alvarez');
            await answer(user, p, 'Approve');
            rerender(<SessionsPage onDecide={onDecide} callOffs={without(CALL_OFFS, 'nina-becker', 'diego-alvarez')} />);
            await waitFor(() => expect(news().sort()).toEqual([
                'Diego Alvarez’s weekly change no longer needs a decision',
                'Nina Becker’s call-off no longer needs a decision',
            ]));
            leave(unmount);
            expect(onDecide).not.toHaveBeenCalled();
        });

        it('leaves the rest of a bulk Excused to be sent when one of them goes', async () => {
            const user = userEvent.setup();
            const onDecide = vi.fn();
            const { rerender, unmount } = render(<SessionsPage callOffs={FIVE_CALL_OFFS} onDecide={onDecide} />);
            await user.click(within(queueTable()).getByRole('checkbox', { name: 'Select all rows' }));
            await user.click(within(queueTable()).getByRole('button', { name: 'Excused, 5' }));
            rerender(<SessionsPage callOffs={without(FIVE_CALL_OFFS, FIVE_IDS[0])} onDecide={onDecide} />);
            await waitFor(() => expect(news()).toHaveLength(1));
            unmount();
            expect(onDecide.mock.calls.map(([r]) => r.id).sort()).toEqual(FIVE_IDS.slice(1).sort());
        });
    });

    describe('a bulk decision while the Panel says its request is gone', () => {
        const goneHeading = () => within(panel()).queryByRole('heading', { name: 'This call-off no longer needs a decision' });

        // By keyboard: a pointer press outside the Panel closes it before the bulk button acts.
        const press = async (user, name) => {
            within(queueTable()).getByRole('button', { name }).focus();
            await user.keyboard('{Enter}');
        };

        it.each([
            ['Excused', async (user) => press(user, 'Excused, 1')],
            ['Unexcused', async (user) => {
                await press(user, 'Unexcused, 1');
                const modal = await screen.findByRole('alertdialog');
                await user.click(within(modal).getByRole('button', { name: 'Unexcused, 1' }));
                await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
            }],
        ])('leaves the Panel open: %s', async (_, decideOthers) => {
            const user = userEvent.setup();
            const { rerender } = render(<SessionsPage defaultSelectedIds={['nina-becker']} />);
            await openRequest(user, 'Amelia Blue');
            rerender(<SessionsPage defaultSelectedIds={['nina-becker']} callOffs={CALL_OFFS.filter((c) => c.id !== 'amelia-blue')} />);
            expect(goneHeading()).toBeInTheDocument();
            await decideOthers(user);
            await act(() => new Promise((resolve) => { setTimeout(resolve, 300); }));
            expect(goneHeading()).toBeInTheDocument();
        });
    });

    it('counts a tutor’s unexcused call-offs as Tutors does', () => {
        const shared = CALL_OFFS.map((c) => [c.name, c.unexcused, ALL_TUTORS.find((t) => t.name === c.name)?.unexcused]).filter(([, , listed]) => listed !== undefined);
        expect(shared.find(([name]) => name === 'Diego Alvarez')).toEqual(['Diego Alvarez', 0, 0]);
        for (const [name, asked, listed] of shared) expect(asked, name).toBe(listed);
    });

    it('asks to approve a weekly change the same way', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        const p = await openRequest(user, 'Diego Alvarez');
        expect(p.getByRole('heading', { name: 'Diego Alvarez · weekly change' })).toBeInTheDocument();
        expect(p.getByText('Asked Nov 17 · leaves from Nov 27')).toBeInTheDocument();
        expect(p.getByText('6 of 6 tutors now · 5 of 6 from Nov 27')).toBeInTheDocument();
        expect(p.getByText('0 unexcused')).toBeInTheDocument();
        expect(p.getByRole('radio', { name: 'Decline' })).toHaveAccessibleDescription('Diego stays on Carver Fridays');
        expect(p.getByRole('radio', { name: 'Approve' })).toHaveAccessibleDescription('Diego leaves Carver Fridays from Nov 27');
    });

    it('records nothing until an answer is picked and saved', async () => {
        const user = userEvent.setup();
        const onDecide = vi.fn();
        render(<SessionsPage onDecide={onDecide} />);
        const p = await openRequest(user, 'Amelia Blue');
        // Quiet while the session has no lead, so Make Kofi lead is the main button.
        expect(saveButton(p)).toHaveClass('plus-btn--default');
        await user.click(saveButton(p));
        expect(p.getByText('Choose Excused or Unexcused.')).toBeInTheDocument();
        expect(tutorNames()).toContain('Amelia Blue');
        expect(screen.queryByTestId(DECISION_FLAGS)).toBeNull();

        await user.click(p.getByRole('radio', { name: 'Unexcused' }));
        expect(p.queryByText('Choose Excused or Unexcused.')).toBeNull();
        expect(saveButton(p)).toHaveClass('plus-btn--primary');
        // Another request starts with no answer.
        await user.click(p.getByRole('button', { name: 'Next request' }));
        expect(within(panel()).queryByRole('radio', { checked: true })).toBeNull();
        expect(onDecide).not.toHaveBeenCalled();
    });

    it('keeps what does not change the answer under More details', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        const p = await openRequest(user, 'Amelia Blue');
        expect(p.queryByText('One-time call-off')).toBeNull();
        await user.click(p.getByRole('button', { name: 'More details' }));
        expect(p.getByText('One-time call-off')).toBeInTheDocument();
        expect(p.getByText('If undecided, it stays open, with reminders')).toBeInTheDocument();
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

    it('keeps the decision Panel header to its title and a plain Close, with plain Previous and Next at the start of the footer button row', async () => {
        const user = userEvent.setup();
        render(<SessionsPage />);
        await openRequest(user, 'Amelia Blue');
        const header = panel().querySelector('.plus-panel-header');
        const footer = panel().querySelector('.plus-panel-footer');

        expect(within(header).getByRole('heading', { name: 'Amelia Blue · call-off' })).toBeInTheDocument();
        expect(within(header).getAllByRole('button')).toHaveLength(1);
        expect(within(header).getByRole('button', { name: 'Close' })).toHaveClass('plus-btn--subtle');
        expect(within(header).queryByRole('button', { name: 'Previous request' })).toBeNull();
        expect(within(header).queryByRole('button', { name: 'Next request' })).toBeNull();

        const buttons = within(footer).getAllByRole('button');
        expect(buttons.map((b) => b.getAttribute('aria-label') || b.textContent)).toEqual(['Previous request', 'Next request', 'Save and next']);
        expect(buttons[0]).toHaveClass('plus-btn--subtle');
        expect(buttons[1]).toHaveClass('plus-btn--subtle');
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

    describe('selecting several requests', () => {
        const selectRow = (user, name) => user.click(within(rowOf(name)).getByRole('checkbox'));
        const rowOf = (name) => rowLink(name).closest('tr');
        const confirmModal = () => screen.getByRole('alertdialog', { name: /^Mark \d call-offs? Unexcused\?$/ });

        it('swaps the head row for the bulk bar with the count and both decisions', async () => {
            const user = userEvent.setup();
            render(<SessionsPage />);
            await selectRow(user, 'Amelia Blue');
            await selectRow(user, 'Nina Becker');
            expect(within(queueTable()).getByText('2 selected')).toBeInTheDocument();
            expect(within(queueTable()).getByRole('checkbox', { name: 'Select all rows' })).toBePartiallyChecked();
            expect(within(queueTable()).getByRole('button', { name: 'Excused, 2' })).toBeInTheDocument();
            expect(within(queueTable()).getByRole('button', { name: 'Unexcused, 2' })).toBeInTheDocument();
            expect(within(queueTable()).queryByRole('columnheader', { name: /^Tutor/ })).toBeNull();
        });

        it('excuses every selected call-off at once, each with its own Flag and Undo', async () => {
            const user = userEvent.setup();
            const onDecide = vi.fn();
            const onUndo = vi.fn();
            render(<SessionsPage onDecide={onDecide} onUndo={onUndo} />);
            await selectRow(user, 'Amelia Blue');
            await selectRow(user, 'Nina Becker');
            await user.click(within(queueTable()).getByRole('button', { name: 'Excused, 2' }));

            expect(screen.queryByRole('alertdialog')).toBeNull();
            await waitFor(() => expect(tutorNames()).toEqual(['Diego Alvarez']));
            const statuses = within(flags()).getAllByRole('listitem');
            expect(statuses).toHaveLength(2);
            expect(within(flags()).getByText('Excused Amelia Blue')).toBeInTheDocument();
            expect(within(flags()).getByText('Excused Nina Becker')).toBeInTheDocument();
            expect(onDecide).not.toHaveBeenCalled();
            await waitFor(() => expect(rowLink('Diego Alvarez')).toHaveFocus());

            const amelia = statuses.find((s) => s.textContent.includes('Excused Amelia Blue'));
            await user.click(within(amelia).getByRole('button', { name: 'Undo' }));
            expect(onUndo).toHaveBeenCalledWith(expect.objectContaining({ id: 'amelia-blue' }));
            await waitFor(() => expect(tutorNames()).toEqual(['Amelia Blue', 'Diego Alvarez']));
        });

        it('asks once before marking every selected call-off Unexcused', async () => {
            const user = userEvent.setup();
            const onDecide = vi.fn();
            render(<SessionsPage onDecide={onDecide} />);
            await selectRow(user, 'Amelia Blue');
            await selectRow(user, 'Nina Becker');
            await user.click(within(queueTable()).getByRole('button', { name: 'Unexcused, 2' }));

            const modal = within(confirmModal());
            expect(modal.getByRole('heading', { name: 'Mark 2 call-offs Unexcused?' })).toBeInTheDocument();
            expect(modal.getByText('Each tutor gets your decision in their Inbox.')).toBeInTheDocument();
            expect(modal.getByText('Thu 2:10 PM · Garfield')).toBeInTheDocument();
            expect(modal.getByText('Makes 1 this term')).toBeInTheDocument();
            expect(modal.getByText('Thu 3:30 PM · Lincoln')).toBeInTheDocument();
            expect(modal.getByText('Makes 2 this term')).toBeInTheDocument();
            expect(modal.getByRole('button', { name: 'Not now' })).toBeInTheDocument();
            await waitFor(() => expect(modal.getByRole('button', { name: 'Not now' })).toHaveFocus());
            // The page behind the Modal is out of reach while it is open.
            expect(screen.getByRole('navigation', { name: 'Main', hidden: true }).closest('[inert]')).not.toBeNull();

            await user.click(modal.getByRole('button', { name: 'Unexcused, 2' }));
            expect(onDecide).toHaveBeenCalledTimes(2);
            expect(onDecide).toHaveBeenCalledWith(expect.objectContaining({ id: 'amelia-blue' }), 'unexcused');
            expect(onDecide).toHaveBeenCalledWith(expect.objectContaining({ id: 'nina-becker' }), 'unexcused');
            await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
            expect(tutorNames()).toEqual(['Diego Alvarez']);
            expect(screen.getByRole('navigation', { name: 'Main' }).closest('[inert]')).toBeNull();
            // Each says what one person's does, with no Undo: the Modal asked first.
            const told = within(flags()).getAllByRole('listitem').map((flag) => within(flag));
            expect(told).toHaveLength(2);
            expect(told[0].getByText('Unexcused Nina Becker')).toBeInTheDocument();
            expect(told[0].getByText('Makes 2 this term.')).toBeInTheDocument();
            expect(told[1].getByText('Unexcused Amelia Blue')).toBeInTheDocument();
            expect(told[1].getByText('Garfield 2:10 PM still needs a lead.')).toBeInTheDocument();
            expect(told[1].getByRole('button', { name: 'Make Kofi lead' })).toBeInTheDocument();
            expect(within(flags()).queryByRole('button', { name: 'Undo' })).toBeNull();
            expect(flags().querySelector('.plus-flag-timer')).toBeNull();
            await waitFor(() => expect(rowLink('Diego Alvarez')).toHaveFocus());
        });

        it('sends each Unexcused once: closing its Flag or leaving sends nothing more', async () => {
            const user = userEvent.setup();
            const onDecide = vi.fn();
            const { unmount } = render(<SessionsPage onDecide={onDecide} defaultSelectedIds={['amelia-blue', 'nina-becker']} />);
            await user.click(within(queueTable()).getByRole('button', { name: 'Unexcused, 2' }));
            await user.click(within(confirmModal()).getByRole('button', { name: 'Unexcused, 2' }));
            const nina = within((await screen.findByText('Unexcused Nina Becker')).closest('.plus-flag'));
            await user.click(nina.getByRole('button', { name: 'Dismiss flag' }));
            await waitFor(() => expect(screen.queryByText('Unexcused Nina Becker')).toBeNull());
            unmount();
            expect(onDecide.mock.calls.map(([request, outcome]) => `${request.id} ${outcome}`)).toEqual(['amelia-blue unexcused', 'nina-becker unexcused']);
        });

        it('changes nothing on Not now, and puts focus back on the bulk button', async () => {
            const user = userEvent.setup();
            const onDecide = vi.fn();
            render(<SessionsPage onDecide={onDecide} />);
            await selectRow(user, 'Amelia Blue');
            await user.click(within(queueTable()).getByRole('button', { name: 'Unexcused, 1' }));
            const modal = within(confirmModal());
            expect(modal.getByRole('heading', { name: 'Mark 1 call-off Unexcused?' })).toBeInTheDocument();
            await user.click(modal.getByRole('button', { name: 'Not now' }));
            await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
            expect(onDecide).not.toHaveBeenCalled();
            expect(tutorNames()).toEqual(['Amelia Blue', 'Nina Becker', 'Diego Alvarez']);
            await waitFor(() => expect(within(queueTable()).getByRole('button', { name: 'Unexcused, 1' })).toHaveFocus());
        });

        it('leaves a weekly change out of Excused and Unexcused, and clears the whole selection after', async () => {
            const user = userEvent.setup();
            render(<SessionsPage />);
            await selectRow(user, 'Diego Alvarez');
            // A weekly change alone: the count, and no decision to take.
            expect(within(queueTable()).getByText('1 selected')).toBeInTheDocument();
            expect(within(queueTable()).queryByRole('button', { name: /^Excused|^Unexcused/ })).toBeNull();
            await selectRow(user, 'Nina Becker');
            // Both decisions count the call-offs they act on, not the weekly change.
            expect(within(queueTable()).getByRole('button', { name: 'Excused, 1' })).toBeInTheDocument();
            expect(within(queueTable()).getByRole('button', { name: 'Unexcused, 1' })).toBeInTheDocument();
            await user.click(within(queueTable()).getByRole('button', { name: 'Excused, 1' }));
            await waitFor(() => expect(tutorNames()).toEqual(['Amelia Blue', 'Diego Alvarez']));
            // The bar does not stay behind on the weekly change: the head row is back, nothing selected.
            expect(within(queueTable()).queryByText(/selected$/)).toBeNull();
            expect(within(queueTable()).getByRole('columnheader', { name: /^Tutor/ })).toBeInTheDocument();
            expect(within(rowOf('Diego Alvarez')).getByRole('checkbox')).not.toBeChecked();
        });

        it('lists only the selected call-offs in the Modal, and clears the selection after Unexcused', async () => {
            const user = userEvent.setup();
            render(<SessionsPage />);
            await selectRow(user, 'Diego Alvarez');
            await selectRow(user, 'Amelia Blue');
            await user.click(within(queueTable()).getByRole('button', { name: 'Unexcused, 1' }));
            const modal = within(confirmModal());
            expect(modal.getByRole('heading', { name: 'Mark 1 call-off Unexcused?' })).toBeInTheDocument();
            expect(modal.getAllByRole('listitem')).toHaveLength(1);
            expect(modal.getByText('Amelia Blue')).toBeInTheDocument();
            expect(modal.queryByText('Diego Alvarez')).toBeNull();
            await user.click(modal.getByRole('button', { name: 'Unexcused, 1' }));
            await waitFor(() => expect(tutorNames()).toEqual(['Nina Becker', 'Diego Alvarez']));
            expect(within(queueTable()).queryByText(/selected$/)).toBeNull();
            expect(within(rowOf('Diego Alvarez')).getByRole('checkbox')).not.toBeChecked();
        });

        it('draws the Modal’s confirm in Warning, and its Inbox line in subtle text', async () => {
            const user = userEvent.setup();
            render(<SessionsPage />);
            await selectRow(user, 'Amelia Blue');
            await user.click(within(queueTable()).getByRole('button', { name: 'Unexcused, 1' }));
            const modal = within(confirmModal());
            expect(modal.getByRole('button', { name: 'Unexcused, 1' })).toHaveClass('plus-btn--warning');
            expect(modal.getByText('Each tutor gets your decision in their Inbox.').style.color).toBe('var(--ds-text-subtle)');
        });

        it('puts the Flags and the Panel out of reach under the Modal, and closes it on Escape', async () => {
            const user = userEvent.setup();
            render(<SessionsPage defaultSelectedIds={['nina-becker']} />);
            const p = await openRequest(user, 'Amelia Blue');
            await user.click(p.getByRole('radio', { name: 'Excused' }));
            saveButton(p).focus();
            await user.keyboard('{Enter}');
            await waitFor(() => expect(within(panel()).getByRole('heading', { name: 'Nina Becker · call-off' })).toBeInTheDocument());
            // A press on a bulk button closes the Panel as an outside press. One it does not hear as outside
            // keeps it open, to show it would be out of reach under the Modal too.
            fireEvent.click(within(queueTable()).getByRole('button', { name: 'Unexcused, 1' }), { detail: 1 });
            const modal = await screen.findByRole('alertdialog', { name: 'Mark 1 call-off Unexcused?' });
            expect(modal.closest('[inert]')).toBeNull();

            const hidden = (name) => within(flags()).getByRole('button', { name, hidden: true });
            expect(hidden('Undo').closest('[inert]')).not.toBeNull();
            expect(hidden('Make Kofi lead').closest('[inert]')).not.toBeNull();
            expect(screen.getByRole('complementary', { name: 'Decide a call-off', hidden: true }).closest('[inert]')).not.toBeNull();

            await user.keyboard('{Escape}');
            await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
            expect(within(flags()).getByRole('button', { name: 'Undo' }).closest('[inert]')).toBeNull();
            expect(panel().closest('[inert]')).toBeNull();
        });

        it('leaves the news to the question’s alert when the Panel under it shows the same call-off', async () => {
            const user = userEvent.setup();
            const { rerender } = render(<SessionsPage defaultSelectedIds={['nina-becker']} />);
            await openRequest(user, 'Nina Becker');
            fireEvent.click(within(queueTable()).getByRole('button', { name: 'Unexcused, 1' }), { detail: 1 });
            const modal = await screen.findByRole('alertdialog', { name: 'Mark 1 call-off Unexcused?' });
            const heard = listen();
            rerender(<SessionsPage defaultSelectedIds={['nina-becker']} callOffs={CALL_OFFS.filter((c) => c.id !== 'nina-becker')} />);
            expect(within(modal).getByRole('alert')).toHaveTextContent('Nina Becker’s call-off no longer needs a decision');
            await act(() => new Promise((resolve) => { setTimeout(resolve, 300); }));
            await user.click(within(modal).getByRole('button', { name: 'Back to call-offs' }));
            await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
            expect(within(panel()).getByRole('heading', { name: 'This call-off no longer needs a decision' })).toBeInTheDocument();
            await act(() => new Promise((resolve) => { setTimeout(resolve, 300); }));
            heard.stop();
            expect(heard.said.filter((text) => text.includes('no longer needs a decision')), 'the Panel adds nothing to the alert').toEqual([]);
        });

        it.each([
            ['the Blanket', (modal) => modal.closest('.plus-modal-blanket')],
            ['plain text in the Modal', (modal) => within(modal).getByText('Each tutor gets your decision in their Inbox.')],
        ])('a press on %s leaves the Modal open, and Escape still closes it', async (_, pressed) => {
            const user = userEvent.setup();
            render(<SessionsPage defaultSelectedIds={['nina-becker']} />);
            await user.click(within(queueTable()).getByRole('button', { name: 'Unexcused, 1' }));
            await user.click(pressed(confirmModal()));
            expect(confirmModal()).toBeInTheDocument();
            await user.keyboard('{Escape}');
            await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
        });

        it('excuses five at once: each Flag shows in turn, and each is reported once', async () => {
            const user = userEvent.setup();
            const onDecide = vi.fn();
            render(<SessionsPage callOffs={FIVE_CALL_OFFS} onDecide={onDecide} />);
            await user.click(within(queueTable()).getByRole('checkbox', { name: 'Select all rows' }));
            await user.click(within(queueTable()).getByRole('button', { name: 'Excused, 5' }));
            await waitFor(() => expect(tutorNames()).toEqual(['Diego Alvarez']));

            // Dismiss whichever Flag shows until none is left: the queued ones come up as others leave.
            for (let i = 0; i < 5; i += 1) {
                const [first] = await within(flags()).findAllByRole('listitem');
                await user.click(within(first).getByRole('button', { name: /dismiss|close/i }));
            }
            await waitFor(() => expect(onDecide).toHaveBeenCalledTimes(5));
            const reported = onDecide.mock.calls.map(([r, outcome]) => `${r.id} ${outcome}`).sort();
            expect(reported).toEqual(FIVE_IDS.map((id) => `${id} excused`).sort());
        });

        it('excuses five at once, and each can be undone once its Flag shows', async () => {
            const user = userEvent.setup();
            const onDecide = vi.fn();
            const onUndo = vi.fn();
            render(<SessionsPage callOffs={FIVE_CALL_OFFS} onDecide={onDecide} onUndo={onUndo} />);
            await user.click(within(queueTable()).getByRole('checkbox', { name: 'Select all rows' }));
            await user.click(within(queueTable()).getByRole('button', { name: 'Excused, 5' }));
            await waitFor(() => expect(tutorNames()).toEqual(['Diego Alvarez']));

            for (let i = 0; i < 5; i += 1) {
                const [first] = await within(flags()).findAllByRole('listitem');
                await user.click(within(first).getByRole('button', { name: 'Undo' }));
            }
            await waitFor(() => expect(onUndo).toHaveBeenCalledTimes(5));
            expect(onUndo.mock.calls.map(([r]) => r.id).sort()).toEqual([...FIVE_IDS].sort());
            expect(onDecide).not.toHaveBeenCalled();
            await waitFor(() => expect(tutorNames()).toHaveLength(6));
        });

        it('never counts a selected row a filter hides, and brings it back with the row', async () => {
            const user = userEvent.setup();
            render(<SessionsPage defaultScope="all" defaultSelectedIds={['amelia-blue', 'sara-novak']} />);
            expect(within(queueTable()).getByRole('button', { name: 'Excused, 2' })).toBeInTheDocument();
            await user.click(screen.getByRole('button', { name: 'School: All schools' }));
            await user.click(await screen.findByRole('option', { name: 'Garfield Middle' }));
            expect(within(queueTable()).getByRole('button', { name: 'Excused, 1' })).toBeInTheDocument();
            await user.click(screen.getByRole('button', { name: 'Reset filters' }));
            expect(within(rowOf('Sara Novak')).getByRole('checkbox')).toBeChecked();
            expect(within(queueTable()).getByRole('button', { name: 'Excused, 2' })).toBeInTheDocument();
        });

        it('never counts a selected row on another page', async () => {
            const user = userEvent.setup();
            render(<SessionsPage callOffs={TEN_CALL_OFFS} />);
            expect(screen.getByText('1–8 of 10')).toBeInTheDocument();
            await selectRow(user, 'Amelia Blue');
            expect(within(queueTable()).getByText('1 selected')).toBeInTheDocument();
            await user.click(screen.getByRole('button', { name: 'Page 2' }));
            expect(screen.getByText('9–10 of 10')).toBeInTheDocument();
            expect(within(queueTable()).queryByText(/selected$/)).toBeNull();
            await user.click(screen.getByRole('button', { name: 'Page 1' }));
            expect(within(rowOf('Amelia Blue')).getByRole('checkbox')).toBeChecked();
        });

        it('goes back to page 1 when the search, a filter or the Scope changes', async () => {
            const user = userEvent.setup();
            render(<SessionsPage callOffs={TEN_CALL_OFFS} />);
            const toPage2 = async () => {
                await user.click(screen.getByRole('button', { name: 'Page 2' }));
                expect(screen.getByText('9–10 of 10')).toBeInTheDocument();
            };
            await toPage2();
            await user.type(screen.getByRole('searchbox', { name: 'Search requests' }), 'a');
            expect(screen.getByText(/^1–\d+ of \d+$/)).toBeInTheDocument();
            await user.clear(screen.getByRole('searchbox', { name: 'Search requests' }));

            await toPage2();
            await user.click(screen.getByRole('button', { name: /^Type: All types/ }));
            await user.click(await screen.findByRole('option', { name: 'One-time' }));
            expect(screen.getByText('1–8 of 9')).toBeInTheDocument();
            await user.click(screen.getByRole('button', { name: 'Reset filters' }));

            await toPage2();
            await user.click(screen.getByRole('button', { name: 'Scope: My tutors' }));
            await user.click(await screen.findByRole('option', { name: /All tutors/ }));
            expect(screen.getByText('1–8 of 13')).toBeInTheDocument();
        });
    });

    describe('status views', () => {
        const pickView = async (user, from, to) => {
            await user.click(screen.getByRole('button', { name: `View: ${from}` }));
            await user.click(await screen.findByRole('option', { name: to }));
        };

        it('offers To decide, Decided and Automated in the View select', async () => {
            const user = userEvent.setup();
            render(<SessionsPage />);
            await user.click(screen.getByRole('button', { name: 'View: To decide' }));
            const options = await screen.findAllByRole('option');
            expect(options.map((o) => o.textContent)).toEqual(['To decide', 'Decided', 'Automated']);
        });

        it('lists this week’s decisions under Decided, with the outcome and who decided', async () => {
            const user = userEvent.setup();
            const onViewChange = vi.fn();
            render(<SessionsPage onViewChange={onViewChange} />);
            await pickView(user, 'To decide', 'Decided');
            expect(onViewChange).toHaveBeenCalledWith('decided');
            const table = screen.getByRole('table', { name: 'Decided call-offs' });
            for (const name of ['Tutor', 'Session', 'Outcome', 'Decided by', 'Note']) {
                expect(within(table).getByRole('columnheader', { name: new RegExp(`^${name}`) })).toBeInTheDocument();
            }
            const grace = within(table).getByText('Grace Kim').closest('tr');
            expect(within(grace).getByText('Thu 9:10 AM · Roosevelt')).toBeInTheDocument();
            expect(within(grace).getByText('Excused')).toBeInTheDocument();
            expect(within(grace).getByText('You · Thu 8:02 AM')).toBeInTheDocument();
            expect(within(grace).getByText('Doctor appointment')).toBeInTheDocument();
            const evan = within(table).getByText('Evan Brooks').closest('tr');
            expect(within(evan).getByText('Auto')).toBeInTheDocument();
            expect(within(evan).getByText('Rule · Thu 1:10 PM')).toBeInTheDocument();
            expect(within(table).getByText('Unexcused')).toBeInTheDocument();
            // Sam's own: Dana Morris's decision shows under All tutors only.
            expect(within(table).queryByText('Theo Lang')).toBeNull();
            expect(within(table).queryByRole('button', { name: /^Decide/ })).toBeNull();
            expect(within(table).queryByRole('checkbox')).toBeNull();
            expect(screen.queryByText('Under 12 h and recurring call-offs you decide. One-time 12 h or more is approved automatically.')).toBeNull();
            expect(screen.queryByRole('button', { name: /^School:/ })).toBeNull();
            expect(screen.queryByRole('button', { name: /^Type:/ })).toBeNull();
            expect(screen.getByRole('button', { name: 'Scope: My tutors' })).toBeInTheDocument();
        });

        it('lists the rule’s approvals under Automated, read only', async () => {
            const user = userEvent.setup();
            render(<SessionsPage />);
            await pickView(user, 'To decide', 'Automated');
            const table = screen.getByRole('table', { name: 'Automated call-offs' });
            for (const name of ['Tutor', 'Session', 'Notice', 'Unexcused this term', 'Rule', 'Decided']) {
                expect(within(table).getByRole('columnheader', { name: new RegExp(`^${name}`) })).toBeInTheDocument();
            }
            const ben = within(table).getByText('Ben Carter').closest('tr');
            expect(within(ben).getByText('Fri 9:10 AM · Roosevelt')).toBeInTheDocument();
            expect(within(ben).getByText('20 h')).toBeInTheDocument();
            expect(within(ben).getByText('One-time, 12 h or more')).toBeInTheDocument();
            expect(within(ben).getByText('Auto')).toBeInTheDocument();
            expect(within(ben).getByText('Thu 1:02 PM')).toBeInTheDocument();
            expect(screen.getByText('1–8 of 14')).toBeInTheDocument();
            // Newest decision first.
            const [, firstRow] = within(table).getAllByRole('row');
            expect(within(firstRow).getByText('Evan Brooks')).toBeInTheDocument();
            const firstPage = ['Evan Brooks', 'Ben Carter', 'Omar Hassan', 'Tessa Ito', 'Hugo Baker', 'Mia Castro', 'Daniel Ahn', 'Jamal Evans'];
            expect(within(table).getAllByRole('row').slice(1).map((tr) => firstPage.find((n) => tr.textContent.includes(n))))
                .toEqual(firstPage);
            expect(within(table).queryByRole('button', { name: /^Decide/ })).toBeNull();
            expect(within(table).queryByRole('checkbox')).toBeNull();

            // From page 2, the Scope and the search each start the table on page 1 again.
            await user.click(screen.getByRole('button', { name: 'Page 2' }));
            expect(screen.getByText('9–14 of 14')).toBeInTheDocument();
            await user.click(screen.getByRole('button', { name: 'Scope: My tutors' }));
            await user.click(await screen.findByRole('option', { name: /All tutors/ }));
            expect(screen.getByText('1–8 of 18')).toBeInTheDocument();
            await user.click(screen.getByRole('button', { name: 'Page 2' }));
            await user.type(screen.getByRole('searchbox', { name: 'Search requests' }), 'a');
            expect(screen.getByText(/^1–\d+ of \d+$/)).toBeInTheDocument();
        });

        it('searches within the view it is in and counts what it keeps', async () => {
            const user = userEvent.setup();
            render(<SessionsPage />);
            await pickView(user, 'To decide', 'Decided');
            await user.type(screen.getByRole('searchbox', { name: 'Search requests' }), 'roosevelt');
            const table = screen.getByRole('table', { name: 'Decided call-offs' });
            expect(within(table).getByText('Grace Kim')).toBeInTheDocument();
            expect(within(table).getByText('Nia Gordon')).toBeInTheDocument();
            expect(within(table).queryByText('Farah Haddad')).toBeNull();
            expect(screen.getByText('2 of 8 call-offs')).toBeInTheDocument();
        });

        it('switches to Automated from See automated on Nothing to decide', async () => {
            const user = userEvent.setup();
            const onSeeAutomated = vi.fn();
            render(<SessionsPage callOffs={CALL_OFFS.filter((c) => !c.isMine)} onSeeAutomated={onSeeAutomated} />);
            await user.click(screen.getByRole('button', { name: 'See automated' }));
            expect(onSeeAutomated).toHaveBeenCalled();
            expect(screen.getByRole('button', { name: 'View: Automated' })).toBeInTheDocument();
            expect(screen.getByRole('table', { name: 'Automated call-offs' })).toBeInTheDocument();
        });

        it('comes back to the queue, its decisions kept, from View: To decide', async () => {
            const user = userEvent.setup();
            render(<SessionsPage />);
            const p = await openRequest(user, 'Nina Becker');
            await answer(user, p, 'Unexcused');
            await waitFor(() => expect(tutorNames()).toEqual(['Amelia Blue', 'Diego Alvarez']));
            await pickView(user, 'To decide', 'Automated');
            await pickView(user, 'Automated', 'To decide');
            expect(tutorNames()).toEqual(['Amelia Blue', 'Diego Alvarez']);
        });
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
            await answer(user, p, 'Excused');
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

    it('reports a decision held under the Modal once when the page is left', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        try {
            const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
            const onDecide = vi.fn();
            const { unmount } = render(<SessionsPage onDecide={onDecide} defaultSelectedIds={['nina-becker']} />);
            const p = await openRequest(user, 'Amelia Blue');
            await answer(user, p, 'Excused');
            await user.click(within(queueTable()).getByRole('button', { name: 'Unexcused, 1' }));
            await screen.findByRole('alertdialog', { name: 'Mark 1 call-off Unexcused?' });
            await user.unhover(flags());
            await act(async () => { vi.advanceTimersByTime(FLAG_AUTO_CLOSE_MS + 100); });
            expect(onDecide).not.toHaveBeenCalled();
            unmount();
            expect(onDecide.mock.calls.map(([r, outcome]) => `${r.id} ${outcome}`)).toEqual(['amelia-blue excused']);
        } finally {
            vi.useRealTimers();
        }
    });

    it('holds an excuse whose Flag’s time ends under the Modal until the Modal closes', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        try {
            const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
            const onDecide = vi.fn();
            render(<SessionsPage onDecide={onDecide} defaultSelectedIds={['nina-becker']} />);
            const p = await openRequest(user, 'Amelia Blue');
            await answer(user, p, 'Excused');
            await user.click(within(queueTable()).getByRole('button', { name: 'Unexcused, 1' }));
            await screen.findByRole('alertdialog', { name: 'Mark 1 call-off Unexcused?' });
            await user.unhover(flags());
            await act(async () => { vi.advanceTimersByTime(FLAG_AUTO_CLOSE_MS + 100); });
            expect(onDecide).not.toHaveBeenCalled();
            expect(within(flags()).getByText('Excused Amelia Blue')).toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'Not now' }));
            await waitFor(() => expect(onDecide).toHaveBeenCalledTimes(1));
            expect(onDecide).toHaveBeenCalledWith(expect.objectContaining({ id: 'amelia-blue' }), 'excused');
        } finally {
            vi.useRealTimers();
        }
    });
});
