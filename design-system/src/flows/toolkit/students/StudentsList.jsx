import React, { useState } from 'react';
import PropTypes from 'prop-types';

import {
    Avatar,
    Button,
    DynamicTable,
    EmptyState,
    IconButton,
    SearchField,
    Skeleton,
    StatusTag,
    Tabs,
    VisuallyHidden,
} from '@/components';
import { Table } from '@/templates';

import { STUDENTS_PAGE_SIZE } from './fixtures.js';
import StudentsPager from './StudentsPager.jsx';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Navigation', 'Search', 'Loading', 'Empty', 'Overflow'];

/** The views over the list: which students it shows. */
export const VIEWS = [
    { key: 'all', label: 'All students', includes: () => true },
    { key: 'support', label: 'Needs support', includes: (s) => s.status === 'needs' },
    { key: 'reward', label: 'Eligible for reward', includes: (s) => s.status === 'reward' },
];

/** How a student's week stands, as its tag; On track is plain text. */
const STATUS = {
    needs: { text: 'Needs support', appearance: 'warning', icon: 'circle-exclamation', rank: 0 },
    reward: { text: 'Eligible for reward', appearance: 'success', icon: 'circle-check', rank: 2 },
};
const ON_TRACK_RANK = 1;

const subtle = { color: 'var(--ds-text-subtle)' };
const tabular = { fontVariantNumeric: 'tabular-nums' };
const inline = { display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-md)', minWidth: 0 };

/** A value the caller may hold (`value` with `onChange`), or the list holds itself from `initial`. */
const useControllable = (value, initial, onChange) => {
    const [own, setOwn] = useState(initial);
    const isControlled = value !== undefined;
    const set = (next) => {
        if (!isControlled) setOwn(next);
        onChange?.(next);
    };
    return [isControlled ? value : own, set];
};

// Every column but Student sets a width, so the name takes the room left: a
// tag, a date, and one compact icon button.
const WIDTH = {
    week: 'var(--width-1400)',
    last: 'calc(var(--width-500) * 1.75)',
    actions: 'calc(var(--width-500) / 2)',
};

const headOf = (isSortable) => ({
    cells: [
        { key: 'student', content: 'Student', isSortable },
        { key: 'week', content: 'This week', isSortable, width: WIDTH.week },
        { key: 'last', content: 'Last session', isSortable, width: WIDTH.last },
        { key: 'actions', content: 'Actions', isLabelHidden: true, width: WIDTH.actions },
    ],
});

/** What each column sorts a student by. */
const SORT_VALUE = {
    student: (s) => s.name,
    week: (s) => `${STATUS[s.status]?.rank ?? ON_TRACK_RANK} ${s.name}`,
    last: (s) => `${s.lastSort} ${s.name}`,
};

/** The whole list in the asked order, before it is cut into pages. */
const sortStudents = (students, { key, order }) => {
    const value = SORT_VALUE[key];
    if (!value || order === 'none') return students;
    const direction = order === 'descending' ? -1 : 1;
    return [...students].sort((a, b) => value(a).localeCompare(value(b), undefined, { numeric: true, sensitivity: 'base' }) * direction);
};

/**
 * A student's row: initials and name, how their week stands, their last
 * session, and the row action. The row and the name open the student; the
 * row action does not.
 */
const studentRow = (student, { onOpenStudent, onStudentActions }) => {
    const status = STATUS[student.status];
    const open = () => onOpenStudent?.(student);
    return {
        key: student.id,
        onClick: open,
        cells: [
            {
                key: student.name,
                content: (
                    <span style={inline}>
                        <Avatar initials={student.initials} color={student.color} size={24} />
                        <Button appearance="link" text={student.name} onClick={(event) => { event.stopPropagation(); open(); }} />
                    </span>
                ),
            },
            {
                key: SORT_VALUE.week(student),
                content: status
                    ? <StatusTag appearance={status.appearance} iconBefore={status.icon}>{status.text}</StatusTag>
                    : <span className="body-sm" style={subtle}>On track</span>,
            },
            { key: student.lastSort, content: <span className="body-sm" style={tabular}>{student.last}</span> },
            {
                key: 'actions',
                align: 'end',
                content: (
                    <IconButton
                        icon="ellipsis"
                        label={`Actions for ${student.name}`}
                        tooltip="Actions"
                        appearance="subtle"
                        spacing="compact"
                        onClick={(event) => { event.stopPropagation(); onStudentActions?.(student); }}
                    />
                ),
            },
        ],
    };
};

/** The rows the list draws while it loads: a bar in each cell, nothing to press. */
const SKELETON_ROWS = Array.from({ length: 8 }, (_, index) => ({
    key: `loading-${index}`,
    cells: [
        {
            key: 'student',
            content: (
                <span style={inline}>
                    <Skeleton shape="circle" width="var(--control-sm)" />
                    <Skeleton shape="text" width="var(--width-1400)" />
                </span>
            ),
        },
        { key: 'week', content: <Skeleton shape="text" width="var(--width-1000)" /> },
        { key: 'last', content: <Skeleton shape="text" width="var(--width-500)" /> },
        { key: 'actions', content: null },
    ],
}));

/**
 * The Students list: everyone a tutor has tutored this semester, one row per
 * student with how their week stands and their last session. Pill views
 * (All students, Needs support, Eligible for reward) and a search by name
 * combine; once either narrows the list a count says how many are listed,
 * and a view adds Reset filters. Past 50 students the list pages.
 */
