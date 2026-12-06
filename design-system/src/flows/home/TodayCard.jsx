import React from 'react';
import PropTypes from 'prop-types';

import { Button, Heading, Icon, Tooltip } from '@/components';
import { Card } from '@/templates';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';

import {
    DEFAULT_NEXT_DAYS,
    DEFAULT_NOW,
    HOME_SESSION_DEFAULT,
} from './fixtures.js';

/** Hours on the day timeline track: 8 am to 5 pm. */
const TIMELINE_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

/** Formats an hour number into 12-hour format string (e.g. 8 -> '8 am', 13 -> '1 pm'). */
function formatHour(h) {
    if (h === 12) return '12 pm';
    if (h > 12) return `${h - 12} pm`;
    return `${h} am`;
}

/** Parses 'HH:MM' time string into fractional hour (e.g. '15:30' -> 15.5). */
function parseHourFraction(timeStr) {
    if (!timeStr) return 0;
    const [h, m] = timeStr.split(':').map(Number);
    return h + (m || 0) / 60;
}

/** Parses Date or ISO string into a Date object. */
function toDate(val) {
    if (val instanceof Date) return val;
    if (typeof val === 'string') return new Date(val);
    return new Date(DEFAULT_NOW);
}

/**
 * Today card: the top row of tutor Home, showing the next session card
 * (with countdown, day timeline, and primary action) beside the Next 5 days card.
 *
 * Flow-local Part, tokens only.
 */
