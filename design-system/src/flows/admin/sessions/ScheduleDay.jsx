import React, { useLayoutEffect, useRef } from 'react';
import PropTypes from 'prop-types';

import { Button, ScrollBar } from '@/components';

import { formatHour, formatTime } from '../../shared/sessionTimes.js';
import { NamedSession } from './ScheduleWeek.jsx';
import { comingTo, dayOfSession, hasEnded, hoursAt, hoursSpan, laneOut } from './scheduleModel.js';

/** How a block looks: one that needs the supervisor, one that won't run, one that is over, or one to come. */
const kindOf = (session, need, now) => {
    if (session.canceled) return 'canceled';
    if (need) return 'needs';
    return hasEnded(session, now) ? 'past' : 'ahead';
};

/**
 * One day by the clock: each session is a block at its hour, side by side where
 * they overlap, with what needs the supervisor named on top and a line at now.
 * Where the lanes don't fit, the day scrolls sideways in its own box.
 */
const ScheduleDay = ({ sessions, needs, day, now, label, onOpenSession }) => {
    const { from, to } = hoursSpan(sessions);
    const hours = Array.from({ length: to - from + 1 }, (_, i) => from + i);
    const placed = laneOut(sessions);
    const lanes = Math.max(1, ...placed.map((item) => item.lanes));
    const exceptions = sessions.filter((session) => needs(session));
    const nowAt = hoursAt(now);
    const showsNow = now.slice(0, 10) === day && nowAt >= from && nowAt <= to;
    const boxRef = useRef(null);
    useLayoutEffect(() => { if (boxRef.current) boxRef.current.scrollLeft = 0; }, [day]);
    return (
        <div className="plus-schedule-day">
            {exceptions.length > 0 && (
                <ul className="plus-schedule-day__needs" aria-label="Needs you">
                    {exceptions.map((session) => (
                        <li key={session.id}><NamedSession session={session} need={needs(session)} onOpen={onOpenSession} /></li>
                    ))}
                </ul>
            )}
            <ScrollBar horizontal ref={boxRef} role="group" aria-label={`Calendar, ${label}`}>
                <div className="plus-schedule-day__clock" style={{ '--schedule-hours': to - from, '--schedule-lanes': lanes }}>
                    {hours.map((hour) => (
                        <span key={hour} aria-hidden="true" className="plus-schedule-day__hour body-sm" style={{ '--schedule-at': hour - from }}>{formatHour(hour)}</span>
                    ))}
                    {showsNow && <span data-now role="img" aria-label={`Now, ${formatTime(now)}`} className="plus-schedule-day__now" style={{ '--schedule-at': nowAt - from }} />}
                    <ul aria-label={label}>
                        {placed.map(({ session, lane, lanes: across }) => {
                            const need = needs(session);
                            const status = session.canceled ? 'Canceled' : need?.text ?? `${comingTo(session).length} of ${session.seats}`;
                            return (
                                <li
                                    key={session.id}
                                    style={{
                                        '--schedule-at': hoursAt(session.startsAt) - from,
                                        '--schedule-long': hoursAt(session.endsAt) - hoursAt(session.startsAt),
                                        '--schedule-lane': lane,
                                        '--schedule-across': across,
                                    }}
                                >
                                    <Button
                                        appearance="subtle"
                                        className="plus-schedule-block"
                                        data-kind={kindOf(session, need, now)}
                                        data-session-id={session.id}
                                        data-starts-hour={`${dayOfSession(session)} ${Math.floor(hoursAt(session.startsAt))}`}
                                        onClick={(event) => onOpenSession(session, event.currentTarget)}
                                        text={(
                                            <>
                                                <span className="plus-schedule-block__school">{session.schoolShort}</span>
                                                {' '}
                                                <span className="plus-schedule-block__line body-sm">
                                                    {`${formatTime(session.startsAt)} · ${status}`}
                                                    {!session.canceled && !need && <span className="visually-hidden"> tutors</span>}
                                                </span>
                                            </>
                                        )}
                                    />
                                </li>
                            );
                        })}
                    </ul>
                </div>
            </ScrollBar>
        </div>
    );
};

ScheduleDay.propTypes = {
    /** The day's sessions, filtered. */
    sessions: PropTypes.arrayOf(PropTypes.object).isRequired,
    /** What a session needs from the supervisor, or null. */
    needs: PropTypes.func.isRequired,
    day: PropTypes.string.isRequired,
    now: PropTypes.string.isRequired,
    /** The day in words: "Thursday, Nov 19". */
    label: PropTypes.string.isRequired,
    /** Called with the session and the button pressed. */
    onOpenSession: PropTypes.func.isRequired,
};

export default ScheduleDay;
