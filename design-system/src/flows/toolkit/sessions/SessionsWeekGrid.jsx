import React from 'react';
import PropTypes from 'prop-types';

import { Button, IconButton, StatusTag } from '@/components';

import { JOIN_OPENS_MINUTES_BEFORE } from '../fixtures.js';
import { DescribedButton, TipTag } from './describedControls.jsx';
import { formatJoinTime, formatRowTime } from './sessionTimes.js';
import { weekLabel } from './slotDates.js';
import { clockLabel, hourLabel, hoursOfNow, weekOf } from './weekGrid.js';

/** The height of one hour in the grid, declared once on the grid as `--week-hour`. */
const HOUR_HEIGHT = 'calc(var(--height-300) * 1.5)';
const HOUR = 'var(--week-hour)';
/** The width of the column of hour labels, and of the all-day row's label. */
const AXIS = 'var(--width-500)';
const LINE = 'var(--border-width-default) solid var(--ds-border)';

const subtle = { color: 'var(--ds-text-subtle)' };
const tabular = { fontVariantNumeric: 'tabular-nums' };
const inline = { display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' };
/** A row in a block that wraps onto a second line rather than clip in a narrow column. */
const wraps = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--inline-sm)', maxInlineSize: '100%' };
const bare = { listStyle: 'none', margin: 0, padding: 0 };
const columns = { display: 'grid', gridTemplateColumns: `${AXIS} repeat(5, minmax(0, 1fr))` };

/** How each kind of block reads: its fill, its edge, and its text. */
const LOOK = {
    past: { background: 'var(--ds-surface-sunken)', border: 'var(--border-width-default) solid var(--ds-border)', color: 'var(--ds-text-subtle)' },
    today: { background: 'var(--ds-background-selected)', border: 'var(--border-width-default) solid var(--ds-background-selected)', color: 'var(--ds-text-selected)' },
    mine: { background: 'var(--ds-surface)', border: 'var(--border-width-default) solid var(--ds-border-bold)', color: 'var(--ds-text)' },
    new: { background: 'var(--ds-surface)', border: 'var(--border-width-default) solid var(--ds-border-bold)', color: 'var(--ds-text)' },
    open: { background: 'var(--ds-surface)', border: 'var(--border-width-default) dashed var(--ds-border-selected)', color: 'var(--ds-text-selected)' },
    sign: { background: 'var(--ds-surface)', border: 'var(--border-width-default) dotted var(--ds-border-bold)', color: 'var(--ds-text-subtle)' },
};

/** The id a block's tips hang on, from its day, start and school. */
const idOf = (block) => `week-${block.key.replace(/[^a-z0-9]+/gi, '-')}`;

/**
 * One block: its time and school, and what it offers. The tutor's own
 * sessions name the school as a link to the session, named with its day and
 * described as the list describes it; today's says when its Zoom opens and
 * offers Open session; an open fill-in offers Take session and a weekly slot
 * Sign up, named as the lists name them; a session signed up for this visit
 * carries its New tag. A school too long for its column ends in an ellipsis.
 */
