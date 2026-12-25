import { dateLabel, dayOf, dateOf, hoursOf, toDate } from '../sessions/slotDates.js';

/** A tutor can join a session's room from this long before it starts, until it is scheduled to end. */
export const ROOM_OPENS_MINUTES_BEFORE = 10;

/**
 * Whether `session`'s room can be joined at `now`: on its own day (`date` is
 * "Today", or `now`'s date as "Thu, Nov 19"), from ten minutes before `time`
 * ("3:30 to 4:30") starts until it ends.
 */
export const isRoomOpen = (session, now) => {
    const at = toDate(now);
    if (session.date && session.date !== 'Today' && session.date !== dateLabel(dateOf(dayOf(at)))) return false;
    const [start, end] = hoursOf(session.time);
    const minutes = at.getHours() * 60 + at.getMinutes();
    return minutes >= Math.round(start * 60) - ROOM_OPENS_MINUTES_BEFORE && minutes < Math.round(end * 60);
};
