import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, DynamicTable, EmptyState, Illustration, PanelOverlay, Table } from '@/components';

import { useRowPanel } from '../../shared/useRowPanel.js';
import { PersonAvatar, row, subtle, titleIn } from '../sessions/panelPieces.jsx';
import SessionsToolbar from '../sessions/SessionsToolbar.jsx';
import { loadingTable, LoadFailed } from '../sessions/tableStates.jsx';
import { monthDay } from '../../toolkit/sessions/slotDates.js';
import { ALL, classOf, classWords, count, findStudent, isPending, schoolOf, sentWord, studentsShown } from './studentModel.js';
import { CLASSES, GROUPS, SCHOOLS } from './studentFixtures.js';
import StudentPanel from './StudentPanel.jsx';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Common actions'];

const ROWS_PER_PAGE = 10;

const DEFAULT_FILTERS = { status: 'active', school: ALL, classId: ALL, group: ALL };

const STATUS_OPTIONS = [{ value: 'active', label: 'Active' }, { value: 'off', label: 'Off the roster' }, { value: ALL, label: 'Everyone' }];
const SCHOOL_OPTIONS = [{ value: ALL, label: 'All schools' }, ...SCHOOLS.map((value) => ({ value, label: value }))];
const GROUP_OPTIONS = [{ value: ALL, label: 'All groups' }, ...GROUPS.map((value) => ({ value, label: value })), { value: 'none', label: 'No group' }];

// Column widths, in steps of the smallest width token: the longest name with its avatar, "Hawthorne Middle",
// "Ms. Whitaker, Grade 7", "Fraction Crew" and "Yesterday". Tutors take the width left.
const WIDTH = {
    name: 'calc(var(--width-500) * 2.75)',
    school: 'calc(var(--width-500) * 2.25)',
    teacher: 'calc(var(--width-500) * 2.5)',
    group: 'calc(var(--width-500) * 1.875)',
    last: 'calc(var(--width-500) * 1.75)',
};

const HEAD = {
    cells: [
        { key: 'name', content: 'Student', isSortable: true, width: WIDTH.name },
        { key: 'school', content: 'School', isSortable: true, width: WIDTH.school },
        { key: 'teacher', content: 'Teacher', isSortable: true, width: WIDTH.teacher },
        { key: 'group', content: 'Group', isSortable: true, width: WIDTH.group },
        { key: 'tutors', content: 'Tutors', minWidth: WIDTH.group },
        { key: 'last', content: 'Last session', isSortable: true, width: WIDTH.last },
    ],
};

/** Under the name: the legal name where it differs, that they are off the roster, or that a request waits on them. */
const underName = (student, requests) => [
    student.legalName && `Legal name ${student.legalName}`,
    student.status === 'left' && 'Left the school',
    student.status === 'removed' && 'Off the roster',
    student.status === 'active' && requests.length > 0 && `${count(requests.length, 'request')} to decide`,
].filter(Boolean).join(' · ') || undefined;

const cellsFor = (student, requests, now) => [
    {
        key: student.name,
        elemBefore: <PersonAvatar name={student.name} />,
        content: <span data-student-id={student.id}>{student.name}</span>,
        secondary: underName(student, requests),
    },
    { key: schoolOf(student), content: schoolOf(student) },
    {
        key: classWords(student.classId),
        content: classWords(student.classId),
        secondary: isPending(student.upcoming?.on, now) ? `${classOf(student.upcoming.classId).teacher} from ${monthDay(student.upcoming.on)}` : undefined,
    },
    { key: student.group ?? '', content: student.group ?? <span style={subtle}>None yet</span> },
    { key: 'tutors', overflow: 'wrap', content: student.tutors.length > 0 ? student.tutors.join(', ') : <span style={subtle}>None yet</span> },
    { key: student.lastSession ?? '', content: student.lastSession ? sentWord(student.lastSession, now) : <span style={subtle}>None yet</span> },
];

/**
 * All students: everyone across the supervisor's schools, found by search or
 * filter. A row opens the student in a floating Panel, with any request that
 * waits on them. With one teacher picked, the line above the table says when
 * that teacher last checked the roster, and emails it to them to check again.
 */