const TodayCard = ({
    now = DEFAULT_NOW,
    session = HOME_SESSION_DEFAULT,
    onOpenSession,
    onJoinZoom,
    onBackToSession,
    onBackToToday,
    onSelectSession,
}) => {
    const nowDate = toDate(now);

    // Parse session start/end time
    const startHourFraction = parseHourFraction(session.startTime || '15:30');
    const endHourFraction = parseHourFraction(session.endTime || '16:30');

    // Reference session start and end Date objects on the same day as now
    const sessionStart = new Date(nowDate);
    const [startH, startM] = (session.startTime || '15:30').split(':').map(Number);
    sessionStart.setHours(startH, startM || 0, 0, 0);

    const sessionEnd = new Date(nowDate);
    const [endH, endM] = (session.endTime || '16:30').split(':').map(Number);
    sessionEnd.setHours(endH, endM || 0, 0, 0);

    const diffStartMin = Math.round((sessionStart.getTime() - nowDate.getTime()) / 60000);
    const diffEndMin = Math.round((sessionEnd.getTime() - nowDate.getTime()) / 60000);

    // Derive state
    let state = 'before';
    if (session.isSemesterOver) {
        state = 'semester-over';
    } else if (session.isFreeDay) {
        state = 'free-day';
    } else if (session.isTodayCanceled) {
        state = 'today-canceled';
    } else if (session.isAnotherDay) {
        state = 'another-day';
    } else if (session.sessions && session.sessions.length > 1) {
        state = 'two-sessions';
    } else if (nowDate >= sessionEnd) {
        state = 'ended';
    } else if (diffStartMin === 0) {
        state = 'starting-now';
    } else if (nowDate > sessionStart && nowDate < sessionEnd) {
        state = diffEndMin <= 5 ? 'ending-soon' : 'live';
    } else if (diffStartMin <= 15) {
        state = 'starts-soon';
    } else {
        state = 'before';
    }

    // Determine label, icon, countdown, and action buttons based on state
    let label = 'Next session';
    let iconName = 'calendar-days';
    let countdown = `in ${Math.max(1, diffStartMin)} min`;
    let actions = [];
    let showNowMarker = true;

    switch (state) {
        case 'before':
            label = 'Next session';
            iconName = 'calendar-days';
            countdown = session.countdown || `in ${diffStartMin} min`;
            actions = [
                { id: 'open', text: 'Open session', appearance: 'primary', onClick: onOpenSession },
            ];
            showNowMarker = true;
            break;

        case 'starts-soon':
            label = 'Next session';
            iconName = 'calendar-days';
            countdown = session.countdown || `in ${diffStartMin} min`;
            actions = [
                { id: 'open', text: 'Open session', appearance: 'default', onClick: onOpenSession },
                { id: 'zoom', text: 'Join Zoom', appearance: 'primary', onClick: onJoinZoom },
            ];
            showNowMarker = true;
            break;

        case 'starting-now':
            label = 'Next session';
            iconName = 'calendar-days';
            countdown = 'Starting now';
            actions = [
                { id: 'open', text: 'Open session', appearance: 'default', onClick: onOpenSession },
                { id: 'zoom', text: 'Join Zoom', appearance: 'primary', onClick: onJoinZoom },
            ];
            showNowMarker = true;
            break;

        case 'live':
            label = 'Live now';
            iconName = 'circle-play';
            countdown = session.countdown || `${diffEndMin} min left`;
            actions = [
                { id: 'back', text: 'Back to the session', appearance: 'primary', onClick: onBackToSession },
                { id: 'zoom', text: 'Join Zoom', appearance: 'default', onClick: onJoinZoom },
            ];
            showNowMarker = true;
            break;

        case 'ending-soon':
            label = 'Ending soon';
            iconName = 'clock';
            countdown = session.countdown || `${diffEndMin} min left`;
            actions = [
                { id: 'back', text: 'Back to the session', appearance: 'primary', onClick: onBackToSession },
                { id: 'zoom', text: 'Join Zoom', appearance: 'default', onClick: onJoinZoom },
            ];
            showNowMarker = true;
            break;

        case 'ended':
            label = 'Session ended';
            iconName = 'calendar-days';
            countdown = 'Done for today';
            actions = [
                { id: 'open', text: 'Open session', appearance: 'default', onClick: onOpenSession },
            ];
            showNowMarker = true;
            break;

        case 'two-sessions':
            label = 'Next session';
            iconName = 'calendar-days';
            countdown = session.countdown || `in ${diffStartMin} min`;
            actions = [
                { id: 'open', text: 'Open session', appearance: 'primary', onClick: onOpenSession },
            ];
            showNowMarker = true;
            break;

        case 'free-day':
            label = session.dateLabel || 'Monday, Nov 23';
            iconName = 'calendar-days';
            countdown = session.countdown || 'in 4 days';
            actions = [
                { id: 'open', text: 'Open session', appearance: 'default', onClick: onOpenSession },
            ];
            showNowMarker = false;
            break;

        case 'today-canceled':
            label = session.dateLabel || 'Friday, Nov 20';
            iconName = 'calendar-days';
            countdown = session.countdown || 'tomorrow';
            actions = [
                { id: 'open', text: 'Open session', appearance: 'default', onClick: onOpenSession },
            ];
            showNowMarker = false;
            break;

        case 'semester-over':
            label = session.dateLabel || 'Friday, Dec 18 · Winter break';
            iconName = 'calendar-days';
            countdown = session.countdown || 'No session';
            actions = [];
            showNowMarker = false;
            break;

        case 'another-day':
            label = session.dateLabel || 'Monday, Nov 23';
            iconName = 'calendar-days';
            countdown = session.countdown || 'in 4 days';
            actions = [
                { id: 'open', text: 'Open session', appearance: 'default', onClick: onOpenSession },
            ];
            showNowMarker = false;
            break;

        default:
            break;
    }

    // Timeline calculation
    const nowHour = nowDate.getHours() + nowDate.getMinutes() / 60;
    const nowPct = Math.max(0, Math.min(100, ((nowHour - 8) / 9) * 100));

    // Session bar positioning (8 to 17 = 9 hours range)
    const sessionStartPct = Math.max(0, Math.min(100, ((startHourFraction - 8) / 9) * 100));
    const sessionDurationPct = Math.max(0, Math.min(100 - sessionStartPct, ((endHourFraction - startHourFraction) / 9) * 100));

    const nextDays = session.days || DEFAULT_NEXT_DAYS;

    return (
        <div
            data-testid="today-card"
            style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1.35fr) minmax(0, 1fr)',
                gap: 'var(--inline-lg)',
                alignItems: 'stretch',
            }}
        >
            {/* Left Card: Next session / Today */}
            <Card surface="raised" data-testid="next-session-card">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', blockSize: '100%' }}>
                    {/* Top Row: Label with Icon on left, Actions on right */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-md)', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                            <Icon name={iconName} size={16} color="default" />
                            <Heading as="h2" size="sm" style={{ margin: 0, fontWeight: 'var(--type-weight-medium)' }}>
                                {label}
                            </Heading>
                        </div>
                        {actions.length > 0 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                                {actions.map((act) => (
                                    <Button
                                        key={act.id}
                                        text={act.text}
                                        appearance={act.appearance}
                                        onClick={act.onClick}
                                    />
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Countdown */}
                    <div data-testid="countdown" style={{ marginBlockStart: 'var(--stack-sm)' }}>
                        <div style={{ font: 'var(--metric-lg)', letterSpacing: 'var(--metric-lg-tracking)', fontVariantNumeric: 'tabular-nums', color: 'var(--ds-text)' }}>
                            {countdown}
                        </div>
                    </div>

                    {/* Place and time */}
                    {session.school && session.teacher && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 'var(--inline-sm)' }}>
                            <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text)' }}>
                                {session.school}, {session.teacher}
                            </span>
                            <span style={{ font: 'var(--body-default)', color: 'var(--ds-text-subtle)' }}>
                                {session.time}
                            </span>
                        </div>
                    )}

                    {session.subtext && (
                        <p style={{ margin: 0, font: 'var(--body-default)', color: 'var(--ds-text-subtle)' }}>
                            {session.subtext}
                        </p>
                    )}

                    {/* Day timeline */}
                    {!session.isSemesterOver && (
                        <div
                            data-testid="day-timeline"
                            style={{
                                marginBlockStart: 'auto',
                                paddingBlockStart: 'var(--stack-lg)',
                                paddingBlockEnd: 'var(--stack-lg)',
                            }}
                        >
                            {/* Track Container */}
                            <div
                                style={{
                                    position: 'relative',
                                    inlineSize: '100%',
                                    blockSize: 'var(--pad-y-md)',
                                    borderRadius: 'var(--radius-full)',
                                    backgroundColor: 'var(--ds-surface-sunken)',
                                }}
                            >
                                {/* Sessions on Track */}
                                {session.sessions && session.sessions.length > 1 ? (
                                    session.sessions.map((sess) => {
                                        const sStart = parseHourFraction(sess.startTime);
                                        const sEnd = parseHourFraction(sess.endTime);
                                        const sStartPct = Math.max(0, Math.min(100, ((sStart - 8) / 9) * 100));
                                        const sDurPct = Math.max(0, Math.min(100 - sStartPct, ((sEnd - sStart) / 9) * 100));
                                        const isSel = sess.isSelected || sess.teacher === 'Whitaker';

                                        return (
                                            <div
                                                key={sess.id}
                                                data-testid={`session-bar-${sess.id}`}
                                                style={{
                                                    position: 'absolute',
                                                    left: `${sStartPct}%`,
                                                    inlineSize: `${sDurPct}%`,
                                                    top: 0,
                                                    bottom: 0,
                                                    borderRadius: 'var(--radius-full)',
                                                    backgroundColor: isSel
                                                        ? 'var(--ds-background-brand-bold, var(--ds-background-accent-teal-bolder))'
                                                        : 'var(--ds-background-input)',
                                                    border: isSel
                                                        ? '1px solid var(--ds-border-accent-teal)'
                                                        : '1px solid var(--ds-border-accent-teal-subtle)',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    overflow: 'hidden',
                                                }}
                                            >
                                                <span
                                                    style={{
                                                        font: 'var(--body-sm)',
                                                        color: isSel ? 'var(--ds-text-inverse)' : 'var(--ds-text)',
                                                        whiteSpace: 'nowrap',
                                                        paddingInline: 'var(--inline-sm)',
                                                    }}
                                                >
                                                    {sess.teacher}
                                                </span>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <Tooltip text={`${session.school || 'Lincoln Middle'}: ${session.time || '3:30 to 4:30'}`}>
                                        <div
                                            data-testid="session-bar"
                                            style={{
                                                position: 'absolute',
                                                left: `${sessionStartPct}%`,
                                                inlineSize: `${sessionDurationPct}%`,
                                                top: 0,
                                                bottom: 0,
                                                borderRadius: 'var(--radius-full)',
                                                backgroundColor: state === 'ended'
                                                    ? 'var(--ds-background-neutral-subtle)'
                                                    : 'var(--ds-background-brand-bold, var(--ds-background-accent-teal-bolder))',
                                            }}
                                        />
                                    </Tooltip>
                                )}

                                {/* Now Marker */}
                                {showNowMarker && (
                                    <div
                                        data-testid="now-marker"
                                        style={{
                                            position: 'absolute',
                                            left: `${nowPct}%`,
                                            top: 0,
                                            bottom: 0,
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                            pointerEvents: 'none',
                                            zIndex: 2,
                                            transform: 'translateX(-50%)',
                                        }}
                                    >
                                        {/* Now Pill Label */}
                                        <div
                                            style={{
                                                position: 'absolute',
                                                bottom: '100%',
                                                marginBlockEnd: 'var(--border-width-default)',
                                                paddingInline: 'var(--pad-x-xs)',
                                                paddingBlock: 'var(--border-width-default)',
                                                borderRadius: 'var(--radius-full)',
                                                backgroundColor: 'var(--ds-text)',
                                                color: 'var(--ds-text-inverse)',
                                                font: 'var(--body-sm)',
                                                fontWeight: 'var(--type-weight-medium)',
                                                whiteSpace: 'nowrap',
                                            }}
                                        >
                                            Now
                                        </div>
                                        {/* Vertical line through track */}
                                        <div
                                            style={{
                                                inlineSize: 'var(--border-width-selected)',
                                                blockSize: '100%',
                                                backgroundColor: 'var(--ds-text)',
                                            }}
                                        />
                                    </div>
                                )}

                                {/* Hour ticks and labels */}
                                {TIMELINE_HOURS.map((h) => {
                                    const pct = ((h - 8) / 9) * 100;
                                    return (
                                        <div
                                            key={h}
                                            style={{
                                                position: 'absolute',
                                                left: `${pct}%`,
                                                top: '100%',
                                                transform: 'translateX(-50%)',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: 'center',
                                                pointerEvents: 'none',
                                                borderTop: 'var(--border-width-default) solid var(--ds-border)',
                                                paddingBlockStart: 'var(--stack-sm)',
                                            }}
                                        >
                                            <span
                                                style={{
                                                    font: 'var(--body-sm)',
                                                    color: 'var(--ds-text-subtle)',
                                                    whiteSpace: 'nowrap',
                                                }}
                                            >
                                                {formatHour(h)}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Back to today button (Another day state) */}
                    {state === 'another-day' && (
                        <div style={{ marginBlockStart: 'var(--stack-sm)' }}>
                            <Button
                                appearance="subtle"
                                spacing="compact"
                                iconBefore="arrow-left"
                                text="Back to today"
                                onClick={onBackToToday}
                            />
                        </div>
                    )}
                </div>
            </Card>

            {/* Right Card: Next 5 days */}
            <Card surface="raised" data-testid="next-5-days">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', blockSize: '100%' }}>
                    <Heading as="h2" size="sm" style={{ margin: 0, fontWeight: 'var(--type-weight-medium)' }}>
                        Next 5 days
                    </Heading>

                    {/* Tiles: not buttons, not links, not focusable controls */}
                    <div
                        data-testid="next-5-days-tiles"
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(5, 1fr)',
                            gap: 'var(--inline-sm)',
                            blockSize: '100%',
                            alignItems: 'stretch',
                        }}
                    >
                        {nextDays.map((tile, idx) => {
                            const isToday = Boolean(tile.isToday);
                            const isCanceled = Boolean(tile.isCanceled || tile.status === 'Canceled');
                            const isFree = Boolean(tile.isFree || tile.status === 'Free');

                            return (
                                <div
                                    key={tile.day || idx}
                                    data-testid={isToday ? 'day-tile-today' : `day-tile-${idx}`}
                                    data-today={isToday ? 'true' : undefined}
                                    style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        padding: 'var(--pad-y-md) var(--pad-x-xs)',
                                        borderRadius: 'var(--radius-md)',
                                        textAlign: 'center',
                                        backgroundColor: isToday
                                            ? 'var(--ds-surface)'
                                            : 'var(--ds-surface-sunken)',
                                        border: isToday
                                            ? '2px solid var(--ds-border-accent-teal)'
                                            : '1px solid var(--ds-border)',
                                        boxSizing: 'border-box',
                                    }}
                                >
                                    <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                        {tile.day}
                                    </span>
                                    <span
                                        style={{
                                            font: 'var(--body-default)',
                                            fontWeight: 'var(--type-weight-medium)',
                                            color: isCanceled ? 'var(--ds-text-subtle)' : 'var(--ds-text)',
                                        }}
                                    >
                                        {tile.time}
                                    </span>
                                    <span
                                        style={{
                                            font: 'var(--body-sm)',
                                            color: isToday
                                                ? 'var(--ds-text-accent-teal, var(--ds-text))'
                                                : 'var(--ds-text-subtle)',
                                        }}
                                    >
                                        {tile.status}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </Card>
        </div>
    );
};

TodayCard.propTypes = {
    /** Fixed reference now (Date object or ISO string). */
    now: PropTypes.oneOfType([PropTypes.instanceOf(Date), PropTypes.string]),
    /** Session fixture object. */
    session: PropTypes.shape({
        id: PropTypes.string,
        school: PropTypes.string,
        teacher: PropTypes.string,
        date: PropTypes.string,
        dateLabel: PropTypes.string,
        time: PropTypes.string,
        startTime: PropTypes.string,
        endTime: PropTypes.string,
        countdown: PropTypes.string,
        subtext: PropTypes.string,
        isFreeDay: PropTypes.bool,
        isTodayCanceled: PropTypes.bool,
        isSemesterOver: PropTypes.bool,
        isAnotherDay: PropTypes.bool,
        sessions: PropTypes.arrayOf(PropTypes.shape({
            id: PropTypes.string,
            teacher: PropTypes.string,
            startTime: PropTypes.string,
            endTime: PropTypes.string,
            time: PropTypes.string,
            isSelected: PropTypes.bool,
        })),
        days: PropTypes.arrayOf(PropTypes.shape({
            day: PropTypes.string,
            time: PropTypes.string,
            status: PropTypes.string,
            isToday: PropTypes.bool,
            isCanceled: PropTypes.bool,
            isFree: PropTypes.bool,
        })),
    }),
    /** Called when Open session is selected. */
    onOpenSession: PropTypes.func,
    /** Called when Join Zoom is selected. */
    onJoinZoom: PropTypes.func,
    /** Called when Back to the session is selected. */
    onBackToSession: PropTypes.func,
    /** Called when Back to today is selected on another day. */
    onBackToToday: PropTypes.func,
    /** Called when a session is selected on a multi-session day. */
    onSelectSession: PropTypes.func,
};

export default TodayCard;
