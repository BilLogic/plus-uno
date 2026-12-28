import React from 'react';
import PropTypes from 'prop-types';
import { DateInput as SdkDateInput, DateInputSegment } from '@ui-sdk/react/date-input';
import SegmentedField, { fieldLocale } from '../_internal/SegmentedField';

/** An ISO day, or day and time, as the field writes it: what a message names a bound with. */
const written = (iso, locale, hourCycle) => new Date(iso.length > 10 ? iso : `${iso}T00:00`).toLocaleString(
    fieldLocale(locale),
    iso.length > 10 ? { dateStyle: 'short', timeStyle: 'short', hourCycle: hourCycle && (hourCycle === 12 ? 'h12' : 'h23') } : { dateStyle: 'short' },
);

/** ISO text sorts in time order; a day and a day with a time are compared as far as both go. */
const before = (a, b) => a.slice(0, b.length) < b.slice(0, a.length);

/** Why ui-sdk refuses `value`: past a bound, or else a day that can't be chosen. */
const refusal = (value, { min, max, locale, hourCycle }) => {
    const past = (min && before(value, min)) || (max && before(max, value));
    if (!past) return "This date isn't available";
    const bound = (iso) => written(iso, locale, hourCycle);
    if (min && max) return `Enter a date from ${bound(min)} to ${bound(max)}`;
    return min ? `Enter a date on or after ${bound(min)}` : `Enter a date on or before ${bound(max)}`;
};

/**
 * DateInput — a date typed one part at a time (month, day, year, in the order the locale writes
 * them), for a date a person knows by heart, such as a birthday. There is no calendar; to choose
 * a day by looking at a month, use `DatePicker`.
 *
 * ui-sdk's DateInput in a PLUS field. The value is an ISO date, `2026-11-02`, or with a time
 * `granularity` a local date and time, `2026-11-02T14:30`.
 */
const DateInput = ({
    value,
    defaultValue,
    name,
    min,
    max,
    unavailable,
    granularity,
    hourCycle,
    locale,
    ...props
}) => (
    <SegmentedField
        {...props}
        root={SdkDateInput}
        segment={DateInputSegment}
        // `''` is empty, as `null` is: DatePicker reports a cleared date that way.
        rootProps={{
            value: value === '' ? null : value,
            defaultValue: defaultValue === '' ? null : defaultValue,
            name, min, max, unavailable, granularity, hourCycle, locale,
        }}
        outOfRange={(refused) => refusal(refused, { min, max, locale, hourCycle })}
    />
);

DateInput.propTypes = {
    /** Id of the group of parts. A generated id is used when omitted. */
    id: PropTypes.string,
    /** Submits the value with a form. */
    name: PropTypes.string,
    /** Visible label above the field. It names the group, and a press on it focuses the first part. */
    label: PropTypes.node,
    /** Marks the form's minority case in plain text after the label. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** A form does not submit while the field is empty or half typed. */
    required: PropTypes.bool,
    /** Hides the label visually. It still names the field. */
    isLabelHidden: PropTypes.bool,
    /** Text for an info tooltip beside the label. */
    info: PropTypes.node,
    /** Standing help under the field. A message takes its place. */
    caption: PropTypes.node,
    /** The language whose order, separators and clock it shows. The page's when left out. */
    locale: PropTypes.string,
    /** `default` is 40; `compact` is 32. */
    spacing: PropTypes.oneOf(['default', 'compact']),
    /** Dims the field and takes it out of the tab order and the form. */
    disabled: PropTypes.bool,
    /** Shows the value without letting it change. */
    readOnly: PropTypes.bool,
    /** Draws the error border; `errorMessage` says why. A value outside `min` and `max` does this by itself. */
    invalid: PropTypes.bool,
    /** Why the value is not accepted, under the box. */
    errorMessage: PropTypes.node,
    /** A caution under the box; the value still stands. */
    warningMessage: PropTypes.node,
    /** Confirmation under the box. */
    successMessage: PropTypes.node,
    /** `(value, details)`: a whole value once every part is filled, and `null` once one is emptied. `details.cancel()` keeps the old one. */
    onValueChange: PropTypes.func,
    /** Extra class on the field's wrapper. */
    className: PropTypes.string,
    /** Inline style on the field's wrapper. */
    style: PropTypes.object,
    /** An ISO date, `2026-11-02`, or `null` for empty. Leave it out to let the field keep its own. */
    value: PropTypes.string,
    /** The date an uncontrolled field starts with. */
    defaultValue: PropTypes.string,
    /** The earliest date allowed, ISO. */
    min: PropTypes.string,
    /** The latest date allowed, ISO. */
    max: PropTypes.string,
    /** Days that can't be chosen, as `Calendar` matchers: dates, ranges, weekdays or a function. */
    unavailable: PropTypes.any,
    /** The smallest part shown. A time part makes the value a date and time. */
    granularity: PropTypes.oneOf(['day', 'hour', 'minute', 'second']),
    /** A 12 or 24 hour clock. The locale's when left out. */
    hourCycle: PropTypes.oneOf([12, 24]),
};

export default DateInput;
