import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import StudentsPage, { StudentsList, StudentsPageBody, StudentsTable } from './StudentsPage.jsx';
import { LEAD_STUDENTS, TUTOR_STUDENTS } from './fixtures.js';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

const studentsTable = () => screen.getByRole('table', { name: 'Students' });

/** The body rows of the table, top to bottom: every row that is not the head row. */
const bodyRows = () => within(studentsTable()).getAllByRole('row').filter((row) => !within(row).queryAllByRole('columnheader').length);

/** The student named in each row, top to bottom: the name button's text, not the initials. */
const names = () => bodyRows().map((row) => within(row).getAllByRole('button')[0].textContent);

/** The pager the Dynamic table draws once its rows pass one page: a navigation named for the table. */
const pager = () => screen.queryByRole('navigation', { name: 'Students pages' });

/** The header's count: "4 of 27 students". The table's own range ("1–27 of 27 students") does not match. */
const countText = (total) => screen.queryByText(new RegExp(`^\\d+ of ${total} students$`));

const rowFor = (name) => {
    const row = bodyRows().find((r) => within(r).queryByText(name));
    if (!row) throw new Error(`No row for ${name}`);
    return row;
};

const columnNames = () => within(studentsTable()).getAllByRole('columnheader').map((th) => th.textContent.replace(/, (not )?sorted( \w+)?$/, ''));

describe('StudentsPage', () => {
    it('sits in the Frame with the tutor Sidebar, the Students row selected', () => {
        render(<StudentsPage />);
        const nav = screen.getByRole('navigation', { name: 'Main' });
        const students = within(nav).getAllByText('Students')[0].closest('a, button');
        expect(students).toHaveAttribute('aria-current', 'page');
    });
});

