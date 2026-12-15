import React, { useId, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    CountTag,
    DynamicTable,
    EmptyState,
    IconButton,
    PopupSelect,
    SearchField,
    SegmentedControl,
    StatusTag,
    Tabs,
} from '@/components';
import { Table } from '@/templates';

import { JOIN_OPENS_MINUTES_BEFORE, SESSIONS_DEFAULT_NOW, SUPERVISOR } from '../fixtures.js';
import { callOffShape, callOffTag, hasCallOffMenu } from './callOff.js';
import { dayOf, joinTime as joinTimeBefore, toDate } from './slotDates.js';
import CallOffMenu from './CallOffMenu.jsx';
import { DescribedButton, DescribedText, TipTag } from './describedControls.jsx';
import SessionsWeekGrid, { WeekNav } from './SessionsWeekGrid.jsx';
import { scheduleOf, shiftWeek, weekOfNow } from './weekGrid.js';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Filtering', 'Empty', 'Overflow'];

// The pills over the Schedule.
export const VIEWS = [
    { key: 'mine', label: 'Mine' },
    { key: 'all', label: 'All sessions' },
];

// The Schedule's formats, as its switch names them: a week grid, or the list.
export const FORMATS = [
    { key: 'calendar', label: 'Calendar' },
    { key: 'list', label: 'List' },
];

/**
 * The ranges Mine can show. The longer ones draw a band over each week; every
 * range but Next week lists the earlier sessions under an Earlier band row at the top.
 */
export const RANGES = [
    { key: 'week', label: 'This week', hasBands: false, hasEarlier: true },
    { key: 'next', label: 'Next week', hasBands: false, hasEarlier: false },
    { key: 'month', label: 'This month', hasBands: true, hasEarlier: true },
    { key: 'semester', label: 'Semester', hasBands: true, hasEarlier: true },
];

const MINE_ROWS_PER_PAGE = 25;

