import { JOIN_OPENS_MINUTES_BEFORE } from '../fixtures.js';
import { dateLabel, dayOf, dateOf, hoursOf, toDate } from '../sessions/slotDates.js';

/**
 * Whether `session`'s room can be joined at `now`: on its own day (`date` is
 * "Today", or `now`'s date as "Thu, Nov 19"), from `JOIN_OPENS_MINUTES_BEFORE`
 * minutes before `time` ("3:30 to 4:30") starts until it ends, as Home and Sessions have it.
 */
export const isRoomOpen = (session, now) => {
    const at = toDate(now);
    if (session.date && session.date !== 'Today' && session.date !== dateLabel(dateOf(dayOf(at)))) return false;
    const [start, end] = hoursOf(session.time);
    const minutes = at.getHours() * 60 + at.getMinutes();
    return minutes >= Math.round(start * 60) - JOIN_OPENS_MINUTES_BEFORE && minutes < Math.round(end * 60);
};
