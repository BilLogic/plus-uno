/**
 * How the Sessions boards write a weekly slot's days, shared by the sign-up
 * Modal, its Flag and the sessions a sign-up adds to Mine.
 */

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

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
