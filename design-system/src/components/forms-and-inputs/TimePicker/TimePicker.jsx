import React, { useMemo } from 'react';
import useHeldValue from '../_internal/useHeldValue';
import useFormReset from '../_internal/useFormReset';
import useFieldId from '../useFieldId';
import PropTypes from 'prop-types';
import Select from '../Select/Select';
import './TimePicker.scss';

/** Every half hour of the day, as 24-hour `HH:mm`: the list a time picker offers by default. */
export const DEFAULT_TIMES = Array.from({ length: 48 }, (_, i) => {
    const hours = String(Math.floor(i / 2)).padStart(2, '0');
    return `${hours}:${i % 2 ? '30' : '00'}`;
});

/**
 * Reads a time in any of the shapes people type or callers pass: "02:30 PM",
 * "2:30pm", "2:30 p", "02 : 30 PM", "14:30", "1430", "930", "9". A time with AM or PM takes
 * an hour 1–12; one without is read as 24-hour, 0–23. Returns the canonical
 * 12-hour value this control reports, "02:30 PM", or null for anything that
 * is not a real time.
 *
 * @param {string|undefined|null} text
 * @returns {string|null}
 */
export const parseTime = (text) => {
    if (!text) return null;
    const raw = String(text).trim().toLowerCase();
    const periodMatch = raw.match(/([ap])\.?\s*m?\.?$/);
    const period = periodMatch ? periodMatch[1] : null;
    // The hint shows spaces around the colon, so a time typed that way reads too.
    const body = (periodMatch ? raw.slice(0, periodMatch.index).trim() : raw).replace(/\s*:\s*/, ':');
    if (!/^\d{1,2}(:?\d{2})?$/.test(body)) return null;

    const digits = body.replace(':', '');
    const split = body.includes(':') ? body.indexOf(':') : (digits.length > 2 ? digits.length - 2 : digits.length);
    let hours = parseInt(digits.slice(0, split), 10);
    const minutes = digits.length > split ? parseInt(digits.slice(split), 10) : 0;
    if (Number.isNaN(hours) || minutes > 59) return null;

    if (period) {
        if (hours < 1 || hours > 12) return null;
        if (period === 'a' && hours === 12) hours = 0;
        if (period === 'p' && hours !== 12) hours += 12;
    } else if (hours > 23) {
        return null;
    }

    const shown = hours % 12 === 0 ? 12 : hours % 12;
    return `${String(shown).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`;
};

/** "02:30 PM" → "2:30 PM", the way a time reads in a list and a field. */
const labelFor = (value) => value.replace(/^0(\d)/, '$1');

/** Said under the field when a typed text cannot be taken. */
const NOT_A_TIME = 'Enter a time, like 2:30 PM';
const NOT_LISTED = 'Choose a time from the list';

/** Minutes since midnight, to keep the list in the order of the day. */
const minutesOf = (value) => {
    const [, h, m, period] = value.match(/(\d{2}):(\d{2}) (AM|PM)/);
    return ((parseInt(h, 10) % 12) + (period === 'PM' ? 12 : 0)) * 60 + parseInt(m, 10);
};

/**
 * TimePicker — a time field: type a time, or pick one from the list of the
 * day's times under it (Figma `Time picker`).
 *
 * It is the PLUS Select, searchable, so ui-sdk's combobox runs the keyboard,
 * the focus, the list and what an agent can do. ui-sdk's time input is typed
 * one part at a time and has no list; PLUS wraps it as `TimeInput`. What this file
 * adds is reading a typed time and keeping the list in the order of the day.
 * The box, the list and every state are drawn as Select's. There is no separate AM/PM control: each time in the list carries its
 * own period, and typing "2:30p" or "1430" picks it.
 *
 * - **List:** `times`, 24-hour `HH:mm` strings, every half hour by default,
 *   shown as "2:30 PM". Typing filters it.
 * - **Typing a time:** Enter and leaving the field save the time the text
 *   means, "2:30" as 2:30 AM and never 12:30, whether or not it is in the list
 *   ("9:05", "905a", "21:05"). A row clicked, or reached with the arrow keys,
 *   wins over the text. With `timeIsEditable` off, only a listed time is taken.
 * - **Text that can't be saved** stays in the field, marked invalid, with a
 *   message under it that is announced. Typing again or picking a time clears it.
 * - **Value:** a 12-hour string, "02:30 PM", or null once cleared. A 24-hour
 *   `value` ("14:30") is accepted and read the same way.
 *
 * Props it does not name (`aria-label`, `aria-labelledby`, `aria-describedby`,
 * `data-*`) go to the combobox, which is the control a screen reader lands
 * on: TimePicker has no `label` prop, so that is how a caller names it.
 *
 * @param {object} props
 * @returns {JSX.Element}
 */
