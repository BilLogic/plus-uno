import React, { useEffect, useRef, useState } from 'react';
import { borrowFocus } from '@/lib/focusable';
import { isFocusNowhere } from '@/lib/personBusy';
import PropTypes from 'prop-types';

import {
    Button,
    Heading,
    Icon,
    SectionMessage,
    Skeleton,
    StatusTag,
    Tooltip,
    Card,
} from '@/components';

import {
    DEFAULT_AS_OF,
    DEFAULT_NEXT_DAYS,
    DEFAULT_NOW,
    HOME_SESSION_DEFAULT,
    toDate,
} from './fixtures.js';
import { isOver, sessionToShow } from './homeSession.js';
import { stripHonorific } from '../shared/teacher.js';
import { JOIN_OPENS_MINUTES_BEFORE } from '../toolkit/fixtures.js';
import { useWindowNarrow } from '@/lib/pageWidth';
import { formatHour } from '../shared/sessionTimes.js';
import './TodayCard.scss';

/** Hours on the day timeline track: 8 AM to 5 PM. */
const TIMELINE_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

/** Helper for the repeated today-card wrapper container. */
function renderTodayCardWrapper(leftCard, rightCard) {
    return (
        <div
            data-testid="today-card"
            style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 'var(--grid-gutter)',
                inlineSize: '100%',
                boxSizing: 'border-box',
            }}
        >
            {leftCard}
            {rightCard}
        </div>
    );
}

/** Parses 'HH:MM' time string into fractional hour (e.g. '15:30' -> 15.5). */
function parseHourFraction(timeStr) {
    if (!timeStr) return 0;
    const [h, m] = timeStr.split(':').map(Number);
    return h + (m || 0) / 60;
}

/** Formats countdown string with colored numerals. */
function renderCountdown(countdownText, isEndingSoon) {
    if (!countdownText) return null;
    const match = countdownText.match(/^(\D*)(\d+)(\D*)$/);
    if (!match) {
        return countdownText;
    }
    const [, prefix, num, suffix] = match;
    const isWarning = isEndingSoon || (suffix.includes('min left') && Number(num) <= 15);
    const numColor = isWarning ? 'var(--ds-text-warning)' : 'var(--ds-text-brand)';
    return (
        <>
            {prefix}
            <span style={{ color: numColor }}>{num}</span>
            {suffix}
        </>
    );
}

/**
 * Today card: the top row of tutor Home, showing the next session card
 * (with countdown, day timeline, and primary action) beside the Next 5 days card.
 *
 * With several sessions today it shows the one under way, else the next, and
 * moves on when one ends. One picked on the timeline stays, even an ended
 * one; one picked before it ended is let go when it ends.
 *
 * Flow-local Part, tokens only.
 */
