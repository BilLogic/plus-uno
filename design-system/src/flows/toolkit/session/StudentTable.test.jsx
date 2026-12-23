import React, { useState } from 'react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { colorOfPerson } from '../../../lib/avatarTypes';
import { PEAK_ROSTER, PRE_SESSION_ROSTER, WORKING_RECORDED } from '../fixtures.js';
import { TUTOR_STUDENTS } from '../students/fixtures.js';
import StudentTable from './StudentTable.jsx';
import { attendanceOf, engagementOf, pick as pickIn } from './studentRowsTesting.js';

/**
 * Work with students' rows as a tutor marks them: attendance first, then
 * engagement, which waits for attendance and drops out for an absent student;
 * each student's goal status as a plain tag; and the one row action.
 */
afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

/** A host that keeps what is recorded, as the session view does. */
const Host = ({ initial = {}, ...props }) => {
    const [recorded, setRecorded] = useState(initial);
    return (
        <StudentTable
            students={PRE_SESSION_ROSTER}
            recorded={recorded}
            onRecord={(studentId, row) => setRecorded((all) => ({ ...all, [studentId]: row }))}
            {...props}
        />
    );
};

const table = () => screen.getByRole('table', { name: 'Students' });
const rowOf = (name) => within(table()).getByRole('row', { name: new RegExp(name) });
const attendance = (name) => attendanceOf(screen, name);
const engagement = (name) => engagementOf(screen, name);
const pick = (user, trigger, value) => pickIn(user, screen, trigger, value);