const StudentsTable = ({
    students = [],
    requests = [],
    asked = {},
    now,
    onAskTeacher,
    onOpenRequest,
    onAddStudent,
    defaultFilters,
    defaultSearch = '',
    defaultSelectedId = null,
    isActive = true,
    panelContainer,
    onPanelOpenChange,
    status = 'ready',
    onRetry,
}) => {
    const [host, setHost] = useState(null);
    const [filters, setFilters] = useState({ ...DEFAULT_FILTERS, ...defaultFilters });
    const [search, setSearch] = useState(defaultSearch);
    const [sort, setSort] = useState({ key: 'name', order: 'ascending' });
    const [page, setPage] = useState(1);

    const inView = studentsShown(students, { ...DEFAULT_FILTERS, status: filters.status }, '', sort);
    const shown = studentsShown(students, filters, search, sort);
    const order = shown.map((s) => s.id);
    const requestsFor = (student) => requests.filter((r) => [r.studentId, r.otherId].some((id) => id && findStudent(students, id) === student));

    const panel = useRowPanel({
        host,
        panel: '[data-student-panel]',
        order,
        linkFor: (id) => host?.querySelector(`[data-student-id="${id}"]`)?.closest('a') ?? null,
        fallback: () => titleIn(host),
        defaultSelectedId,
        isActive,
        onStep: (id) => setPage(Math.floor(order.indexOf(id) / ROWS_PER_PAGE) + 1),
    });
    const selected = status === 'ready' ? findStudent(students, panel.selectedId) : null;
    const isPanelOpen = Boolean(selected);
    useEffect(() => { onPanelOpenChange?.(isPanelOpen); }, [isPanelOpen, onPanelOpenChange]);

    const setFilter = (key, value) => {
        setFilters((prev) => {
            const next = { ...prev, [key]: value };
            // A teacher belongs to one school: changing the school lets go of a teacher from another.
            if (key === 'school' && value !== ALL && classOf(prev.classId) && classOf(prev.classId).school !== value) next.classId = ALL;
            return next;
        });
        setPage(1);
        panel.close();
    };
    const reset = () => {
        setFilters((prev) => ({ ...DEFAULT_FILTERS, status: prev.status }));
        setSearch('');
        setPage(1);
    };

    const teacherOptions = [
        { value: ALL, label: 'All teachers' },
        ...CLASSES.filter((c) => filters.school === ALL || c.school === filters.school).map((c) => ({ value: c.id, label: classWords(c.id) })),
    ];
    const isNarrowed = inView.length > 0 && (search.trim() !== '' || ['school', 'classId', 'group'].some((key) => filters[key] !== ALL));
    const roster = classOf(filters.classId);

    const toolbar = (
        <SessionsToolbar
            searchLabel="Search students"
            search={search}
            onSearch={(value) => {
                setSearch(value);
                setPage(1);
            }}
            filters={[
                { key: 'status', label: 'Status', value: filters.status, options: STATUS_OPTIONS, onChange: (value) => setFilter('status', value) },
                { key: 'school', label: 'School', value: filters.school, options: SCHOOL_OPTIONS, isSelected: filters.school !== ALL, onChange: (value) => setFilter('school', value) },
                { key: 'classId', label: 'Teacher', value: filters.classId, options: teacherOptions, isSelected: filters.classId !== ALL, onChange: (value) => setFilter('classId', value) },
                { key: 'group', label: 'Group', value: filters.group, options: GROUP_OPTIONS, isSelected: filters.group !== ALL, onChange: (value) => setFilter('group', value) },
            ]}
            count={isNarrowed ? `${shown.length} of ${inView.length} students` : undefined}
            onReset={shown.length > 0 ? reset : undefined}
        />
    );

    return (
        <div ref={setHost} data-testid="students" style={{ position: 'relative' }}>
            <Table title="All students" isTitleHidden search={toolbar} isLoading={status === 'loading'}>
                {roster && status === 'ready' && (
                    <div data-testid="roster-check" style={{ ...row, flexWrap: 'wrap' }}>
                        <span className="body-sm" style={subtle}>
                            {asked[roster.id]
                                ? `Emailed ${roster.teacher} this roster ${sentWord(asked[roster.id], now).toLowerCase()}. What they report shows in Roster requests.`
                                : `${roster.teacher} ${roster.checkedAt ? `last checked this roster on ${monthDay(roster.checkedAt)}` : 'has not checked this roster yet'}.`}
                        </span>
                        {!asked[roster.id] && (
                            <Button
                                appearance="link"
                                spacing="compact"
                                text={`Email it to ${roster.teacher}`}
                                onClick={() => onAskTeacher?.(roster.id)}
                                data-agent-confirm={`Emails ${roster.teacher} a link to check this roster\nSends to ${roster.email}`}
                            />
                        )}
                    </div>
                )}
                <DynamicTable
                    label="Students"
                    {...(status === 'loading' ? loadingTable(HEAD) : {
                        head: HEAD,
                        rows: shown.map((s) => ({
                            key: s.id,
                            href: `#student-${s.id}`,
                            onOpen: () => panel.show(s.id),
                            linkLabel: `${s.name}, ${classWords(s.classId)}`,
                            cells: cellsFor(s, requestsFor(s), now),
                        })),
                    })}
                    noun="students"
                    rowsPerPage={ROWS_PER_PAGE}
                    page={page}
                    onPageChange={setPage}
                    sortKey={sort.key}
                    sortOrder={sort.order}
                    onSort={({ key, sortOrder }) => setSort({ key, order: sortOrder })}
                    highlightedRowIndex={selected && panel.index >= 0 ? panel.index : undefined}
                    state={{ loading: undefined, error: 'error', ready: inView.length === 0 ? 'empty' : shown.length === 0 ? 'no results' : undefined }[status]}
                    errorView={<LoadFailed what="Students" onRetry={onRetry} />}
                    emptyView={filters.status === 'off' ? (
                        <EmptyState spacing="compact" header="No one is off the roster" description="Students who leave a school or come off a roster show here." />
                    ) : (
                        <EmptyState
                            spacing="compact"
                            image={<Illustration scene="no-students-yet" size={160} />}
                            header="No students yet"
                            description="They come from each school’s roster, or you can add one."
                            primaryAction={onAddStudent && <Button appearance="primary" text="Add student" onClick={onAddStudent} />}
                        />
                    )}
                    noResultsView={(
                        <EmptyState
                            spacing="compact"
                            image={<Illustration scene="no-matches" size={160} />}
                            header="No match"
                            description={search.trim() ? `No student here matches “${search.trim()}”.` : 'No student fits these filters.'}
                            primaryAction={<Button appearance="default" text="Reset filters" onClick={reset} />}
                        />
                    )}
                />
            </Table>
            {host && (
                <PanelOverlay
                    open={isPanelOpen}
                    onOpenChange={(isOpen) => { if (!isOpen) panel.close(); }}
                    placement="end"
                    label="Student"
                    container={panelContainer ?? host}
                    triggerRef={panel.triggerRef}
                >
                    {selected && (
                        <StudentPanel
                            student={selected}
                            requests={requestsFor(selected)}
                            now={now}
                            onOpenRequest={onOpenRequest}
                            onPrevious={panel.previous}
                            onNext={panel.next}
                            onClose={panel.close}
                        />
                    )}
                </PanelOverlay>
            )}
        </div>
    );
};

