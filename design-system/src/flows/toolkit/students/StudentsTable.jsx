import React, { useEffect, useRef, useState } from 'react';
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
    Illustration,
    Table,
} from '@/components';

import { STUDENTS_PAGE_SIZE } from './fixtures.js';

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
    needs: { text: 'Needs support', appearance: 'warning', icon: 'circle-info', rank: 0 },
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

/** What each column sorts a student by: the cell's `key`, which the table sorts on. */
const SORT_VALUE = {
    week: (s) => `${STATUS[s.status]?.rank ?? ON_TRACK_RANK} ${s.name}`,
    last: (s) => `${s.lastSort} ${s.name}`,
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
                        <Avatar initials={student.initials} size={24} />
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
            { key: SORT_VALUE.last(student), content: <span className="body-sm" style={tabular}>{student.last}</span> },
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
 * combine; once either narrows the list a count says how many are listed.
 * The table sorts the whole list and pages it past 50 students.
 */
const StudentsTable = ({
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
    const view = VIEWS.find((v) => v.key === viewKey) ?? VIEWS[0];

    // One status, mounted in every state: loading, then loaded once it has been loading. A list that opens loaded says nothing.
    const [hasLoaded, setHasLoaded] = useState(false);
    const [wasLoading, setWasLoading] = useState(isLoading);
    if (isLoading !== wasLoading) {
        setWasLoading(isLoading);
        if (!isLoading) setHasLoaded(true);
    }
    const [hasRows, setHasRows] = useState(!isLoading);
    if (!isLoading && !hasRows) setHasRows(true);
    let status = '';
    if (isLoading) status = 'Loading students…';
    else if (hasLoaded) status = 'Students loaded';

    const searchRef = useRef(null);
    const focusSearch = useRef(false);
    useEffect(() => {
        if (!focusSearch.current) return;
        focusSearch.current = false;
        searchRef.current?.focus();
    });

    const query = search.trim().toLowerCase();
    const listed = students.filter((s) => view.includes(s) && (!query || s.name.toLowerCase().includes(query)));
    const isNarrowed = view.key !== 'all' || Boolean(query);
    const noMatch = !isLoading && isNarrowed && listed.length === 0;
    const rows = isLoading ? SKELETON_ROWS : listed.map((s) => studentRow(s, { onOpenStudent, onStudentActions }));

    // The empty state's Reset filters unmounts as it is pressed, so focus goes to the search field.
    const resetFilters = () => {
        focusSearch.current = true;
        setView('all');
        setSearch('');
        setPage(1);
    };

    return (
        <Table
            data-testid="students-list"
            title="Student list"
            isTitleHidden
            views={(
                <Tabs appearance="pill" value={view.key} onValueChange={restart(setView)} aria-label="Student views">
                    {VIEWS.map((v) => <Tabs.Tab key={v.key} value={v.key} disabled={isLoading}>{v.label}</Tabs.Tab>)}
                </Tabs>
            )}
            search={(
                <SearchField
                    placeholder="Search students"
                    spacing="compact"
                    value={search}
                    onValueChange={restart(setSearch)}
                    // Off only while there is nothing to search yet: a reload must not cut someone off.
                    disabled={isLoading && !hasRows}
                    inputRef={searchRef}
                />
            )}
            count={isNarrowed && !isLoading && !noMatch ? `${listed.length} of ${students.length} students` : undefined}
            hasNoMatches={noMatch}
        >
            <VisuallyHidden role="status">{status}</VisuallyHidden>
            <DynamicTable
                isEndFrozen={!isLoading}
                label="Students"
                noun="students"
                head={headOf(!isLoading)}
                rows={rows}
                size={48}
                rowsPerPage={isLoading ? undefined : pageSize}
                page={page}
                onPageChange={setPage}
                onSort={() => setPage(1)}
                state={noMatch ? 'no results' : undefined}
                // A view with no one in it and no search falls back to the table's own no-results view.
                noResultsView={query ? (
                    <EmptyState
                        spacing="compact"
                        image={<Illustration scene="no-matches" size={160} />}
                        header={`No students match “${search.trim()}”`}
                        description="Try another search or reset the filters."
                        primaryAction={<Button appearance="default" text="Reset filters" onClick={resetFilters} />}
                    />
                ) : undefined}
            />
        </Table>
    );
};

const studentShape = PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    initials: PropTypes.string.isRequired,
    status: PropTypes.oneOf(['needs', 'reward', null]),
    last: PropTypes.string.isRequired,
    lastSort: PropTypes.number.isRequired,
});

StudentsTable.propTypes = {
    /** Everyone tutored this semester: `{ id, name, initials, status, last, lastSort }`, `status` being `needs`, `reward` or `null` (On track). */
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
    /** Called with the page the table's pager asks for, and with 1 when a view, search or sort starts the list again. */
    onPageChange: PropTypes.func,
    /** How many students a page lists. */
    pageSize: PropTypes.number,
    /** A row or a student's name: called with the student. */
    onOpenStudent: PropTypes.func,
    /** A row's Actions button: called with the student. */
    onStudentActions: PropTypes.func,
};

export { StudentsTable, StudentsTable as StudentsList };
export default StudentsTable;
