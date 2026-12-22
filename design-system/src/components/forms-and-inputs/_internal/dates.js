import { parseDate as readDate } from '@ui-sdk/react/date';

/**
 * Date helpers shared by DatePicker, DateTimePicker and the Calendar part.
 * A day is an ISO string, `YYYY-MM-DD`, with no time or zone in it; a `Date`
 * stands for its local calendar day.
 */

/**
 * Parses ISO `YYYY-MM-DD` (or a Date) into a new local Date.
 *
 * @param {string|Date|null|undefined} value
 * @returns {Date|null}
 */
export const parseDate = (value) => {
    if (!value) return null;
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : new Date(value.getTime());
    const parts = String(value).split('-');
    if (parts.length !== 3) return null;
    const date = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    return Number.isNaN(date.getTime()) ? null : date;
};

/**
 * Reads one typed date with ui-sdk's parser, month first: `10/21/2026`,
 * `10-21-2026`, `10212026`, `2026-10-21`, `Oct 21, 2026`. ui-sdk fills in a year
 * that is missing or half typed, so `10/21`, `10/21/20` and `10/21/202` would
 * read as days nobody meant; a date counts only once four digits of year are there.
 *
 * @param {string} text
 * @returns {string|null} ISO `YYYY-MM-DD`
 */
export const readTyped = (text) => {
    const lengths = (text.match(/\p{Nd}+/gu) ?? []).map((digits) => digits.length).join();
    const whole = /\p{L}/u.test(text) ? /^[12],4$/ : /^(8|[12],[12],4|4,2,2)$/;
    const iso = whole.test(lengths) ? readDate(text, 'en-US') : null;
    return iso && iso >= '1000' ? iso : null;
};

/** @param {Date|null} date @returns {string} `YYYY-MM-DD`, or '' */
export const formatIso = (date) => (date
    ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    : '');

/** @param {string|Date|null|undefined} value @returns {string|null} ISO `YYYY-MM-DD` */
export const toIso = (value) => formatIso(parseDate(value)) || null;

/** @param {string|null} iso @returns {string} `MM/DD/YYYY`, or '' */
export const formatDisplay = (iso) => (iso ? `${iso.slice(5, 7)}/${iso.slice(8)}/${iso.slice(0, 4)}` : '');
