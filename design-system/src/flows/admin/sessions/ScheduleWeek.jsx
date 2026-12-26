import React, { useLayoutEffect, useRef } from 'react';
import PropTypes from 'prop-types';

import { Button, Icon, ScrollBar, StatusTag } from '@/components';
import { usePageNarrow, useWindowNarrow } from '@/lib/pageWidth';

import { formatHour, formatTime } from '../../shared/sessionTimes.js';
import { addDays, dateLabel, dateOf } from '../../toolkit/sessions/slotDates.js';
import { dayOfSession, hoursAt, hoursSpan } from './scheduleModel.js';

/** The most sessions an hour names before it counts the rest. */
const NAMED = 3;

const plural = (count) => `${count} ${count === 1 ? 'session' : 'sessions'}`;

/** A session its hour names: one that needs the supervisor, or one that is canceled. */
export const NamedSession = ({ session, need, onOpen }) => (
    <Button
        appearance="subtle"
        spacing="compact"
        className="plus-schedule-named"
        data-session-id={session.id}
        data-needs={need ? '' : undefined}
        onClick={(event) => onOpen(session, event.currentTarget)}
        text={(
            <>
                <Icon name={need ? 'triangle-exclamation' : 'ban'} color={need ? 'warning' : 'subtle'} />
                <span className="plus-schedule-named__where">{`${session.schoolShort} ${formatTime(session.startsAt)}`}</span>
                {' '}
                <span className="plus-schedule-named__what">{need?.text ?? 'Canceled'}</span>
            </>
        )}
    />
);

NamedSession.propTypes = {
    session: PropTypes.object.isRequired,
    need: PropTypes.shape({ kind: PropTypes.string, text: PropTypes.string }),
    onOpen: PropTypes.func.isRequired,
};

/**
 * A week at a glance: how many sessions start in each hour of each day, and by
 * name only the ones that need the supervisor or are canceled. An hour opens
 * its day. Under 768 the week scrolls sideways in its own box, today in view.
 */
const ScheduleWeek = ({ sessions, needs, monday, today, label, onOpenHour, onOpenSession }) => {
    const days = Array.from({ length: 5 }, (_, i) => addDays(monday, i));
    const span = hoursSpan(sessions);
    const cells = new Map();
    sessions.forEach((session) => {
        const key = `${dayOfSession(session)} ${Math.floor(hoursAt(session.startsAt))}`;
        cells.set(key, [...(cells.get(key) ?? []), session]);
    });
    const lastStart = Math.max(span.from, ...sessions.map((session) => Math.floor(hoursAt(session.startsAt))));
    const hours = Array.from({ length: lastStart - span.from + 1 }, (_, i) => span.from + i);
    const running = (list) => list.filter((session) => !session.canceled);
    const busiest = Math.max(1, ...[...cells.values()].map((list) => running(list).length));

    const isPageNarrow = usePageNarrow();
    const isNarrow = useWindowNarrow() || isPageNarrow;
    const boxRef = useRef(null);
    const todayRef = useRef(null);
    useLayoutEffect(() => {
        const past = todayRef.current?.getBoundingClientRect().right - boxRef.current?.getBoundingClientRect().right;
        if (past > 0) boxRef.current.scrollLeft += past;
    }, [monday, isNarrow]);

    const table = (
        <table className="plus-schedule-week" aria-label={`Sessions by hour, ${label}`}>
            <thead>
                <tr>
                    <td />
                    {days.map((day) => (
                        <th key={day} scope="col" ref={day === today ? todayRef : undefined} data-today={day === today ? '' : undefined}>
                            <span className="heading-xs plus-schedule-week__day">
                                <span>{dateLabel(dateOf(day))}</span>
                                {day === today && <StatusTag appearance="info">Today</StatusTag>}
                            </span>
                            <span className="body-sm plus-schedule-week__total">
                                {plural(running(sessions.filter((session) => dayOfSession(session) === day)).length)}
                            </span>
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {hours.map((hour) => (
                    <tr key={hour}>
                        <th scope="row" className="body-sm">{formatHour(hour)}</th>
                        {days.map((day) => {
                            const list = cells.get(`${day} ${hour}`) ?? [];
                            const count = running(list).length;
                            const named = list.filter((session) => session.canceled || needs(session));
                            const more = named.length - NAMED;
                            return (
                                <td key={day} data-today={day === today ? '' : undefined}>
                                    {count > 0 && (
                                        <Button
                                            appearance="subtle"
                                            spacing="compact"
                                            className="plus-schedule-week__hour"
                                            data-hour-cell={`${day} ${hour}`}
                                            aria-label={`${plural(count)}, ${dateLabel(dateOf(day))}, ${formatHour(hour)}`}
                                            onClick={() => onOpenHour(day, hour)}
                                            text={(
                                                <>
                                                    <span>{plural(count)}</span>
                                                    <span aria-hidden="true" className="plus-schedule-week__bar" style={{ '--filled': `${(count / busiest) * 100}%` }} />
                                                </>
                                            )}
                                        />
                                    )}
                                    {named.length > 0 && (
                                        <ul>
                                            {named.slice(0, NAMED).map((session) => (
                                                <li key={session.id}><NamedSession session={session} need={needs(session)} onOpen={onOpenSession} /></li>
                                            ))}
                                            {more > 0 && (
                                                <li><Button appearance="subtle" spacing="compact" text={`${more} more`} aria-label={`${more} more, ${dateLabel(dateOf(day))}, ${formatHour(hour)}`} onClick={() => onOpenHour(day, hour)} /></li>
                                            )}
                                        </ul>
                                    )}
                                </td>
                            );
                        })}
                    </tr>
                ))}
            </tbody>
        </table>
    );
    const box = { ref: boxRef, role: 'group', 'aria-label': `Week, ${label}` };
    return isNarrow ? <ScrollBar horizontal {...box}>{table}</ScrollBar> : <div {...box}>{table}</div>;
};

ScheduleWeek.propTypes = {
    /** The week's sessions, filtered. */
    sessions: PropTypes.arrayOf(PropTypes.object).isRequired,
    /** What a session needs from the supervisor, or null. */
    needs: PropTypes.func.isRequired,
    monday: PropTypes.string.isRequired,
    today: PropTypes.string.isRequired,
    /** The range in words: "Nov 16 to 20". */
    label: PropTypes.string.isRequired,
    /** Called with the day and the hour. */
    onOpenHour: PropTypes.func.isRequired,
    /** Called with the session and the button pressed. */
    onOpenSession: PropTypes.func.isRequired,
};

export default ScheduleWeek;
