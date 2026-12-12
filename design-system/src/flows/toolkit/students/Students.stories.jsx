import { expect, fn, userEvent, within } from 'storybook/test';

import StudentsPage from './StudentsPage.jsx';

/**
 * Toolkit › Students: everyone a tutor has tutored this semester, one row per
 * student with how their week stands (Needs support, Eligible for reward or
 * On track) and the date of their last session. Pill views (All students,
 * Needs support, Eligible for reward) and a search by name combine; once
 * either narrows the list a count says how many are listed, and a view adds
 * Reset filters. A search that finds no one says so and keeps the search. A
 * lead tutor sees everyone across the groups they lead, paged at 50. A row,
 * or a student's name, reports its student through `onOpenStudent`, and the
 * row's Actions button through `onStudentActions`; nothing opens yet. Data
 * lives in memory and resets on reload.
 *
 * One story per drawn state (the list, no match, loading, the lead view),
 * each ending on its board; walks beyond a board are `Test: …` stories, kept
 * out of the sidebar. A story with a play is a test: `Students.test.jsx` runs
 * each one on jsdom, and the Storybook run in the browser.
 *
 * Run: npx vitest run --project=storybook design-system/src/flows/toolkit/students/Students.stories.jsx
 */
export default {
    title: 'Flows/Toolkit/Students',
    component: StudentsPage,
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: {
        state: 'default',
        onViewChange: fn(),
        onSearchChange: fn(),
        onPageChange: fn(),
        onOpenStudent: fn(),
        onStudentActions: fn(),
        onInbox: fn(),
    },
    render: (args) => (
        <div style={{ blockSize: '100vh' }}>
            <StudentsPage {...args} />
        </div>
    ),
};

/** Walks beyond a drawn board: run as tests, left out of the Storybook sidebar. */
const TEST = ['!dev'];

const studentsTable = (canvas) => canvas.getByRole('table', { name: 'Students' });

/** The body rows of the table, top to bottom. */
const bodyRows = (canvas) => within(studentsTable(canvas)).getAllByRole('row').filter((row) => !within(row).queryAllByRole('columnheader').length);

/** The student named in each row, top to bottom: the name button's text. */
const names = (canvas) => bodyRows(canvas).map((row) => within(row).getAllByRole('button')[0].textContent);

const view = (canvas, name) => canvas.getByRole('tab', { name });

/** The tutor Sidebar with the Students row selected. */
const expectStudentsSelected = async (canvas) => {
    const nav = canvas.getByRole('navigation', { name: 'Main' });
    const students = within(nav).getAllByText('Students')[0].closest('a, button');
    await expect(students).toHaveAttribute('aria-current', 'page');
};

/** The list as it opens: All students, all 27, no count and no pager. */
const expectAllStudents = async (canvas) => {
    await expect(view(canvas, 'All students')).toHaveAttribute('aria-selected', 'true');
    await expect(bodyRows(canvas)).toHaveLength(27);
    await expect(names(canvas).slice(0, 4)).toEqual(['Kiera Wintervale', 'Baxter Ellington', 'Milo Thorne', 'Jose Delgado']);
    await expect(canvas.queryByText(/ of 27 students$/)).toBeNull();
    await expect(canvas.queryByRole('navigation', { name: 'Page navigation' })).toBeNull();
};

/**
 * Students list: a tutor's 27 students on All students. Kiera needs
 * support, Baxter is eligible for a reward, Milo is on track; each row ends
 * on its last session and an Actions button.
 */
export const StudentsList = {
    name: 'Students list',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Students' })).toBeInTheDocument();
        await expect(canvas.getByText('Everyone you have tutored this semester.')).toBeInTheDocument();
        await expectStudentsSelected(canvas);
        await expectAllStudents(canvas);
        const [kiera, baxter, milo] = bodyRows(canvas);
        await expect(kiera).toHaveTextContent('Needs support');
        await expect(kiera).toHaveTextContent('Tue, Nov 17');
        await expect(baxter).toHaveTextContent('Eligible for reward');
        await expect(milo).toHaveTextContent('On track');
        await expect(within(kiera).getByRole('button', { name: 'Actions for Kiera Wintervale' })).toBeInTheDocument();
    },
};

/**
 * No match: a search for "Jaylen" finds no one. The list says so, keeps the
 * search, and offers Reset filters, the only one on the page.
 */
export const NoMatch = {
    name: 'No match',
    args: { state: 'noMatch' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('No students match “Jaylen”')).toBeInTheDocument();
        await expect(canvas.getByText('Try another search or reset the filters.')).toBeInTheDocument();
        await expect(canvas.getByRole('searchbox', { name: 'Search students' })).toHaveValue('Jaylen');
        await expect(canvas.queryByRole('table', { name: 'Students' })).toBeNull();
        await expect(canvas.getAllByRole('button', { name: 'Reset filters' })).toHaveLength(1);
    },
};