const TimePicker = ({
id,
name,
placeholder = '__ : __',
value,
defaultValue,
times = DEFAULT_TIMES,
timeIsEditable = true,
spacing = 'default',
disabled = false,
readOnly = false,
invalid = false,
isValid = false,
onValueChange,
onFocus,
onBlur,
className = '',
style,
...props
}) => {
    const [current, keep] = useHeldValue(value === undefined ? undefined : parseTime(value), parseTime(defaultValue));

    const fieldId = useFieldId(id);
    useFormReset(() => document.getElementById(fieldId), () => keep(parseTime(defaultValue)));

    // The day's times, in order, with the picked one added if it is between them.
    const options = useMemo(() => {
        const values = new Set(times.map(parseTime).filter(Boolean));
        if (current) values.add(current);
        return [...values]
            .sort((a, b) => minutesOf(a) - minutesOf(b))
            .map((v) => ({ value: v, label: labelFor(v) }));
    }, [times, current]);

    const commit = (next, details) => {
        onValueChange?.(next, details);
        if (!details.canceled) keep(next);
    };

    // `options` adds the picked time, so a time between two rows is listed once it is taken.
    const readTyped = (text) => {
        const time = parseTime(text);
        if (timeIsEditable) return time ? { value: time } : { error: NOT_A_TIME };
        return options.some((option) => option.value === time) ? { value: time } : { error: NOT_LISTED };
    };

    return (
        <Select
            {...props}
            id={fieldId}
            name={name}
            className={['plus-time-picker', className].filter(Boolean).join(' ')}
            style={style}
            options={options}
            value={current ?? null}
            placeholder={placeholder}
            isSearchable
            isCreatable={timeIsEditable}
            readTyped={readTyped}
            spacing={spacing}
            disabled={disabled}
            readOnly={readOnly}
            invalid={invalid}
            isValid={isValid}
            onValueChange={(next, details) => commit(next || null, details)}
            onFocus={onFocus}
            onBlur={onBlur}
        />
    );
};

TimePicker.propTypes = {
    /** The `id` of the combobox input. */
    id: PropTypes.string,
    /** Submitted with a form, as the 12-hour value. */
    name: PropTypes.string,
    /** Defaults to `__ : __`. */
    placeholder: PropTypes.string,
    /** The time the page holds, a 12-hour string ("02:30 PM") or a 24-hour one ("14:30"). The field shows it until the page passes another. */
    value: PropTypes.string,
    /** The time the field starts with when the page does not hold it. */
    defaultValue: PropTypes.string,
    /** The times the list offers, as 24-hour `HH:mm`. Every half hour of the day by default. */
    times: PropTypes.arrayOf(PropTypes.string),
    /** Lets a typed time that is not in the list be saved. On by default. */
    timeIsEditable: PropTypes.bool,
    /** `default` is 40; `compact` is 32. */
    spacing: PropTypes.oneOf(['default', 'compact']),
    /** Dims the field and blocks opening and changing it. */
    disabled: PropTypes.bool,
    /** Shows the time without letting the user change it. */
    readOnly: PropTypes.bool,
    /** Draws the field invalid; a typed text that is not a time does too, and says why. */
    invalid: PropTypes.bool,
    /** Draws the field valid. */
    isValid: PropTypes.bool,
    /** `(value)` — a 12-hour string, "02:30 PM", or null once cleared. */
    onValueChange: PropTypes.func,
    /** Focus entering the field from outside it. */
    onFocus: PropTypes.func,
    /** Focus leaving the field and its list. */
    onBlur: PropTypes.func,
    /** Extra class names on the field's wrapper, beside its own. */
    className: PropTypes.string,
    /** Inline style on the field's wrapper. */
    style: PropTypes.object,
};

export default TimePicker;