const Block = ({ block, dayLabel, range, onTakeSession, onSignUp, onOpenSession }) => {
    const { row, kind } = block;
    const look = LOOK[kind];
    const id = idOf(block);
    const isOwn = kind === 'today' || kind === 'mine' || kind === 'new';
    const join = kind === 'today' ? formatJoinTime(row.start ?? row.sortTime, JOIN_OPENS_MINUTES_BEFORE) : null;
    const time = formatRowTime(row);
    return (
        <li
            data-block-kind={kind}
            data-row-id={row.id}
            style={{
                position: 'absolute',
                insetInline: 'var(--inline-sm)',
                insetBlockStart: `calc(${HOUR} * ${block.start - range.from} + var(--stack-sm) / 2)`,
                blockSize: `calc(${HOUR} * ${block.end - block.start} - var(--stack-sm))`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 'var(--stack-sm)',
                paddingBlock: 'var(--stack-sm)',
                paddingInline: 'var(--inline-md)',
                borderRadius: 'var(--radius-md)',
                overflow: 'hidden',
                ...look,
            }}
        >
            <span
                className="body-sm"
                // The row uses the block's side padding, so a school link can keep a 24 box and the time still fits.
                style={{ ...inline, maxInlineSize: 'calc(100% + 2 * var(--inline-md))', minInlineSize: 0, marginInline: 'calc(-1 * var(--inline-md))' }}
                data-block-title
            >
                <span style={{ ...tabular, whiteSpace: 'nowrap', minInlineSize: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{time}</span>
                {isOwn ? (
                    <DescribedButton
                        id={`${id}-open-tip`}
                        tip={kind === 'today' ? 'Open the session: Get ready, then Join Zoom' : 'Open the session'}
                        appearance="link"
                        spacing="compact"
                        text={row.school}
                        aria-label={`${row.school}, ${dayLabel}`}
                        // At least the 24 pointer-target floor, and still able to end in an ellipsis in a narrow column.
                        style={{ minInlineSize: 'var(--control-sm)' }}
                        onClick={() => onOpenSession?.(row)}
                    />
                ) : (
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.school}</span>
                )}
            </span>
            {kind === 'today' ? (
                <span style={wraps}>
                    <span className="body-sm" style={subtle}>{`Join opens ${join}`}</span>
                    <DescribedButton
                        id={`${id}-join`}
                        tip={`Opens at ${join}, ${JOIN_OPENS_MINUTES_BEFORE} minutes before the session`}
                        text="Open session"
                        spacing="compact"
                        aria-label={`Open session, ${row.school}, ${dayLabel}`}
                        onClick={() => onOpenSession?.(row)}
                    />
                </span>
            ) : null}
            {kind === 'open' ? (
                <Button text="Take session" spacing="compact" aria-label={`Take session, ${row.school}, ${row.date}`} onClick={() => onTakeSession?.(row, { from: 'calendar' })} />
            ) : null}
            {kind === 'sign' ? (
                <Button text="Sign up" spacing="compact" aria-label={`Sign up, ${row.school}, ${row.date}`} onClick={() => onSignUp?.(row, { from: 'calendar' })} />
            ) : null}
            {kind === 'new' ? <TipTag id={`${id}-new`} tip={block.tip} appearance="success">New</TipTag> : null}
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
});
const rangeShape = PropTypes.shape({ from: PropTypes.number.isRequired, to: PropTypes.number.isRequired });

Block.propTypes = {
    block: blockShape.isRequired,
    dayLabel: PropTypes.string.isRequired,
    range: rangeShape.isRequired,
    onTakeSession: PropTypes.func,
    onSignUp: PropTypes.func,
    onOpenSession: PropTypes.func,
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
 * drawn: past, today, the tutor's own, new, an open fill-in (dashed) and a
 * weekly slot with a spot left (dotted). A line marks now on today, named for the time. Mine
 * shows the tutor's sessions; All sessions adds the fill-ins and weekly slots.
 */
const SessionsWeekGrid = ({
    schedule, monday, view = 'mine', today, now, onTakeSession, onSignUp, onOpenSession,
}) => {
    const { range, days } = weekOf(schedule, monday, view);
    const hours = Array.from({ length: range.to - range.from }, (_, i) => range.from + i);
    const nowAt = hoursOfNow(now);
    const showNow = nowAt >= range.from && nowAt <= range.to;
    const bodyHeight = `calc(${HOUR} * ${range.to - range.from})`;
    return (
        <div role="group" aria-label={`Calendar, ${weekLabel(monday)}`} style={{ '--week-hour': HOUR_HEIGHT, borderBlockStart: LINE }}>
            <div style={{ ...columns, borderBlockEnd: LINE }}>
                <span />
                {days.map((d) => (
                    <span key={d.day} className="body-sm" style={{ ...inline, ...tabular, paddingBlock: 'var(--stack-md)', paddingInline: 'var(--inline-md)' }}>
                        <span style={d.day === today ? { color: 'var(--ds-text)', fontWeight: 'var(--type-weight-semibold)' } : subtle}>{d.label}</span>
                        {d.day === today ? <StatusTag appearance="info">Today</StatusTag> : null}
                    </span>
                ))}
            </div>
            <div style={{ ...columns, borderBlockEnd: LINE }}>
                <span className="body-sm" style={{ color: 'var(--ds-text-subtlest)', paddingBlock: 'var(--stack-sm)' }}>All day</span>
                {days.map((d) => (
                    <ul
                        key={d.day}
                        aria-label={`All day, ${d.label}`}
                        style={{ ...bare, display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', padding: 'var(--stack-sm)', minInlineSize: 0, borderInlineStart: LINE }}
                    >
                        {d.notes.map((note) => (
                            <li key={note.key}>
                                <TipTag id={`week-note-${note.key}`} tip={note.tip} appearance="warning">{note.text}</TipTag>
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
                            style={{ position: 'absolute', insetBlockStart: `calc(${HOUR} * ${hour - range.from} + var(--stack-sm))`, color: 'var(--ds-text-subtlest)' }}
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
                                <Block key={block.key} block={block} dayLabel={d.label} range={range} onTakeSession={onTakeSession} onSignUp={onSignUp} onOpenSession={onOpenSession} />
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
};

SessionsWeekGrid.propTypes = {
    /** Every block and all-day note the Schedule holds, from `scheduleOf`. */
    schedule: PropTypes.shape({
        blocks: PropTypes.arrayOf(blockShape).isRequired,
        notes: PropTypes.arrayOf(PropTypes.shape({
            key: PropTypes.string.isRequired, day: PropTypes.string.isRequired, text: PropTypes.string.isRequired, tip: PropTypes.string.isRequired,
        })).isRequired,
    }).isRequired,
    /** The Monday of the week shown, as `YYYY-MM-DD`. */
    monday: PropTypes.string.isRequired,
    /** Which sessions it shows: `mine`, or `all`, which adds the fill-ins and weekly slots. */
    view: PropTypes.oneOf(['mine', 'all']),
    /** Today, as `YYYY-MM-DD`: its column is marked Today and its session offers Open session. */
    today: PropTypes.string.isRequired,
    /** The fixed "now" (an ISO string or a Date), where the line on today sits. */
    now: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]).isRequired,
    /** An open fill-in's Take session: called with its row and `{ from: 'calendar' }`. */
    onTakeSession: PropTypes.func,
    /** A weekly slot's Sign up: called with its row and `{ from: 'calendar' }`. */
    onSignUp: PropTypes.func,
    /** A session's school, or today's Open session: called with its row. */
    onOpenSession: PropTypes.func,
};

export { SessionsWeekGrid };
export default SessionsWeekGrid;