const subtle = { color: 'var(--ds-text-subtle)' };
const medium = { fontWeight: 'var(--type-weight-medium)' };
/** Teacher and period stay together, so a cell that wraps drops them to the second line whole. */
const periodText = { ...subtle, whiteSpace: 'nowrap' };
const inline = { display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' };
/** A date and its Today tag stay on one line, so the Date column is as wide as the two. */
const dateAndTag = { ...inline, whiteSpace: 'nowrap' };
/** Two tags that do not fit side by side stack, so neither is cut off and the column keeps its width. */
const stackingTags = { ...inline, flexWrap: 'wrap' };

/** A row's Type or Status tag, by what the row is. */
const KIND_TAGS = {
    'fill-in': { text: 'Fill-in, one session', appearance: 'info' },
    full: { text: 'Weekly · Full', appearance: 'neutral' },
    mine: { text: 'You are on this', appearance: 'success' },
    took: { text: 'You took this', appearance: 'success' },
    signed: { text: 'You signed up', appearance: 'success' },
};
const tagOf = (row) => {
    if (row.full) return KIND_TAGS.full;
    if (row.kind === 'weekly') return { text: `Weekly · ${row.sessions} sessions`, appearance: 'neutral' };
    return KIND_TAGS[row.kind];
};

/**
 * What is left of an earlier session that is not reflected yet: its tag, and
 * the one Button that finishes it. `handler` names the callback it reports to.
 * An upload's tip says where it stopped, so it is the row's own `uploadTip`.
 */
const REFLECTION_LEFT = {
    owed: {
        tag: 'Reflection owed',
        tip: 'Not started. Your session notes are kept until you write it.',
        action: { text: 'Start reflection', appearance: 'primary', tip: 'Opens the session at its Reflection', handler: 'onStartReflection' },
    },
    upload: {
        tag: 'Upload stopped',
        action: { text: 'Upload', appearance: 'default', tip: 'Opens the session’s Reflection at the recording', handler: 'onUpload' },
    },
};

/** An escalation's tag, by its state. */
const ESCALATION_TAGS = {
    review: { text: 'Escalation · In review', appearance: 'info' },
    closed: { text: 'Escalation · Closed', appearance: 'neutral' },
};

/** Whether an earlier session still needs the tutor: a reflection owed or an upload stopped. */
const needsYou = (row) => Boolean(REFLECTION_LEFT[row.reflection]);

/** "15:30" less the join window, as the boards write a time: "3:15". */
const joinTime = (start) => joinTimeBefore(start, JOIN_OPENS_MINUTES_BEFORE);

/** A value the caller may hold (`value` with `onChange`), or the list holds itself from `initial`. */
export const useControllable = (value, initial, onChange) => {
    const [own, setOwn] = useState(initial);
    const isControlled = value !== undefined;
    const set = (next) => {
        if (!isControlled) setOwn(next);
        onChange?.(next);
    };
    return [isControlled ? value : own, set];
};

/** School in medium weight, then teacher and period in subtle text. */
const schoolAndPeriod = (row) => (
    <span>
        <span style={medium}>{row.school}</span>
        <span style={{ color: 'var(--ds-text-subtlest)' }}>{' · '}</span>
        <span style={subtle}>{row.period}</span>
    </span>
);

/** The one action an open row offers, if any: Take session on a fill-in, Sign up on a weekly slot with a spot left. */
const actionText = (row) => {
    if (row.kind === 'fill-in') return 'Take session';
    if (row.kind === 'weekly' && !row.full) return 'Sign up';
    return null;
};

/** The accessible name of an open row's action: its text, then the school and date. Null when the row has none. */
export const actionLabel = (row) => {
    const text = actionText(row);
    return text ? `${text}, ${row.school}, ${row.date}` : null;
};

/**
 * The one Button an open row offers. Its name adds the school and date, and
 * its callback says which table it was pressed in, `from`: `open` or `all`.
 */
const rowAction = (row, { onTakeSession, onSignUp }, from) => {
    const text = actionText(row);
    if (!text) return null;
    const onClick = row.kind === 'fill-in' ? () => onTakeSession?.(row, { from }) : () => onSignUp?.(row, { from });
    return <Button text={text} spacing="compact" aria-label={actionLabel(row)} onClick={onClick} />;
};

// The columns. Every column but School and period sets a width, so the
// school, teacher and period, the longest text in a row, take the room left.
// The widths are steps of the smallest width token: a date (in Mine with its
// Today tag), a time range, a count of tutors or a line about students
// ("Set at session start"), a tag, and one compact Button. They are sized to
// read whole on a 1280 screen with the Sidebar open, where Mine leaves School
// and period too little room for one line, so there it wraps (`NO_ELLIPSIS`).
const WIDTH = {
    date: 'calc(var(--width-500) * 1.75)',
    mineDate: 'var(--width-1000)',
    time: 'calc(var(--width-500) * 1.5)',
    tutors: 'calc(var(--width-500) * 1.5)',
    students: 'var(--width-1000)',
    tag: 'var(--width-1000)',
    longTag: 'var(--width-1400)',
    action: 'calc(var(--width-500) * 1.75)',
};
const head = (dateWidth, people, peopleWidth, kind, kindWidth) => ({
    cells: [
        { key: 'date', content: 'Date', isSortable: true, width: dateWidth },
        { key: 'time', content: 'Time', isSortable: true, width: WIDTH.time },
        { key: 'school', content: 'School and period', isSortable: true },
        { key: 'people', content: people, isSortable: true, width: peopleWidth },
        { key: 'kind', content: kind, isSortable: true, width: kindWidth },
        { key: 'action', content: 'Action', width: WIDTH.action },
    ],
});
const OPEN_HEAD = head(WIDTH.date, 'Tutors', WIDTH.tutors, 'Type', WIDTH.tag);
const ALL_HEAD = head(WIDTH.date, 'Tutors', WIDTH.tutors, 'Status', WIDTH.tag);
const MINE_HEAD = head(WIDTH.mineDate, 'Students', WIDTH.students, 'Status', WIDTH.longTag);

/**
 * A Mine cell that does not end in an ellipsis. School and period wraps to a
 * second line when the row has too little room for one; a cell of tags or a
 * Button keeps them whole, text being what an ellipsis is for.
 */
const NO_ELLIPSIS = { overflow: 'wrap' };


/** A row of Open to you or All sessions (`from`: `open` or `all`): date, time, school and period, tutors, its tag, and its action if it has one. */
const openRow = (row, handlers, from) => {
    const tag = tagOf(row);
    return {
        key: row.id,
        cells: [
            { key: row.sortDate, content: <span style={medium}>{row.date}</span> },
            { key: row.sortTime, content: row.time },
            { key: row.school, content: schoolAndPeriod(row) },
            { key: row.tutors, content: <span style={subtle}>{row.tutors}</span> },
            { key: tag.text, content: <StatusTag appearance={tag.appearance}>{tag.text}</StatusTag> },
            { key: 'action', align: 'end', content: rowAction(row, handlers, from) },
        ],
    };
};

/** The words a Mine row is found by: what it shows, its tag (or its call-off's) included. */
const mineSearchText = (row, callOff) => [
    row.date, row.time, row.school, row.period, row.students,
    row.canceled ? 'Canceled by the school' : '', (callOff ?? row.tag)?.text,
].join(' ');

/**
 * A row of Mine. Today's row is tagged Today, says when its Zoom opens and
 * offers Open session; a session the school canceled says so, subdued, with
 * nothing to press, and one the school moved carries its tag. Otherwise the
 * school's name opens the session. A session still ahead, on another day,
 * offers More actions to call it off or ask for a swap; once a call-off is
 * sent its status says so, with a tip, and the menu offers only Withdraw
 * call-off, until the supervisor decides it.
 */
const mineRow = (row, today, { onOpenSession, onCallOff, onWithdrawCallOff }, { now, callOff, supervisor }) => {
    const isToday = row.day === today;
    const canceled = Boolean(row.canceled);
    const join = joinTime(row.start);
    const openTip = isToday ? 'Open the session: Get ready, then Join Zoom' : 'Open the session';
    const calledOff = callOffTag(row, callOff, supervisor);
    let status;
    let statusKey;
    if (calledOff) {
        status = <TipTag id={`${row.id}-call-off`} tip={calledOff.tip} appearance={calledOff.appearance}>{calledOff.text}</TipTag>;
        statusKey = calledOff.text;
    } else if (canceled) {
        status = <TipTag id={`${row.id}-canceled`} tip={row.canceled} appearance="warning">Canceled by the school</TipTag>;
        statusKey = 'Canceled by the school';
    } else if (row.tag) {
        // A tag with something more to say takes focus for its tip; a fill-in's Fill-in tag says it all.
        status = row.tag.tip
            ? <TipTag id={`${row.id}-tag`} tip={row.tag.tip} appearance={row.tag.appearance}>{row.tag.text}</TipTag>
            : <StatusTag appearance={row.tag.appearance}>{row.tag.text}</StatusTag>;
        statusKey = row.tag.text;
    } else {
        status = <span style={subtle}>{isToday ? `Join opens ${join}` : 'Scheduled'}</span>;
        statusKey = 'Scheduled';
    }
    const rowActionOf = () => {
        if (isToday && !canceled) {
            return (
                <DescribedButton
                    id={`${row.id}-join-tip`}
                    tip={`Opens at ${join}, ${JOIN_OPENS_MINUTES_BEFORE} minutes before the session`}
                    text="Open session"
                    spacing="compact"
                    aria-label={`Open session, ${row.school}, ${row.date}`}
                    onClick={() => onOpenSession?.(row)}
                />
            );
        }
        if (!hasCallOffMenu(row, now, callOff)) return null;
        return <CallOffMenu row={row} isSent={Boolean(callOff)} onCallOff={onCallOff} onWithdraw={onWithdrawCallOff} />;
    };
    return {
        key: row.id,
        cells: [
            {
                key: `${row.day} ${row.start}`,
                ...NO_ELLIPSIS,
                content: (
                    <span style={dateAndTag}>
                        <span style={medium}>{row.date}</span>
                        {isToday ? <StatusTag appearance="info">Today</StatusTag> : null}
                    </span>
                ),
            },
            {
                key: row.start,
                content: canceled
                    ? <span style={{ color: 'var(--ds-text-subtlest)', textDecoration: 'line-through' }}>{row.time}</span>
                    : row.time,
            },
            {
                key: row.school,
                ...NO_ELLIPSIS,
                content: (
                    <span>
                        {canceled ? (
                            <span style={subtle}>{row.school}</span>
                        ) : (
                            <DescribedButton
                                id={`${row.id}-open-tip`}
                                tip={openTip}
                                appearance="link"
                                text={row.school}
                                onClick={() => onOpenSession?.(row)}
                            />
                        )}
                        {' '}
                        <span style={periodText}>{row.period}</span>
                    </span>
                ),
            },
            { key: row.students, content: <span style={subtle}>{row.students}</span> },
            { key: statusKey, ...NO_ELLIPSIS, content: status },
            // Where the session view opened from: climbing back out returns focus to this cell's Button.
            {
                key: 'action',
                align: 'end',
                ...NO_ELLIPSIS,
                'data-drill-row': row.id,
                content: rowActionOf(),
            },
        ],
    };
};

/** The words an earlier row is found by: what it shows, and the tags of what is left of it. A reflected row is not found by "Reflected". */
const earlierSearchText = (row) => [
    row.date, row.time, row.school, row.period, row.students,
    REFLECTION_LEFT[row.reflection]?.tag,
    row.escalation ? ESCALATION_TAGS[row.escalation.state].text : '',
].join(' ');

/**
 * A row of the Earlier group: what is left of the session (Reflected, or
 * Reflection owed or Upload stopped with the Button that finishes it), its
 * escalation if one was raised, and, once reflected, the reflection to read.
 */
const earlierRow = (row, handlers) => {
    const left = REFLECTION_LEFT[row.reflection];
    const escalation = row.escalation ? ESCALATION_TAGS[row.escalation.state] : null;
    let action;
    if (left) {
        action = (
            <DescribedButton
                id={`${row.id}-action-tip`}
                tip={left.action.tip}
                text={left.action.text}
                appearance={left.action.appearance}
                spacing="compact"
                aria-label={`${left.action.text}, ${row.school}, ${row.date}`}
                onClick={() => handlers[left.action.handler]?.(row)}
            />
        );
    } else {
        action = (
            <>
                <IconButton
                    icon="chevron-right"
                    label={`Open the ${row.date} reflection`}
                    tooltip="Open the session’s reflection, read only"
                    appearance="subtle"
                    spacing="compact"
                    aria-describedby={`${row.id}-open-tip`}
                    onClick={() => handlers.onOpenReflection?.(row)}
                />
                <span id={`${row.id}-open-tip`} className="visually-hidden">Open the session’s reflection, read only</span>
            </>
        );
    }
    return {
        key: row.id,
        cells: [
            { key: `${row.day} ${row.start}`, content: <span style={medium}>{row.date}</span> },
            { key: row.start, content: row.time },
            { key: row.school, ...NO_ELLIPSIS, content: schoolAndPeriod(row) },
            { key: row.students, content: <span style={subtle}>{row.students}</span> },
            {
                key: left ? left.tag : 'Reflected',
                ...NO_ELLIPSIS,
                content: (
                    <span style={stackingTags}>
                        {left ? (
                            <TipTag id={`${row.id}-left`} tip={left.tip ?? row.uploadTip} appearance="warning">{left.tag}</TipTag>
                        ) : (
                            <StatusTag appearance="success" iconBefore="check">Reflected</StatusTag>
                        )}
                        {escalation ? (
                            <TipTag id={`${row.id}-escalation`} tip={row.escalation.tip} appearance={escalation.appearance}>{escalation.text}</TipTag>
                        ) : null}
                    </span>
                ),
            },
            // Where a reflection opened from: climbing back out returns focus to this cell's Button, past the row's tags.
            { key: 'action', align: 'end', ...NO_ELLIPSIS, 'data-drill-row': row.id, content: action },
        ],
    };
};

/** A row across every column, headed by its one cell: the Earlier band, or a week's band. */
const spanRow = (key, content, style) => ({
    key,
    cells: [{ key, role: 'rowheader', colSpan: MINE_HEAD.cells.length, overflow: 'wrap', style, content }],
});

/** A band over its rows: a week's on the longer ranges, or the Earlier band, whose count follows its label. */
const bandRow = (band, after, key = `band-${band}`) => spanRow(
    key,
    <span style={inline}>
        <span className="body-sm" style={{ ...medium, ...subtle }}>{band}</span>
        {after ? ' ' : null}
        {after}
    </span>,
    { background: 'var(--ds-surface-sunken)' },
);

/**
 * The rows of one group (the Earlier group or a week), ordered by the sorted
 * column's keys, so that a sort keeps every row under its band.
 */
const sortGroup = (rows, { key, order }) => {
    const column = MINE_HEAD.cells.findIndex((cell) => cell.key === key);
    if (column < 0 || order === 'none') return rows;
    const direction = order === 'descending' ? -1 : 1;
    return [...rows].sort((a, b) => String(a.cells[column].key)
        .localeCompare(String(b.cells[column].key), undefined, { numeric: true, sensitivity: 'base' }) * direction);
};

/** The test id of the Open to you title, which takes focus when nothing nearer can. */
export const OPEN_TITLE = 'sessions-open-title';

/**
 * "Open to you" with the count beside it. It takes focus from script only
 * (`tabIndex={-1}`): the page's last place to put focus that is sure to stay.
 */
const OpenTitle = ({ count }) => (
    <span style={inline} tabIndex={-1} data-testid={OPEN_TITLE}>
        <span>Open to you</span>
        <CountTag value={count} showZero label={`${count} open`} />
    </span>
);

OpenTitle.propTypes = { count: PropTypes.number.isRequired };

/**
 * The Earlier band: its label, then a count of its sessions, or, when any
 * needs the tutor, how many do, in the warning color. A count with a tip takes
 * focus and shows the tip, which is also its description.
 */
const earlierBandRow = (earlier, shown) => {
    // The warning counts every earlier session that needs the tutor, whatever a search hides.
    const owed = earlier.rows.filter(needsYou).length;
    const count = owed ? (
        // CountTag draws a number only, so the count that says who needs the tutor is a StatusTag.
        <StatusTag appearance="warning">{`${owed} need you`}</StatusTag>
    ) : (
        <CountTag
            value={shown}
            label={`${shown} ${shown === 1 ? 'session' : 'sessions'}`}
        />
    );
    return bandRow(
        earlier.label,
        earlier.countTip ? <DescribedText id="sessions-earlier-count-tip" tip={earlier.countTip}>{count}</DescribedText> : count,
        'earlier',
    );
};

const earlierShape = PropTypes.shape({
    label: PropTypes.string.isRequired,
    countTip: PropTypes.string,
    rows: PropTypes.arrayOf(PropTypes.object).isRequired,
});

const NO_EARLIER = { label: '', rows: [] };

/**
 * The Sessions list: Open to you (fill-ins and weekly slots that fit the
 * tutor's week, one action per row) and the Schedule below it, Mine or All
 * sessions as a list or a week Calendar. Mine shows a range, searched, with
 * earlier sessions under an Earlier band row. The Calendar shows one week,
 * Monday to Friday, with Today, Previous week and Next week.
 */
const SessionsList = ({
    open = [],
    mine = {},
    earlier = NO_EARLIER,
    all = [],
    now = SESSIONS_DEFAULT_NOW,
    view: viewProp,
    onViewChange,
    range: rangeProp,
    onRangeChange,
    search: searchProp,
    onSearchChange,
    format: formatProp,
    defaultFormat = 'calendar',
    onFormatChange,
    week: weekProp,
    onWeekChange,
    page: pageProp,
    onPageChange,
    onTakeSession,
    onSignUp,
    onOpenSession,
    onStartReflection,
    onUpload,
    onOpenReflection,
    callOffs = {},
    supervisor = SUPERVISOR.name,
    onCallOff,
    onWithdrawCallOff,
}) => {
    const [view, setView] = useControllable(viewProp, 'mine', onViewChange);
    const [rangeKey, setRange] = useControllable(rangeProp, 'week', onRangeChange);
    const [search, setSearch] = useControllable(searchProp, '', onSearchChange);
    const [format, setFormat] = useControllable(formatProp, defaultFormat, onFormatChange);
    const [week, setWeek] = useControllable(weekProp, weekOfNow(now), onWeekChange);
    const [sort, setSort] = useState({ key: 'date', order: 'ascending' });
    const [page, setPage] = useControllable(pageProp, 1, onPageChange);

    const [prevRangeKey, setPrevRangeKey] = useState(rangeKey);
    if (rangeKey !== prevRangeKey) {
        setPrevRangeKey(rangeKey);
        setPage(1);
    }
    const [prevSearch, setPrevSearch] = useState(search);
    if (search !== prevSearch) {
        setPrevSearch(search);
        setPage(1);
    }

    const handleRangeChange = (next) => {
        setRange(next);
        setPage(1);
    };
    const handleSearchChange = (next) => {
        setSearch(next);
        setPage(1);
    };
    const handleSort = ({ key, sortOrder }) => {
        setSort({ key, order: sortOrder });
        setPage(1);
    };
    const rangeMenuId = useId();
    const handlers = {
        onTakeSession, onSignUp, onOpenSession, onStartReflection, onUpload, onOpenReflection, onCallOff, onWithdrawCallOff,
    };
    const callOffOf = (row) => callOffTag(row, callOffs[row.id], supervisor);
    const today = dayOf(toDate(now));
    const range = RANGES.find((r) => r.key === rangeKey) ?? RANGES[0];

    const query = search.trim().toLowerCase();
    const matches = (text) => !query || text.toLowerCase().includes(query);
    const weeks = (mine[range.key] ?? [])
        .map((week) => ({ ...week, rows: week.rows.filter((row) => matches(mineSearchText(row, callOffOf(row)))) }))
        .filter((week) => week.rows.length > 0);
    const sessionCount = weeks.reduce((n, week) => n + week.rows.length, 0);
    const hasEarlier = range.hasEarlier && earlier.rows.length > 0;
    const earlierMatches = hasEarlier ? earlier.rows.filter((row) => matches(earlierSearchText(row))) : [];
    const showEarlierBand = earlierMatches.length > 0;
    const showWeekBands = range.hasBands || showEarlierBand;
    const noMatch = Boolean(query) && sessionCount === 0 && earlierMatches.length === 0;

    // Date descending puts the latest week first; the Earlier group stays on top.
    const weeksInOrder = sort.key === 'date' && sort.order === 'descending' ? [...weeks].reverse() : weeks;
    const resetFilters = () => {
        setSearch('');
        setRange(RANGES[0].key);
        setPage(1);
    };

    const totalSessions = sessionCount + earlierMatches.length;
    const totalPages = Math.max(1, Math.ceil(totalSessions / MINE_ROWS_PER_PAGE));
    const currentPage = Math.min(Math.max(1, page), totalPages);
    const startIndex = (currentPage - 1) * MINE_ROWS_PER_PAGE;
    const endIndex = startIndex + MINE_ROWS_PER_PAGE;

    const groups = [];
    if (earlierMatches.length > 0) {
        groups.push({
            band: showEarlierBand ? earlierBandRow(earlier, earlierMatches.length) : null,
            rows: sortGroup(earlierMatches.map((row) => earlierRow(row, handlers)), sort),
        });
    }
    weeksInOrder.forEach((week) => {
        groups.push({
            band: showWeekBands ? bandRow(week.band) : null,
            rows: sortGroup(week.rows.map((row) => mineRow(row, today, handlers, { now, callOff: callOffs[row.id], supervisor })), sort),
        });
    });

    let sessionOffset = 0;
    const mineRows = [];
    if (!noMatch) {
        for (const group of groups) {
            const groupStart = sessionOffset;
            const groupEnd = groupStart + group.rows.length;
            sessionOffset = groupEnd;

            const visibleStart = Math.max(groupStart, startIndex);
            const visibleEnd = Math.min(groupEnd, endIndex);

            if (visibleStart < visibleEnd) {
                const visibleSessions = group.rows.slice(visibleStart - groupStart, visibleEnd - groupStart);
                if (group.band) {
                    mineRows.push(group.band);
                }
                mineRows.push(...visibleSessions);
            }
        }
    }

    const isCalendar = format === 'calendar';
    const weekNav = <WeekNav monday={week} onToday={() => setWeek(weekOfNow(now))} onShift={(by) => setWeek(shiftWeek(week, by))} />;
    const isMineList = !isCalendar && view === 'mine';
    const searchControl = isCalendar ? weekNav : isMineList ? (
        <SearchField placeholder="Search sessions" spacing="compact" value={search} onValueChange={handleSearchChange} />
    ) : undefined;
    const filters = isMineList ? [
        {
            key: 'range',
            label: 'Show',
            text: range.label,
            menu: (trigger) => (
                <PopupSelect
                    id={rangeMenuId}
                    label="Time range"
                    trigger={trigger}
                    value={range.key}
                    options={RANGES.map((r) => ({ value: r.key, label: r.label }))}
                    onChange={handleRangeChange}
                    isSearchable={false}
                    marker="check"
                />
            ),
        },
    ] : undefined;
    const count = isMineList ? `${sessionCount} ${sessionCount === 1 ? 'session' : 'sessions'}` : undefined;

    return (
        <>
            <Table data-testid="sessions-open" title={<OpenTitle count={open.length} />}>
                <DynamicTable
                    label="Open to you"
                    head={OPEN_HEAD}
                    rows={open.map((row) => openRow(row, handlers, 'open'))}
                    defaultSortKey="date"
                    defaultSortOrder="ascending"
                    rowsPerPage={4}
                    emptyView={(
                        <EmptyState
                            spacing="compact"
                            header="Nothing open that fits your week"
                            description="New fill-ins also post to #sessions-in-need."
                        />
                    )}
                />
            </Table>
            <Table
                data-testid="sessions-schedule"
                title="Schedule"
                views={(
                    <Tabs appearance="pill" activeKey={view} onSelect={setView} aria-label="Which sessions">
                        {VIEWS.map((v) => <Tabs.Tab key={v.key} eventKey={v.key}>{v.label}</Tabs.Tab>)}
                    </Tabs>
                )}
                format={(
                    <SegmentedControl
                        label="Schedule format"
                        spacing="compact"
                        options={FORMATS.map((f) => ({ value: f.key, label: f.label }))}
                        value={format}
                        onChange={setFormat}
                    />
                )}
                search={searchControl}
                filters={filters}
                count={count}
            >
                {isCalendar ? (
                    <SessionsWeekGrid
                        schedule={scheduleOf({ mine, earlier, all, today })}
                        monday={week}
                        view={view}
                        today={today}
                        now={now}
                        onTakeSession={onTakeSession}
                        onSignUp={onSignUp}
                        onOpenSession={onOpenSession}
                    />
                ) : view === 'all' ? (
                    <DynamicTable
                        key="all"
                        label="All sessions"
                        head={ALL_HEAD}
                        rows={all.map((row) => openRow(row, handlers, 'all'))}
                        defaultSortKey="date"
                        defaultSortOrder="ascending"
                        rowsPerPage={25}
                    />
                ) : (
                    // Mine orders its rows itself, within the Earlier group and within each week,
                    // so it hands the table one page and counts only the sessions, not the group rows.
                    <DynamicTable
                        key="mine"
                        label="Your sessions"
                        head={MINE_HEAD}
                        rows={mineRows}
                        totalRows={totalSessions}
                        sortKey={sort.key}
                        sortOrder={sort.order}
                        onSort={handleSort}
                        page={currentPage}
                        onSetPage={setPage}
                        rowsPerPage={MINE_ROWS_PER_PAGE}
                        state={noMatch ? 'no results' : undefined}
                        noResultsView={(
                            <EmptyState
                                spacing="compact"
                                header={`No sessions match “${search.trim()}”.`}
                                primaryAction={<Button appearance="default" text="Reset filters" onClick={resetFilters} />}
                            />
                        )}
                    />
                )}
            </Table>
        </>
    );
};

const sessionShape = PropTypes.shape({
    id: PropTypes.string.isRequired,
    date: PropTypes.string.isRequired,
    time: PropTypes.string.isRequired,
    school: PropTypes.string.isRequired,
    period: PropTypes.string.isRequired,
});

const weekShape = PropTypes.shape({
    band: PropTypes.string.isRequired,
    rows: PropTypes.arrayOf(sessionShape).isRequired,
});

SessionsList.propTypes = {
    /** Open to you: fill-ins (`kind: 'fill-in'`) and weekly slots (`kind: 'weekly'`) that fit the tutor's week. */
    open: PropTypes.arrayOf(sessionShape),
    /**
     * Mine, by range (`week`, `next`, `month`, `semester`): the weeks it lists, each `{ band, rows }`. A row is placed by
     * `day` and `start`; `canceled` holds the school's note, and `tag` (`{ text, appearance, tip }`) a status the school set
     * or the Fill-in tag of a fill-in the tutor took, which has no tip.
     */
    mine: PropTypes.objectOf(PropTypes.arrayOf(weekShape)),
    /**
     * The Earlier group at the top of Mine: its `label`, its `rows` (each with `reflection`: `reflected`, `owed` or
     * `upload` with its `uploadTip`, and an optional `escalation`, `{ state, tip }`), and a `countTip` for its count.
     */
    earlier: earlierShape,
    /** All sessions: every session a tutor could join, the tutor's own (`kind: 'mine'`), fill-ins they took (`kind: 'took'`), slots they signed up for (`kind: 'signed'`) and full slots (`full`) included. */
    all: PropTypes.arrayOf(sessionShape),
    /** The fixed "now" (an ISO string or a Date): which row is today and when its Zoom opens. */
    now: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    /** The Schedule's pill, `mine` or `all`. When omitted, the list manages its own. */
    view: PropTypes.oneOf(VIEWS.map((v) => v.key)),
    /** Called with the pill's key when the Schedule's pill changes. */
    onViewChange: PropTypes.func,
    /** The range Mine shows. When omitted, the list manages its own, from This week. */
    range: PropTypes.oneOf(RANGES.map((r) => r.key)),
    /** Called with the range's key when the tutor picks another in "Show:". */
    onRangeChange: PropTypes.func,
    /** The search over Mine. When omitted, the list manages its own. */
    search: PropTypes.string,
    /** Called with the search text on every edit. */
    onSearchChange: PropTypes.func,
    /** The Schedule's format, `list` or `calendar`. When omitted, the list manages its own, from `defaultFormat`. */
    format: PropTypes.oneOf(FORMATS.map((f) => f.key)),
    /** The format the list opens in when it manages its own: `calendar`, as the board draws the Schedule, or `list`. */
    defaultFormat: PropTypes.oneOf(FORMATS.map((f) => f.key)),
    /** Called with the format's key when the tutor picks another in the Calendar and List switch. */
    onFormatChange: PropTypes.func,
    /** The week the Calendar shows, by its Monday (`YYYY-MM-DD`). When omitted, the list manages its own, from the week `now` falls in. */
    week: PropTypes.string,
    /** Called with the new week's Monday on Today, Previous week and Next week. */
    onWeekChange: PropTypes.func,
    /** The page Mine shows. When omitted, the list manages its own, from page 1. */
    page: PropTypes.number,
    /** Called with the new page index when the tutor navigates pages. */
    onPageChange: PropTypes.func,
    /** A fill-in's Take session: called with the row and where it was pressed, `{ from }`: `open` (Open to you), `all` (All sessions) or `calendar`. */
    onTakeSession: PropTypes.func,
    /** A weekly slot's Sign up: called with the row and where it was pressed, `{ from }`: `open`, `all` or `calendar`. */
    onSignUp: PropTypes.func,
    /** Today's Open session, or a scheduled session's school name: called with the row. */
    onOpenSession: PropTypes.func,
    /** An earlier session's Start reflection, when its reflection is owed: called with the row. */
    onStartReflection: PropTypes.func,
    /** An earlier session's Upload, when its recording upload stopped: called with the row. */
    onUpload: PropTypes.func,
    /** A reflected session's read-only open: called with the row. */
    onOpenReflection: PropTypes.func,
    /**
     * The call-offs on the tutor's sessions, by session id: each `{ mode, reason, sentAt, decision? }`, where `decision`
     * is the supervisor's, `{ outcome: 'excused' | 'unexcused', at }`. A row's status shows its call-off.
     */
    callOffs: PropTypes.objectOf(callOffShape),
    /** The supervisor's name, as a call-off's status and tip write it. */
    supervisor: PropTypes.string,
    /** Call off this session or Ask for a swap in a row's More actions: called with the row and the choice, `calloff` or `swap`. */
    onCallOff: PropTypes.func,
    /** Withdraw call-off in a row's More actions: called with the row. */
    onWithdrawCallOff: PropTypes.func,
};

export { SessionsList };
export default SessionsList;