const TodayCard = ({
    now = DEFAULT_NOW,
    session = HOME_SESSION_DEFAULT,
    selectedSessionId,
    selectedSession,
    onOpenSession,
    onJoinZoom,
    onBackToSession,
    onSelectSession,
    showNextDays = true,
    status = 'ready',
    onRetry,
    asOf,
    isLead = false,
}) => {
    const nowDate = toDate(now);

    // Hooks first: no early return before hooks
    const isControlled = selectedSessionId !== undefined || selectedSession !== undefined;
    // The tutor's pick on the timeline: `{ id, wasOver }`, null until they pick.
    const [pick, setPick] = useState(null);
    const todays = session.sessions ?? [];
    const picked = pick && todays.find((s) => s.id === pick.id && (pick.wasOver || !isOver(s, now)));

    // Try again takes its own button away: focus waits on the card, then goes to the card's first action.
    const retried = useRef(false);

    useEffect(() => {
        if (!retried.current) return;
        const card = document.querySelector('[data-testid="next-session-card"]');
        // Someone who has moved on keeps their place.
        if (!card || !(isFocusNowhere() || card.contains(document.activeElement))) {
            retried.current = false;
            return;
        }
        if (status === 'loading') {
            borrowFocus(card).focus({ preventScroll: true });
            return;
        }
        retried.current = false;
        (card.querySelector('[data-primary-action]') ?? card.querySelector('button'))?.focus({ preventScroll: true });
    }, [status]);

    const activeSelectedId = selectedSessionId !== undefined
        ? selectedSessionId
        : (selectedSession?.id !== undefined ? selectedSession.id : (picked || sessionToShow(todays, now))?.id);

    const activeSession = (session.sessions && session.sessions.find((s) => s.id === activeSelectedId)) || session;

    // Every action says which session it means: the one the card shows, with the day's own fields where it has none.
    const { sessions: _sessions, days: _days, ...shownSession } = { ...session, ...activeSession };
    const openSession = () => onOpenSession?.(shownSession);
    const joinZoom = () => onJoinZoom?.(shownSession);
    const backToSession = () => onBackToSession?.(shownSession);

    const handleSessionClick = (sess) => {
        if (!isControlled) {
            setPick({ id: sess.id, wasOver: isOver(sess, now) });
        }
        onSelectSession?.(sess.id, sess);
    };

    if (status === 'loading') {
        const loadingSessionCard = (
            <Card
                data-testid="next-session-card"
                surface="raised"
                aria-busy="true"
                style={showNextDays ? { flex: '2 1 var(--width-3000)', minInlineSize: 'var(--width-2000)' } : { inlineSize: '100%' }}
            >
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--stack-md)',
                        blockSize: '100%',
                    }}
                >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 'var(--inline-md)',
                                flexWrap: 'wrap',
                            }}
                        >
                            <Skeleton shape="text" width="var(--width-1000)" height="var(--height-100)" />
                            <Skeleton shape="rect" width="var(--width-1000)" height="var(--control-md)" radius="element-radius-md" />
                        </div>
                        <Skeleton shape="text" width="var(--width-1400)" height="var(--height-200)" />
                    </div>

                    <Skeleton shape="text" width="var(--width-1500)" height="var(--height-100)" />

                    <div
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 'var(--stack-sm)',
                            marginBlockStart: 'auto',
                            paddingBlockStart: 'var(--stack-lg)',
                        }}
                    >
                        <div
                            style={{
                                position: 'relative',
                                marginInline: 'var(--inline-md)',
                                paddingBlockStart: 'var(--stack-md)',
                                paddingBlockEnd: 'var(--stack-lg)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 'var(--stack-sm)',
                            }}
                        >
                            <Skeleton shape="rect" width="100%" height="var(--height-100)" radius="element-radius-full" />
                            <Skeleton shape="rect" width="100%" height="var(--height-100)" radius="element-radius-full" />
                        </div>
                    </div>
                </div>
            </Card>
        );

        if (!showNextDays) {
            return loadingSessionCard;
        }

        return renderTodayCardWrapper(
            loadingSessionCard,
            <Next5DaysCard session={session} status={status} style={{ flex: '1 1 var(--width-2000)' }} />
        );
    }

    if (status === 'error') {
        const errorSessionCard = (
            <Card
                data-testid="next-session-card"
                surface="raised"
                style={{
                    alignSelf: 'start',
                    ...(showNextDays ? { flex: '2 1 var(--width-3000)', minInlineSize: 'var(--width-2000)' } : { inlineSize: '100%' }),
                }}
            >
                <style>{`
                    [data-testid="next-session-card"] .plus-section-message {
                        align-items: center;
                    }
                    [data-testid="next-session-card"] .plus-section-message-text {
                        inline-size: 100%;
                    }
                `}</style>
                <SectionMessage appearance="warning" dismissible={false}>
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 'var(--inline-md)',
                            inlineSize: '100%',
                        }}
                    >
                        <span style={{ flex: 1 }}>
                            <strong>Sessions didn&apos;t load.</strong> Your Zoom link is also in Slack.
                        </span>
                        <Button
                            appearance="default"
                            onClick={() => {
                                retried.current = true;
                                onRetry?.();
                            }}
                            style={{ flexShrink: 0 }}
                        >
                            Try again
                        </Button>
                    </div>
                </SectionMessage>
            </Card>
        );

        if (!showNextDays) {
            return errorSessionCard;
        }

        return renderTodayCardWrapper(
            errorSessionCard,
            <Next5DaysCard session={session} asOf={asOf ?? DEFAULT_AS_OF} style={{ flex: '1 1 var(--width-2000)' }} />
        );
    }

    // Parse active session start/end time
    const startHourFraction = parseHourFraction(activeSession.startTime || session.startTime);
    const endHourFraction = parseHourFraction(activeSession.endTime || session.endTime);

    // Reference time in minutes from midnight
    const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
    const startMinutes = Math.round(startHourFraction * 60);
    const endMinutes = Math.round(endHourFraction * 60);

    const diffStartMin = startMinutes - nowMinutes;
    const diffEndMin = endMinutes - nowMinutes;

    // Determine state
    let state = 'before';
    if (session.isSemesterOver) {
        state = 'semester-over';
    } else if (session.isTodayCanceled) {
        state = 'today-canceled';
    } else if (session.isFreeDay) {
        state = 'free-day';
    } else if (nowMinutes >= endMinutes) {
        state = 'ended';
    } else if (nowMinutes > startMinutes) {
        if (diffEndMin <= 5) {
            state = 'ending-soon';
        } else {
            state = 'live';
        }
    } else if (diffStartMin <= 0) {
        state = 'starting-now';
    } else if (diffStartMin <= JOIN_OPENS_MINUTES_BEFORE) {
        state = 'starts-soon';
    } else {
        state = 'before';
    }

    // Now marker position (fraction of 8 AM -> 5 PM, i.e. 9 hours)
    const nowHourFraction = nowDate.getHours() + nowDate.getMinutes() / 60;
    const nowPct = Math.max(0, Math.min(100, ((nowHourFraction - 8) / 9) * 100));

    // Session bar position
    const sessionStartPct = Math.max(0, Math.min(100, ((startHourFraction - 8) / 9) * 100));
    const sessionDurationPct = Math.max(0, Math.min(100 - sessionStartPct, ((endHourFraction - startHourFraction) / 9) * 100));

    // Dynamic strings and actions based on state
    let label = 'Next session';
    let iconName = 'calendar-days';
    let countdown = `in ${diffStartMin} min`;
    let actions = [];
    let showNowMarker = true;

    switch (state) {
        case 'before':
            label = 'Next session';
            iconName = 'calendar-days';
            countdown = activeSession.countdown || `in ${diffStartMin} min`;
            actions = [
                { id: 'open', text: 'Open session', appearance: 'primary', onClick: openSession },
            ];
            showNowMarker = true;
            break;

        case 'starts-soon':
            label = 'Next session';
            iconName = 'calendar-days';
            countdown = activeSession.countdown || `in ${diffStartMin} min`;
            actions = [
                { id: 'open', text: 'Open session', appearance: 'default', onClick: openSession },
                { id: 'zoom', text: 'Join Zoom', appearance: 'primary', onClick: joinZoom },
            ];
            showNowMarker = true;
            break;

        case 'starting-now':
            label = 'Live now';
            iconName = 'circle-dot';
            countdown = activeSession.countdown || 'Starting now';
            actions = [
                { id: 'open', text: 'Open session', appearance: 'default', onClick: openSession },
                { id: 'zoom', text: 'Join Zoom', appearance: 'primary', onClick: joinZoom },
            ];
            showNowMarker = true;
            break;

        case 'live':
            label = 'Live now';
            iconName = 'circle-dot';
            countdown = activeSession.countdown || `${diffEndMin} min left`;
            actions = [
                { id: 'back', text: 'Back to the session', appearance: 'primary', onClick: backToSession },
                { id: 'zoom', text: 'Join Zoom', appearance: 'default', onClick: joinZoom },
            ];
            showNowMarker = true;
            break;

        case 'ending-soon':
            label = 'Ending soon';
            iconName = 'clock';
            countdown = activeSession.countdown || `${diffEndMin} min left`;
            actions = [
                { id: 'back', text: 'Back to the session', appearance: 'primary', onClick: backToSession },
                { id: 'zoom', text: 'Join Zoom', appearance: 'default', onClick: joinZoom },
            ];
            showNowMarker = true;
            break;

        case 'ended': {
            // A picked session that ended while another is left today: the day is not done.
            const isDayDone = todays.every((s) => isOver(s, now));
            label = isDayDone ? 'Session ended' : 'Today';
            iconName = 'calendar-days';
            countdown = isDayDone ? 'Done for today' : 'Session ended';
            actions = [
                { id: 'open', text: 'Open session', appearance: 'default', onClick: openSession },
            ];
            showNowMarker = true;
            break;
        }

        case 'free-day':
            label = session.dateLabel ? `Next session · ${session.dateLabel}` : 'Next session';
            iconName = 'calendar-days';
            countdown = session.countdown || 'in 4 days';
            actions = [
                { id: 'open', text: 'Open session', appearance: 'default', onClick: openSession },
            ];
            showNowMarker = false;
            break;

        case 'today-canceled':
            label = session.dateLabel ? `Next session · ${session.dateLabel}` : 'Next session';
            iconName = 'calendar-days';
            countdown = session.countdown || 'tomorrow';
            actions = [
                { id: 'open', text: 'Open session', appearance: 'default', onClick: openSession },
            ];
            showNowMarker = false;
            break;

        case 'semester-over':
            label = session.dateLabel || '';
            iconName = 'calendar-days';
            countdown = session.countdown || 'No session';
            actions = [];
            showNowMarker = false;
            break;

        default:
            break;
    }

    const nextDays = session.days || DEFAULT_NEXT_DAYS;

    const displaySchool = activeSession.school || session.school || '';
    const displayTeacher = activeSession.teacher || session.teacher || '';
    const displayPlace = displaySchool && displayTeacher ? `${displaySchool}, ${displayTeacher}` : (displaySchool || displayTeacher);
    const displayTime = activeSession.time || session.time || '';

    const sessionCard = (
        <Card
            data-testid="next-session-card"
            surface="raised"
            style={showNextDays ? { flex: '2 1 var(--width-3000)', minInlineSize: 'var(--width-2000)' } : { inlineSize: '100%' }}
        >
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--stack-md)',
                        blockSize: '100%',
                    }}
                >
                    {/* Header: the label and actions share one center line, countdown under them */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                        <div
                            data-testid="next-session-header"
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 'var(--inline-md)',
                                flexWrap: 'wrap',
                            }}
                        >
                            <div
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 'var(--inline-sm)',
                                    color: 'var(--ds-text-subtle)',
                                }}
                            >
                                <Icon name={iconName} size={16} />
                                <Heading as="h2" size="sm">
                                    {label}
                                </Heading>
                            </div>

                            {actions.length > 0 && (
                                <div style={{ display: 'flex', gap: 'var(--inline-sm)', flexWrap: 'wrap' }}>
                                    {actions.map((act) => (
                                        <Tooltip key={act.id} text={act.text}>
                                            <Button
                                                appearance={act.appearance}
                                                data-primary-action={act.appearance === 'primary' || undefined}
                                                text={act.text}
                                                onClick={act.onClick}
                                            />
                                        </Tooltip>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div
                            data-testid="countdown"
                            style={{
                                font: 'var(--heading-xl)',
                                letterSpacing: 'var(--heading-xl-tracking)',
                                fontVariantNumeric: 'tabular-nums',
                                color: 'var(--ds-text)',
                            }}
                        >
                            {renderCountdown(countdown, state === 'ending-soon')}
                        </div>
                    </div>

                    {/* Place and time */}
                    {state === 'semester-over' ? (
                        session.subtext ? (
                            <p style={{ margin: 0, font: 'var(--body-default)', color: 'var(--ds-text-subtle)' }}>
                                {session.subtext}
                            </p>
                        ) : null
                    ) : (
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'baseline',
                                gap: 'var(--inline-sm)',
                                flexWrap: 'wrap',
                            }}
                        >
                            <span
                                style={{
                                    font: 'var(--body-default)',
                                    fontWeight: 'var(--type-weight-medium)',
                                    color: 'var(--ds-text)',
                                }}
                            >
                                {displayPlace}
                            </span>
                            {displayTime && (
                                <span
                                    style={{
                                        font: 'var(--body-default)',
                                        color: 'var(--ds-text-subtle)',
                                    }}
                                >
                                    {displayTime}
                                </span>
                            )}
                            {(isLead || session.isLead) && (
                                <StatusTag appearance="info" data-testid="you-lead-tag">
                                    You lead
                                </StatusTag>
                            )}
                        </div>
                    )}

                    {/* Day timeline */}
                    {state !== 'semester-over' && (
                        <div
                            data-testid="day-timeline"
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 'var(--stack-sm)',
                                marginBlockStart: 'auto',
                                paddingBlockStart: 'var(--stack-lg)',
                            }}
                        >
                            {/* Track container with horizontal inset to keep hour labels inside card padding */}
                            <div
                                className="plus-today-timeline"
                                style={{
                                    position: 'relative',
                                    marginInline: 'var(--inline-md)',
                                    paddingBlockStart: 'var(--stack-md)',
                                    paddingBlockEnd: 'var(--stack-lg)',
                                }}
                            >
                                {/* Sunken track */}
                                <div
                                    data-testid="timeline-track"
                                    style={{
                                        position: 'relative',
                                        inlineSize: '100%',
                                        blockSize: 'var(--control-sm)',
                                        borderRadius: 'var(--radius-full)',
                                        backgroundColor: 'var(--ds-surface-sunken)',
                                        printColorAdjust: 'exact',
                                    }}
                                >
                                    {/* Session bar or multi-session pills */}
                                    {session.sessions && session.sessions.length > 1 ? (
                                        session.sessions.map((sess) => {
                                            const sStart = parseHourFraction(sess.startTime);
                                            const sEnd = parseHourFraction(sess.endTime);
                                            const sStartPct = Math.max(0, Math.min(100, ((sStart - 8) / 9) * 100));
                                            const sDurPct = Math.max(0, Math.min(100 - sStartPct, ((sEnd - sStart) / 9) * 100));
                                            const isSel = sess.id === activeSelectedId;
                                            const pillName = sess.pillLabel || stripHonorific(sess.teacher) || sess.teacher;

                                            return (
                                                <Tooltip key={sess.id} text={`${sess.teacher}: ${sess.time}`}>
                                                    <Button
                                                        className="plus-today-session"
                                                        data-testid={`session-bar-${sess.id}`}
                                                        text={pillName}
                                                        spacing="compact"
                                                        isSelected={isSel}
                                                        onClick={() => handleSessionClick(sess)}
                                                        style={{
                                                            position: 'absolute',
                                                            left: `${sStartPct}%`,
                                                            inlineSize: `${sDurPct}%`,
                                                            top: 0,
                                                            bottom: 0,
                                                            paddingInline: 'var(--pad-x-xs)',
                                                            borderRadius: 'var(--radius-full)',
                                                            backgroundColor: isSel
                                                                ? 'var(--ds-background-brand-bold)'
                                                                : 'var(--ds-background-input)',
                                                            border: isSel
                                                                ? 'var(--border-width-default) solid var(--ds-border-selected)'
                                                                : 'var(--border-width-default) solid var(--ds-border)',
                                                            font: 'var(--body-sm)',
                                                            letterSpacing: 'normal',
                                                            color: isSel ? 'var(--ds-text-inverse)' : 'var(--ds-text)',
                                                        }}
                                                    />
                                                </Tooltip>
                                            );
                                        })
                                    ) : (
                                        <Tooltip text={`${displayPlace}: ${displayTime}`}>
                                            <div
                                                role="img"
                                                aria-label={`${displayPlace}: ${displayTime}`}
                                                data-testid="session-bar"
                                                style={{
                                                    position: 'absolute',
                                                    left: `${sessionStartPct}%`,
                                                    inlineSize: `${sessionDurationPct}%`,
                                                    top: 0,
                                                    bottom: 0,
                                                    borderRadius: 'var(--radius-full)',
                                                    backgroundColor: state === 'ended'
                                                        ? 'var(--ds-background-accent-gray-subtler)'
                                                        : 'var(--ds-background-brand-bold)',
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
                                </div>

                                {/* Hour ticks and labels */}
                                {TIMELINE_HOURS.map((h) => {
                                    const pct = ((h - 8) / 9) * 100;
                                    return (
                                        <div
                                            key={h}
                                            className="plus-today-hour"
                                            style={{
                                                position: 'absolute',
                                                left: `${pct}%`,
                                                top: 'calc(var(--stack-md) + var(--control-sm))',
                                                transform: 'translateX(-50%)',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: 'center',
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
                </div>
            </Card>
    );

    if (!showNextDays) {
        return sessionCard;
    }

    return renderTodayCardWrapper(
        sessionCard,
        <Next5DaysCard days={nextDays} asOf={asOf} style={{ flex: '1 1 var(--width-2000)' }} />
    );
};

/**
 * Next 5 days card: sunken card showing next 5 days of sessions.
 */
export const Next5DaysCard = ({
    days,
    session,
    style,
    status = 'ready',
    asOf,
}) => {
    const isNarrow = useWindowNarrow();

    if (status === 'loading') {
        return (
            <Card
                data-testid="next-5-days"
                className="plus-home-days"
                surface="sunken"
                aria-busy="true"
                style={{ minInlineSize: 'var(--width-1400)', ...style }}
            >
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--stack-md)',
                    }}
                >
                    <Heading as="h2" size="xs">
                        Next 5 days
                    </Heading>

                    <div
                        style={{
                            ...(isNarrow
                                ? { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }
                                : { display: 'flex', flexWrap: 'wrap' }),
                            gap: 'var(--inline-sm)',
                            alignItems: 'flex-start',
                        }}
                    >
                        {[0, 1, 2, 3, 4].map((i) => (
                            <div
                                key={i}
                                data-testid={`day-tile-skeleton-${i}`}
                                style={{
                                    flex: '1 1 0',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: 'var(--stack-sm)',
                                }}
                            >
                                <Skeleton
                                    shape="text"
                                    width="var(--control-xl)"
                                    height="var(--height-100)"
                                />
                                <Skeleton
                                    shape="rect"
                                    width="100%"
                                    height={isNarrow ? 'var(--height-500)' : 'var(--height-750)'}
                                    radius="element-radius-md"
                                />
                            </div>
                        ))}
                    </div>
                </div>
            </Card>
        );
    }

    const nextDays = days || session?.days || DEFAULT_NEXT_DAYS;

    return (
        <Card
            data-testid="next-5-days"
            className="plus-home-days"
            surface="sunken"
            style={{ minInlineSize: 'var(--width-1400)', ...style }}
        >
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--stack-md)',
                }}
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <Heading as="h2" size="xs">
                        Next 5 days
                    </Heading>
                    {asOf && (
                        <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                            {asOf}
                        </span>
                    )}
                </div>

                {/* 5-day grid */}
                <div
                    style={{
                        // Under 768 five across would break a time in two, so the days take rows of three.
                        ...(isNarrow
                            ? { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }
                            : { display: 'flex', flexWrap: 'wrap' }),
                        gap: 'var(--inline-sm)',
                        alignItems: 'flex-start',
                    }}
                >
                    {nextDays.map((tile) => {
                        const isToday = tile.isToday;
                        const isCanceled = tile.isCanceled;
                        const isFree = tile.isFree;
                        const hasFilledTile = !isCanceled && !isFree && tile.time !== '—' && tile.time !== 'Break';

                        const tileText = `${tile.day}: ${tile.time}${tile.status ? ` · ${tile.status}` : ''}`;

                        return (
                            <Tooltip key={tile.day} text={tileText}>
                                {/* The tip repeats what the tile shows, so it names the tile too. */}
                                <div
                                    role="group"
                                    aria-label={tileText}
                                    data-testid={isToday ? 'day-tile-today' : `day-tile-${tile.day.toLowerCase().replace(/\s+/g, '-')}`}
                                    data-today={isToday ? 'true' : undefined}
                                    style={{
                                        flex: '1 1 0',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        gap: 'var(--stack-sm)',
                                    }}
                                >
                                    {/* Day label sits above each tile */}
                                    <span
                                        style={{
                                            font: 'var(--body-sm)',
                                            color: isToday ? 'var(--ds-text-brand)' : 'var(--ds-text-subtle)',
                                            fontWeight: isToday ? 'var(--type-weight-medium)' : 'var(--type-weight-regular)',
                                        }}
                                    >
                                        {tile.day}
                                    </span>

                                    {/* Tile or text-only */}
                                    {isToday ? (
                                        <div
                                            className="plus-home-day-tile"
                                            style={{
                                                inlineSize: '100%',
                                                minBlockSize: isNarrow ? 'var(--height-500)' : 'var(--height-750)',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                padding: 'var(--pad-y-md) var(--pad-x-xs)',
                                                borderRadius: 'var(--radius-md)',
                                                textAlign: 'center',
                                                backgroundColor: 'var(--ds-background-neutral)',
                                                border: 'var(--border-width-selected) solid var(--ds-border-selected)',
                                                boxSizing: 'border-box',
                                            }}
                                        >
                                            <span
                                                style={{
                                                    font: 'var(--body-default)',
                                                    color: 'var(--ds-text)',
                                                    whiteSpace: 'nowrap',
                                                }}
                                            >
                                                {tile.time}
                                            </span>
                                            <span
                                                style={{
                                                    font: 'var(--body-sm)',
                                                    color: 'var(--ds-text-brand)',
                                                }}
                                            >
                                                {tile.status}
                                            </span>
                                        </div>
                                    ) : hasFilledTile ? (
                                        <div
                                            className="plus-home-day-tile"
                                            style={{
                                                inlineSize: '100%',
                                                minBlockSize: isNarrow ? 'var(--height-500)' : 'var(--height-750)',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                padding: 'var(--pad-y-md) var(--pad-x-xs)',
                                                borderRadius: 'var(--radius-md)',
                                                textAlign: 'center',
                                                backgroundColor: 'var(--ds-background-neutral)',
                                                boxSizing: 'border-box',
                                            }}
                                        >
                                            <span
                                                style={{
                                                    font: 'var(--body-default)',
                                                    color: 'var(--ds-text)',
                                                    whiteSpace: 'nowrap',
                                                }}
                                            >
                                                {tile.time}
                                            </span>
                                            <span
                                                style={{
                                                    font: 'var(--body-sm)',
                                                    color: 'var(--ds-text-subtle)',
                                                }}
                                            >
                                                {tile.status}
                                            </span>
                                        </div>
                                    ) : (
                                        /* Canceled and free days: text only, as drawn */
                                        <div
                                            className="plus-home-day-tile"
                                            style={{
                                                inlineSize: '100%',
                                                minBlockSize: isNarrow ? 'var(--height-500)' : 'var(--height-750)',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                padding: 'var(--pad-y-md) var(--pad-x-xs)',
                                                textAlign: 'center',
                                                boxSizing: 'border-box',
                                            }}
                                        >
                                            <span
                                                style={{
                                                    font: 'var(--body-default)',
                                                    color: 'var(--ds-text-subtle)',
                                                    whiteSpace: 'nowrap',
                                                }}
                                            >
                                                {tile.time}
                                            </span>
                                            <span
                                                style={{
                                                    font: 'var(--body-sm)',
                                                    color: 'var(--ds-text-subtle)',
                                                }}
                                            >
                                                {tile.status}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </Tooltip>
                        );
                    })}
                </div>
            </div>
        </Card>
    );
};

Next5DaysCard.propTypes = {
    days: PropTypes.array,
    session: PropTypes.object,
    style: PropTypes.object,
    status: PropTypes.oneOf(['ready', 'loading']),
    /** As of note displayed at the right of the heading in error state. */
    asOf: PropTypes.string,
};

TodayCard.propTypes = {
    /** Status of the session card: 'ready', 'loading', or 'error'. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** As of note for Next 5 days when in error. */
    asOf: PropTypes.string,
    /** Called when Try again is clicked on error. */
    onRetry: PropTypes.func,
    /** Whether to show the Next 5 days card beside the next session card. */
    showNextDays: PropTypes.bool,
    /** Fixed reference time string (ISO) or Date. */
    now: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    /** Called with the session shown when Back to the session is selected while it is live. */
    onBackToSession: PropTypes.func,
    /** Called with the session shown when Join Zoom is selected. */
    onJoinZoom: PropTypes.func,
    /** Called with the session shown when Open session is selected: on a day with several, the one picked on the timeline. */
    onOpenSession: PropTypes.func,
    /** Called when a session pill is selected on a multi-session day. */
    onSelectSession: PropTypes.func,
    /** Controlled selected session object. */
    selectedSession: PropTypes.object,
    /** Controlled selected session ID on multi-session days. */
    selectedSessionId: PropTypes.string,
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
        /** Today's sessions in time order, when there are several. */
        sessions: PropTypes.arrayOf(
            PropTypes.shape({
                id: PropTypes.string.isRequired,
                teacher: PropTypes.string.isRequired,
                school: PropTypes.string,
                startTime: PropTypes.string.isRequired,
                endTime: PropTypes.string.isRequired,
                time: PropTypes.string,
            })
        ),
        days: PropTypes.arrayOf(
            PropTypes.shape({
                day: PropTypes.string.isRequired,
                time: PropTypes.string.isRequired,
                status: PropTypes.string.isRequired,
                isToday: PropTypes.bool,
                isCanceled: PropTypes.bool,
                isFree: PropTypes.bool,
            })
        ),
    }),
    /** Whether the viewer leads the session. */
    isLead: PropTypes.bool,
};

/**
 * Today card (Lead tutor): the top row of lead tutor Home — the session the lead runs with its countdown and day timeline, beside Next 5 days.
 */
export const TodayCardLeadTutor = (props) => <TodayCard isLead {...props} />;

TodayCardLeadTutor.propTypes = TodayCard.propTypes;

export default TodayCard;
