import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

import {
    Button,
    DynamicTable,
    EmptyState,
    IconButton,
    Illustration,
    PanelOverlay,
    Section,
    Skeleton,
    StatusTag,
} from '@/components';
import { usePageNarrow } from '@/lib/pageWidth';

import './Schedule.scss';
import { useRowPanel } from '../../shared/useRowPanel.js';
import { formatTime } from '../../shared/sessionTimes.js';
import { dateLabel, dateOf, dayOf, mondayOf, toDate, SHORT_WEEKDAYS } from '../../toolkit/sessions/slotDates.js';
import { SCOPE_OPTIONS } from './fixtures.js';
import { Person, row, titleIn } from './panelPieces.jsx';
import ScheduleDay from './ScheduleDay.jsx';
import ScheduleWeek from './ScheduleWeek.jsx';
import SessionPanel from './SessionPanel.jsx';
import SessionsToolbar from './SessionsToolbar.jsx';
import { loadingTable, LoadFailed } from './tableStates.jsx';
import {
    ALL,
    byNeed,
    comingTo,
    dayOfSession,
    DEFAULT_FILTERS,
    factsFor,
    hasEnded,
    inRange,
    keptBy,
    leadOf,
    mostAtOnce,
    needOf,
    rangeLabel,
    stepRange,
} from './scheduleModel.js';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Common actions'];

const ROWS_PER_PAGE = 12;

const VIEW_OPTIONS = [
    { value: 'week', label: 'Week', description: 'Sessions by hour' },
    { value: 'day', label: 'Day', description: 'Every session by the clock' },
    { value: 'table', label: 'Table', description: 'The week as a list, what needs you first' },
];

const SHOW_OPTIONS = [
    { value: ALL, label: 'All' },
    { value: 'needs-you', label: 'Needs you', description: 'No lead, a call-off to decide or short of tutors' },
    { value: 'canceled', label: 'Canceled' },
];

// Column widths, in steps of the smallest width token: "Thu 12:50 PM", the longest status, "5 of 5".
const WIDTH = {
    starts: 'calc(var(--width-500) * 1.75)',
    status: 'calc(var(--width-500) * 1.5)',
    tutors: 'calc(var(--width-500) * 1.125)',
};

const HEAD = {
    cells: [
        { key: 'school', content: 'School' },
        { key: 'starts', content: 'Starts', width: WIDTH.starts },
        { key: 'status', content: 'Status', width: WIDTH.status },
        { key: 'teacher', content: 'Teacher' },
        { key: 'tutors', content: 'Tutors', width: WIDTH.tutors },
        { key: 'lead', content: 'Lead' },
    ],
};

// On a phone the last column is pinned, so what a session needs goes there; when it starts goes under its school.
const NARROW_HEAD = {
    cells: ['school', 'teacher', 'tutors', 'lead', 'status'].map((key) => HEAD.cells.find((cell) => cell.key === key)),
};

const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** A range in one line: "16 sessions at 11 schools · up to 4 at once". */
const sumUp = (sessions) => {
    const running = sessions.filter((session) => !session.canceled);
    const canceled = sessions.length - running.length;
    return [
        `${count(running.length, 'session')} at ${count(new Set(running.map((session) => session.school)).size, 'school')}`,
        ...(running.length > 1 ? [`up to ${mostAtOnce(running)} at once`] : []),
        ...(canceled > 0 ? [`${canceled} canceled`] : []),
    ].join(' · ');
};

/** Where a session stands, for its row: what it needs, or whether it ran. */
const StatusCell = ({ session, need, now }) => {
    if (session.canceled) return <StatusTag>Canceled</StatusTag>;
    if (need) return <StatusTag appearance="warning">{need.text}</StatusTag>;
    const isOn = !hasEnded(session, now) && toDate(session.startsAt) <= toDate(now);
    return <span style={{ color: 'var(--ds-text-subtle)' }}>{hasEnded(session, now) ? 'Ended' : isOn ? 'Now' : 'Upcoming'}</span>;
};

StatusCell.propTypes = {
    session: PropTypes.object.isRequired,
    need: PropTypes.shape({ text: PropTypes.string }),
    now: PropTypes.string.isRequired,
};

const NO_DECISIONS = { decided: {}, leadsMade: {} };

