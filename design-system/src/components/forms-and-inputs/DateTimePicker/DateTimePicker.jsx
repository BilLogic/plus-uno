import React, { useMemo } from 'react';
import useHeldValue from '../_internal/useHeldValue';
import useFormReset from '../_internal/useFormReset';
import PropTypes from 'prop-types';
import DatePicker from '../DatePicker/DatePicker';
import TimePicker, { parseTime } from '../TimePicker/TimePicker';
import useFieldId from '../useFieldId';
import { FieldCaption, FieldLabel } from '@/lib/field';
import { formatDisplay, formatIso, parseDate } from '../_internal/dates';
import { knownZone, localTimeZone, timeZoneCaption, wallTimeToUtc } from '../_internal/timeZones';
import './DateTimePicker.scss';

/**
 * A typed date, `MM/DD/YYYY` or legacy `MM/DD/YY` (assumed 20XX), or ISO
 * `YYYY-MM-DD`, into a Date — or null.
 *
 * @param {string|Date|null|undefined} input
 * @returns {Date|null}
 */
const parseLegacyDate = (input) => {
    if (!input) return null;
    if (input instanceof Date) return Number.isNaN(input.getTime()) ? null : input;
    const slashParts = input.split('/');
    if (slashParts.length === 3) {
        const month = parseInt(slashParts[0], 10) - 1;
        const day = parseInt(slashParts[1], 10);
        const year = slashParts[2].length === 2 ? parseInt(slashParts[2], 10) + 2000 : parseInt(slashParts[2], 10);
        const date = new Date(year, month, day);
        return Number.isNaN(date.getTime()) ? null : date;
    }
    return parseDate(input);
};

/** A time ("14:30" or "02:30 PM") into its parts, or null until there is one. */
const timeParts = (value) => {
    const time = parseTime(value);
    if (!time) return null;
    const [hours, minutes] = time.split(':').map(Number);
    return { hours, minutes };
};

/**
 * DateTimePicker — a date field and a time field read as one moment.
 * Composed from DatePicker and TimePicker, laid out as labeled sections with a
 * shared time-zone caption under the time.
 */
