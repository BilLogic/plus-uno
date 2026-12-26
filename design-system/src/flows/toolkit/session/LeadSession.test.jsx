import { composeStories } from '@storybook/react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { LEAD_SESSION, LEAD_SESSION_BEFORE } from './leadFixtures.js';
import SessionFlow from './SessionFlow.jsx';
import * as stories from '@/screens/toolkit/sessions-detail-lead/LeadSession.stories.jsx';

/**
 * Flows › Toolkit › Session view, lead tutor, on jsdom: the view opens on its own, and
 * every story in `LeadSession.stories.jsx` that has a play (a drawn board, a
 * state the boards leave out or a walk) runs here as its own test, except
 * the layout measure, which runs in the browser.
 */
const composed = composeStories(stories);

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open menu's portal leaves with it.
afterEach(async () => {
    cleanup();
    await composed.WholeFlow.load();
    document.body.innerHTML = '';
});

describe('Flows › Toolkit › Session view (Lead tutor)', () => {
    it('opens on its own', async () => {
        render(<composed.WholeFlow />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Get ready' })).toBeInTheDocument();
    });

    it('lets a later change by another lead win over this one’s, and a refetch of the same one hold', async () => {
        const view = (lead) => <SessionFlow lead={lead} initialStage="roster" />;
        const attendanceOf = (name) => screen.getByRole('button', { name: new RegExp(`^Attendance for ${name}`) });
        const withSam = (attendance) => ({ ...LEAD_SESSION, tutors: LEAD_SESSION.tutors.map((t) => (t.id === 'sam-okafor' ? { ...t, attendance } : t)) });
        const { rerender } = render(view(LEAD_SESSION));
        fireEvent.click(attendanceOf('Sam Okafor'));
        fireEvent.click(await within(document.body).findByRole('menuitem', { name: 'Absent' }));
        expect(await screen.findByText('4 students need a tutor')).toBeInTheDocument();
        rerender(view({ ...LEAD_SESSION }));
        expect(attendanceOf('Sam Okafor')).toHaveTextContent('Absent');
        rerender(view(withSam('Late')));
        expect(attendanceOf('Sam Okafor')).toHaveTextContent('Late');
        expect(screen.queryByText('4 students need a tutor')).toBeNull();
    });

    it('has one page title, with each tutor’s name a heading under it', () => {
        render(<SessionFlow lead={LEAD_SESSION} initialStage="assignments" />);
        expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual(['Assignments']);
        expect(screen.getByRole('heading', { level: 2, name: 'Jordan Diaz' })).toBeInTheDocument();
    });

    it('counts the whole roster, not the lead’s own students, when few have come, and asks supervisors', async () => {
        const { rerender } = render(<SessionFlow lead={LEAD_SESSION} initialStage="work-with-students" now="2026-11-19T15:45:00" />);
        expect(screen.queryByRole('button', { name: 'Ask supervisors' }), '16 of 23 are here').toBeNull();
        rerender(<SessionFlow lead={LEAD_SESSION_BEFORE} initialStage="work-with-students" now="2026-11-19T15:45:00" />);
        expect(screen.getByText('No students marked here after 10 minutes')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Ask supervisors' }));
        expect(await screen.findByText(/^Supervisors asked/)).toBeInTheDocument();
        expect(screen.queryByText('No students marked here after 10 minutes')).toBeNull();
    });

    it('knows every student in the session when the lead adds one, and counts the new one as the lead’s', async () => {
        const other = LEAD_SESSION.students.find((s) => LEAD_SESSION.assigned[s.id] === 'sam-okafor');
        render(<SessionFlow lead={LEAD_SESSION} initialStage="work-with-students" now="2026-11-19T15:45:00" />);
        fireEvent.click(screen.getByRole('button', { name: 'Add student' }));
        const dialog = within(await within(document.body).findByRole('dialog', { name: 'Add student' }));
        const user = userEvent.setup();
        await user.type(dialog.getByRole('searchbox'), other.name);
        const here = within(await dialog.findByRole('list', { name: 'In this session' }));
        expect(here.getByText(other.name), 'a student of another tutor').toBeInTheDocument();
        expect(here.queryByRole('button')).toBeNull();

        await user.clear(dialog.getByRole('searchbox'));
        await user.type(dialog.getByRole('searchbox'), 'Bianca Moss');
        fireEvent.click(await dialog.findByRole('button', { name: /^Add Bianca Moss/ }));
        expect(await screen.findByText('Bianca added')).toBeInTheDocument();
        expect(screen.getAllByRole('row', { name: /Bianca Moss/ })).toHaveLength(1);
        fireEvent.click(screen.getByRole('button', { name: 'Back: Assignments' }));
        expect(await screen.findByRole('heading', { level: 1, name: 'Assignments' })).toBeInTheDocument();
        expect(screen.getAllByText('Bianca Moss')).toHaveLength(1);
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (!Story.play) continue;
        // A story that measures the layout (tagged `measures-layout`) runs in the browser only: jsdom lays nothing out.
        const test = Story.tags?.includes('measures-layout') ? it.skip : it;
        test(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
    }
});
