import React, { useLayoutEffect, useRef, useState } from 'react';
import { MISSED_TAGS } from '../../shared/missedSessions.js';
import PropTypes from 'prop-types';

import { Button, IconButton, ScrollBar, StatusTag, Tooltip } from '@/components';

import { JOIN_OPENS_MINUTES_BEFORE, SUPERVISOR } from '../fixtures.js';
import { TipTag } from '@/flows/shared/describedControls.jsx';
import { CallOffMenu } from './CallOffMenu.jsx';
import { callOffShape, callOffTag, hasCallOffMenu } from './callOff.js';
import { usePageNarrow, useWindowNarrow } from '@/lib/pageWidth';
import { formatJoinTime, formatRowTime } from './sessionTimes.js';
import { REFLECTION_LEFT } from './reflectionLeft.js';
import { weekLabel } from './slotDates.js';
import { takeConfirm } from './takeConfirm.js';
import { clockLabel, hourLabel, hoursOfNow, weekOf } from './weekGrid.js';
import './SessionsWeekGrid.scss';

/** The height of one hour in the grid, declared once on the grid as `--week-hour`. */
const HOUR_HEIGHT = 'calc(var(--height-300) * 2.25)';
const HOUR = 'var(--week-hour)';
/** The width of the column of hour labels, and of the all-day row's label. */
const AXIS = 'calc(var(--width-500) * 0.75)';
/** Where a block's text starts in its column: the block's own inset, then its padding. The day's date starts there too. */
const TEXT_EDGE = 'calc(var(--inline-sm) + var(--border-width-default) + var(--inline-md))';
const LINE = 'var(--border-width-default) solid var(--ds-border)';

