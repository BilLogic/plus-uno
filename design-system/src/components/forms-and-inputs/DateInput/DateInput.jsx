import React from 'react';
import PropTypes from 'prop-types';
import { DateInput as SdkDateInput, DateInputSegment } from '@ui-sdk/react/date-input';
import SegmentedField, { segmentedFieldPropTypes } from '../_internal/SegmentedField';

/** An ISO day, or day and time, as the locale writes it: what a message names a bound with. */
const written = (iso, locale) => new Date(iso.length > 10 ? iso : `${iso}T00:00`)
    .toLocaleString(locale, iso.length > 10 ? { dateStyle: 'short', timeStyle: 'short' } : { dateStyle: 'short' });

const rangeMessage = (min, max, locale) => {
    if (min && max) return `Enter a date from ${written(min, locale)} to ${written(max, locale)}`;
    if (min) return `Enter a date on or after ${written(min, locale)}`;
    if (max) return `Enter a date on or before ${written(max, locale)}`;
    return "This date isn't available";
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
        outOfRange={rangeMessage(min, max, locale)}
    />
);

DateInput.propTypes = {
    ...segmentedFieldPropTypes,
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
