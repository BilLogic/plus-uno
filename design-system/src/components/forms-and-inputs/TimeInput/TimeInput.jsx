import React from 'react';
import PropTypes from 'prop-types';
import { TimeInput as SdkTimeInput, TimeInputSegment } from '@ui-sdk/react/time-input';
import SegmentedField from '../_internal/SegmentedField';
import { parseTime } from '../TimePicker/TimePicker';

/** "02:30 PM", as TimePicker reports a time, read as the 24-hour "14:30" this field holds. */
const to24 = (value) => {
    if (value === undefined || value === null) return value;
    if (!/[ap]\.?m?\.?$/i.test(value.trim())) return value === '' ? null : value;
    const time = parseTime(value);
    if (!time) return null;
    const [, hours, minutes, period] = time.match(/(\d{2}):(\d{2}) (AM|PM)/);
    return `${String((Number(hours) % 12) + (period === 'PM' ? 12 : 0)).padStart(2, '0')}:${minutes}`;
};

/** A 24-hour time as the locale writes it: what a message names a bound with. */
const written = (time, locale) => new Date(`2000-01-01T${time}`).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });

const rangeMessage = (min, max, locale) => {
    if (min && max) return `Enter a time from ${written(min, locale)} to ${written(max, locale)}`;
    if (min) return `Enter a time at or after ${written(min, locale)}`;
    if (max) return `Enter a time at or before ${written(max, locale)}`;
    return undefined;
};

/**
 * TimeInput — a time typed one part at a time (hour, minute, AM or PM), for an exact time a
 * person already knows. There is no list; to choose from a day's times, use `TimePicker`.
 *
 * ui-sdk's TimeInput in a PLUS field. The value is a 24-hour time, `14:30`, whatever clock the
 * field shows. It also reads TimePicker's "02:30 PM", and TimePicker reads this one's.
 */
const TimeInput = ({
    value,
    defaultValue,
    name,
    min,
    max,
    granularity,
    hourCycle,
    locale,
    ...props
}) => (
    <SegmentedField
        {...props}
        root={SdkTimeInput}
        segment={TimeInputSegment}
        rootProps={{ value: to24(value), defaultValue: to24(defaultValue), name, min, max, granularity, hourCycle, locale }}
        outOfRange={rangeMessage(min, max, locale)}
    />
);

TimeInput.propTypes = {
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
    /** A 24-hour time, `14:30`, or `null` for empty. `02:30 PM` is read too. */
    value: PropTypes.string,
    /** The time an uncontrolled field starts with. */
    defaultValue: PropTypes.string,
    /** The earliest time allowed, `09:00`. */
    min: PropTypes.string,
    /** The latest time allowed, `17:30`. */
    max: PropTypes.string,
    /** The smallest part shown. */
    granularity: PropTypes.oneOf(['hour', 'minute', 'second']),
    /** A 12 or 24 hour clock. The locale's when left out. */
    hourCycle: PropTypes.oneOf([12, 24]),
};

export default TimeInput;
