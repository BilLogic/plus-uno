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

/** The day of the week a weekly slot meets, 0 for Sunday, read from its first session. */
export const weekdayOf = (slot) => dateOf(slot.sortDate).getDay();

/** The day a weekly slot repeats on, plural: "Tuesdays", read from its first session. */
export const weekdaysOf = (slot) => `${WEEKDAYS[weekdayOf(slot)]}s`;
