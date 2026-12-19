import React from 'react';
import PropTypes from 'prop-types';
import InternalCalendar from '../_internal/Calendar';

const ISO = PropTypes.string;
const DATE = PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]);

/**
 * Calendar — the month grid DatePicker and DateTimePicker open (Figma
 * `_Calendar`), public for a caller who wants the grid on its own rather than
 * behind a field's popup. It is the same component the pickers use, built on
 * ui-sdk's Calendar, so selection, focus and the keys come from there.
 *
 * - **Grid:** only the weeks the month spans, four to six rows of seven cells,
 *   weeks starting on Sunday. Cells outside the month stay empty.
 * - **Days:** each is a `gridcell` named with its full date. `aria-selected`
 *   marks the picked day, or the days of a range; `data-range-middle` marks the
 *   days between; `aria-current="date"` marks today.
 * - **Mode:** `single` picks one day, `multiple` toggles days, `range` picks a
 *   start and then an end. Values are ISO `YYYY-MM-DD` strings.
 * - **Bounds:** days before `min` or after `max` are disabled; `unavailable` names
 *   days that cannot be picked but can still be focused.
 * - **Size:** a pixel width, 24, 32 or 40, drawn from the `--calendar-day-*` tokens.
 * - **Keyboard:** one day is in the tab order. Left and Right move by a day, Up and
 *   Down by a week, Home and End to the start and end of the week, Page Up and Page
 *   Down by a month (Shift for a year), Enter and Space pick. A move past the month
 *   on show turns to that month; `min` and `max` stop it.
 * - **Agents:** with ui-sdk's agent bridge on, the calendar reads as one component
 *   named by `aria-label`, with its value and month, and can be set to a date.
 * - **Old props:** `viewDate`, `onViewDateChange`, `selected`, `rangeStart`,
 *   `rangeEnd`, `minDate`, `maxDate` and `onPick` still work. `onPick` hears the
 *   day pressed; a day already picked is silent.
 *
 * @param {object} props
 * @returns {JSX.Element}
 */
const Calendar = (props) => <InternalCalendar {...props} />;

Calendar.propTypes = {
    /** How days are picked: one, several, or a start and an end. */
    mode: PropTypes.oneOf(['single', 'multiple', 'range']),
    /** The picked value: an ISO date, a list of them (`multiple`), or `[start, end]` (`range`). */
    value: PropTypes.oneOfType([ISO, PropTypes.arrayOf(ISO)]),
    /** The value when uncontrolled. */
    defaultValue: PropTypes.oneOfType([ISO, PropTypes.arrayOf(ISO)]),
    /** `(value, details)` when a day is picked; a range reports once it has both ends. `details.source` is `"mouse"`, `"keyboard"` or `"agent"`. */
    onValueChange: PropTypes.func,
    /** The month on show, as `YYYY-MM`. */
    month: PropTypes.string,
    /** The month on show when uncontrolled. */
    defaultMonth: PropTypes.string,
    /** `(month, details)` when the month turns. */
    onMonthChange: PropTypes.func,
    /** The earliest day that can be picked, as ISO `YYYY-MM-DD`. Earlier days are disabled. */
    min: ISO,
    /** The latest day that can be picked, as ISO `YYYY-MM-DD`. Later days are disabled. */
    max: ISO,
    /** Days that cannot be picked: an ISO date, `{ from, to }`, `{ weekday: [0, 6] }`, a function, or a list of these. */
    unavailable: PropTypes.oneOfType([PropTypes.string, PropTypes.object, PropTypes.func, PropTypes.array]),
    /** Whether nothing can be picked or focused. */
    disabled: PropTypes.bool,
    /** Whether days can be focused and the month turned, but nothing picked. */
    readOnly: PropTypes.bool,
    /** Day width in pixels: 24, 32 or 40. */
    size: PropTypes.oneOf([24, 32, 40]),
    /** The accessible name, which an agent also finds it by ("Check-in date"). */
    'aria-label': PropTypes.string,
    className: PropTypes.string,
    /** Old `month`: any day in it. */
    viewDate: PropTypes.instanceOf(Date),
    /** Old `onMonthChange`: `(firstOfMonth)`. */
    onViewDateChange: PropTypes.func,
    /** Old `value` in `single` mode. */
    selected: DATE,
    /** Old `value[0]` in `range` mode. */
    rangeStart: DATE,
    /** Old `value[1]` in `range` mode. */
    rangeEnd: DATE,
    /** Old `min`. */
    minDate: DATE,
    /** Old `max`. */
    maxDate: DATE,
    /** Old `onValueChange`: `(date)`, the day pressed. */
    onPick: PropTypes.func,
};

export default Calendar;