/**
 * Schedule: every session of a week or a day, for a supervisor who looks for
 * what is about to go wrong. The week counts sessions by hour and names only
 * the ones that need them; an hour opens its day by the clock; the table lists
 * the week with what needs them first. A session opens in a Panel, where they
 * make a lead or go on to decide its call-off.
 *
 * What a session needs follows the decisions made in Approvals: both read the
 * same ones.
 */
const Schedule = ({
    sessions = [],
    callOffs = [],
    decisions = NO_DECISIONS,
    now,
    defaultView = 'week',
    defaultDay,
    defaultFilters,
    defaultSearch = '',
    defaultSelectedId = null,
    openRequest,
    isActive = true,
    panelContainer,
    onPanelOpenChange,
    onDecideCallOff,
    onOpenSession,
    status = 'ready',
    onRetry,
}) => {
    const today = dayOf(toDate(now));
    const isNarrow = usePageNarrow();
    const [host, setHost] = useState(null);
    const [view, setView] = useState(defaultView);
    const [day, setDay] = useState(defaultDay ?? today);
    const [filters, setFilters] = useState({ ...DEFAULT_FILTERS, ...defaultFilters });
    const [search, setSearch] = useState(defaultSearch);
    const [page, setPage] = useState(1);

    const { decided, leadsMade, makeLead } = decisions;
    const waiting = useMemo(() => callOffs.filter((request) => !decided[request.id]), [callOffs, decided]);
    // A session's call-off, decided or not, and the tutor made lead since.
    const factsOf = (session) => factsFor(session, callOffs, leadsMade);
    const needs = (session) => needOf(session, { waiting, leadName: factsOf(session).leadName, now });

    const range = inRange(sessions, view, day);
    const base = keptBy(range, { ...DEFAULT_FILTERS, scope: filters.scope }, '', needs);
    const kept = keptBy(range, filters, search, needs);
    const ordered = view === 'table' ? byNeed(kept, needs, now) : kept;
    const order = ordered.map((session) => session.id);
    const label = rangeLabel(view, day);

    const linkFor = (id) => {
        const el = host?.querySelector(`[data-session-id="${id}"]`);
        return el?.closest('a, button') ?? null;
    };
    const pageOf = (id) => Math.floor(Math.max(0, order.indexOf(id)) / ROWS_PER_PAGE) + 1;
    const panel = useRowPanel({
        host,
        panel: '[data-session-panel]',
        order,
        linkFor,
        fallback: () => titleIn(host),
        defaultSelectedId,
        isActive,
        onStep: (id) => setPage(pageOf(id)),
    });
    const selected = status === 'ready' ? sessions.find((session) => session.id === panel.selectedId) ?? null : null;
    const isPanelOpen = Boolean(selected);
    useEffect(() => { onPanelOpenChange?.(isPanelOpen); }, [isPanelOpen, onPanelOpenChange]);

    // An escalation asks for its session: whatever hides it is cleared, and its week shows behind the Panel.
    const askedFor = openRequest?.at;
    useEffect(() => {
        const session = askedFor && sessions.find((s) => s.id === openRequest.id);
        if (!session) return;
        setDay(dayOfSession(session));
        setView('day');
        setSearch('');
        setFilters({ ...DEFAULT_FILTERS, scope: session.tutors.some((tutor) => tutor.isMine) ? filters.scope : ALL });
        panel.showFromAfar(session.id);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each ask
    }, [askedFor]);

    const go = (change) => {
        change();
        setPage(1);
        panel.close();
    };
    const setFilter = (key, value) => go(() => setFilters((prev) => ({ ...prev, [key]: value })));
    const reset = () => go(() => {
        setSearch('');
        setFilters((prev) => ({ ...DEFAULT_FILTERS, scope: prev.scope }));
    });
    const openHour = (at, hour) => {
        go(() => {
            setDay(at);
            setView('day');
        });
        // The hour's first session, where the eye already is.
        panel.focusNext.current = () => host?.querySelector(`[data-starts-hour="${at} ${hour}"]`) ?? null;
    };
    const open = (session, from) => panel.show(session.id, from);

    const schools = useMemo(() => [...new Set(sessions.map((session) => session.school))].sort((a, b) => a.localeCompare(b)), [sessions]);
    const isFiltered = filters.school !== ALL || filters.show !== ALL;
    const isNarrowed = (isFiltered || search.trim() !== '') && base.length > 0;
    const unit = view === 'day' ? 'day' : 'week';

    const toolbar = (
        <SessionsToolbar
            searchLabel="Search sessions"
            search={search}
            onSearch={(value) => {
                setSearch(value);
                setPage(1);
            }}
            filters={[
                { key: 'view', label: 'View', value: view, options: VIEW_OPTIONS, onChange: (value) => go(() => setView(value)) },
                { key: 'scope', label: 'Tutors', value: filters.scope, options: SCOPE_OPTIONS, onChange: (value) => setFilter('scope', value) },
                {
                    key: 'school',
                    label: 'School',
                    value: filters.school,
                    options: [{ value: ALL, label: 'All schools' }, ...schools.map((school) => ({ value: school, label: school }))],
                    isSelected: filters.school !== ALL,
                    isSearchable: true,
                    onChange: (value) => setFilter('school', value),
                },
                { key: 'show', label: 'Show', value: filters.show, options: SHOW_OPTIONS, isSelected: filters.show !== ALL, onChange: (value) => setFilter('show', value) },
            ]}
            count={isNarrowed ? `${kept.length} of ${base.length} sessions` : undefined}
            onReset={kept.length > 0 ? reset : undefined}
        />
    );

    const nothing = base.length === 0 ? (
        <EmptyState
            spacing="compact"
            header={view === 'day' ? `No sessions on ${dateLabel(dateOf(day))}` : `No sessions the week of ${dateLabel(dateOf(mondayOf(day))).split(', ')[1]}`}
            description={range.length > 0 ? 'Your tutors have none. Other supervisors’ tutors do.' : 'Sessions show here once the term’s schedule has them.'}
            primaryAction={range.length > 0
                ? <Button appearance="default" text="Show all tutors" onClick={() => setFilter('scope', ALL)} />
                : undefined}
        />
    ) : (
        <EmptyState
            spacing="compact"
            image={<Illustration scene="no-matches" size={160} />}
            header={filters.show === 'needs-you' && !search.trim() && filters.school === ALL ? `Nothing needs you this ${unit}` : `No match this ${unit}`}
            description={search.trim() ? `No session has “${search.trim()}” as its school, teacher or tutor.` : undefined}
            primaryAction={<Button appearance="default" text="Reset filters" onClick={reset} />}
        />
    );

    const rows = ordered.map((session) => {
        const lead = leadOf(session, factsOf(session).leadName);
        const name = <span data-session-id={session.id}>{session.school}</span>;
        const starts = `${SHORT_WEEKDAYS[dateOf(dayOfSession(session)).getDay()]} ${formatTime(session.startsAt)}`;
        const status = { key: 'status', content: <StatusCell session={session} need={needs(session)} now={now} /> };
        const staff = [
            { key: session.teacher, content: session.teacher },
            { key: 'tutors', content: session.canceled ? '—' : `${comingTo(session).length} of ${session.seats}` },
            { key: 'lead', content: lead && !session.canceled ? <Person name={lead.name} /> : '—' },
        ];
        return {
            key: session.id,
            href: `#session-${session.id}`,
            onOpen: () => open(session),
            linkLabel: `${session.school}, ${dateLabel(dateOf(dayOfSession(session)))}, ${formatTime(session.startsAt)}`,
            cells: isNarrow
                ? [{ key: session.school, content: name, secondary: starts }, ...staff, status]
                : [{ key: session.school, content: name }, { key: session.startsAt, content: starts }, status, ...staff],
        };
    });

    const body = () => {
        const head = isNarrow ? NARROW_HEAD : HEAD;
        if (status === 'error') return <LoadFailed what="Sessions" onRetry={onRetry} />;
        if (view === 'table') {
            return (
                <DynamicTable
                    label={`Sessions, ${label}`}
                    noun="sessions"
                    {...(status === 'loading' ? loadingTable(head) : { head, rows })}
                    isEndFrozen={isNarrow}
                    rowsPerPage={ROWS_PER_PAGE}
                    page={page}
                    onPageChange={setPage}
                    highlightedRowIndex={selected && panel.index >= 0 ? panel.index : undefined}
                    state={status === 'ready' && ordered.length === 0 ? 'no results' : undefined}
                    noResultsView={nothing}
                />
            );
        }
        if (status === 'loading') return <Skeleton width="100%" height="calc(var(--width-500) * 5)" />;
        if (kept.length === 0) return nothing;
        return view === 'week' ? (
            <ScheduleWeek
                sessions={kept}
                needs={needs}
                monday={mondayOf(day)}
                today={today}
                label={label}
                onOpenHour={openHour}
                onOpenSession={open}
            />
        ) : (
            <ScheduleDay sessions={kept} needs={needs} day={day} now={now} label={label} onOpenSession={open} />
        );
    };

    const facts = selected ? factsOf(selected) : {};
    const isWaiting = Boolean(facts.request) && !decided[facts.request.id];
    const overlay = (
        <PanelOverlay
            open={isPanelOpen}
            onOpenChange={(isOpen) => { if (!isOpen) panel.close(); }}
            placement="end"
            label="Session"
            container={panelContainer ?? host}
            triggerRef={panel.triggerRef}
        >
            {selected && (
                <SessionPanel
                    session={selected}
                    request={facts.request ?? undefined}
                    isWaiting={isWaiting}
                    leadName={facts.leadName}
                    now={now}
                    onMakeLead={() => {
                        makeLead(facts.request);
                        // The button goes with the need it met.
                        panel.focusNext.current = panel.panelElement;
                    }}
                    onDecideCallOff={() => onDecideCallOff?.(facts.request)}
                    onOpenSession={onOpenSession ? () => onOpenSession(selected) : undefined}
                    onPrevious={panel.previous}
                    onNext={panel.next}
                    onClose={panel.close}
                />
            )}
        </PanelOverlay>
    );

    return (
        <div ref={setHost} data-testid="schedule" style={{ position: 'relative' }}>
            <Section
                title={<span aria-live="polite">{label}</span>}
                description={status === 'ready' && base.length > 0 ? sumUp(base) : undefined}
                isLoading={status === 'loading'}
                actions={(
                    <span style={row}>
                        <Button text="Today" onClick={() => go(() => setDay(today))} />
                        <IconButton icon="chevron-left" label={`Previous ${unit}`} appearance="subtle" onClick={() => go(() => setDay(stepRange(view, day, -1)))} />
                        <IconButton icon="chevron-right" label={`Next ${unit}`} appearance="subtle" onClick={() => go(() => setDay(stepRange(view, day, 1)))} />
                    </span>
                )}
                search={toolbar}
            >
                {body()}
            </Section>
            {host && (panelContainer ? createPortal(overlay, panelContainer) : overlay)}
        </div>
    );
};

