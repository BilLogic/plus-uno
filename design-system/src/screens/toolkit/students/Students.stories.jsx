import { expect, fn, userEvent, within } from 'storybook/test';

import StudentsPage from '@/flows/toolkit/students/StudentsPage.jsx';

import { expectFitsPhone } from '../../expectFitsPhone.js';

/**
 * Toolkit › Students: everyone a tutor has tutored this semester, one row per
 * student with how their week stands (Needs support, Eligible for reward or
 * On track) and the date of their last session. Pill views (All students,
 * Needs support, Eligible for reward) and a search by name combine; once
 * either narrows the list a count says how many are listed. A search that finds no one says so and keeps the search. A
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
 * Run: npx vitest run --project=storybook design-system/src/screens/toolkit/students/Students.stories.jsx
 */
export default {
    title: 'Screens/Toolkit/Students/Overview',
    component: StudentsPage,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true, redline: { phone: true } },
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

/** The pager the Dynamic table draws once its rows pass one page: a navigation named for the table. */
const pager = (canvas) => canvas.queryByRole('navigation', { name: 'Students pages' });

/** The header's count, "4 of 27 students"; the table's own range, "1–27 of 27 students", does not match. */
const countText = (canvas, total) => canvas.queryByText(new RegExp(`^\\d+ of ${total} students$`));

/** The list as it opens: All students, all 27, sorted by This week ascending (Needs support first), no count and no pager. */
const expectAllStudents = async (canvas) => {
    await expect(view(canvas, 'All students')).toHaveAttribute('aria-selected', 'true');
    await expect(within(studentsTable(canvas)).getByRole('columnheader', { name: /^This week/ })).toHaveAttribute('aria-sort', 'ascending');
    await expect(bodyRows(canvas)).toHaveLength(27);
    await expect(names(canvas).slice(0, 4)).toEqual(['Dev Patil', 'Kiera Wintervale', 'Noah Turner', 'Omar Aziz']);
    await expect(countText(canvas, 27)).toBeNull();
    await expect(pager(canvas)).toBeNull();
};

/**
 * Students list: a tutor's 27 students on All students, opening with those
 * who need support first (Dev Patil, Kiera Wintervale, Noah Turner, Omar Aziz),
 * followed by On track, then Eligible for reward; each row ends on its last
 * session and an Actions button.
 */
export const StudentsList = {
    name: 'Students list',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Students' })).toBeInTheDocument();
        await expect(canvas.getByText('Everyone you have tutored this semester.')).toBeInTheDocument();
        await expectStudentsSelected(canvas);
        await expectAllStudents(canvas);
        const [dev, kiera] = bodyRows(canvas);
        await expect(dev).toHaveTextContent('Needs support');
        await expect(dev).toHaveTextContent('Mon, Nov 16');
        await expect(kiera).toHaveTextContent('Needs support');
        await expect(kiera).toHaveTextContent('Tue, Nov 17');
        const baxter = within(studentsTable(canvas)).getByRole('button', { name: 'Baxter Ellington' }).closest('tr');
        const milo = within(studentsTable(canvas)).getByRole('button', { name: 'Milo Thorne' }).closest('tr');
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

/**
 * Loading: skeleton rows under the column heads while the list loads, said
 * once to a screen reader; the views and the search wait, disabled.
 */
export const Loading = {
    name: 'Loading',
    args: { state: 'loading' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('Loading students…')).toBeInTheDocument();
        await expect(bodyRows(canvas)).toHaveLength(8);
        await expect(canvas.queryByText('Kiera Wintervale')).toBeNull();
        await expect(canvas.getByRole('searchbox', { name: 'Search students' })).toBeDisabled();
        await expect(pager(canvas)).toBeNull();
    },
};

/**
 * Lead view, 189 students: everyone across the groups Maya leads, the first
 * 50 on page 1 with the table's pager under the rows; Previous is off on page 1.
 */