const subtle = { color: 'var(--ds-text-subtle)' };
const tabular = { fontVariantNumeric: 'tabular-nums' };
const inline = { display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' };
const bare = { listStyle: 'none', margin: 0, padding: 0 };
const columns = { display: 'grid', gridTemplateColumns: `${AXIS} repeat(5, minmax(0, 1fr))` };

/** The id a block's tips hang on, from its session. */
const idOf = (block) => `week-${block.key.replace(/[^a-z0-9]+/gi, '-')}`;

/**
 * The one thing a block does, by its kind: the Button it shows (`text`), or
 * its school as the link when the block is the whole invitation. `covers` says
 * the click works anywhere on the block; an open fill-in leaves it to the
 * Button alone, because taking one puts the tutor on the session at once. A
 * called-off session opens from its school's name, as its row does, except on
 * its own day, when it offers nothing.
 */
const actionOf = ({ row, kind: blockKind, day, callOff }, dayLabel, on, today) => {
    // A swap asked for today leaves the session theirs to open until someone fills in.
    const kind = blockKind === 'calledOff' && day === today && callOff?.mode === 'swap' ? 'today' : blockKind;
    const where = `${row.school}, ${dayLabel}`;
    if (kind === 'open') {
        return { text: 'Take', appearance: 'primary', label: `Take session, ${row.school}, ${row.date}`, covers: false, confirm: takeConfirm(row), onClick: () => on.onTakeSession?.(row, { from: 'calendar' }) };
    }
    if (kind === 'sign') {
        return { text: 'Sign up', label: `Sign up, ${row.school}, ${row.date}`, covers: true, onClick: () => on.onSignUp?.(row, { from: 'calendar' }) };
    }
    if (kind === 'today') {
        const join = formatJoinTime(row.start ?? row.sortTime, JOIN_OPENS_MINUTES_BEFORE);
        return {
            text: 'Open', label: `Open session, ${where}`, covers: true, showsTip: true, tip: `Join opens ${join}, ${JOIN_OPENS_MINUTES_BEFORE} minutes before the session`, onClick: () => on.onOpenSession?.(row),
        };
    }
    if (kind === 'past') {
        const left = REFLECTION_LEFT[row.reflection];
        if (left) return { text: left.action.text, label: `${left.action.label}, ${where}`, covers: true, tip: left.action.tip, onClick: () => on[left.action.handler]?.(row) };
        if (row.reflection) return { label: where, covers: true, tip: `Open the session\u2019s ${MISSED_TAGS[row.reflection] ? 'explanation' : row.reflection === 'didNotHappen' ? 'report' : 'reflection'}, read only`, onClick: () => on.onOpenReflection?.(row) };
        return null;
    }
    if (kind === 'calledOff' && day === today) return null;
    return { label: where, covers: true, tip: 'Open the session', onClick: () => on.onOpenSession?.(row) };
};

/**
 * A block's Button. What it opens is its accessible description; today's also
 * shows as a tooltip under the block, where it leaves the session readable.
 */
const BlockButton = ({ id, action, ...buttonProps }) => {
    const described = action.tip ? { 'aria-describedby': id } : {};
    const button = <Button spacing="compact" aria-label={action.label} onClick={action.onClick} data-agent-confirm={action.confirm} {...described} {...buttonProps} />;
    return (
        <>
            {action.showsTip ? <Tooltip text={action.tip} placement="bottom">{button}</Tooltip> : button}
            {action.tip ? <span id={id} className="visually-hidden">{action.tip}</span> : null}
        </>
    );
};

/**
 * A called-off block's status, on one line. One that doesn't fit shows as its
 * one word (`short`: Excused, Unexcused or Pending). The other words stay for
 * a screen reader, and the tip then starts with the whole status. Measured,
 * since the room depends on the page around it.
 */
const CallOffStatus = ({ id, status: { text, short, tip, appearance } }) => {
    const box = useRef(null);
    const [isShort, setIsShort] = useState(false);
    useLayoutEffect(() => {
        if (!short) {
            setIsShort(false);
            return undefined;
        }
        const measure = () => {
            const rest = [...box.current.querySelectorAll('[data-rest]')];
            // Measured with every word showing, then set back before anything paints.
            rest.forEach((words) => words.classList.remove('visually-hidden'));
            const overflows = box.current.scrollWidth > box.current.clientWidth;
            rest.forEach((words) => words.classList.toggle('visually-hidden', overflows));
            setIsShort(overflows);
        };
        measure();
        // The block, not the tag: the tag's own width changes with its words.
        const observer = new ResizeObserver(measure);
        observer.observe(box.current.parentElement);
        document.fonts?.addEventListener('loadingdone', measure);
        return () => {
            observer.disconnect();
            document.fonts?.removeEventListener('loadingdone', measure);
        };
    }, [short, text]);
    const [before, after] = short ? text.split(short).map((words) => words.trim()) : [];
    return (
        <span ref={box} className="plus-week-block__tag">
            <TipTag id={id} tip={tip} status={isShort ? text : undefined} appearance={appearance}>
                {short ? (
                    <>
                        {before ? <><span data-rest>{before}</span>{' '}</> : null}
                        {short}
                        {after ? <>{' '}<span data-rest>{after}</span></> : null}
                    </>
                ) : text}
            </TipTag>
        </span>
    );
};

CallOffStatus.propTypes = {
    id: PropTypes.string.isRequired,
    status: PropTypes.shape({
        text: PropTypes.string.isRequired,
        short: PropTypes.string,
        tip: PropTypes.string.isRequired,
        appearance: PropTypes.string.isRequired,
    }).isRequired,
};

/**
 * One block, read top down as a session is named everywhere else: the school,
 * the teacher and period, then the time, each on its own line from one edge.
 * In a narrow column the period leaves whole rather than cut mid-word. Under
 * the lines sits the block's Button, the New tag on a session signed up for
 * this visit, or, once called off, the status its row shows, with the time
 * struck out.
 */
const Block = ({ block, dayLabel, today, now, range, handlers, supervisor }) => {
    const { row, kind } = block;
    const id = idOf(block);
    const action = actionOf(block, dayLabel, handlers, today);
    const calledOff = callOffTag(row, block.callOff, supervisor);
    const [teacher, ...period] = row.period.split(', ');
    // The tutor's own sessions to come offer More actions, as their rows do. A called-off block keeps its status alone.
    const hasMenu = Boolean(handlers.onCallOff && row.day) && ['mine', 'today', 'new'].includes(kind) && hasCallOffMenu(row, now, block.callOff);
    const menu = hasMenu ? (
        <span className="plus-week-block__more">
            <CallOffMenu row={row} onCallOff={handlers.onCallOff} onWithdraw={handlers.onWithdrawCallOff} />
        </span>
    ) : null;
    return (
        <li
            className="plus-week-block"
            data-block-kind={kind}
            // Until the supervisor decides it: a swap still open keeps its time unstruck.
            data-call-off={block.callOff?.decision ? undefined : block.callOff?.mode}
            data-block-covered={action?.covers ? '' : undefined}
            data-row-id={row.id}
            // Focus lands here after a take or an Undo, and F6 brings it back from a Flag.
            tabIndex={-1}
            style={{
                insetBlockStart: `calc(${HOUR} * ${block.start - range.from} + var(--stack-sm) / 2)`,
                blockSize: `calc(${HOUR} * ${block.end - block.start} - var(--stack-sm))`,
            }}
        >
            <div className="plus-week-block__body">
                <span className="plus-week-block__lines body-sm" data-block-title>
                    {action && !action.text ? (
                        <BlockButton id={`${id}-open-tip`} action={action} appearance="link" className="plus-week-block__school" text={row.school} />
                    ) : (
                        <span className="plus-week-block__school body-default" data-block-school>{row.school}</span>
                    )}
                    <span className="plus-week-block__teacher" data-block-teacher>
                        <span>{teacher}</span>
                        {period.length ? <span>{`, ${period.join(', ')}`}</span> : null}
                    </span>
                    <span className="plus-week-block__time" data-block-time>{formatRowTime(row).replaceAll(' ', '\u00a0')}</span>
                </span>
                {action?.text ? (
                    <span className="plus-week-block__action">
                        <span className="plus-week-block__go">
                            <BlockButton id={`${id}-tip`} action={action} appearance={action.appearance ?? 'default'} shouldFitContainer text={action.text} />
                        </span>
                        {menu}
                    </span>
                ) : null}
                {kind === 'new' && !row.leave ? (
                    <span className="plus-week-block__foot">
                        <span className="plus-week-block__tag"><TipTag id={`${id}-new`} tip={block.tip} appearance="success">New</TipTag></span>
                        {action?.text ? null : menu}
                    </span>
                ) : null}
                {row.leave && menu ? (
                    <span className="plus-week-block__foot">
                        <span className="plus-week-block__tag"><TipTag id={`${id}-leave`} tip={row.leave.tip} status={row.leave.text} appearance={row.leave.appearance}>{row.leave.short}</TipTag></span>
                        {action?.text ? null : menu}
                    </span>
                ) : null}
                {kind !== 'new' && !row.leave && !action?.text && menu ? <span className="plus-week-block__foot">{menu}</span> : null}
                {calledOff ? <CallOffStatus id={`${id}-call-off`} status={calledOff} /> : null}
            </div>
        </li>
    );
};

const blockShape = PropTypes.shape({
    key: PropTypes.string.isRequired,
    start: PropTypes.number.isRequired,
    end: PropTypes.number.isRequired,
    time: PropTypes.string.isRequired,
    kind: PropTypes.string.isRequired,
    row: PropTypes.object.isRequired,
    tip: PropTypes.string,
    callOff: callOffShape,
});
const rangeShape = PropTypes.shape({ from: PropTypes.number.isRequired, to: PropTypes.number.isRequired });

Block.propTypes = {
    block: blockShape.isRequired,
    dayLabel: PropTypes.string.isRequired,
    today: PropTypes.string.isRequired,
    now: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]).isRequired,
    supervisor: PropTypes.string.isRequired,
    range: rangeShape.isRequired,
    onTakeSession: PropTypes.func,
    onSignUp: PropTypes.func,
    onOpenSession: PropTypes.func,
    onCallOff: PropTypes.func,
    onWithdrawCallOff: PropTypes.func,
};

