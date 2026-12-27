import React, { useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    CountTag,
    ROW_ACTION_MENU_WIDTH,
    ROW_ACTION_WIDTH,
    RowAction,
    DynamicTable,
    EmptyState,
    PopupSelect,
    SearchField,
    SegmentedControl,
    StatusTag,
    Tabs,
    Illustration,
    Table,
    useOwnWidth,
} from '@/components';

import { MISSED_TAGS } from '../../shared/missedSessions.js';
import { MissedTag } from '../../shared/MissedFacts.jsx';
import { JOIN_OPENS_MINUTES_BEFORE, SESSIONS_DEFAULT_NOW, SUPERVISOR } from '../fixtures.js';
import { callOffShape, callOffTag, hasCallOffMenu } from './callOff.js';
import { takeConfirm } from './takeConfirm.js';
import { dayOf, toDate } from './slotDates.js';
import { REFLECTION_LEFT } from './reflectionLeft.js';
import { fitColumns, NARROW_TABLE_BELOW, PHONE_TABLE_BELOW, teacherOf } from '../../shared/narrowTable.js';
import { closedEscalationTip } from '../reflection/escalations.js';
import { formatJoinTime, formatRowTime } from './sessionTimes.js';
import CallOffMenu from './CallOffMenu.jsx';
import { DescribedText, TipTag } from '@/flows/shared/describedControls.jsx';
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

/** Sessions on one page of Mine; band rows don't count. */
const MINE_ROWS_PER_PAGE = 25;

/**
 * One page of grouped sessions, from session `start` up to `end`, counted across the groups. A group's band
 * sits over whichever of its sessions the page holds, so a band repeats at the top of a page its group
 * continues onto and never ends a page alone.
 */
const pageOfGroups = (groups, start, end) => {
    let offset = 0;
    return groups.flatMap(({ band, rows }) => {
        const from = Math.max(start - offset, 0);
        const to = Math.min(end - offset, rows.length);
        offset += rows.length;
        if (from >= to) return [];
        return [...(band ? [band] : []), ...rows.slice(from, to)];
    });
};

