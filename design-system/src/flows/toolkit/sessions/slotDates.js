/**
 * How the Sessions boards write days and times, shared by the list, the
 * sign-up and call-off Modals, their Flags and the sessions a sign-up adds to
 * Mine. Every helper reads the moment it is given: nothing here reads the clock.
 */

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** The months as the boards shorten them: "Nov". */
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The days of the week as the boards shorten them, Sunday first: "Thu". */
export const SHORT_WEEKDAYS = WEEKDAYS.map((day) => day.slice(0, 3));

/** A number as two digits: 9 reads "09". */
export const pad = (n) => String(n).padStart(2, '0');

/** "now", or any moment, as a Date, from an ISO string or a Date. */
export const toDate = (value) => (value instanceof Date ? value : new Date(value));

/** A Date's day as `YYYY-MM-DD`, in local time. */
export const dayOf = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** A `YYYY-MM-DD` day as a Date at local midnight. */
export const dateOf = (day) => {
    const [y, m, d] = day.split('-').map(Number);
    return new Date(y, m - 1, d);
};

/** "Dec 1", as the boards write a date without its weekday. */
export const monthDay = (day) => {
    const date = dateOf(day);
    return `${MONTHS[date.getMonth()]} ${date.getDate()}`;
};

/** "Tue, Dec 1", as the Schedule writes a session's date. */
export const dateLabel = (date) => `${SHORT_WEEKDAYS[date.getDay()]}, ${MONTHS[date.getMonth()]} ${date.getDate()}`;

/** The day `days` after a `YYYY-MM-DD` day, as `YYYY-MM-DD`; a negative count goes back. */
export const addDays = (day, days) => {
    const date = dateOf(day);
    date.setDate(date.getDate() + days);
    return dayOf(date);
};

/** The Monday of a day's week, as `YYYY-MM-DD`: two days in one week share it. */
export const mondayOf = (day) => {
    const date = dateOf(day);
    return addDays(day, -((date.getDay() + 6) % 7));
};

/** A week as the Schedule writes one, Monday to Friday: "Nov 23 to 27", or "Nov 30 to Dec 4" across a month. */
export const weekLabel = (monday) => {
    const start = dateOf(monday);
    const end = dateOf(addDays(monday, 4));
    const to = end.getMonth() === start.getMonth() ? end.getDate() : `${MONTHS[end.getMonth()]} ${end.getDate()}`;
    return `${MONTHS[start.getMonth()]} ${start.getDate()} to ${to}`;
};

/**
 * A time as the boards write it on a 12-hour clock ("12:30" or "4:30"), on a
 * 24-hour clock in hours: 12.5, 16.5. Sessions run in school hours, so an
 * hour before 8 is an afternoon one.
 */
const hoursOfClock = (clock) => {
    const [hour, minutes] = clock.split(':').map(Number);
    return (hour < 8 ? hour + 12 : hour) + minutes / 60;
};

/** A session's start and end in hours on a 24-hour clock, from its time as the boards write it: "12:30 to 1:30" is [12.5, 13.5]. */
export const hoursOf = (time) => time.split(' to ').map(hoursOfClock);

/** "15:30" less `minutesBefore`, as the boards write a time: "3:15". */
export const joinTime = (start, minutesBefore) => {
    const [h, m] = start.split(':').map(Number);
    const minutes = h * 60 + m - minutesBefore;
    const hour = Math.floor(minutes / 60) % 12 || 12;
    return `${hour}:${pad(minutes % 60)}`;
};

/** The day of the week a weekly slot meets, 0 for Sunday, read from its first session. */
export const weekdayOf = (slot) => dateOf(slot.sortDate).getDay();

/** The day a weekly slot repeats on, plural: "Tuesdays", read from its first session. */
export const weekdaysOf = (slot) => `${WEEKDAYS[weekdayOf(slot)]}s`;
