import { JOIN_OPENS_MINUTES_BEFORE } from '../fixtures.js';
import { formatTime } from '../../shared/sessionTimes.js';
import { dateLabel, dayOf, dateOf, hoursOf, toDate } from '../sessions/slotDates.js';

const isThatDay = (session, at) => !session.date || session.date === 'Today' || session.date === dateLabel(dateOf(dayOf(at)));

const minutesOf = (at) => at.getHours() * 60 + at.getMinutes();

/** The minute of the day `session`'s room opens. */
const opensAt = (session) => Math.round(hoursOf(session.time)[0] * 60) - JOIN_OPENS_MINUTES_BEFORE;

/**
 * Whether `session`'s room can be joined at `now`: on its own day (`date` is
 * "Today", or `now`'s date as "Thu, Nov 19"), from `JOIN_OPENS_MINUTES_BEFORE`
 * minutes before `time` ("3:30 to 4:30") starts until it ends, as Home and Sessions have it.
 */
export const isRoomOpen = (session, now) => {
    const at = toDate(now);
    const end = Math.round(hoursOf(session.time)[1] * 60);
    return isThatDay(session, at) && minutesOf(at) >= opensAt(session) && minutesOf(at) < end;
};

/**
 * Whether `session` has run for at least `minutes` at `now`, on its own day,
 * and has not ended.
 */
export const isUnderwayFor = (session, now, minutes) => {
    const at = toDate(now);
    const [start, end] = hoursOf(session.time).map((hour) => Math.round(hour * 60));
    return isThatDay(session, at) && minutesOf(at) >= start + minutes && minutesOf(at) < end;
};

/** "3:20 PM", when the room opens, while that is still ahead on the session's own day; otherwise null. */
export const roomOpensLater = (session, now) => {
    const at = toDate(now);
    const opens = opensAt(session);
    if (!isThatDay(session, at) || minutesOf(at) >= opens) return null;
    return formatTime(new Date(at.getFullYear(), at.getMonth(), at.getDate(), Math.floor(opens / 60), opens % 60));
};
