import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

import { Button, DynamicTable, EmptyState, Illustration, PanelOverlay, StatusTag, Table } from '@/components';
import { usePageNarrow } from '@/lib/pageWidth';

import { useRowPanel } from '../../shared/useRowPanel.js';
import { formatTime } from '../../shared/sessionTimes.js';
import { dateLabel, dayOf, mondayOf, SHORT_WEEKDAYS, toDate, weekLabel } from '../../toolkit/sessions/slotDates.js';
import { SCOPE_OPTIONS } from './fixtures.js';
import { PersonAvatar, row, titleIn } from './panelPieces.jsx';
import { PROGRESS } from './reflectionFixtures.js';
import ReflectionPanel from './ReflectionPanel.jsx';
import SessionsToolbar from './SessionsToolbar.jsx';
import { loadingTable, LoadFailed } from './tableStates.jsx';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Read-only'];

const ALL = 'all';
const ROWS_PER_PAGE = 12;
const FIRST_SORT = { key: 'submitted', order: 'descending' };

// Column widths, in steps of the smallest width token: the longest name with its avatar, "Wed, Nov 18, 12:50 PM",
// "Wed 12:22 PM", "4 of 5". Students takes the width left.
const WIDTH = {
    tutor: 'calc(var(--width-500) * 2.25)',
    session: 'calc(var(--width-500) * 2.25)',
    submitted: 'calc(var(--width-500) * 1.75)',
    rating: 'calc(var(--width-500) * 1.375)',
};

const HEAD = {
    cells: [
        { key: 'tutor', content: 'Tutor', isSortable: true, width: WIDTH.tutor },
        { key: 'session', content: 'Session', isSortable: true, width: WIDTH.session },
        { key: 'submitted', content: 'Submitted', isSortable: true, width: WIDTH.submitted },
        { key: 'rating', content: 'Session went', isSortable: true, width: WIDTH.rating },
        { key: 'students', content: 'Students', minWidth: WIDTH.tutor },
    ],
};

// On a phone the last column is pinned, so who needs support stays in view; the session goes under its tutor.
const NARROW_HEAD = {
    cells: HEAD.cells
        .filter(({ key }) => key !== 'session')
        .map((cell) => (cell.key === 'students' ? { key: cell.key, content: cell.content, width: WIDTH.submitted } : cell)),
};

const SORTS = {
    tutor: (a, b) => a.tutor.localeCompare(b.tutor, undefined, { sensitivity: 'base' }),
    session: (a, b) => a.sessionAt.localeCompare(b.sessionAt),
    submitted: (a, b) => a.submittedAt.localeCompare(b.submittedAt),
    rating: (a, b) => a.rating - b.rating,
};

const PROGRESS_WORDS = {
    'Needs support': (count) => (count === 1 ? 'needs support' : 'need support'),
    'On track': () => 'on track',
    'Ahead of goal': () => 'ahead',
};

/** "1 needs support, 2 on track". */
const studentsLine = (students) => PROGRESS
    .map((progress) => [students.filter((student) => student.progress === progress).length, progress])
    .filter(([count]) => count > 0)
    .map(([count, progress]) => `${count} ${PROGRESS_WORDS[progress](count)}`)
    .join(', ');

/** "Wed 3:22 PM". */
const weekdayTime = (iso) => `${SHORT_WEEKDAYS[toDate(iso).getDay()]} ${formatTime(iso)}`;

const matches = (reflection, query) => [reflection.tutor, reflection.school, reflection.note, ...reflection.students.map((student) => student.name)]
    .some((text) => text.toLowerCase().includes(query));

/**
 * Reflections: what tutors submitted after their sessions, to read. One row
 * each, newest first, with who needs support counted first; a row opens the
 * whole reflection in a Panel. One that raised a concern says so and leads to
 * its escalation.
 */