export const LeadView = {
    name: 'Lead view, 189 students',
    args: { state: 'lead' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('Students across the groups you lead this semester.')).toBeInTheDocument();
        await expect(bodyRows(canvas)).toHaveLength(50);
        await expect(within(studentsTable(canvas)).getByRole('columnheader', { name: /^This week/ })).toHaveAttribute('aria-sort', 'ascending');
        await expect(bodyRows(canvas)[0]).toHaveTextContent('Needs support');
        await expect(canvas.getByText('1–50 of 189 students')).toBeInTheDocument();
        await expect(pager(canvas)).toBeInTheDocument();
        await expect(within(pager(canvas)).getByRole('button', { name: 'Previous' })).toHaveAttribute('aria-disabled', 'true');
        await expect(within(pager(canvas)).getByRole('button', { name: 'Page 4' })).toBeInTheDocument();
    },
};

/**
 * The views: Needs support lists four with a count, Eligible for reward six;
 * All students brings everyone back.
 */
export const SwitchViews = {
    name: 'Test: switch views',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Students' });

        await userEvent.click(view(canvas, 'Needs support'));
        await expect(args.onViewChange).toHaveBeenLastCalledWith('support');
        await expect(names(canvas)).toEqual(['Dev Patil', 'Kiera Wintervale', 'Noah Turner', 'Omar Aziz']);
        await expect(canvas.getByText('4 of 27 students')).toBeInTheDocument();

        await userEvent.click(view(canvas, 'Eligible for reward'));
        await expect(names(canvas)).toEqual(['Amara Okoye', 'Baxter Ellington', 'Caleb Moore', 'Jose Delgado', 'Leah Brooks', 'Luis Morales']);
        await expect(canvas.getByText('6 of 27 students')).toBeInTheDocument();

        await userEvent.click(view(canvas, 'All students'));
        await expectAllStudents(canvas);
    },
};

/**
 * Search narrows the list by name with a count; a search with no match
 * shows the empty state, and its Reset filters clears the search and puts
 * focus back in the search field.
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
        await expect(names(canvas)).toEqual(['Rio Okoye', 'Amara Okoye']);
        await expect(canvas.getByText('2 of 27 students')).toBeInTheDocument();

        await userEvent.clear(field);
        await userEvent.type(field, 'Jaylen');
        await expect(canvas.getByText('No students match “Jaylen”')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Reset filters' }));
        await expect(field).toHaveValue('');
        await expect(field).toHaveFocus();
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
        await canvas.findByText('1–50 of 189 students');

        await userEvent.click(within(pager(canvas)).getByRole('button', { name: 'Next' }));
        await expect(args.onPageChange).toHaveBeenLastCalledWith(2);
        await expect(canvas.getByText('51–100 of 189 students')).toBeInTheDocument();
        await userEvent.click(within(pager(canvas)).getByRole('button', { name: 'Page 4' }));
        await expect(canvas.getByText('151–189 of 189 students')).toBeInTheDocument();
        await expect(bodyRows(canvas)).toHaveLength(39);

        await userEvent.click(view(canvas, 'Needs support'));
        await expect(canvas.getByText('22 of 189 students')).toBeInTheDocument();
        await expect(pager(canvas)).toBeNull();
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
        const milo = within(studentsTable(canvas)).getByRole('button', { name: 'Milo Thorne' }).closest('tr');
        await userEvent.click(within(milo).getByText('Tue, Nov 17'));
        await expect(args.onOpenStudent).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'Milo Thorne' }));

        await userEvent.click(canvas.getByRole('button', { name: 'Actions for Dev Patil' }));
        await expect(args.onStudentActions).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'Dev Patil' }));
        await expect(args.onOpenStudent).toHaveBeenCalledTimes(2);
        await expect(canvas.queryByRole('dialog')).toBeNull();
    },
};

/** On a phone, nothing scrolls sideways, and each student's name and Actions stay in view. */
export const TestFitsPhone = {
    name: 'Test: fits a phone',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectFitsPhone(canvasElement, () => bodyRows(canvas).slice(0, 3).flatMap((row) => within(row).getAllByRole('button')));
    },
};