Schedule.propTypes = {
    /** Every session it can show, in time order, as `SESSIONS` describes them. */
    sessions: PropTypes.arrayOf(PropTypes.object),
    /** The call-offs waiting for a decision when the page loaded, as `CALL_OFFS` describes them. */
    callOffs: PropTypes.arrayOf(PropTypes.object),
    /** What was decided since, from `useSharedCallOffDecisions`. */
    decisions: PropTypes.shape({ decided: PropTypes.object, leadsMade: PropTypes.object, makeLead: PropTypes.func }),
    /** The moment it is, in local time. */
    now: PropTypes.string.isRequired,
    /** The view it opens in: week, day or table. */
    defaultView: PropTypes.oneOf(['week', 'day', 'table']),
    /** The day it opens on, as `YYYY-MM-DD`; today when left out. */
    defaultDay: PropTypes.string,
    /** Filters it opens with: `scope`, `school` and `show`. */
    defaultFilters: PropTypes.shape({ scope: PropTypes.oneOf(['mine', 'all']), school: PropTypes.string, show: PropTypes.oneOf(['all', 'needs-you', 'canceled']) }),
    /** Search text it opens with. */
    defaultSearch: PropTypes.string,
    /** The session whose Panel is open at first. */
    defaultSelectedId: PropTypes.string,
    /** A session to open in the Panel, asked for from elsewhere: its `id`, and `at`, a number that is new for each ask. */
    openRequest: PropTypes.shape({ id: PropTypes.string.isRequired, at: PropTypes.number.isRequired }),
    /** False while another tab shows, which closes the Panel. */
    isActive: PropTypes.bool,
    /** The positioned element the Panel floats over; its own box when left out. */
    panelContainer: PropTypes.object,
    /** Called with whether the Panel is open when that changes. */
    onPanelOpenChange: PropTypes.func,
    /** Called with the request from "Decide call-off". */
    onDecideCallOff: PropTypes.func,
    /** Called with the session from "Open session" in the Panel. */
    onOpenSession: PropTypes.func,
    /** Whether the sessions are ready, on their way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after the sessions failed to load. */
    onRetry: PropTypes.func,
};

export default Schedule;