StudentsTable.propTypes = {
    /** Every student, as `STUDENTS` describes them. */
    students: PropTypes.arrayOf(PropTypes.object),
    /** The requests that wait for a decision: a student with one says so. */
    requests: PropTypes.arrayOf(PropTypes.object),
    /** The rosters emailed to their teacher, by class id, with when. */
    asked: PropTypes.objectOf(PropTypes.string),
    /** The moment it is, in local time. */
    now: PropTypes.string.isRequired,
    /** Called with the class id when its roster is to be emailed to its teacher. */
    onAskTeacher: PropTypes.func,
    /** Called with a request's id from the student's Panel. */
    onOpenRequest: PropTypes.func,
    /** Called from Add student while there are none. */
    onAddStudent: PropTypes.func,
    /** Filters it opens with. */
    defaultFilters: PropTypes.shape({ status: PropTypes.oneOf(['active', 'off', 'all']), school: PropTypes.string, classId: PropTypes.string, group: PropTypes.string }),
    /** Search text it opens with. */
    defaultSearch: PropTypes.string,
    /** The student whose Panel is open at first. */
    defaultSelectedId: PropTypes.string,
    /** False while another tab shows, which closes the Panel. */
    isActive: PropTypes.bool,
    /** The positioned element the Panel floats over; its own box when left out. */
    panelContainer: PropTypes.object,
    /** Called with whether the Panel is open when that changes. */
    onPanelOpenChange: PropTypes.func,
    /** Whether the students are ready, on their way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after they failed to load. */
    onRetry: PropTypes.func,
};

export default StudentsTable;
