import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import StudentsPage, { StudentsPageBody } from './StudentsPage.jsx';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

const studentsTable = () => screen.getByRole('table', { name: 'Students' });

/** The body rows of the table, top to bottom: every row that is not the head row. */
const bodyRows = () => within(studentsTable()).getAllByRole('row').filter((row) => !within(row).queryAllByRole('columnheader').length);

/** The student named in each row, top to bottom. */
const names = () => bodyRows().map((row) => within(row).getAllByRole('cell')[0].textContent);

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
            expect(names().slice(0, 4)).toEqual(['KWKiera Wintervale', 'BEBaxter Ellington', 'MTMilo Thorne', 'JDJose Delgado']);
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
            expect(screen.queryByText(/ of 27 students$/)).toBeNull();
            expect(screen.queryByRole('button', { name: 'Reset filters' })).toBeNull();
            expect(screen.queryByRole('navigation', { name: 'Page navigation' })).toBeNull();
        });

        it('names each row action for its student', () => {
            render(<StudentsPageBody />);
            expect(within(rowFor('Kiera Wintervale')).getByRole('button', { name: 'Actions for Kiera Wintervale' })).toBeInTheDocument();
        });
    });

    describe('views and search', () => {
        it('narrows to Needs support, with a count and Reset filters', async () => {
            const user = userEvent.setup();
            const onViewChange = vi.fn();
            render(<StudentsPageBody onViewChange={onViewChange} />);
            await user.click(screen.getByRole('tab', { name: 'Needs support' }));
            expect(onViewChange).toHaveBeenLastCalledWith('support');
            expect(names()).toEqual(['KWKiera Wintervale', 'DPDev Patil', 'NTNoah Turner', 'OAOmar Aziz']);
            expect(screen.getByText('4 of 27 students')).toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'Reset filters' }));
            expect(screen.getByRole('tab', { name: 'All students' })).toHaveAttribute('aria-selected', 'true');
            expect(bodyRows()).toHaveLength(27);
            expect(screen.queryByText(/ of 27 students$/)).toBeNull();
        });

        it('narrows to Eligible for reward', async () => {
            const user = userEvent.setup();
            render(<StudentsPageBody />);
            await user.click(screen.getByRole('tab', { name: 'Eligible for reward' }));
            expect(names()).toEqual([
                'BEBaxter Ellington', 'JDJose Delgado', 'LMLuis Morales', 'AOAmara Okoye', 'CMCaleb Moore', 'LBLeah Brooks',
            ]);
            expect(screen.getByText('6 of 27 students')).toBeInTheDocument();
        });

        it('searches by name, counting what it finds, with no Reset filters for a search alone', async () => {
            const user = userEvent.setup();
            const onSearchChange = vi.fn();
            render(<StudentsPageBody onSearchChange={onSearchChange} />);
            await user.type(screen.getByRole('searchbox', { name: 'Search students' }), 'aziz');
            expect(onSearchChange).toHaveBeenLastCalledWith('aziz');
            expect(names()).toEqual(['OAOmar Aziz', 'TATariq Aziz']);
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
            expect(screen.queryByText(/ of 27 students$/)).toBeNull();

            const resets = screen.getAllByRole('button', { name: 'Reset filters' });
            expect(resets, 'one Reset filters, in the empty state').toHaveLength(1);
            await user.click(resets[0]);
            expect(screen.getByRole('searchbox', { name: 'Search students' })).toHaveValue('');
            expect(bodyRows()).toHaveLength(27);
        });
    });

    describe('loading', () => {
        it('draws skeleton rows under the column heads and says it is loading', () => {
            render(<StudentsPageBody state="loading" />);
            expect(screen.getByRole('status')).toHaveTextContent('Loading students…');
            expect(columnNames()).toEqual(['Student', 'This week', 'Last session', 'Actions']);
            expect(bodyRows()).toHaveLength(8);
            expect(screen.queryByText('Kiera Wintervale')).toBeNull();
            expect(screen.queryByRole('navigation', { name: 'Page navigation' })).toBeNull();
        });
    });

    describe('lead view', () => {
        it('lists the first 50 of 189 students with the pager under the rows', () => {
            render(<StudentsPageBody state="lead" />);
            expect(screen.getByText('Students across the groups you lead this semester.')).toBeInTheDocument();
            expect(bodyRows()).toHaveLength(50);
            expect(screen.getByText('1 to 50 of 189')).toBeInTheDocument();
            const pager = screen.getByRole('navigation', { name: 'Page navigation' });
            expect(within(pager).getByRole('button', { name: 'Previous' })).toHaveAttribute('aria-disabled', 'true');
            expect(within(pager).getByRole('button', { name: /4/ })).toBeInTheDocument();
            expect(within(pager).queryByRole('button', { name: /^5/ })).toBeNull();
        });

        it('pages on to the next 50 and to the last page', async () => {
            const user = userEvent.setup();
            render(<StudentsPageBody state="lead" />);
            const pager = screen.getByRole('navigation', { name: 'Page navigation' });
            await user.click(within(pager).getByRole('button', { name: 'Next' }));
            expect(screen.getByText('51 to 100 of 189')).toBeInTheDocument();
            await user.click(within(pager).getByRole('button', { name: /4/ }));
            expect(screen.getByText('151 to 189 of 189')).toBeInTheDocument();
            expect(bodyRows()).toHaveLength(39);
        });

        it('hides the pager once a view leaves 50 or fewer', async () => {
            const user = userEvent.setup();
            render(<StudentsPageBody state="lead" />);
            await user.click(screen.getByRole('tab', { name: 'Needs support' }));
            expect(screen.getByText('22 of 189 students')).toBeInTheDocument();
            expect(bodyRows()).toHaveLength(22);
            expect(screen.queryByRole('navigation', { name: 'Page navigation' })).toBeNull();
        });
    });

    describe('sort', () => {
        it('sorts the whole list by name, by the week and by the last session', async () => {
            const user = userEvent.setup();
            render(<StudentsPageBody />);
            const head = (name) => within(studentsTable()).getByRole('button', { name: new RegExp(`^${name}`) });

            await user.click(head('Student'));
            expect(names()[0]).toBe('AOAmara Okoye');
            await user.click(head('Last session'));
            expect(bodyRows()[0]).toHaveTextContent('Mon, Oct 19');
            await user.click(head('This week'));
            expect(names().slice(0, 4)).toEqual(['DPDev Patil', 'KWKiera Wintervale', 'NTNoah Turner', 'OAOmar Aziz']);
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
