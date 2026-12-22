import React, { createContext, useContext, useEffect, useRef } from 'react';
import { clsx } from 'clsx';
import {
    Calendar as SdkCalendar, CalendarDay, CalendarGrid, CalendarHeading, CalendarNext,
    CalendarPrevious, CalendarWeekday, CalendarWeekdays, CalendarWeeks,
} from '@ui-sdk/react/calendar';
import { SlideViews } from '@/lib/navigationMotion';
import Icon from '../../images-and-icons/Icon';
import { IconButton } from '../../buttons/IconButton/IconButton';
import './Calendar.scss';

const monthIndex = (month) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7));

// The month on show, for panes that keep their own.
const LiveMonth = createContext(null);

// One month's grid. It remembers its month and draws it as an offset from the
// live one, so the outgoing pane of a slide keeps the month it left.
const MonthGrid = ({ month }) => {
    const offset = monthIndex(month) - monthIndex(useContext(LiveMonth));
    return (
        <CalendarGrid offset={offset} className="plus-calendar-grid">
            <CalendarWeekdays className="plus-calendar-weekdays">
                {(index) => <CalendarWeekday index={index} className="plus-calendar-weekday" />}
            </CalendarWeekdays>
            <CalendarWeeks>
                {(cell) => (
                    <CalendarDay
                        value={cell.date}
                        className={(s) => clsx('plus-calendar-cell', {
                            'plus-calendar-cell--in-range': s.inRange && !s.rangeStart && !s.rangeEnd,
                            'plus-calendar-cell--range-start': s.rangeStart && !s.rangeEnd,
                            'plus-calendar-cell--range-end': s.rangeEnd && !s.rangeStart,
                        })}
                    >
                        {(s) => (
                            <span
                                className={clsx('plus-calendar-day', {
                                    'plus-calendar-day--disabled': s.disabled || s.unavailable,
                                    'plus-calendar-day--selected': s.selected && (!s.inRange || s.rangeStart || s.rangeEnd),
                                    'plus-calendar-day--today': s.today,
                                })}
                            >
                                {s.label}
                            </span>
                        )}
                    </CalendarDay>
                )}
            </CalendarWeeks>
        </CalendarGrid>
    );
};

// Slides between months: the one place that remembers the month it came from.
const MonthSlide = ({ month }) => {
    const from = useRef(month);
    const keys = from.current === month ? [month] : [from.current, month].sort();
    useEffect(() => {
        from.current = month;
    }, [month]);
    return (
        <SlideViews activeKey={month} keys={keys} size="panel">
            <MonthGrid month={month} />
        </SlideViews>
    );
};

const step = (icon, label) => (props) => (
    <IconButton {...props} disabled={props.disabled} icon={<Icon name={icon} size={12} />} label={label} appearance="subtle" spacing="compact" isTooltipDisabled className="plus-calendar-nav" />
);

/** What every PLUS month grid sets on ui-sdk, whichever part holds its days. */
export const CALENDAR_OPTIONS = { weekStartsOn: 0, weekdayFormat: 'narrow', showOutsideDays: false };

// The heading knows the month on show, so it draws the rest around itself.
const CalendarMonth = () => (
    <CalendarHeading
        className="plus-calendar-month"
        render={(heading, { month }) => (
            <LiveMonth.Provider value={month}>
                <div className="plus-calendar-header">
                    <CalendarPrevious render={step('chevron-left', 'Previous month')} />
                    <div {...heading} />
                    <CalendarNext render={step('chevron-right', 'Next month')} />
                </div>
                <MonthSlide month={month} />
            </LiveMonth.Provider>
        )}
    />
);

/**
 * The month grid inside a ui-sdk `DatePicker`, which holds the days, the bounds
 * and the month. `Calendar` below holds its own.
 *
 * @param {{ size?: 24 | 32 | 40 }} props
 * @returns {JSX.Element}
 */
export const PickerCalendar = ({ size = 32 }) => (
    <div className="plus-calendar" data-size={size}>
        <CalendarMonth />
    </div>
);

/**
 * The month grid, drawn from ui-sdk's Calendar parts with the PLUS classes and
 * tokens. Props and behavior are documented on the public `Calendar`.
 *
 * @param {object} props
 * @returns {JSX.Element}
 */
const Calendar = ({ size = 32, className, ...props }) => (
    <SdkCalendar
        {...CALENDAR_OPTIONS}
        data-size={size}
        className={clsx('plus-calendar', className)}
        {...props}
    >
        <CalendarMonth />
    </SdkCalendar>
);

export default Calendar;