/**
 * Today, Previous week and Next week, then the week the grid shows: the
 * Calendar's controls at the end of the Schedule's toolbar.
 */
export const WeekNav = ({ monday, onToday, onShift }) => (
    <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
        <Button text="Today" spacing="compact" onClick={onToday} />
        <IconButton icon="chevron-left" label="Previous week" appearance="subtle" spacing="compact" onClick={() => onShift(-1)} />
        <IconButton icon="chevron-right" label="Next week" appearance="subtle" spacing="compact" onClick={() => onShift(1)} />
        <span className="heading-xs" style={tabular}>{weekLabel(monday)}</span>
    </span>
);

WeekNav.propTypes = {
    /** The Monday of the week shown, as `YYYY-MM-DD`. */
    monday: PropTypes.string.isRequired,
    /** Today: back to the week now falls in. */
    onToday: PropTypes.func.isRequired,
    /** Previous week or Next week: called with -1 or 1. */
    onShift: PropTypes.func.isRequired,
};

/**
 * The Schedule's Calendar: Monday to Friday of one week, with an all-day row
 * for canceled days and closed schools, and hour lines that span the week's
 * sessions. Each session is a block placed by its day and hours, read as
 * drawn: past, today, the tutor's own, new, called off (quiet, with its
 * status), an open fill-in (dashed) and a weekly slot with a spot left
 * (dashed). A line marks now on today, named for the time. Mine shows the
 * tutor's sessions; All sessions adds the fill-ins and weekly slots.
 * On a screen under 768 the week keeps its columns and
 * scrolls sideways in its own box, as a wide table does, and opens with today in view.
 */