const StudentsList = ({
    students = [],
    isLoading = false,
    view: viewProp,
    onViewChange,
    search: searchProp,
    defaultSearch = '',
    onSearchChange,
    page: pageProp,
    onPageChange,
    pageSize = STUDENTS_PAGE_SIZE,
    onOpenStudent,
    onStudentActions,
}) => {
    const [page, setPage] = useControllable(pageProp, 1, onPageChange);
    // A new view, search or sort starts the list again from its first page.
    const restart = (change) => (next) => {
        change(next);
        setPage(1);
    };
    const [viewKey, setView] = useControllable(viewProp, 'all', onViewChange);
    const [search, setSearch] = useControllable(searchProp, defaultSearch, onSearchChange);
    const [sort, setSort] = useState({ key: 'none', order: 'none' });
    const view = VIEWS.find((v) => v.key === viewKey) ?? VIEWS[0];

    const query = search.trim().toLowerCase();
    const listed = students.filter((s) => view.includes(s) && (!query || s.name.toLowerCase().includes(query)));
    const isNarrowed = view.key !== 'all' || Boolean(query);
    const noMatch = !isLoading && isNarrowed && listed.length === 0;
    const sorted = sortStudents(listed, sort);
    const first = (page - 1) * pageSize;
    const rows = isLoading ? SKELETON_ROWS : sorted.slice(first, first + pageSize).map((s) => studentRow(s, { onOpenStudent, onStudentActions }));

    const resetFilters = () => {
        setView('all');
        setSearch('');
        setPage(1);
    };

    // Composed in the search slot because the Section offers Reset filters only for its own filter triggers,
    // and here the view is what filters: the count follows the search, and a view adds Reset filters after it.
    const tools = (
        <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', flexWrap: 'wrap' }}>
            <SearchField placeholder="Search students" spacing="compact" value={search} onValueChange={restart(setSearch)} />
            {isNarrowed && !isLoading && !noMatch ? (
                <span className="body-sm" role="status" style={{ ...subtle, ...tabular }}>
                    {`${listed.length} of ${students.length} students`}
                </span>
            ) : null}
            {view.key !== 'all' && !isLoading && !noMatch ? (
                <Button appearance="subtle" text="Reset filters" onClick={resetFilters} />
            ) : null}
        </span>
    );

    return (
        <Table
            data-testid="students-list"
            title="Student list"
            isTitleHidden
            views={(
                <Tabs appearance="pill" activeKey={view.key} onSelect={restart(setView)} aria-label="Student views">
                    {VIEWS.map((v) => <Tabs.Tab key={v.key} eventKey={v.key}>{v.label}</Tabs.Tab>)}
                </Tabs>
            )}
            search={tools}
        >
            {isLoading ? <VisuallyHidden role="status">Loading students…</VisuallyHidden> : null}
            <DynamicTable
                label="Students"
                head={headOf(!isLoading)}
                rows={rows}
                size={48}
                sortKey={sort.key}
                sortOrder={sort.order}
                onSort={({ key, sortOrder }) => restart(setSort)({ key, order: sortOrder })}
                state={noMatch ? 'no results' : undefined}
                aria-busy={isLoading ? 'true' : undefined}
                noResultsView={(
                    <EmptyState
                        spacing="compact"
                        header={`No students match “${search.trim()}”`}
                        description="Try another search or reset the filters."
                        primaryAction={<Button appearance="default" text="Reset filters" onClick={resetFilters} />}
                    />
                )}
            />
            {isLoading || noMatch ? null : (
                <StudentsPager total={listed.length} page={page} pageSize={pageSize} onPageChange={setPage} />
            )}
        </Table>
    );
};

const studentShape = PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    initials: PropTypes.string.isRequired,
    color: PropTypes.string,
    status: PropTypes.oneOf(['needs', 'reward', null]),
    last: PropTypes.string.isRequired,
    lastSort: PropTypes.number.isRequired,
});

StudentsList.propTypes = {
    /** Everyone tutored this semester: `{ id, name, initials, color, status, last, lastSort }`, `status` being `needs`, `reward` or `null` (On track). */
    students: PropTypes.arrayOf(studentShape),
    /** The list is on its way: skeleton rows under the column heads. */
    isLoading: PropTypes.bool,
    /** The view, `all`, `support` or `reward`. When omitted, the list manages its own. */
    view: PropTypes.oneOf(VIEWS.map((v) => v.key)),
    /** Called with the view's key when the tutor picks another. */
    onViewChange: PropTypes.func,
    /** The search by name. When omitted, the list manages its own. */
    search: PropTypes.string,
    /** The search the list starts with when it manages its own. */
    defaultSearch: PropTypes.string,
    /** Called with the search text on every edit. */
    onSearchChange: PropTypes.func,
    /** The page shown, from 1. When omitted, the list manages its own. */
    page: PropTypes.number,
    /** Called with the page the pager asks for. */
    onPageChange: PropTypes.func,
    /** How many students a page lists. */
    pageSize: PropTypes.number,
    /** A row or a student's name: called with the student. */
    onOpenStudent: PropTypes.func,
    /** A row's Actions button: called with the student. */
    onStudentActions: PropTypes.func,
};

export { StudentsList };
export default StudentsList;