const subtle = { color: 'var(--ds-text-subtle)' };
const medium = { fontWeight: 'var(--type-weight-medium)' };
const inline = { display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' };
/** A date and its Today tag stay on one line, so the Date column is as wide as the two. */
const dateAndTag = { ...inline, whiteSpace: 'nowrap' };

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

/** An escalation's tag, by its state. */
const ESCALATION_TAGS = {
    review: { text: 'Escalation · In review', appearance: 'info' },
    closed: { text: 'Escalation · Closed', appearance: 'neutral' },
};

/** Whether an earlier session still needs the tutor: a reflection owed or an upload stopped. */
const needsYou = (row) => Boolean(REFLECTION_LEFT[row.reflection]);

/** "15:30" less the join window, as the boards write a time: "3:15 PM". */
const joinTime = (start) => formatJoinTime(start, JOIN_OPENS_MINUTES_BEFORE);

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

/** The one action an open row offers, if any: Take session on a fill-in, Sign up on a weekly slot with a spot left. */
const actionText = (row) => {
    if (row.kind === 'fill-in') return 'Take session';
    if (row.kind === 'weekly' && !row.full) return 'Sign up';
    return null;
};

/** A date is a row's one link, and two sessions can share it, so the link's name goes on to the school. */
const linkName = (date, school) => `${date}, ${school}`;

/** The accessible name of an open row's action: its text, then the school and date. Null when the row has none. */
export const actionLabel = (row) => {
    const text = actionText(row);
    return text ? `${text}, ${row.school}, ${row.date}` : null;
};

/**
 * The one word an open row offers: Take or Sign up. Its name is the full
 * action with the school and date, and its callback says which table it was
 * pressed in, `from`: `open` or `all`.
 */
const rowAction = (row, { onTakeSession, onSignUp }, from) => {
    if (!actionText(row)) return null;
    const isFillIn = row.kind === 'fill-in';
    const onClick = isFillIn ? () => onTakeSession?.(row, { from }) : () => onSignUp?.(row, { from });
    return <RowAction word={isFillIn ? 'Take' : 'Sign up'} label={actionLabel(row)} onClick={onClick} data-agent-confirm={takeConfirm(row)} />;
};

// The columns. Every column but School sets a width, so the school name takes
// the room left. The widths are steps of the smallest width token: a date (in
// Mine with its Today tag), a time range, a teacher, a count of tutors, a tag,
// and one compact Button. Sized so that on a 1280 screen with the Sidebar open,
// every row of all three tables is one line
// and no table scrolls sideways.
const WIDTH = {
    date: 'calc(var(--width-500) * 1.75)',
    mineDate: 'var(--width-1000)',
    time: 'calc(var(--width-500) * 1.75)',
    // School has no width: it takes the room left, and no less than the longest school name here needs.
    school: 'calc(var(--width-500) * 1.8125)',
    period: 'calc(var(--width-500) * 2.1875)',
    tutors: 'calc(var(--width-500) * 1.125)',
    tag: 'calc(var(--width-500) * 1.875)',
    longTag: 'var(--width-1400)',
    // A narrow table's: no tutor count or class period, and shorter tags.
    narrow: {
        date: 'calc(var(--width-500) * 1.65)',
        time: 'calc(var(--width-500) * 1.6)',
        school: 'calc(var(--width-500) * 1.65)',
        period: 'calc(var(--width-500) * 1.35)',
        tag: 'calc(var(--width-500) * 1.45)',
        // Mine has an action menu beside its word, so its columns are cut finer.
        mineDate: 'calc(var(--width-500) * 1.8)',
        mineTime: 'calc(var(--width-500) * 1.525)',
        mineSchool: 'calc(var(--width-500) * 1.65)',
        minePeriod: 'calc(var(--width-500) * 1.3)',
        longTag: 'calc(var(--width-500) * 1.425)',
    },
};
const OPEN_HEAD = {
    cells: [
        { key: 'date', content: 'Date', isSortable: true, width: WIDTH.date },
        { key: 'time', content: 'Time', isSortable: true, width: WIDTH.time },
        { key: 'school', content: 'School', isSortable: true, minWidth: WIDTH.school },
        { key: 'period', content: 'Teacher', isSortable: true, width: WIDTH.period },
        { key: 'tutors', content: 'Tutors', isSortable: true, width: WIDTH.tutors },
        { key: 'kind', content: 'Type', isSortable: true, width: WIDTH.tag },
        { key: 'action', content: 'Action', isLabelHidden: true, width: ROW_ACTION_WIDTH },
    ],
};
const ALL_HEAD = {
    cells: [
        { key: 'date', content: 'Date', isSortable: true, width: WIDTH.date },
        { key: 'time', content: 'Time', isSortable: true, width: WIDTH.time },
        { key: 'school', content: 'School', isSortable: true, minWidth: WIDTH.school },
        { key: 'period', content: 'Teacher', isSortable: true, width: WIDTH.period },
        { key: 'tutors', content: 'Tutors', isSortable: true, width: WIDTH.tutors },
        { key: 'kind', content: 'Status', isSortable: true, width: WIDTH.tag },
        { key: 'action', content: 'Action', isLabelHidden: true, width: ROW_ACTION_WIDTH },
    ],
};
const MINE_HEAD = {
    cells: [
        { key: 'date', content: 'Date', isSortable: true, width: WIDTH.mineDate },
        { key: 'time', content: 'Time', isSortable: true, width: WIDTH.time },
        { key: 'school', content: 'School', isSortable: true, minWidth: WIDTH.school },
        { key: 'period', content: 'Teacher', isSortable: true, width: WIDTH.period },
        { key: 'status', content: 'Status', isSortable: true, width: WIDTH.longTag },
        { key: 'action', content: 'Action', isLabelHidden: true, width: ROW_ACTION_MENU_WIDTH },
    ],
};

/**
 * A Mine cell that does not end in an ellipsis. A cell of tags or a
 * Button keeps them whole, text being what an ellipsis is for.
 */
const NO_ELLIPSIS = { overflow: 'wrap' };

/** The columns at their narrow widths. A narrow table has no Tutors column. */
const narrowHead = (head) => ({
    cells: head.cells.map((cell) => {
        const own = head === MINE_HEAD && { date: 'mineDate', time: 'mineTime', school: 'mineSchool', period: 'minePeriod' }[cell.key];
        const name = own || { kind: 'tag', status: 'longTag' }[cell.key] || cell.key;
        const width = WIDTH.narrow[name];
        if (!width) return cell;
        return cell.width ? { ...cell, width } : { ...cell, minWidth: width };
    }),
});

/**
 * A phone's widths: the first column takes all the room the pinned action leaves, so
 * the school reads whole beside it. The others are wide enough that the table
 * never stretches its columns to its minimum, which would widen the action over the school.
 */
const phoneHead = (head, box, actionWidth) => ({
    cells: head.cells.map((cell) => {
        if (cell.key === 'date') return { ...cell, width: `calc(${box}px - ${actionWidth})` };
        if (cell.key === 'action' || !cell.width) return cell;
        return { ...cell, width: 'calc(var(--width-500) * 3)' };
    }),
});

/** A narrow table's shorter words: the eye gets `short`, a screen reader the whole of `full`. */
const shortened = (short, full) => (
    <>
        <span aria-hidden="true">{short}</span>
        <span className="visually-hidden">{full}</span>
    </>
);

/** A narrow table's shorter tag text, by the tag it stands for. */
const shortTag = (tag, row) => {
    if (row.kind === 'fill-in' && tag.text === KIND_TAGS['fill-in'].text) return 'Fill-in';
    if (row.kind === 'weekly' && !row.full) return `Weekly · ${row.sessions}`;
    if (tag.text === KIND_TAGS.mine.text) return 'You’re on';
    return tag.text;
};

/**
 * A phone's date cell: when (the date, its time under it), then the school, all read whole beside
 * the pinned action (#4461, #4581). The three don't fit on two lines at 375. The School and Time
 * columns are left out.
 */
const phoneCell = (date, school, time) => (
    <span data-row-stack style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', whiteSpace: 'nowrap', paddingBlock: 'var(--stack-md)' }}>
        {date}
        <span className="body-sm" style={subtle}>{time}</span>
        <span>{school}</span>
    </span>
);

/** A row of Open to you or All sessions (`from`: `open` or `all`): date, time, school, teacher, tutors, its tag, and its action if it has one. */
const openRow = (row, handlers, from, narrow, phone) => {
    const tag = tagOf(row);
    const time = formatRowTime(row);
    return {
        key: row.id,
        cells: [
            // What names the row, where the page puts focus after a take or an Undo, and F6 brings it back from a Flag.
            { key: row.sortDate, 'data-row-id': row.id, tabIndex: -1, content: phone ? phoneCell(<span style={medium}>{row.date}</span>, row.school, time) : <span style={medium}>{row.date}</span> },
            { key: row.sortTime, content: time },
            { key: row.school, content: row.school },
            { key: row.period, content: narrow ? teacherOf(row.period) : row.period },
            { key: row.tutors, content: <span style={subtle}>{row.tutors}</span> },
            {
                key: tag.text,
                // What a narrow table leaves out has no page to open here, so the tag's tip says it.
                content: narrow ? (
                    <TipTag
                        id={`${from}-${row.id}-kind`}
                        tip={`${row.period}. ${row.tutors} tutors.`}
                        status={tag.text}
                        appearance={tag.appearance}
                    >
                        {shortened(shortTag(tag, row), tag.text)}
                    </TipTag>
                ) : <StatusTag appearance={tag.appearance}>{tag.text}</StatusTag>,
            },
            { key: 'action', content: rowAction(row, handlers, from) },
        ],
    };
};

/** The words a Mine row is found by: what it shows, its tag (or its call-off's) included. */
const mineSearchText = (row, callOff) => [
    row.date, formatRowTime(row), row.school, row.period, row.students,
    row.canceled ? 'Canceled by the school' : (callOff ?? row.leave ?? row.tag)?.text,
].join(' ');

/**
 * A row of Mine. Today's row is tagged Today, says when its Zoom opens and
 * offers Open session; a session the school canceled says so, subdued, with
 * nothing to press, and one the school moved carries its tag. Otherwise the
 * school's name opens the session. A session still ahead, on another day,
 * offers More actions to call it off or ask for a swap; once a call-off is
 * sent its status says so, with a tip, and the menu offers only Withdraw
 * call-off, until the supervisor decides it. While a request to leave its
 * weekly slot waits, a session to come reads Leave requested.
 */
const mineRow = (row, today, { onOpenSession, onCallOff, onWithdrawCallOff }, { now, callOff, supervisor, narrow, phone }) => {
    const isToday = row.day === today;
    const canceled = Boolean(row.canceled);
    const join = joinTime(row.start);
    const calledOff = callOffTag(row, callOff, supervisor);
    let status;
    let statusKey;
    if (canceled) {
        // First, over a call-off too: the school's own cancellation needs none.
        status = (
            <TipTag id={`${row.id}-canceled`} tip={narrow ? `${row.canceled.replace(/\.$/, '')}. ${row.period}.` : row.canceled} status={narrow ? 'Canceled by the school' : undefined} appearance="warning">
                {narrow ? shortened('Canceled', 'Canceled by the school') : 'Canceled by the school'}
            </TipTag>
        );
        statusKey = 'Canceled by the school';
    } else if (calledOff) {
        status = (
            <TipTag id={`${row.id}-call-off`} tip={calledOff.tip} status={narrow ? calledOff.text : undefined} appearance={calledOff.appearance}>
                {narrow ? shortened(calledOff.short ?? 'Called off', calledOff.text) : calledOff.text}
            </TipTag>
        );
        statusKey = calledOff.text;
    } else if (row.tag && narrow && row.tag.text.startsWith('Moved from ')) {
        // The time it moved from is read in the tip, which starts with the full tag.
        status = <TipTag id={`${row.id}-tag`} tip={row.tag.tip ?? `${row.tag.text}.`} status={row.tag.text} appearance={row.tag.appearance}>{shortened('Moved', row.tag.text)}</TipTag>;
        statusKey = row.tag.text;
    } else if (row.leave && !isToday) {
        // Today's row keeps saying when it opens: the tutor still teaches it.
        status = (
            <TipTag id={`${row.id}-leave`} tip={row.leave.tip} status={narrow ? row.leave.text : undefined} appearance={row.leave.appearance}>
                {narrow ? shortened(row.leave.short, row.leave.text) : row.leave.text}
            </TipTag>
        );
        statusKey = row.leave.text;
    } else if (row.tag) {
        // A tag with something more to say takes focus for its tip; a fill-in's Fill-in tag says it all.
        status = row.tag.tip
            ? <TipTag id={`${row.id}-tag`} tip={row.tag.tip} appearance={row.tag.appearance}>{row.tag.text}</TipTag>
            : <StatusTag appearance={row.tag.appearance}>{row.tag.text}</StatusTag>;
        statusKey = row.tag.text;
    } else if (isToday) {
        // The row's Open says "Opens at" in full, in its tip.
        status = <StatusTag appearance="info">{narrow ? shortened(`Opens ${join}`, `Join opens ${join}`) : `Join opens ${join}`}</StatusTag>;
        statusKey = 'Scheduled';
    } else {
        status = <StatusTag appearance="neutral">Scheduled</StatusTag>;
        statusKey = 'Scheduled';
    }
    const menu = hasCallOffMenu(row, now, callOff)
        ? <CallOffMenu row={row} isSent={Boolean(callOff)} onCallOff={onCallOff} onWithdraw={onWithdrawCallOff} />
        : undefined;
    // A tutor who called off today has left the session: no way into it. After a swap they still teach it.
    const hasLeft = isToday && Boolean(callOff) && callOff.mode !== 'swap';
    const isOpenable = isToday && !canceled && !hasLeft;
    const action = (
        <RowAction
            width="narrow"
            word={isOpenable ? 'Open' : undefined}
            label={isOpenable ? `Open session, ${row.school}, ${row.date}` : undefined}
            tip={isOpenable ? `Opens at ${join}, ${JOIN_OPENS_MINUTES_BEFORE} minutes before the session` : undefined}
            onClick={() => onOpenSession?.(row)}
            menu={menu}
        />
    );
    const time = formatRowTime(row);
    const shownTime = canceled
        ? <span style={{ color: 'var(--ds-text-subtlest)', textDecoration: 'line-through' }}>{time}</span>
        : time;
    const dated = (
        <span style={dateAndTag}>
            {row.date}
            {/* The space is for the link's name; the gap draws it. */}
            {isToday ? <>{' '}<StatusTag appearance="info">Today</StatusTag></> : null}
        </span>
    );
    return {
        key: row.id,
        // The whole row opens the session; a canceled one, or one they left, has nothing to open.
        ...(canceled || hasLeft ? {} : { href: `#session-${row.id}`, linkLabel: linkName(isToday ? `${row.date} Today` : row.date, row.school), onOpen: () => onOpenSession?.(row), 'data-drill-row': row.id }),
        cells: [
            {
                key: `${row.day} ${row.start}`,
                ...NO_ELLIPSIS,
                content: phone ? phoneCell(dated, canceled ? <span style={subtle}>{row.school}</span> : row.school, shownTime) : dated,
            },
            { key: row.start, content: shownTime },
            { key: row.school, content: canceled ? <span style={subtle}>{row.school}</span> : row.school },
            { key: row.period, content: narrow ? teacherOf(row.period) : row.period },
            { key: statusKey, ...NO_ELLIPSIS, content: status },
            { key: 'action', ...NO_ELLIPSIS, content: action },
        ],
    };
};

/** The words an earlier row is found by: what it shows, and the tags of what is left of it. A reflected row is not found by "Reflected". */
const earlierSearchText = (row) => [
    row.date, formatRowTime(row), row.school, row.period, row.students,
    REFLECTION_LEFT[row.reflection]?.tag,
    row.escalation ? ESCALATION_TAGS[row.escalation.state].text : '',
].join(' ');

/**
 * An earlier row's one status tag. An escalation in review is what shows, with
 * what is left of the reflection in its tooltip; otherwise the reflection's own
 * tag shows, and a closed escalation is in its tooltip.
 */
const earlierStatus = (row) => {
    const left = REFLECTION_LEFT[row.reflection];
    const leftTip = left ? left.tip ?? row.uploadTip : null;
    const escalation = row.escalation ? ESCALATION_TAGS[row.escalation.state] : null;
    if (escalation && row.escalation.state === 'review') {
        const reflection = left ? `${left.tag}: ${leftTip}` : 'Reflected.';
        return {
            text: escalation.text,
            content: (
                <TipTag id={`${row.id}-escalation`} tip={`${row.escalation.tip} ${reflection}`} appearance={escalation.appearance}>
                    {escalation.text}
                </TipTag>
            ),
        };
    }
    const closed = escalation ? closedEscalationTip(row.escalation.tip) : null;
    if (left) {
        return {
            text: left.tag,
            content: (
                <TipTag id={`${row.id}-left`} tip={closed ? `${leftTip} ${closed}` : leftTip} appearance="warning">{left.tag}</TipTag>
            ),
        };
    }
    // The same tags Reflections gives a missed session, and one reported as not happening.
    if (MISSED_TAGS[row.reflection]) {
        const { text: outcome } = MISSED_TAGS[row.reflection];
        return { text: outcome, content: <MissedTag decision={row.reflection} /> };
    }
    const didNotHappen = row.reflection === 'didNotHappen';
    const text = didNotHappen ? 'Didn’t happen' : 'Reflected';
    const tag = didNotHappen
        ? <StatusTag appearance="neutral">{text}</StatusTag>
        : <StatusTag appearance="success" iconBefore="check">{text}</StatusTag>;
    return {
        text,
        content: closed ? <DescribedText id={`${row.id}-escalation`} tip={closed}>{tag}</DescribedText> : tag,
    };
};

/**
 * A row of the Earlier group: what is left of the session (Reflected, or
 * Reflection owed or Upload stopped with the Button that finishes it), its
 * escalation if one was raised, and, once reflected, the reflection to read.
 */
const earlierRow = (row, handlers, narrow, phone) => {
    const left = REFLECTION_LEFT[row.reflection];
    const status = earlierStatus(row);
    const time = formatRowTime(row);
    // The row opens what its word does; a reflected session's row opens the reflection, read only.
    const open = () => handlers[left ? left.action.handler : 'onOpenReflection']?.(row);
    const action = left ? (
        <RowAction
            width="narrow"
            word={left.action.text}
            label={`${left.action.label}, ${row.school}, ${row.date}`}
            tip={left.action.tip}
            onClick={open}
        />
    ) : null;
    return {
        key: row.id,
        href: `#session-${row.id}`,
        linkLabel: linkName(row.date, row.school),
        onOpen: open,
        'data-drill-row': row.id,
        cells: [
            { key: `${row.day} ${row.start}`, content: phone ? phoneCell(row.date, row.school, time) : row.date },
            { key: row.start, content: time },
            { key: row.school, content: row.school },
            { key: row.period, content: narrow ? teacherOf(row.period) : row.period },
            { key: status.text, ...NO_ELLIPSIS, content: status.content },
            { key: 'action', ...NO_ELLIPSIS, content: action },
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
 * Monday to Friday, with Today, Previous week and Next week. A called-off
 * session shows the same status in both, and its block goes quiet with its
 * time struck out; a narrow column shows only the last word of a decision, or
 * Pending.
 */
const SessionsTable = ({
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
    const [page, setPage] = useState(1);

    // A new range, search or sort starts the list again from page 1.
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
    const openBox = useRef(null);
    const scheduleBox = useRef(null);
    const openWidth = useOwnWidth(openBox);
    const scheduleWidth = useOwnWidth(scheduleBox);
    const openNarrow = openWidth < NARROW_TABLE_BELOW;
    const narrow = scheduleWidth < NARROW_TABLE_BELOW;
    const openPhone = openWidth < PHONE_TABLE_BELOW;
    const phone = scheduleWidth < PHONE_TABLE_BELOW;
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
            rows: sortGroup(earlierMatches.map((row) => earlierRow(row, handlers, narrow, phone)), sort),
        });
    }
    weeksInOrder.forEach((week) => {
        groups.push({
            band: showWeekBands ? bandRow(week.band) : null,
            rows: sortGroup(week.rows.map((row) => mineRow(row, today, handlers, { now, callOff: callOffs[row.id], supervisor, narrow, phone })), sort),
        });
    });

    const mineRows = noMatch ? [] : pageOfGroups(groups, startIndex, endIndex);

    const headFor = (head, isNarrow, isPhone, box, actionWidth = ROW_ACTION_WIDTH) => {
        const fitted = isNarrow ? narrowHead(head) : head;
        return isPhone ? phoneHead(fitted, box, actionWidth) : fitted;
    };
    const openTable = fitColumns(
        headFor(OPEN_HEAD, openNarrow, openPhone, openWidth),
        open.map((row) => openRow(row, handlers, 'open', openNarrow, openPhone)),
        [...(openNarrow ? ['tutors'] : []), ...(openPhone ? ['school', 'time'] : [])],
    );
    const allTable = fitColumns(
        headFor(ALL_HEAD, narrow, phone, scheduleWidth),
        all.map((row) => openRow(row, handlers, 'all', narrow, phone)),
        [...(narrow ? ['tutors'] : []), ...(phone ? ['school', 'time'] : [])],
    );

    const mineTable = fitColumns(
        headFor(MINE_HEAD, narrow, phone, scheduleWidth, ROW_ACTION_MENU_WIDTH),
        mineRows,
        phone ? ['school', 'time'] : [],
    );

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
                    onValueChange={handleRangeChange}
                    isSearchable={false}
                    marker="check"
                />
            ),
        },
    ] : undefined;
    // Every row under it, the Earlier group's included, as the pagination counts them.
    const count = isMineList ? `${totalSessions} ${totalSessions === 1 ? 'session' : 'sessions'}` : undefined;

    return (
        <>
            <div ref={openBox}>
            <Table data-testid="sessions-open" title={<OpenTitle count={open.length} />}>
                <DynamicTable
                    isFrozen
                    isEndFrozen
                    label="Open to you"
                    head={openTable.head}
                    rows={openTable.rows}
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
            </div>
            <div ref={scheduleBox}>
            <Table
                data-testid="sessions-schedule"
                title="Schedule"
                views={(
                    <Tabs appearance="pill" value={view} onValueChange={setView} aria-label="Which sessions">
                        {VIEWS.map((v) => <Tabs.Tab key={v.key} value={v.key}>{v.label}</Tabs.Tab>)}
                    </Tabs>
                )}
                format={(
                    <SegmentedControl
                        label="Schedule format"
                        spacing="compact"
                        options={FORMATS.map((f) => ({ value: f.key, label: f.label }))}
                        value={format}
                        onValueChange={setFormat}
                    />
                )}
                search={searchControl}
                filters={filters}
                count={count}
            >
                {isCalendar ? (
                    <SessionsWeekGrid
                        schedule={scheduleOf({ mine, earlier, all, today, callOffs })}
                        supervisor={supervisor}
                        monday={week}
                        view={view}
                        today={today}
                        now={now}
                        onTakeSession={onTakeSession}
                        onSignUp={onSignUp}
                        onOpenSession={onOpenSession}
                        onStartReflection={onStartReflection}
                        onUpload={onUpload}
                        onOpenReflection={onOpenReflection}
                        onCallOff={onCallOff}
                        onWithdrawCallOff={onWithdrawCallOff}
                    />
                ) : view === 'all' ? (
                    <DynamicTable
                        key="all"
                        isFrozen
                        isEndFrozen
                        label="All sessions"
                        head={allTable.head}
                        rows={allTable.rows}
                        defaultSortKey="date"
                        defaultSortOrder="ascending"
                        rowsPerPage={25}
                    />
                ) : (
                    // Mine orders its rows itself, within the Earlier group and within each week,
                    // so it hands the table one page and counts only the sessions, not the group rows.
                    <DynamicTable
                        key="mine"
                        isFrozen
                        isEndFrozen
                        label="Your sessions"
                        head={mineTable.head}
                        rows={mineTable.rows}
                        totalRows={totalSessions}
                        sortKey={sort.key}
                        sortOrder={sort.order}
                        onSort={handleSort}
                        page={currentPage}
                        onPageChange={setPage}
                        rowsPerPage={MINE_ROWS_PER_PAGE}
                        state={noMatch ? 'no results' : undefined}
                        noResultsView={(
                            <EmptyState
                                spacing="compact"
                                image={<Illustration scene="no-matches" size={160} />}
                                header={`No sessions match “${search.trim()}”.`}
                                primaryAction={<Button appearance="default" text="Reset filters" onClick={resetFilters} />}
                            />
                        )}
                    />
                )}
            </Table>
            </div>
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

SessionsTable.propTypes = {
    /** Open to you: fill-ins (`kind: 'fill-in'`) and weekly slots (`kind: 'weekly'`) that fit the tutor's week. */
    open: PropTypes.arrayOf(sessionShape),
    /**
     * Mine, by range (`week`, `next`, `month`, `semester`): the weeks it lists, each `{ band, rows }`. A row is placed by
     * `day` and `start`; `canceled` holds the school's note, and `tag` (`{ text, appearance, tip }`) a status the school set
     * or the Fill-in tag of a fill-in the tutor took, which has no tip.
     */
    mine: PropTypes.objectOf(PropTypes.arrayOf(weekShape)),
    /**
     * The Earlier group at the top of Mine: its `label`, its `rows` (each with `reflection`: `reflected`, `didNotHappen`, `pending`, `excused`, `unexcused`, `owed` or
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
     * is the supervisor's, `{ outcome: 'excused' | 'unexcused', at }`. A row's status shows its call-off, and so does its block in the Calendar.
     */
    callOffs: PropTypes.objectOf(callOffShape),
    /** The supervisor's name, as a call-off's status and tip write it. */
    supervisor: PropTypes.string,
    /** Call off this session or Ask for a swap in a row's More actions: called with the row and the choice, `calloff` or `swap`, or `leave` for Leave this weekly slot. */
    onCallOff: PropTypes.func,
    /** Withdraw call-off in a row's More actions: called with the row. */
    onWithdrawCallOff: PropTypes.func,
};

export { SessionsTable, SessionsTable as SessionsList };
export default SessionsTable;