describe('Flows › Toolkit › Session view › Student rows', () => {
    it('draws Student, Attendance, Engagement, Goals and one unlabeled action, under a hidden Students heading', () => {
        render(<Host />);
        // The heading heads the list; that it draws nothing is measured in the browser (the stories' plays).
        expect(screen.getByTestId('student-rows')).toContainElement(screen.getByRole('heading', { name: 'Students' }));
        const heads = within(table()).getAllByRole('columnheader').map((h) => h.textContent.trim());
        expect(heads.slice(0, 4)).toEqual(['Student', 'Attendance', 'Engagement', 'Goals']);
        expect(heads).toHaveLength(5);
        expect(within(table()).getAllByRole('row')).toHaveLength(1 + PRE_SESSION_ROSTER.length);
        expect(screen.queryByRole('checkbox'), 'no selection').toBeNull();
        expect(screen.queryByRole('searchbox'), 'no search').toBeNull();
        expect(screen.queryByRole('navigation'), 'no pager').toBeNull();
        expect(within(table()).queryAllByRole('button', { name: /sort/i }), 'no sorting').toEqual([]);
    });

    it('opens on attendance and engagement Not set, engagement disabled until attendance is set', () => {
        render(<Host />);
        expect(attendance('Iris Calloway')).toHaveAccessibleName('Attendance for Iris Calloway: Not set');
        expect(attendance('Iris Calloway')).toBeEnabled();
        expect(engagement('Iris Calloway')).toHaveAccessibleName('Engagement for Iris Calloway: Not set');
        expect(engagement('Iris Calloway')).toBeDisabled();
    });

    it('lists Present, Late and Absent, then Fully, Partially and Not engaged once attendance is set', async () => {
        const user = userEvent.setup();
        render(<Host />);
        await user.click(attendance('Wren Haddad'));
        const options = await screen.findAllByRole('menuitem');
        expect(options.map((o) => o.textContent)).toEqual(['Present', 'Late', 'Absent']);
        await user.click(options[0]);
        await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
        expect(attendance('Wren Haddad')).toHaveAccessibleName('Attendance for Wren Haddad: Present');
        expect(engagement('Wren Haddad')).toBeEnabled();

        await user.click(engagement('Wren Haddad'));
        const levels = await screen.findAllByRole('menuitem');
        expect(levels.map((o) => o.textContent)).toEqual(['Fully engaged', 'Partially engaged', 'Not engaged']);
        await user.click(levels[2]);
        await waitFor(() => expect(engagement('Wren Haddad')).toHaveAccessibleName('Engagement for Wren Haddad: Not engaged'));
    });

    it('draws each value in its tone', () => {
        render(<Host initial={WORKING_RECORDED} />);
        expect(attendance('Iris Calloway')).toHaveClass('plus-status--success');
        expect(attendance('Tobias Kerr')).toHaveClass('plus-status--warning');
        expect(attendance('Lena Duarte')).toHaveClass('plus-status--danger');
        expect(attendance('Wren Haddad')).toHaveClass('plus-status--neutral');
        expect(engagement('Mateo Brandt')).toHaveClass('plus-status--success');
        expect(engagement('Iris Calloway')).toHaveClass('plus-status--warning');
    });

    it('empties engagement for an absent student and clears a value set before, keeping the goal tag and the action', async () => {
        const user = userEvent.setup();
        render(<Host initial={{ 'iris-calloway': { attendance: 'Present', engagement: 'Partially engaged' } }} />);
        await pick(user, attendance('Iris Calloway'), 'Absent');
        expect(engagement('Iris Calloway')).toBeNull();
        expect(within(rowOf('Iris Calloway')).getByText('Update due')).toBeInTheDocument();
        expect(within(rowOf('Iris Calloway')).getByRole('button', { name: 'Notes and goals, Iris Calloway' })).toBeInTheDocument();

        await pick(user, attendance('Iris Calloway'), 'Present');
        expect(engagement('Iris Calloway'), 'back from Absent, engagement starts again').toHaveAccessibleName('Engagement for Iris Calloway: Not set');
    });

    it('shows each goal status as a plain tag: Checked in success, the rest in warning', () => {
        render(<Host />);
        const goal = (name, text) => within(rowOf(name)).getByText(text).closest('.plus-status');
        expect(goal('Iris Calloway', 'Update due')).toHaveClass('plus-status--warning');
        expect(goal('Mateo Brandt', 'Checked')).toHaveClass('plus-status--success');
        expect(goal('Wren Haddad', 'To set')).toHaveClass('plus-status--warning');
        expect(goal('Tobias Kerr', 'Check due')).toHaveClass('plus-status--warning');
        expect(goal('Iris Calloway', 'Update due').tagName).not.toBe('BUTTON');
    });

    it('has one Notes and goals button per row, which hands the student over', async () => {
        const user = userEvent.setup();
        const onOpenStudent = vi.fn();
        render(<Host onOpenStudent={onOpenStudent} />);
        const buttons = screen.getAllByRole('button', { name: /^Notes and goals, / });
        expect(buttons).toHaveLength(PRE_SESSION_ROSTER.length);
        await user.hover(screen.getByRole('button', { name: 'Notes and goals, Mateo Brandt' }));
        expect(await screen.findByRole('tooltip')).toHaveTextContent(/^Notes and goals$/);
        await user.click(screen.getByRole('button', { name: 'Notes and goals, Mateo Brandt' }));
        expect(onOpenStudent).toHaveBeenCalledWith(expect.objectContaining({ id: 'mateo-brandt' }));
    });

    it('says so when no students are assigned', () => {
        render(<Host students={[]} />);
        expect(screen.getByText('No students are assigned to you yet')).toBeInTheDocument();
        expect(screen.getByText('Your lead assigns them before the session, and they appear here with attendance, goals and notes.')).toBeInTheDocument();
        expect(screen.queryByRole('columnheader')).toBeNull();
    });

    it('draws placeholder rows under the column heads while students load, busy, and says so beside the list', () => {
        const { rerender } = render(<Host status="loading" />);
        expect(within(table()).getAllByRole('columnheader')).toHaveLength(5);
        expect(screen.queryByRole('button', { name: /^Attendance for/ })).toBeNull();
        expect(table().querySelectorAll('.plus-skeleton').length).toBeGreaterThan(0);
        const region = screen.getByTestId('student-rows');
        expect(region).toHaveAttribute('aria-busy', 'true');
        const status = screen.getByRole('status');
        expect(status).toHaveTextContent('Loading students…');
        expect(region).not.toContainElement(status);

        rerender(<Host status="ready" />);
        expect(screen.getByTestId('student-rows')).not.toHaveAttribute('aria-busy');
        expect(screen.getByRole('status')).toHaveTextContent('Students loaded');
    });

    it('says nothing when the list opens loaded', () => {
        render(<Host />);
        expect(screen.getByRole('status')).toBeEmptyDOMElement();
    });

    it('freezes the Student column, so the table scrolls under it when it cannot fit', () => {
        render(<Host />);
        expect(table().closest('.plus-table-shell--sticky-column')).not.toBeNull();
    });

    it('says when students did not load, with Try again', async () => {
        const user = userEvent.setup();
        const onRetry = vi.fn();
        render(<Host status="error" onRetry={onRetry} />);
        expect(within(table()).getAllByRole('columnheader')).toHaveLength(5);
        const alert = screen.getByRole('alert');
        expect(within(alert).getByRole('heading', { name: 'Could not load students for this session' })).toBeInTheDocument();
        expect(within(alert).getByText('Try again, or reload the page.')).toBeInTheDocument();
        expect(alert.querySelector('.plus-empty-state__image .plus-illustration')).not.toBeNull();
        const retry = within(alert).getByRole('button', { name: 'Try again' });
        await user.click(retry);
        expect(retry).toHaveFocus();
        expect(onRetry).toHaveBeenCalledTimes(1);
    });

    it('lists a peak of 11 students with nothing else changing', () => {
        render(<Host students={PEAK_ROSTER} />);
        expect(PEAK_ROSTER).toHaveLength(11);
        expect(within(table()).getAllByRole('row')).toHaveLength(12);
    });

    it('builds the peak from today\'s five and six of the tutor\'s own students', () => {
        const ids = ['jayden-cole', 'amara-okoye', 'lucas-ferreira', 'sofia-garcia', 'noah-turner', 'isla-grant'];
        expect(PEAK_ROSTER.slice(5).map((s) => s.id)).toEqual(ids);
        PEAK_ROSTER.slice(5).forEach((s) => {
            const known = TUTOR_STUDENTS.find((t) => t.id === s.id);
            expect(s).toMatchObject({ name: known.name, initials: known.initials });
        });
    });

    it('draws every student round, in the color their name has everywhere', () => {
        const { container } = render(<Host />);
        const avatars = [...container.querySelectorAll('tbody .plus-avatar')];
        expect(avatars).toHaveLength(5);
        avatars.forEach((avatar) => {
            const { name } = PEAK_ROSTER.find((s) => avatar.closest('tr').textContent.includes(s.name));
            expect(avatar, name).toHaveClass('plus-avatar--circle', `plus-avatar--${colorOfPerson(name)}`);
        });
    });
});