const DateTimePicker = ({
id,
name,
label,
labelMarker,
required = false,
/**
 * Hide the field label visually. It is still rendered, still carries
 * `htmlFor`, and still names the `group` — see the accessibility section in
 * `DateTimePicker.mdx` for why it cannot take the name away.
 */
isLabelHidden = false,
showSectionLabels = true,
showDate = true,
datePlaceholder = 'MM/DD/YYYY',
timePlaceholder = '__ : __',
dateValue,
timeValue,
defaultDateValue,
defaultTimeValue,
spacing = 'default',
disabled = false,
readOnly = false,
invalid = false,
isValid = false,
errorMessage,
successMessage,
minDate,
maxDate,
calendarAlign = 'left',
/** The viewer's IANA time zone; times are shown in it and stored in UTC. */
timeZone,
/** Name the viewer's zone in a caption under the time. */
showTimeZone = true,
/** The other person's zone; when it differs, the caption adds their time. */
otherTimeZone,
/** Who the other person is in the caption, such as "the student". */
otherPerson,
className = '',
style,
onValueChange,
onFocus,
onBlur,
/**
 * Everything not named above, forwarded to the wrapper — the one target
 * for both halves of the component, since `aria-describedby` wants the
 * field (this element), not either input.
 */
...props
}) => {
    // A zone the browser does not know falls back to the viewer's own, and the
    // caption stays off rather than name a zone nobody asked for.
    const zone = knownZone(timeZone) || localTimeZone();
    const showCaption = showTimeZone && (!timeZone || zone === timeZone);

    /**
     * Ids for a field that renders two controls.
     *
     * `label` names the field, not either input, so it labels a `group` and
     * each input is named `<field> Date` / `<field> Time` off the section
     * headings that were already on screen. The date and time ids keep the
     * `-date` / `-time` suffixes they have always had for callers who pass
     * `id`; what changes is that they are now always present, so the label's
     * `htmlFor` reaches one of them instead of reaching nothing.
     *
     * `isLabelHidden` is no part of that. It decides whether the label is
     * *seen*, not whether there is one: a field with a `label` names its group
     * and both inputs whether or not the text is on screen, which is the
     * contract `TextField` carries.
     */
    const fieldId = useFieldId(id);
    const hasLabel = Boolean(label);
    const labelId = hasLabel ? `${fieldId}-label` : undefined;
    const tone = invalid ? 'invalid' : (isValid ? 'success' : 'help');
    const message = invalid ? errorMessage : (isValid ? successMessage : undefined);
    const validationId = tone !== 'help' && message
        ? `${fieldId}-validation`
        : undefined;
    const timeZoneId = showCaption ? `${fieldId}-time-zone` : undefined;
    const dateInputId = `${fieldId}-date`;
    const timeInputId = `${fieldId}-time`;
    const dateSectionLabelId = showSectionLabels ? `${dateInputId}-section-label` : undefined;
    const timeSectionLabelId = showSectionLabels ? `${timeInputId}-section-label` : undefined;
    const dateLabelledBy = [labelId, dateSectionLabelId].filter(Boolean).join(' ');
    const timeLabelledBy = [labelId, timeSectionLabelId].filter(Boolean).join(' ');

    // A page that passes a date or a time holds it: the fields show its value, not a copy.
    const readDate = (input) => {
        const date = parseLegacyDate(input);
        return date ? formatIso(date) : '';
    };
    const [dateIso, keepDate] = useHeldValue(dateValue === undefined ? undefined : readDate(dateValue), readDate(defaultDateValue));
    // Held as TimePicker reports it, so a date change hands back the same shape a time change does.
    const readTime = (input) => parseTime(input) || '';
    const [timeText, keepTime] = useHeldValue(timeValue === undefined ? undefined : readTime(timeValue), readTime(defaultTimeValue));

    // A form's Reset. The two fields below are handed their values, so the starting ones are put back here.
    useFormReset(() => document.getElementById(timeInputId), () => {
        keepDate(readDate(defaultDateValue));
        keepTime(readTime(defaultTimeValue));
    });

    /**
     * Tells the caller the value: the date and time as shown, and the moment
     * in UTC, which is what to store.
     */
    const report = (iso, text, details) => {
        if (!onValueChange) return true;
        const time = timeParts(text);
        const change = {
            date: formatDisplay(iso) || null,
            time: text || null,
            utc: (iso && time) ? wallTimeToUtc({ date: iso, hours: time.hours, minutes: time.minutes, timeZone: zone }) : null,
        };
        onValueChange(change, details);
        return !details.canceled;
    };

    const handleDateChange = (iso, details) => {
        if (report(iso, timeText, details)) keepDate(iso);
    };

    const handleTimeChange = (text, details) => {
        if (report(dateIso, text, details)) keepTime(text || '');
    };

    const utc = useMemo(() => {
        const time = timeParts(timeText);
        return (dateIso && time) ? wallTimeToUtc({ date: dateIso, hours: time.hours, minutes: time.minutes, timeZone: zone }) : null;
    }, [dateIso, timeText, zone]);
    const caption = useMemo(
        () => (showCaption ? timeZoneCaption({ timeZone: zone, otherTimeZone, otherPerson, utc }) : ''),
        [showCaption, zone, otherTimeZone, otherPerson, utc],
    );

    return (
        <div
            className={`plus-datetime-wrapper ${className}`}
            style={style}
            role={hasLabel ? 'group' : undefined}
            aria-labelledby={labelId}
            {...props}
            /* After the spread, and composed with what the caller passed, so
             * pointing at your own help text does not drop the error and the
             * error does not drop your help text. */
            aria-describedby={[props['aria-describedby'], timeZoneId, validationId]
                .filter(Boolean).join(' ') || undefined}
        >
            <FieldLabel
                id={labelId}
                htmlFor={showDate ? dateInputId : timeInputId}
                labelMarker={labelMarker}
                required={required}
                hidden={isLabelHidden}
                disabled={disabled}
            >
                {label}
            </FieldLabel>

            <div className="plus-datetime-sections">
            {/* Date: the real DatePicker, as its own page draws it. */}
            {showDate && <div className="plus-datetime-section">
                {showSectionLabels && <FieldLabel id={dateSectionLabelId} htmlFor={dateInputId} disabled={disabled}>Date</FieldLabel>}
                <DatePicker
                    id={dateInputId}
                    name={name ? `${name}-date` : undefined}
                    aria-labelledby={dateLabelledBy || undefined}
                    aria-label={dateLabelledBy ? undefined : 'Date'}
                    aria-required={required || undefined}
                    placeholder={datePlaceholder}
                    value={dateIso}
                    spacing={spacing}
                    disabled={disabled}
                    readOnly={readOnly}
                    invalid={invalid}
                    isValid={isValid}
                    minDate={minDate}
                    maxDate={maxDate}
                    calendarAlign={calendarAlign}
                    className="plus-datetime-date-field"
                    onValueChange={handleDateChange}
                    onFocus={onFocus}
                    onBlur={onBlur}
                />
            </div>}

            {/* Time: the real TimePicker, as its own page draws it. */}
            <div className="plus-datetime-section">
                {showSectionLabels && <FieldLabel id={timeSectionLabelId} htmlFor={timeInputId} disabled={disabled}>Time</FieldLabel>}
                <TimePicker
                    id={timeInputId}
                    name={name ? `${name}-time` : undefined}
                    aria-labelledby={timeLabelledBy || undefined}
                    aria-label={timeLabelledBy ? undefined : 'Time'}
                    required={required}
                    placeholder={timePlaceholder}
                    value={timeText}
                    spacing={spacing}
                    disabled={disabled}
                    readOnly={readOnly}
                    invalid={invalid}
                    isValid={isValid}
                    className="plus-datetime-time-field"
                    onValueChange={handleTimeChange}
                    onFocus={onFocus}
                    onBlur={onBlur}
                />
                {showCaption && (
                    <div id={timeZoneId} className="plus-datetime-time-zone">{caption}</div>
                )}
            </div>
            </div>

            {message && (
                <FieldCaption messageId={validationId} message={message} tone={tone} />
            )}
        </div>
    );
};