/** Loading: skeleton rows under the column heads while the list loads, said once to a screen reader. */
export const Loading = {
    name: 'Loading',
    args: { state: 'loading' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('Loading students…')).toBeInTheDocument();
        await expect(bodyRows(canvas)).toHaveLength(8);
        await expect(canvas.queryByText('Kiera Wintervale')).toBeNull();
    },
};

/**
 * Lead view, 189 students: everyone across the groups Maya leads, the first
 * 50 on page 1 with the pager under the rows; Previous is off on page 1.
 */
export const LeadView = {
    name: 'Lead view, 189 students',
    args: { state: 'lead' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('Students across the groups you lead this semester.')).toBeInTheDocument();
        await expect(bodyRows(canvas)).toHaveLength(50);
        await expect(canvas.getByText('1 to 50 of 189')).toBeInTheDocument();
        const pager = canvas.getByRole('navigation', { name: 'Page navigation' });
        await expect(within(pager).getByRole('button', { name: 'Previous' })).toHaveAttribute('aria-disabled', 'true');
        await expect(within(pager).getByRole('button', { name: /4/ })).toBeInTheDocument();
    },
};

/**
 * The views: Needs support lists four with a count and Reset filters,
 * Eligible for reward six; Reset filters brings everyone back.
 */
export const SwitchViews = {
    name: 'Test: switch views',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Students' });

        await userEvent.click(view(canvas, 'Needs support'));
        await expect(args.onViewChange).toHaveBeenLastCalledWith('support');
        await expect(names(canvas)).toEqual(['Kiera Wintervale', 'Dev Patil', 'Noah Turner', 'Omar Aziz']);
        await expect(canvas.getByText('4 of 27 students')).toBeInTheDocument();

        await userEvent.click(view(canvas, 'Eligible for reward'));
        await expect(names(canvas)).toEqual(['Baxter Ellington', 'Jose Delgado', 'Luis Morales', 'Amara Okoye', 'Caleb Moore', 'Leah Brooks']);
        await expect(canvas.getByText('6 of 27 students')).toBeInTheDocument();

        await userEvent.click(canvas.getByRole('button', { name: 'Reset filters' }));
        await expectAllStudents(canvas);
    },
};

/**
 * Search narrows the list by name with a count; a search with no match
 * shows the empty state, and its Reset filters clears the search.
 */
export const SearchStudents = {
    name: 'Test: search students',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Students' });
        const field = canvas.getByRole('searchbox', { name: 'Search students' });

        await userEvent.type(field, 'okoye');
        await expect(args.onSearchChange).toHaveBeenLastCalledWith('okoye');
        await expect(names(canvas)).toEqual(['Amara Okoye', 'Rio Okoye']);
        await expect(canvas.getByText('2 of 27 students')).toBeInTheDocument();

        await userEvent.clear(field);
        await userEvent.type(field, 'Jaylen');
        await expect(canvas.getByText('No students match “Jaylen”')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Reset filters' }));
        await expect(field).toHaveValue('');
        await expectAllStudents(canvas);
    },
};

/** The lead view pages on with Next and a page number, and a view of 22 hides the pager. */
export const PageLeadView = {
    name: 'Test: page the lead view',
    tags: TEST,
    args: { state: 'lead' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByText('1 to 50 of 189');
        const pager = canvas.getByRole('navigation', { name: 'Page navigation' });

        await userEvent.click(within(pager).getByRole('button', { name: 'Next' }));
        await expect(args.onPageChange).toHaveBeenLastCalledWith(2);
        await expect(canvas.getByText('51 to 100 of 189')).toBeInTheDocument();
        await userEvent.click(within(pager).getByRole('button', { name: /4/ }));
        await expect(canvas.getByText('151 to 189 of 189')).toBeInTheDocument();
        await expect(bodyRows(canvas)).toHaveLength(39);

        await userEvent.click(view(canvas, 'Needs support'));
        await expect(canvas.getByText('22 of 189 students')).toBeInTheDocument();
        await expect(canvas.queryByRole('navigation', { name: 'Page navigation' })).toBeNull();
    },
};

/**
 * The seam test: a student's name and their row report the student through
 * `onOpenStudent`, and the Actions button through `onStudentActions`
 * without opening the student. Nothing opens.
 */
export const RowActions = {
    name: 'Test: row actions',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Students' });

        await userEvent.click(canvas.getByRole('button', { name: 'Kiera Wintervale' }));
        await expect(args.onOpenStudent).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'Kiera Wintervale' }));
        const milo = bodyRows(canvas)[2];
        await userEvent.click(within(milo).getByText('Tue, Nov 17'));
        await expect(args.onOpenStudent).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'Milo Thorne' }));

        await userEvent.click(canvas.getByRole('button', { name: 'Actions for Dev Patil' }));
        await expect(args.onStudentActions).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'Dev Patil' }));
        await expect(args.onOpenStudent).toHaveBeenCalledTimes(2);
        await expect(canvas.queryByRole('dialog')).toBeNull();
    },
};