describe('StudentsPageBody', () => {
    describe('default', () => {
        it('titles the page and says whose students these are', () => {
            render(<StudentsPageBody />);
            expect(screen.getByRole('heading', { level: 1, name: 'Students' })).toBeInTheDocument();
            expect(screen.getByText('Everyone you have tutored this semester.')).toBeInTheDocument();
            expect(screen.getByRole('heading', { level: 2, name: 'Student list' })).toBeInTheDocument();
        });

        it('lists all 27 students, one row each, with how the week stands and the last session', () => {
            render(<StudentsPageBody />);
            expect(columnNames()).toEqual(['Student', 'This week', 'Last session', 'Actions']);
            expect(bodyRows()).toHaveLength(27);
            // Opens sorted by This week, those who need support first.
            expect(names().slice(0, 4)).toEqual(['Dev Patil', 'Kiera Wintervale', 'Noah Turner', 'Omar Aziz']);
            expect(rowFor('Kiera Wintervale')).toHaveTextContent('Needs support');
            expect(rowFor('Kiera Wintervale')).toHaveTextContent('Tue, Nov 17');
            expect(rowFor('Baxter Ellington')).toHaveTextContent('Eligible for reward');
            expect(rowFor('Milo Thorne')).toHaveTextContent('On track');
            expect(rowFor('Jose Delgado')).toHaveTextContent('Thu, Nov 12');
        });

        it('opens on All students with no count and no pager', () => {
            render(<StudentsPageBody />);
            expect(screen.getByRole('tab', { name: 'All students' })).toHaveAttribute('aria-selected', 'true');
            expect(screen.getByRole('tab', { name: 'Needs support' })).toHaveAttribute('aria-selected', 'false');
            expect(screen.getByRole('tab', { name: 'Eligible for reward' })).toBeInTheDocument();
            expect(countText(27)).toBeNull();
            expect(screen.queryByRole('button', { name: 'Reset filters' })).toBeNull();
            expect(pager(), '27 students fit one page').toBeNull();
            expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
        });

        it('names each row action for its student', () => {
            render(<StudentsPageBody />);
            expect(within(rowFor('Kiera Wintervale')).getByRole('button', { name: 'Actions for Kiera Wintervale' })).toBeInTheDocument();
        });

        it('tags Needs support with the solid circle-info icon', () => {
            render(<StudentsPageBody />);
            const tag = within(rowFor('Kiera Wintervale')).getByText('Needs support').closest('.plus-status');
            expect(tag.querySelector('.fa-circle-info')).toHaveClass('fa-solid');
        });
    });

    describe('views and search', () => {
        it('narrows to Needs support with a count', async () => {
            const user = userEvent.setup();
            const onViewChange = vi.fn();
            render(<StudentsPageBody onViewChange={onViewChange} />);
            await user.click(screen.getByRole('tab', { name: 'Needs support' }));
            expect(onViewChange).toHaveBeenLastCalledWith('support');
            expect(names()).toEqual(['Dev Patil', 'Kiera Wintervale', 'Noah Turner', 'Omar Aziz']);
            expect(screen.getByText('4 of 27 students')).toBeInTheDocument();

            await user.click(screen.getByRole('tab', { name: 'All students' }));
            expect(bodyRows()).toHaveLength(27);
            expect(countText(27)).toBeNull();
        });

        it('narrows to Eligible for reward', async () => {
            const user = userEvent.setup();
            render(<StudentsPageBody />);
            await user.click(screen.getByRole('tab', { name: 'Eligible for reward' }));
            expect(names()).toEqual([
                'Amara Okoye', 'Baxter Ellington', 'Caleb Moore', 'Jose Delgado', 'Leah Brooks', 'Luis Morales',
            ]);
            expect(screen.getByText('6 of 27 students')).toBeInTheDocument();
        });

        it('searches by name, counting what it finds, with no Reset filters for a search alone', async () => {
            const user = userEvent.setup();
            const onSearchChange = vi.fn();
            render(<StudentsPageBody onSearchChange={onSearchChange} />);
            await user.type(screen.getByRole('searchbox', { name: 'Search students' }), 'aziz');
            expect(onSearchChange).toHaveBeenLastCalledWith('aziz');
            expect(names()).toEqual(['Omar Aziz', 'Tariq Aziz']);
            expect(screen.getByText('2 of 27 students')).toBeInTheDocument();
            expect(screen.queryByRole('button', { name: 'Reset filters' })).toBeNull();
        });
    });

    describe('no match', () => {
        it('says no student matches, keeps the search, and resets from the empty state', async () => {
            const user = userEvent.setup();
            render(<StudentsPageBody state="noMatch" />);
            expect(screen.getByRole('searchbox', { name: 'Search students' })).toHaveValue('Jaylen');
            expect(screen.queryByRole('table', { name: 'Students' })).toBeNull();
            expect(screen.getByText('No students match “Jaylen”')).toBeInTheDocument();
            expect(screen.getByText('Try another search or reset the filters.')).toBeInTheDocument();
            expect(countText(27)).toBeNull();

            const resets = screen.getAllByRole('button', { name: 'Reset filters' });
            expect(resets, 'one Reset filters, in the empty state').toHaveLength(1);
            await user.click(resets[0]);
            expect(screen.getByRole('searchbox', { name: 'Search students' })).toHaveValue('');
            expect(bodyRows()).toHaveLength(27);
        });

        it('moves focus to the search field once Reset filters is gone', async () => {
            const user = userEvent.setup();
            render(<StudentsPageBody state="noMatch" />);
            await user.click(screen.getByRole('button', { name: 'Reset filters' }));
            expect(screen.queryByRole('button', { name: 'Reset filters' })).toBeNull();
            expect(screen.getByRole('searchbox', { name: 'Search students' })).toHaveFocus();
        });

        it('falls back to the table’s own no-results view for a view with no one and no search', () => {
            const noReward = TUTOR_STUDENTS.filter((s) => s.status !== 'reward');
            render(<StudentsTable students={noReward} view="reward" />);
            expect(screen.queryByText(/No students match/)).toBeNull();
            expect(screen.getByText('No results. Try other filters.')).toBeInTheDocument();
            expect(countText(noReward.length)).toBeNull();
        });
    });

    describe('loading', () => {
        it('draws skeleton rows under the column heads and says it is loading', () => {
            render(<StudentsPageBody state="loading" />);
            expect(screen.getByText('Loading students…')).toHaveAttribute('role', 'status');
            expect(columnNames()).toEqual(['Student', 'This week', 'Last session', 'Actions']);
            expect(bodyRows()).toHaveLength(8);
            expect(screen.queryByText('Kiera Wintervale')).toBeNull();
            expect(pager()).toBeNull();
            expect(screen.queryByText(/ of 27 students$/), 'no range while loading').toBeNull();
        });

        it('disables the views and the search while loading', () => {
            render(<StudentsPageBody state="loading" />);
            ['All students', 'Needs support', 'Eligible for reward'].forEach((name) => {
                const tab = screen.getByRole('tab', { name });
                expect(tab.disabled || tab.getAttribute('aria-disabled') === 'true', `${name} is disabled`).toBe(true);
            });
            expect(screen.getByRole('searchbox', { name: 'Search students' })).toBeDisabled();
        });

        it('keeps one status mounted: empty when opened loaded, loading, then loaded', () => {
            const { rerender } = render(<StudentsList students={TUTOR_STUDENTS} />);
            const status = document.querySelector('[data-testid="students-list"] [role="status"]');
            expect(status).toHaveTextContent(/^$/);
            rerender(<StudentsList students={TUTOR_STUDENTS} isLoading />);
            expect(document.querySelector('[data-testid="students-list"] [role="status"]')).toBe(status);
            expect(status).toHaveTextContent('Loading students…');
            rerender(<StudentsList students={TUTOR_STUDENTS} />);
            expect(document.querySelector('[data-testid="students-list"] [role="status"]')).toBe(status);
            expect(status).toHaveTextContent('Students loaded');
        });
    });

    describe('lead view', () => {
        it('lists the first 50 of 189 students with the table’s pager under the rows', () => {
            render(<StudentsPageBody state="lead" />);
            expect(screen.getByText('Students across the groups you lead this semester.')).toBeInTheDocument();
            expect(bodyRows()).toHaveLength(50);
            expect(screen.getByText('1–50 of 189 students')).toBeInTheDocument();
            expect(pager()).toBeInTheDocument();
            expect(within(pager()).getByRole('button', { name: 'Previous' })).toHaveAttribute('aria-disabled', 'true');
            expect(within(pager()).getByRole('button', { name: 'Page 4' })).toBeInTheDocument();
            expect(within(pager()).queryByRole('button', { name: 'Page 5' })).toBeNull();
        });

        it('pages on to the next 50 and to the last page', async () => {
            const user = userEvent.setup();
            const onPageChange = vi.fn();
            render(<StudentsPageBody state="lead" onPageChange={onPageChange} />);
            await user.click(within(pager()).getByRole('button', { name: 'Next' }));
            expect(onPageChange).toHaveBeenLastCalledWith(2);
            expect(screen.getByText('51–100 of 189 students')).toBeInTheDocument();
            await user.click(within(pager()).getByRole('button', { name: 'Page 4' }));
            expect(screen.getByText('151–189 of 189 students')).toBeInTheDocument();
            expect(bodyRows()).toHaveLength(39);
        });

        it('hides the pager once a view leaves 50 or fewer', async () => {
            const user = userEvent.setup();
            render(<StudentsPageBody state="lead" />);
            await user.click(screen.getByRole('tab', { name: 'Needs support' }));
            expect(screen.getByText('22 of 189 students')).toBeInTheDocument();
            expect(bodyRows()).toHaveLength(22);
            expect(pager()).toBeNull();
        });
    });

    describe('sort', () => {
        const head = (name) => within(studentsTable()).getByRole('button', { name: new RegExp(`^${name}`) });

        it('sorts the whole list by name, by the week and by the last session', async () => {
            const user = userEvent.setup();
            render(<StudentsPageBody />);

            await user.click(head('Student'));
            expect(names()[0]).toBe('Amara Okoye');
            await user.click(head('Last session'));
            expect(bodyRows()[0]).toHaveTextContent('Mon, Oct 19');
            await user.click(head('This week'));
            expect(names().slice(0, 4)).toEqual(['Dev Patil', 'Kiera Wintervale', 'Noah Turner', 'Omar Aziz']);
        });

        it('sorts the lead view across every page, so page 1 shows the first of all 189', async () => {
            const user = userEvent.setup();
            render(<StudentsPageBody state="lead" />);
            const firstPage = names();
            const byName = LEAD_STUDENTS.map((s) => s.name)
                .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

            await user.click(head('Student'));
            expect(screen.getByText('1–50 of 189 students')).toBeInTheDocument();
            expect(names()).toEqual(byName.slice(0, 50));
            expect(names().some((name) => !firstPage.includes(name)), 'page 1 now holds students from later pages').toBe(true);
        });

        it('starts again from page 1 on a new sort', async () => {
            const user = userEvent.setup();
            render(<StudentsPageBody state="lead" />);
            await user.click(within(pager()).getByRole('button', { name: 'Next' }));
            expect(screen.getByText('51–100 of 189 students')).toBeInTheDocument();
            await user.click(head('Student'));
            expect(screen.getByText('1–50 of 189 students')).toBeInTheDocument();
        });
    });

    describe('row actions', () => {
        it('opens a student from the name or the row, and reports the row action', async () => {
            const user = userEvent.setup();
            const onOpenStudent = vi.fn();
            const onStudentActions = vi.fn();
            render(<StudentsPageBody onOpenStudent={onOpenStudent} onStudentActions={onStudentActions} />);

            await user.click(screen.getByRole('button', { name: 'Kiera Wintervale' }));
            expect(onOpenStudent).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'Kiera Wintervale' }));
            await user.click(within(rowFor('Milo Thorne')).getByText('Tue, Nov 17'));
            expect(onOpenStudent).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'Milo Thorne' }));

            await user.click(screen.getByRole('button', { name: 'Actions for Dev Patil' }));
            expect(onStudentActions).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'Dev Patil' }));
            expect(onOpenStudent, 'the row action does not open the student').toHaveBeenCalledTimes(2);
        });
    });
});