DateTimePicker.propTypes = {
    id: PropTypes.string,
    name: PropTypes.string,
    /** The visible label above the field. */
    label: PropTypes.node,
    /** Marks the form's minority case in plain text after the label: `required` or `optional`. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** Sets `aria-required` on the date and time inputs. Pair with `labelMarker="required"` only when required fields are the minority in the form. */
    required: PropTypes.bool,
    isLabelHidden: PropTypes.bool,
    /** Shows the Date and Time labels above each input. Defaults to `true`. */
    showSectionLabels: PropTypes.bool,
    showDate: PropTypes.bool,
    /** Hint text shown while the date input is empty. Defaults to `MM/DD/YYYY`, the way the input reads and shows a date. */
    datePlaceholder: PropTypes.string,
    /** Hint text shown while the time input is empty. Defaults to `__ : __`. */
    timePlaceholder: PropTypes.string,
    /** The date the page holds. The field shows it, whatever is picked, until the page passes another. */
    dateValue: PropTypes.string,
    /** The time the page holds, 24-hour such as `14:30`; `02:30 PM` is read too. */
    timeValue: PropTypes.string,
    /** The date the field starts with when the page does not hold it. */
    defaultDateValue: PropTypes.string,
    /** The time the field starts with when the page does not hold it. */
    defaultTimeValue: PropTypes.string,
    /** `default` is 40; `compact` is 32. */
    spacing: PropTypes.oneOf(['default', 'compact']),
    /** Disables both the date and time inputs. */
    disabled: PropTypes.bool,
    /** Shows both values without letting the user change them. */
    readOnly: PropTypes.bool,
    /** Draws both inputs invalid and shows `errorMessage`. */
    invalid: PropTypes.bool,
    /** Draws both inputs valid and shows `successMessage`. */
    isValid: PropTypes.bool,
    /** Message shown under the field when `invalid` is set. */
    errorMessage: PropTypes.string,
    /** Message shown under the field when `isValid` is set. `invalid` takes precedence. */
    successMessage: PropTypes.string,
    minDate: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    maxDate: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    calendarAlign: PropTypes.oneOf(['left', 'center', 'right']),
    /** The viewer's IANA time zone, such as `America/New_York`; defaults to the browser's, as does a zone the browser does not know, which also hides the caption. */
    timeZone: PropTypes.string,
    /** Name the viewer's zone under the time: "Eastern Time (ET)". */
    showTimeZone: PropTypes.bool,
    /** The other person's IANA zone; when it differs, the caption adds their time. */
    otherTimeZone: PropTypes.string,
    /** Who the other person is, as the caption says it: "the student". */
    otherPerson: PropTypes.string,
    className: PropTypes.string,
    style: PropTypes.object,
    /** `({ date, time, utc })` when either half changes. `date` is `MM/DD/YYYY`, as the field shows it; `time` is 24-hour `14:30`; `utc` is the one to store. */
    onValueChange: PropTypes.func,
    onFocus: PropTypes.func,
    onBlur: PropTypes.func
};

export default DateTimePicker;
