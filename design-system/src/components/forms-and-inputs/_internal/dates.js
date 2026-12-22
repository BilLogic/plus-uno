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

/** A month's full name or its short one. Listed, so `Octopus` is no month. */
const MONTH = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';

/** The ways to type a date: `10/21/2026`, `10-21-2026`, `10212026`, `2026-10-21`, `Oct 21, 2026` or `October 21, 2026`. */
const TYPED = [
    /^\d{1,2}([/-])\d{1,2}\1\d{4}$/,
    /^\d{8}$/,
    /^\d{4}-\d{2}-\d{2}$/,
    new RegExp(`^(?:${MONTH}) \\d{1,2}, \\d{4}$`, 'i'),
];

/**
 * Reads one typed date, month first, in one of the `TYPED` ways. ui-sdk's parser
 * works out the day but takes nearly anything: it fills in a missing or half-typed
 * year, and reads `10.11.2026` as October 11, which people who write dots mean as
 * November 10. So only text in a listed way reaches it.
 *
 * @param {string} text
 * @returns {string|null} ISO `YYYY-MM-DD`
 */
export const readTyped = (text) => {
    const date = text.trim();
    const iso = TYPED.some((way) => way.test(date)) ? readDate(date, 'en-US') : null;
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
