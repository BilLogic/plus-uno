import React, { useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    CountTag,
    DynamicTable,
    EmptyState,
    StatusTag,
    Tabs,
    Tooltip,
} from '@/components';
import { Table } from '@/templates';

import { JOIN_OPENS_MINUTES_BEFORE, SESSIONS_DEFAULT_NOW } from '../fixtures.js';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Filtering', 'Empty'];

// The pills over the Schedule.
export const VIEWS = [
    { key: 'mine', label: 'Mine' },
    { key: 'all', label: 'All sessions' },
];

const subtle = { color: 'var(--ds-text-subtle)' };
const medium = { fontWeight: 'var(--type-weight-medium)' };
const inline = { display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' };

/** A row's Type or Status tag, by what the row is. */
const KIND_TAGS = {
    'fill-in': { text: 'Fill-in, one session', appearance: 'info' },
    full: { text: 'Weekly · Full', appearance: 'neutral' },
    mine: { text: 'You are on this', appearance: 'success' },
};
const tagOf = (row) => {
    if (row.full) return KIND_TAGS.full;
    if (row.kind === 'weekly') return { text: `Weekly · ${row.sessions} sessions`, appearance: 'neutral' };
    return KIND_TAGS[row.kind];
};

// "now" as a Date, from an ISO string or a Date.
const toDate = (now) => (now instanceof Date ? now : new Date(now));
const pad = (n) => String(n).padStart(2, '0');
const dayOf = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** "15:30" less the join window, as the boards write a time: "3:15". */
const joinTime = (start) => {
    const [h, m] = start.split(':').map(Number);
    const minutes = h * 60 + m - JOIN_OPENS_MINUTES_BEFORE;
    const hour = Math.floor(minutes / 60) % 12 || 12;
    return `${hour}:${pad(minutes % 60)}`;
};

/** School in medium weight, then teacher and period in subtle text. */
const schoolAndPeriod = (row) => (
    <span>
        <span style={medium}>{row.school}</span>
        <span style={{ color: 'var(--ds-text-subtlest)' }}>{' · '}</span>
        <span style={subtle}>{row.period}</span>
    </span>
);

/** A Button with a tooltip that is also its accessible description. */
const DescribedButton = ({ id, tip, ...buttonProps }) => (
    <>
        <Tooltip text={tip}>
            <Button aria-describedby={id} {...buttonProps} />
        </Tooltip>
        <span id={id} className="visually-hidden">{tip}</span>
    </>
);

DescribedButton.propTypes = {
    id: PropTypes.string.isRequired,
    tip: PropTypes.string.isRequired,
};

/** The one Button an open row offers: Take session on a fill-in, Sign up on a weekly slot. Its name adds the school and date. */
const rowAction = (row, { onTakeSession, onSignUp }) => {
    if (row.kind === 'fill-in') {
        return <Button text="Take session" spacing="compact" aria-label={`Take session, ${row.school}, ${row.date}`} onClick={() => onTakeSession?.(row)} />;
    }
    if (row.kind === 'weekly' && !row.full) {
        return <Button text="Sign up" spacing="compact" aria-label={`Sign up, ${row.school}, ${row.date}`} onClick={() => onSignUp?.(row)} />;
    }
    return null;
};

// The columns. Every column but School and period sets a width, so the
// school, teacher and period, the longest text in a row, take the room left.
// The widths are steps of the smallest width token: a date with its Today
// tag, a time range, a count of tutors or a line about students, a tag, and
// one compact Button.
const WIDTH = {
    date: 'var(--width-1000)',
    time: 'calc(var(--width-500) * 1.5)',
    tutors: 'calc(var(--width-500) * 1.5)',
    students: 'calc(var(--width-500) * 1.75)',
    tag: 'var(--width-1000)',
    longTag: 'var(--width-1400)',
    action: 'var(--width-1000)',
};
const head = (people, peopleWidth, kind, kindWidth) => ({
    cells: [
        { key: 'date', content: 'Date', isSortable: true, width: WIDTH.date },
        { key: 'time', content: 'Time', isSortable: true, width: WIDTH.time },
        { key: 'school', content: 'School and period', isSortable: true },
        { key: 'people', content: people, isSortable: true, width: peopleWidth },
        { key: 'kind', content: kind, isSortable: true, width: kindWidth },
        { key: 'action', content: 'Action', width: WIDTH.action },
    ],
});
const OPEN_HEAD = head('Tutors', WIDTH.tutors, 'Type', WIDTH.tag);
const ALL_HEAD = head('Tutors', WIDTH.tutors, 'Status', WIDTH.tag);
const MINE_HEAD = head('Students', WIDTH.students, 'Status', WIDTH.longTag);

/** A row of Open to you or All sessions: date, time, school and period, tutors, its tag, and its action if it has one. */
const openRow = (row, handlers) => {
    const tag = tagOf(row);
    return {
        key: row.id,
        cells: [
            { key: row.sortDate, content: <span style={medium}>{row.date}</span> },
            { key: row.sortTime, content: row.time },
            { key: row.school, content: schoolAndPeriod(row) },
            { key: row.tutors, content: <span style={subtle}>{row.tutors}</span> },
            { key: tag.text, content: <StatusTag appearance={tag.appearance}>{tag.text}</StatusTag> },
            { key: 'action', align: 'end', content: rowAction(row, handlers) },
        ],
    };
};

/**
 * A row of Mine. Today's row is tagged Today, says when its Zoom opens and
 * offers Open session; a session the school canceled says so, subdued, with
 * nothing to press. Otherwise the school's name opens the session.
 */
const mineRow = (row, today, { onOpenSession }) => {
    const isToday = row.day === today;
    const canceled = Boolean(row.canceled);
    const join = joinTime(row.start);
    const openTip = isToday ? 'Open the session: Get ready, then Join Zoom' : 'Open the session';
    let status;
    if (canceled) {
        status = (
            <>
                <Tooltip text={row.canceled}>
                    <span tabIndex={0} aria-describedby={`${row.id}-canceled`}>
                        <StatusTag appearance="warning">Canceled by the school</StatusTag>
                    </span>
                </Tooltip>
                <span id={`${row.id}-canceled`} className="visually-hidden">{row.canceled}</span>
            </>
        );
    } else {
        status = <span style={subtle}>{isToday ? `Join opens ${join}` : 'Scheduled'}</span>;
    }
    return {
        key: row.id,
        cells: [
            {
                key: `${row.day} ${row.start}`,
                content: (
                    <span style={inline}>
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
                        <span style={subtle}>{row.period}</span>
                    </span>
                ),
            },
            { key: row.students, content: <span style={subtle}>{row.students}</span> },
            { key: canceled ? 'canceled' : 'scheduled', content: status },
            {
                key: 'action',
                align: 'end',
                content: isToday && !canceled ? (
                    <DescribedButton
                        id={`${row.id}-join-tip`}
                        tip={`Opens at ${join}, ${JOIN_OPENS_MINUTES_BEFORE} minutes before the session`}
                        text="Open session"
                        spacing="compact"
                        aria-label={`Open session, ${row.school}, ${row.date}`}
                        onClick={() => onOpenSession?.(row)}
                    />
                ) : null,
            },
        ],
    };
};

/** "Open to you" with the count beside it. */
const OpenTitle = ({ count }) => (
    <span style={inline}>
        <span>Open to you</span>
        <CountTag value={count} showZero label={`${count} open`} />
    </span>
);

OpenTitle.propTypes = { count: PropTypes.number.isRequired };

/**
 * The Sessions list: Open to you (fill-ins and weekly slots that fit the
 * tutor's week, one action per row) and the Schedule below it, Mine or All
 * sessions as a list.
 */
const SessionsList = ({
    open = [],
    mine = [],
    all = [],
    now = SESSIONS_DEFAULT_NOW,
    view: controlledView,
    onViewChange,
    onTakeSession,
    onSignUp,
    onOpenSession,
}) => {
    const [uncontrolledView, setUncontrolledView] = useState('mine');
    const isControlled = controlledView !== undefined;
    const view = isControlled ? controlledView : uncontrolledView;
    const handleSelectView = (nextView) => {
        if (!isControlled) setUncontrolledView(nextView);
        onViewChange?.(nextView);
    };
    const handlers = { onTakeSession, onSignUp, onOpenSession };
    const today = dayOf(toDate(now));

    return (
        <>
            <Table data-testid="sessions-open" title={<OpenTitle count={open.length} />}>
                <DynamicTable
                    label="Open to you"
                    head={OPEN_HEAD}
                    rows={open.map((row) => openRow(row, handlers))}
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
                    <Tabs appearance="pill" activeKey={view} onSelect={handleSelectView} aria-label="Which sessions">
                        {VIEWS.map((v) => <Tabs.Tab key={v.key} eventKey={v.key}>{v.label}</Tabs.Tab>)}
                    </Tabs>
                )}
            >
                {view === 'all' ? (
                    <DynamicTable
                        key="all"
                        label="All sessions"
                        head={ALL_HEAD}
                        rows={all.map((row) => openRow(row, handlers))}
                        defaultSortKey="date"
                        defaultSortOrder="ascending"
                        rowsPerPage={25}
                    />
                ) : (
                    <DynamicTable
                        key="mine"
                        label="Your sessions"
                        head={MINE_HEAD}
                        rows={mine.map((row) => mineRow(row, today, handlers))}
                        defaultSortKey="date"
                        defaultSortOrder="ascending"
                        rowsPerPage={25}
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

SessionsList.propTypes = {
    /** Open to you: fill-ins (`kind: 'fill-in'`) and weekly slots (`kind: 'weekly'`) that fit the tutor's week. */
    open: PropTypes.arrayOf(sessionShape),
    /** Mine: the tutor's own sessions this week, each placed by `day` and `start`; `canceled` holds the school's note. */
    mine: PropTypes.arrayOf(sessionShape),
    /** All sessions: every session a tutor could join, the tutor's own (`kind: 'mine'`) and full slots (`full`) included. */
    all: PropTypes.arrayOf(sessionShape),
    /** The fixed "now" (an ISO string or a Date): which row is today and when its Zoom opens. */
    now: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    /** The Schedule's pill, `mine` or `all`. When omitted, the list manages its own. */
    view: PropTypes.oneOf(VIEWS.map((v) => v.key)),
    /** Called with the pill's key when the Schedule's pill changes. */
    onViewChange: PropTypes.func,
    /** A fill-in's Take session: called with the row. */
    onTakeSession: PropTypes.func,
    /** A weekly slot's Sign up: called with the row. */
    onSignUp: PropTypes.func,
    /** Today's Open session, or a scheduled session's school name: called with the row. */
    onOpenSession: PropTypes.func,
};

export { SessionsList };
export default SessionsList;