const ReflectionsTable = ({
    reflections = [],
    now,
    defaultFilters,
    defaultSearch = '',
    defaultSelectedId = null,
    isActive = true,
    panelContainer,
    onPanelOpenChange,
    onOpenEscalation,
    status = 'ready',
    onRetry,
}) => {
    const isNarrow = usePageNarrow();
    const head = isNarrow ? NARROW_HEAD : HEAD;
    const [host, setHost] = useState(null);
    const firstFilters = { scope: 'mine', school: ALL, week: mondayOf(dayOf(toDate(now))) };
    const [filters, setFilters] = useState({ ...firstFilters, ...defaultFilters });
    const [search, setSearch] = useState(defaultSearch);
    const [sort, setSort] = useState(FIRST_SORT);
    const [page, setPage] = useState(1);

    const base = reflections.filter((r) => (filters.scope === ALL || r.isMine) && mondayOf(r.sessionAt.slice(0, 10)) === filters.week);
    const shown = useMemo(() => {
        const query = search.trim().toLowerCase();
        const rows = base.filter((r) => (filters.school === ALL || r.school === filters.school) && (!query || matches(r, query)));
        const compare = SORTS[sort.key];
        return compare && sort.order !== 'none' ? [...rows].sort((a, b) => compare(a, b) * (sort.order === 'descending' ? -1 : 1)) : rows;
        // eslint-disable-next-line react-hooks/exhaustive-deps -- `base` follows the reflections and the filters
    }, [reflections, filters, search, sort]);
    const order = shown.map((r) => r.id);

    const linkFor = (id) => host?.querySelector(`[data-reflection-id="${id}"]`)?.closest('a') ?? null;
    const panel = useRowPanel({
        host,
        panel: '[data-reflection-panel]',
        order,
        linkFor,
        fallback: () => titleIn(host),
        defaultSelectedId,
        isActive,
        onStep: (id) => setPage(Math.floor(order.indexOf(id) / ROWS_PER_PAGE) + 1),
    });
    const selected = status === 'ready' ? reflections.find((r) => r.id === panel.selectedId) ?? null : null;
    const isPanelOpen = Boolean(selected);
    useEffect(() => { onPanelOpenChange?.(isPanelOpen); }, [isPanelOpen, onPanelOpenChange]);

    const setFilter = (key, value) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
        setPage(1);
        panel.close();
    };
    const reset = () => {
        setFilters((prev) => ({ ...prev, school: ALL }));
        setSearch('');
        setPage(1);
    };

    const weekOptions = useMemo(() => [...new Set([firstFilters.week, ...reflections.map((r) => mondayOf(r.sessionAt.slice(0, 10)))])]
        .sort((a, b) => b.localeCompare(a))
        .map((monday) => ({ value: monday, label: weekLabel(monday) })), [reflections, firstFilters.week]);
    const schools = useMemo(() => [...new Set(reflections.map((r) => r.school))].sort((a, b) => a.localeCompare(b)), [reflections]);
    const isNarrowed = (search.trim() !== '' || filters.school !== ALL) && base.length > 0;

    const toolbar = (
        <SessionsToolbar
            searchLabel="Search reflections"
            search={search}
            onSearch={(value) => {
                setSearch(value);
                setPage(1);
            }}
            filters={[
                { key: 'scope', label: 'Scope', value: filters.scope, options: SCOPE_OPTIONS, onChange: (value) => setFilter('scope', value) },
                {
                    key: 'school',
                    label: 'School',
                    value: filters.school,
                    options: [{ value: ALL, label: 'All schools' }, ...schools.map((school) => ({ value: school, label: school }))],
                    isSelected: filters.school !== ALL,
                    isSearchable: true,
                    onChange: (value) => setFilter('school', value),
                },
                { key: 'week', label: 'Week', value: filters.week, options: weekOptions, onChange: (value) => setFilter('week', value) },
            ]}
            count={isNarrowed ? `${shown.length} of ${base.length} reflections` : undefined}
            onReset={shown.length > 0 ? reset : undefined}
        />
    );

    const overlay = (
        <PanelOverlay
            open={isPanelOpen}
            onOpenChange={(isOpen) => { if (!isOpen) panel.close(); }}
            placement="end"
            label="Reflection"
            container={panelContainer ?? host}
            triggerRef={panel.triggerRef}
        >
            {selected && (
                <ReflectionPanel
                    reflection={selected}
                    onOpenEscalation={onOpenEscalation ? () => onOpenEscalation(selected.escalationId) : undefined}
                    onPrevious={panel.previous}
                    onNext={panel.next}
                    onClose={panel.close}
                />
            )}
        </PanelOverlay>
    );

    return (
        <div ref={setHost} data-testid="reflections" style={{ position: 'relative' }}>
            <Table title="Reflections" isTitleHidden search={toolbar} isLoading={status === 'loading'}>
                <DynamicTable
                    label={`Reflections, ${weekLabel(filters.week)}`}
                    noun="reflections"
                    isEndFrozen
                    {...(status === 'loading' ? loadingTable(head) : {
                        head,
                        rows: shown.map((r) => ({
                            key: r.id,
                            href: `#reflection-${r.id}`,
                            onOpen: () => panel.show(r.id),
                            linkLabel: `${r.tutor}, ${r.school}, ${dateLabel(toDate(r.sessionAt))}, ${formatTime(r.sessionAt)}`,
                            cells: [
                                {
                                    key: r.tutor,
                                    elemBefore: <PersonAvatar name={r.tutor} />,
                                    content: <span data-reflection-id={r.id}>{r.tutor}</span>,
                                    secondary: isNarrow ? `${weekdayTime(r.sessionAt)} · ${r.school}` : undefined,
                                },
                                ...(isNarrow ? [] : [{ key: r.sessionAt, content: weekdayTime(r.sessionAt), secondary: r.school }]),
                                { key: r.submittedAt, content: weekdayTime(r.submittedAt), secondary: r.editedAt ? `Edited ${weekdayTime(r.editedAt)}` : undefined },
                                { key: r.rating, content: `${r.rating} of 5` },
                                {
                                    key: 'students',
                                    overflow: 'wrap',
                                    content: (
                                        <span style={{ ...row, flexWrap: 'wrap', rowGap: 'var(--stack-sm)' }}>
                                            <span>{studentsLine(r.students)}</span>
                                            {r.escalationId && <StatusTag appearance="warning">Escalated</StatusTag>}
                                        </span>
                                    ),
                                },
                            ],
                        })),
                    })}
                    rowsPerPage={ROWS_PER_PAGE}
                    page={page}
                    onPageChange={setPage}
                    sortKey={sort.key}
                    sortOrder={sort.order}
                    onSort={({ key, sortOrder }) => setSort({ key, order: sortOrder })}
                    highlightedRowIndex={selected && panel.index >= 0 ? panel.index : undefined}
                    state={{ loading: undefined, error: 'error', ready: base.length === 0 ? 'empty' : shown.length === 0 ? 'no results' : undefined }[status]}
                    errorView={<LoadFailed what="Reflections" onRetry={onRetry} />}
                    emptyView={(
                        <EmptyState
                            spacing="compact"
                            header="No reflections submitted yet"
                            description={`Tutors’ reflections from ${weekLabel(filters.week)} show here once they submit them.`}
                        />
                    )}
                    noResultsView={(
                        <EmptyState
                            spacing="compact"
                            image={<Illustration scene="no-matches" size={160} />}
                            header={`No match in ${weekLabel(filters.week)}`}
                            description={search.trim() ? `No reflection has “${search.trim()}” in its tutor, school, students or note.` : undefined}
                            primaryAction={<Button appearance="default" text="Reset filters" onClick={reset} />}
                        />
                    )}
                />
            </Table>
            {host && (panelContainer ? createPortal(overlay, panelContainer) : overlay)}
        </div>
    );
};

ReflectionsTable.propTypes = {
    /** Every submitted reflection, as `REFLECTIONS` describes them. */
    reflections: PropTypes.arrayOf(PropTypes.object),
    /** The moment it is, in local time. */
    now: PropTypes.string.isRequired,
    /** Filters it opens with: `scope`, `school` and `week` (its Monday, as `YYYY-MM-DD`). */
    defaultFilters: PropTypes.shape({ scope: PropTypes.oneOf(['mine', 'all']), school: PropTypes.string, week: PropTypes.string }),
    /** Search text it opens with. */
    defaultSearch: PropTypes.string,
    /** The reflection whose Panel is open at first. */
    defaultSelectedId: PropTypes.string,
    /** False while another tab shows, which closes the Panel. */
    isActive: PropTypes.bool,
    /** The positioned element the Panel floats over; its own box when left out. */
    panelContainer: PropTypes.object,
    /** Called with whether the Panel is open when that changes. */
    onPanelOpenChange: PropTypes.func,
    /** Called with the escalation's id from "Open escalation". */
    onOpenEscalation: PropTypes.func,
    /** Whether the reflections are ready, on their way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after they failed to load. */
    onRetry: PropTypes.func,
};

export default ReflectionsTable;