const SessionsWeekGrid = ({
    schedule, monday, view = 'mine', today, now, onTakeSession, onSignUp, onOpenSession, onStartReflection, onUpload, onOpenReflection,
    supervisor = SUPERVISOR.name, onCallOff, onWithdrawCallOff,
}) => {
    const handlers = { onTakeSession, onSignUp, onOpenSession, onStartReflection, onUpload, onOpenReflection, onCallOff, onWithdrawCallOff };
    const { range, days } = weekOf(schedule, monday, view);
    const hours = Array.from({ length: range.to - range.from }, (_, i) => range.from + i);
    const nowAt = hoursOfNow(now);
    const showNow = nowAt >= range.from && nowAt <= range.to;
    const bodyHeight = `calc(${HOUR} * ${range.to - range.from})`;
    // A phone's window, or a Frame under 768 in a wider one.
    const isPageNarrow = usePageNarrow();
    const isNarrow = useWindowNarrow() || isPageNarrow;
    const boxRef = useRef(null);
    const todayRef = useRef(null);
    useLayoutEffect(() => {
        const box = boxRef.current;
        const past = todayRef.current?.getBoundingClientRect().right - box?.getBoundingClientRect().right;
        if (past > 0) box.scrollLeft += past;
    }, [monday, isNarrow]);
    const week = (
        <div style={{ minInlineSize: 'var(--content-min-width)', '--week-hour': HOUR_HEIGHT, borderBlockStart: LINE }}>
            <div style={{ ...columns, borderBlockEnd: LINE }}>
                <span />
                {days.map((d) => (
                    <span key={d.day} ref={d.day === today ? todayRef : undefined} className="body-sm" style={{ ...inline, ...tabular, flexWrap: 'wrap', paddingBlock: 'var(--stack-md)', paddingInline: TEXT_EDGE }}>
                        <span style={{ whiteSpace: 'nowrap', ...(d.day === today ? { color: 'var(--ds-text)', fontWeight: 'var(--type-weight-semibold)' } : subtle) }}>{d.label}</span>
                        {d.day === today ? <StatusTag appearance="info">Today</StatusTag> : null}
                    </span>
                ))}
            </div>
            <div style={{ ...columns, borderBlockEnd: LINE }}>
                <span className="body-sm" style={{ color: 'var(--ds-text-subtlest)', padding: 'var(--stack-sm) var(--inline-md) var(--stack-sm) 0', textAlign: 'end' }}>All day</span>
                {days.map((d) => (
                    <ul
                        key={d.day}
                        aria-label={`All day, ${d.label}`}
                        style={{ ...bare, display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', padding: 'var(--stack-sm)', minInlineSize: 0, borderInlineStart: LINE }}
                    >
                        {d.notes.map((note) => (
                            // Positioned, so the hidden school name stays in the Calendar's own scroll box.
                            <li key={note.key} style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--stack-sm)' }}>
                                {/* The school is read in the tag's name, so it is not said twice. */}
                                {note.school ? <span aria-hidden="true" className="body-sm">{note.school}</span> : null}
                                <TipTag id={`week-note-${note.key}`} tip={note.tip} appearance="warning">
                                    {note.school ? <><span className="visually-hidden">{note.school}</span>{' '}</> : null}
                                    {note.text}
                                </TipTag>
                            </li>
                        ))}
                    </ul>
                ))}
            </div>
            <div style={columns}>
                <div aria-hidden="true" style={{ position: 'relative', blockSize: bodyHeight }}>
                    {hours.map((hour) => (
                        <span
                            key={hour}
                            data-hour={hour}
                            className="body-sm"
                            style={{ position: 'absolute', insetInlineEnd: 'var(--inline-md)', insetBlockStart: `calc(${HOUR} * ${hour - range.from} + var(--stack-sm))`, color: 'var(--ds-text-subtlest)' }}
                        >
                            {hourLabel(hour)}
                        </span>
                    ))}
                </div>
                {days.map((d) => (
                    <div key={d.day} style={{ position: 'relative', blockSize: bodyHeight, borderInlineStart: LINE }}>
                        {hours.slice(1).map((hour) => (
                            <span
                                key={hour}
                                aria-hidden="true"
                                style={{ position: 'absolute', insetInline: 0, insetBlockStart: `calc(${HOUR} * ${hour - range.from})`, borderBlockStart: LINE }}
                            />
                        ))}
                        <ul aria-label={d.label} style={bare}>
                            {d.blocks.map((block) => (
                                <Block key={block.key} block={block} dayLabel={d.label} today={today} now={now} range={range} handlers={handlers} supervisor={supervisor} />
                            ))}
                        </ul>
                        {d.day === today && showNow ? (
                            <span
                                data-now
                                role="img"
                                aria-label={`Now, ${clockLabel(now)}`}
                                style={{
                                    position: 'absolute',
                                    insetInline: 0,
                                    insetBlockStart: `calc(${HOUR} * ${nowAt - range.from})`,
                                    borderBlockStart: 'var(--border-width-selected) solid var(--ds-border-selected)',
                                }}
                            />
                        ) : null}
                    </div>
                ))}
            </div>
        </div>
    );
    const box = { ref: boxRef, role: 'group', 'aria-label': `Calendar, ${weekLabel(monday)}` };
    return isNarrow ? <ScrollBar horizontal {...box}>{week}</ScrollBar> : <div {...box}>{week}</div>;
};

SessionsWeekGrid.propTypes = {
    /** Every block and all-day note the Schedule holds, from `scheduleOf`. */
    schedule: PropTypes.shape({
        blocks: PropTypes.arrayOf(blockShape).isRequired,
        notes: PropTypes.arrayOf(PropTypes.shape({
            key: PropTypes.string.isRequired, day: PropTypes.string.isRequired, school: PropTypes.string, text: PropTypes.string.isRequired, tip: PropTypes.string.isRequired,
        })).isRequired,
    }).isRequired,
    /** The Monday of the week shown, as `YYYY-MM-DD`. */
    monday: PropTypes.string.isRequired,
    /** Which sessions it shows: `mine`, or `all`, which adds the fill-ins and weekly slots. */
    view: PropTypes.oneOf(['mine', 'all']),
    /** Today, as `YYYY-MM-DD`: its column is marked Today and its session offers Open session. */
    today: PropTypes.string.isRequired,
    /** The supervisor's name, as a call-off's status and tip write it. */
    supervisor: PropTypes.string,
    /** The fixed "now" (an ISO string or a Date), where the line on today sits. */
    now: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]).isRequired,
    /** An open fill-in's Take session: called with its row and `{ from: 'calendar' }`. */
    onTakeSession: PropTypes.func,
    /** A weekly slot's Sign up: called with its row and `{ from: 'calendar' }`. */
    onSignUp: PropTypes.func,
    /** Today's session or one still ahead, opened from its block: called with its row. */
    onOpenSession: PropTypes.func,
    /** A past session whose reflection is owed: called with its row. */
    onStartReflection: PropTypes.func,
    /** A past session whose recording upload stopped: called with its row. */
    onUpload: PropTypes.func,
    /** A past session already reflected, opened to read: called with its row. */
    onOpenReflection: PropTypes.func,
    /** Call off this session or Ask for a swap, from a block's More actions: called with the row and `calloff` or `swap`, or `leave` for Leave this weekly slot. Without it, no block offers them. */
    onCallOff: PropTypes.func,
    /** Withdraw call-off, as the menu takes it. */
    onWithdrawCallOff: PropTypes.func,
};

export { SessionsWeekGrid };
export default SessionsWeekGrid;
