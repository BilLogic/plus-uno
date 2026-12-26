import React, { useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    Heading,
    Icon,
    ProgressBar,
    Sidebar,
    Skeleton,
    StatusTag,
    VisuallyHidden,
    Card,
    Frame,
    Page,
    PanelOverlay,
} from '@/components';
import { SUPERVISOR_SIDEBAR_GROUPS } from '../admin/tutors/fixtures.js';
import { useWindowNarrow } from '@/lib/pageWidth';
import { formatHour } from '../shared/sessionTimes.js';

import {
    DEFAULT_SUPERVISOR_TODO_ITEMS,
    deriveGreeting,
    deriveSupervisorDateLine,
    INBOX_ITEMS_SUPERVISOR,
    SUPERVISOR_ACCOUNT,
    SUPERVISOR_DEFAULT_NOW,
    SUPERVISOR_FILL_INS,
    SUPERVISOR_KEEPING_UP,
    SUPERVISOR_TODAY_HERO,
    toDate,
} from './fixtures.js';
import ToDoSectionSupervisor from './ToDoSectionSupervisor.jsx';
import InboxPanel from './InboxPanel.jsx';
import useInbox from './useInbox.js';
import './HomeColumns.scss';

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = [
    'Indicators',
    'Navigation',
    'Filtering',
    'Common actions',
    'Notifications',
    'Loading',
    'Errors',
];

/**
 * Sidebar as drawn for a supervisor on Home: Home is active, Admin and Toolkit groups match the supervisor config.
 * Passes only groups (not user="supervisor" plus groups), matching TutorsFlow.
 */
const SupervisorHomeSidebar = ({
    onInbox,
    inboxOpen = false,
    inboxCount = 4,
    account = SUPERVISOR_ACCOUNT,
    onSelect,
}) => (
    <Sidebar
        storageKey={null}
        activeId="home"
        account={account}
        inboxCount={inboxCount}
        inboxOpen={inboxOpen}
        onInbox={onInbox}
        onSelect={onSelect}
        groups={SUPERVISOR_SIDEBAR_GROUPS}
    />
);

SupervisorHomeSidebar.propTypes = {
    account: PropTypes.object,
    inboxCount: PropTypes.number,
    inboxOpen: PropTypes.bool,
    onInbox: PropTypes.func,
    onSelect: PropTypes.func,
};

/**
 * Inner body of the supervisor home page: greeting, today hero, fill-ins needed, to do, and keeping up metrics.
 */
export const SupervisorHomePageBody = ({
    now = SUPERVISOR_DEFAULT_NOW,
    account = SUPERVISOR_ACCOUNT,
    todayHero = SUPERVISOR_TODAY_HERO,
    fillIns = SUPERVISOR_FILL_INS,
    todoItems = DEFAULT_SUPERVISOR_TODO_ITEMS,
    keepingUp = SUPERVISOR_KEEPING_UP,
    status: statusProp,
    callOffsStatus: callOffsStatusProp,
    defaultCallOffsStatus = 'ready',
    onRetry,
    onOpenSchedule,
    onCoaching,
    onAction,
    callOffs,
    callOffDecisions,
    onDecide,
    onUndo,
    onMakeLead,
    onOpenTutor,
    missedDecisions,
    onDecideMissed,
    panelContainer,
    onKindChange,
    activeKind,
    defaultKind = 'all',
    isFilterOpen,
    defaultFilterOpen = false,
    onFilterOpenChange,
}) => {
    const isCallOffsControlled = callOffsStatusProp !== undefined;
    const [internalCallOffsStatus, setInternalCallOffsStatus] = useState(defaultCallOffsStatus);
    const callOffsStatus = isCallOffsControlled ? callOffsStatusProp : internalCallOffsStatus;

    const isLoading = statusProp === 'loading';
    const isNarrow = useWindowNarrow();

    const handleRetry = () => {
        if (!isCallOffsControlled) {
            setInternalCallOffsStatus('ready');
        }
        onRetry?.();
    };

    const greeting = deriveGreeting(now, account?.name);
    const dateLine = deriveSupervisorDateLine(now);

    const renderTimeline = () => {
        const hours = todayHero.timelineHours || [8, 10, 12, 14, 16];
        const hourLabels = todayHero.timelineHourLabels || hours.map(formatHour);
        const sessions = todayHero.timelineSessions || [];

        const startHour = hours[0]; // 8 AM
        const endHour = 17; // 5 PM
        const totalMinutes = (endHour - startHour) * 60; // 540 min

        // Dynamic greedy lane assignment
        const laneEnds = [];
        const assignedSessions = sessions.map((sess) => {
            const [h, m] = (sess.start || sess.time).split(':').map(Number);
            const startMin = h * 60 + m;
            const duration = sess.duration || 60;
            const endMin = startMin + duration;

            let lane = -1;
            for (let i = 0; i < laneEnds.length; i++) {
                if (laneEnds[i] <= startMin) {
                    laneEnds[i] = endMin;
                    lane = i;
                    break;
                }
            }
            if (lane === -1) {
                lane = laneEnds.length;
                laneEnds.push(endMin);
            }

            const leftPct = ((startMin - startHour * 60) / totalMinutes) * 100;
            const widthPct = (duration / totalMinutes) * 100;

            return {
                ...sess,
                lane,
                leftPct,
                widthPct,
            };
        });

        const totalLanes = Math.max(laneEnds.length, 3);

        // Compute Now position
        const nowDate = toDate(now);
        const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
        const nowPct = ((nowMinutes - startHour * 60) / totalMinutes) * 100;

        return (
            <div
                data-testid="day-timeline"
                aria-hidden="true"
                style={{
                    position: 'relative',
                    paddingBlockStart: 'var(--stack-xl)',
                    paddingBlockEnd: 'var(--stack-md)',
                }}
            >
                {/* Sunken track */}
                <div
                    style={{
                        position: 'relative',
                        inlineSize: '100%',
                        blockSize: `${totalLanes * 12 + 8}px`,
                        backgroundColor: 'var(--ds-surface-sunken)',
                        printColorAdjust: 'exact',
                        borderRadius: 'var(--radius-xl)',
                        boxSizing: 'border-box',
                        overflow: 'hidden',
                    }}
                >
                    {/* Session bars */}
                    {assignedSessions.map((sess, idx) => {
                        const topPx = sess.lane * 12 + 4;
                        const isFix = sess.needsFix;
                        const isLive = sess.status === 'live';
                        const isUpcoming = sess.status === 'upcoming';

                        let barStyle = {
                            position: 'absolute',
                            insetBlockStart: `${topPx}px`,
                            insetInlineStart: `${sess.leftPct}%`,
                            inlineSize: `${sess.widthPct}%`,
                            blockSize: 'var(--range-track-height-6)',
                            borderRadius: 'var(--radius-full)',
                            boxSizing: 'border-box',
                        };

                        if (isFix) {
                            barStyle = {
                                ...barStyle,
                                backgroundColor: 'transparent',
                                border: 'var(--border-width-default) solid var(--ds-border-warning)',
                            };
                        } else if (isLive) {
                            barStyle = {
                                ...barStyle,
                                backgroundColor: 'var(--ds-background-brand-bold)',
                            };
                        } else if (isUpcoming) {
                            barStyle = {
                                ...barStyle,
                                backgroundColor: 'transparent',
                                border: 'var(--border-width-default) solid var(--ds-border-brand)',
                            };
                        } else {
                            // Finished / completed: muted solid
                            barStyle = {
                                ...barStyle,
                                backgroundColor: 'var(--ds-background-accent-teal-subtler)',
                            };
                        }

                        return (
                            <div
                                key={idx}
                                style={barStyle}
                            />
                        );
                    })}

                    {/* Now marker line inside track */}
                    <div
                        style={{
                            position: 'absolute',
                            insetBlock: 0,
                            insetInlineStart: `${nowPct}%`,
                            inlineSize: 'var(--border-width-default)',
                            backgroundColor: 'var(--ds-text)',
                            printColorAdjust: 'exact',
                            transform: 'translateX(-50%)',
                        }}
                    />
                </div>

                {/* Now marker badge above track */}
                <div
                    data-testid="now-marker"
                    style={{
                        position: 'absolute',
                        insetInlineStart: `${nowPct}%`,
                        insetBlockStart: 0,
                        transform: 'translateX(-50%)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                    }}
                >
                    <span
                        style={{
                            font: 'var(--body-sm)',
                            fontWeight: 'var(--type-weight-medium)',
                            color: 'var(--ds-text-inverse)',
                            backgroundColor: 'var(--ds-text)',
                            printColorAdjust: 'exact',
                            paddingInline: 'var(--pad-x-sm)',
                            paddingBlock: 'var(--pad-y-sm)',
                            borderRadius: 'var(--radius-sm)',
                            lineHeight: 1,
                        }}
                    >
                        Now
                    </span>
                </div>

                {/* Hour ticks and labels */}
                <div
                    style={{
                        position: 'relative',
                        inlineSize: '100%',
                        blockSize: 'var(--control-sm)',
                        paddingBlockStart: 'var(--stack-sm)',
                    }}
                >
                    {hours.map((h, i) => {
                        const pct = ((h - startHour) / (endHour - startHour)) * 100;
                        const transform = h === startHour ? 'none' : 'translateX(-50%)';
                        return (
                            <span
                                key={h}
                                style={{
                                    position: 'absolute',
                                    insetInlineStart: `${pct}%`,
                                    transform,
                                    font: 'var(--body-sm)',
                                    color: 'var(--ds-text-subtle)',
                                }}
                            >
                                {hourLabels[i]}
                            </span>
                        );
                    })}
                </div>
            </div>
        );
    };

    return (
        <Page
            header={(
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                    <VisuallyHidden role="status" aria-live="polite">
                        {isLoading ? 'Loading Home…' : ''}
                    </VisuallyHidden>
                    <h1 className="plus-container-page-title" style={{ margin: 0 }}>{greeting}</h1>
                    <p style={{ margin: 0, font: 'var(--body-default)', color: 'var(--ds-text-subtle)' }}>
                        {dateLine}
                    </p>
                </div>
            )}
        >
            <div
                data-testid="home-columns"
                className="plus-home-columns"
            >
                {/* Main Column */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)' }}>
                    {/* Today Session Hero */}
                    <Card
                        data-testid="today-sessions-hero"
                        surface="raised"
                        gap="md"
                        title={isLoading ? (
                            <>
                                <VisuallyHidden>{todayHero.title}</VisuallyHidden>
                                <Skeleton shape="text" width="var(--width-2000)" height="var(--height-150)" />
                            </>
                        ) : (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                                <Icon name="calendar" />
                                {todayHero.title}
                            </span>
                        )}
                    >
                        {isLoading ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', ...(isNarrow && { flexWrap: 'wrap', gap: 'var(--inline-md)' }) }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', minInlineSize: isNarrow ? 0 : undefined }}>
                                        <Skeleton shape="text" width="var(--width-1400)" height="var(--control-lg)" />
                                        <Skeleton shape="text" width="var(--width-3000)" height="var(--control-sm)" />
                                    </div>
                                    <Skeleton shape="rect" width="var(--width-1000)" height="var(--control-md)" />
                                </div>
                                <Skeleton shape="rect" width="100%" height="var(--height-300)" />
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--inline-md)' }}>
                                    <Skeleton shape="rect" width="var(--width-1000)" height="var(--control-sm)" />
                                    <Skeleton shape="rect" width="var(--width-1000)" height="var(--control-sm)" />
                                </div>
                            </div>
                        ) : (
                            <>
                                <div
                                    style={{
                                        display: 'flex',
                                        alignItems: 'flex-start',
                                        justifyContent: 'space-between',
                                        gap: 'var(--inline-md)',
                                    }}
                                >
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                        <span
                                            style={{
                                                font: 'var(--heading-xl)',
                                                letterSpacing: 'var(--heading-xl-tracking)',
                                                color: 'var(--ds-text)',
                                            }}
                                        >
                                            <span style={{ color: 'var(--ds-text-brand)' }}>2</span> live now
                                        </span>
                                        <span style={{ font: 'var(--body-sm)' }}>
                                            {todayHero.liveLocations ? (
                                                <>
                                                    <span style={{ color: 'var(--ds-text)' }}>{todayHero.liveLocations}</span>
                                                    {todayHero.nextSession && (
                                                        <span style={{ color: 'var(--ds-text-subtle)' }}> · {todayHero.nextSession}</span>
                                                    )}
                                                </>
                                            ) : (
                                                (() => {
                                                    const parts = (todayHero.liveDetail || '').split(/\n?·\n?|\s·\s/);
                                                    if (parts.length > 1) {
                                                        return (
                                                            <>
                                                                <span style={{ color: 'var(--ds-text)' }}>{parts[0].trim()}</span>
                                                                <span style={{ color: 'var(--ds-text-subtle)' }}> · {parts.slice(1).join(' · ').trim()}</span>
                                                            </>
                                                        );
                                                    }
                                                    return (
                                                        <span style={{ color: 'var(--ds-text)' }}>
                                                            {todayHero.liveDetail}
                                                        </span>
                                                    );
                                                })()
                                            )}
                                        </span>
                                    </div>
                                    <Button
                                        appearance="default"
                                        onClick={onOpenSchedule}
                                    >
                                        {todayHero.scheduleActionLabel}
                                    </Button>
                                </div>

                                {/* Day timeline track */}
                                {renderTimeline()}

                                {/* Needs a fix section */}
                                {todayHero.needsFix.length > 0 && (
                                    <div
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 'var(--inline-lg)',
                                            paddingBlockStart: 'var(--pad-y-sm)',
                                            borderBlockStart: 'var(--border-width-default) solid var(--ds-border)',
                                            flexWrap: 'wrap',
                                        }}
                                    >
                                        <span
                                            style={{
                                                font: 'var(--body-sm)',
                                                fontWeight: 'var(--type-weight-medium)',
                                                color: 'var(--ds-text)',
                                            }}
                                        >
                                            Needs a fix
                                        </span>
                                        {todayHero.needsFix.map((fix) => (
                                            <div
                                                key={fix.id}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: 'var(--inline-sm)',
                                                }}
                                            >
                                                <StatusTag appearance={fix.appearance || 'warning'}>
                                                    {fix.tag}
                                                </StatusTag>
                                                <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text)' }}>
                                                    {fix.text}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </>
                        )}
                    </Card>

                    {/* To do Part */}
                    <ToDoSectionSupervisor
                        items={todoItems}
                        activeKind={activeKind}
                        defaultKind={defaultKind}
                        onKindChange={onKindChange}
                        onAction={onAction}
                        callOffs={callOffs}
                        callOffDecisions={callOffDecisions}
                        onDecide={onDecide}
                        onUndo={onUndo}
                        onMakeLead={onMakeLead}
                        onOpenTutor={onOpenTutor}
                        missedDecisions={missedDecisions}
                        onDecideMissed={onDecideMissed}
                        panelContainer={panelContainer}
                        callOffsStatus={callOffsStatus}
                        defaultCallOffsStatus={defaultCallOffsStatus}
                        onRetry={handleRetry}
                        isLoading={isLoading}
                        isFilterOpen={isFilterOpen}
                        defaultFilterOpen={defaultFilterOpen}
                        onFilterOpenChange={onFilterOpenChange}
                    />
                </div>

                {/* Side Column */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)' }}>
                    {/* Fill-ins needed today */}
                    <Card
                        data-testid="fill-ins-card"
                        surface="sunken"
                        gap="md"
                        header={<Heading as="h2" size="sm">{fillIns.title}</Heading>}
                    >
                        {isLoading ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                <Skeleton shape="text" width="var(--width-1400)" height="var(--control-lg)" />
                                <Skeleton shape="rect" width="100%" height="var(--height-200)" />
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--inline-sm)' }}>
                                    <span
                                        style={{
                                            font: 'var(--metric-lg)',
                                            color: 'var(--ds-text)',
                                            lineHeight: 1,
                                        }}
                                    >
                                        {fillIns.count}
                                    </span>
                                    <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                        {fillIns.countSubtitle}
                                    </span>
                                </div>

                                {fillIns.items.length > 0 && (
                                    <div
                                        style={{
                                            paddingBlockStart: 'var(--pad-y-sm)',
                                            borderBlockStart: 'var(--border-width-default) solid var(--ds-border)',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: 'var(--stack-sm)',
                                        }}
                                    >
                                        {fillIns.items.map((item) => (
                                            <div
                                                key={item.id}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'space-between',
                                                    gap: 'var(--inline-md)',
                                                }}
                                            >
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                                    <span
                                                        style={{
                                                            font: 'var(--body-default)',
                                                            fontWeight: 'var(--type-weight-medium)',
                                                            color: 'var(--ds-text)',
                                                        }}
                                                    >
                                                        {item.schoolTime}
                                                    </span>
                                                    <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                                        {item.detail}
                                                    </span>
                                                    {item.needsLead && (
                                                        <div style={{ paddingBlockStart: 'var(--stack-sm)' }}>
                                                            <StatusTag appearance="warning">Needs a lead</StatusTag>
                                                        </div>
                                                    )}
                                                    {item.filled < item.seats && (
                                                        <div
                                                            role="img"
                                                            style={{
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                gap: 'var(--inline-sm)',
                                                                paddingBlockStart: 'var(--stack-sm)',
                                                            }}
                                                            aria-label={`${item.filled} of ${item.seats} seats filled`}
                                                        >
                                                            {Array.from({ length: item.seats }, (_, i) => (
                                                                <Icon key={i} name="user" iconStyle={i < item.filled ? 'solid' : 'regular'} color={i < item.filled ? 'brand' : 'subtle'} />
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                                <Icon name="chevron-right" color="subtle" />
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </Card>

                    {/* Are tutors keeping up? */}
                    <Card
                        data-testid="keeping-up-card"
                        surface="sunken"
                        gap="md"
                        header={(
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    inlineSize: '100%',
                                }}
                            >
                                <Heading as="h2" size="sm">{keepingUp.title}</Heading>
                                {isLoading ? (
                                    <Skeleton shape="text" width="var(--width-500)" height="var(--control-sm)" />
                                ) : (
                                    <Button
                                        appearance="link"
                                        onClick={onCoaching}
                                    >
                                        {keepingUp.linkText}
                                    </Button>
                                )}
                            </div>
                        )}
                    >
                        {isLoading ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                <Skeleton shape="text" width="var(--width-1000)" height="var(--control-sm)" />
                                <Skeleton shape="rect" width="100%" height="var(--progress-bar-height)" />
                                <Skeleton shape="text" width="var(--width-1000)" height="var(--control-sm)" />
                                <Skeleton shape="rect" width="100%" height="var(--progress-bar-height)" />
                                <Skeleton shape="text" width="var(--width-1400)" height="var(--control-sm)" />
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                {keepingUp.metrics.map((metric) => (
                                    <div
                                        key={metric.id}
                                        style={{
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: 'var(--stack-sm)',
                                        }}
                                    >
                                        <div
                                            style={{
                                                display: 'flex',
                                                alignItems: 'baseline',
                                                justifyContent: 'space-between',
                                            }}
                                        >
                                            <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text)' }}>
                                                {metric.label}
                                            </span>
                                            <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                                {`${metric.value}% · goal ${metric.goal}%`}
                                            </span>
                                        </div>
                                        <div style={{ position: 'relative', inlineSize: '100%' }}>
                                            <ProgressBar
                                                value={metric.value}
                                                ariaLabel={`${metric.label}: ${metric.value}%, goal ${metric.goal}%`}
                                            />
                                            <div
                                                aria-hidden="true"
                                                style={{
                                                    position: 'absolute',
                                                    insetInlineStart: `${metric.goal}%`,
                                                    insetBlock: 0,
                                                    inlineSize: 'var(--page-border-width, 2px)',
                                                    backgroundColor: 'var(--ds-text)',
                                                    printColorAdjust: 'exact',
                                                }}
                                            />
                                        </div>
                                    </div>
                                ))}

                                <p style={{ margin: 0, font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                    {keepingUp.footerNote}
                                </p>
                            </div>
                        )}
                    </Card>
                </div>
            </div>
        </Page>
    );
};

SupervisorHomePageBody.propTypes = {
    now: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    account: PropTypes.object,
    todayHero: PropTypes.object,
    /** Sessions still looking: each item has `needsLead` when it has no lead, and `filled` of `seats` when it is short of tutors. */
    fillIns: PropTypes.object,
    todoItems: PropTypes.array,
    keepingUp: PropTypes.object,
    status: PropTypes.oneOf(['ready', 'loading']),
    callOffsStatus: PropTypes.oneOf(['ready', 'failed']),
    defaultCallOffsStatus: PropTypes.oneOf(['ready', 'failed']),
    onRetry: PropTypes.func,
    onOpenSchedule: PropTypes.func,
    onCoaching: PropTypes.func,
    onAction: PropTypes.func,
    callOffs: PropTypes.array,
    callOffDecisions: PropTypes.object,
    onDecide: PropTypes.func,
    onUndo: PropTypes.func,
    onMakeLead: PropTypes.func,
    onOpenTutor: PropTypes.func,
    missedDecisions: PropTypes.object,
    onDecideMissed: PropTypes.func,
    panelContainer: PropTypes.object,
    onKindChange: PropTypes.func,
    activeKind: PropTypes.string,
    defaultKind: PropTypes.string,
    isFilterOpen: PropTypes.bool,
    defaultFilterOpen: PropTypes.bool,
    onFilterOpenChange: PropTypes.func,
};

/**
 * Supervisor Home page inside the Frame with the supervisor Sidebar.
 */
const SupervisorHomePage = ({
    now = SUPERVISOR_DEFAULT_NOW,
    account = SUPERVISOR_ACCOUNT,
    todayHero = SUPERVISOR_TODAY_HERO,
    fillIns = SUPERVISOR_FILL_INS,
    todoItems = DEFAULT_SUPERVISOR_TODO_ITEMS,
    keepingUp = SUPERVISOR_KEEPING_UP,
    status,
    callOffsStatus,
    defaultCallOffsStatus = 'ready',
    onRetry,
    onOpenSchedule,
    onCoaching,
    onAction,
    callOffs,
    onDecide,
    onUndo,
    onMakeLead,
    onOpenTutor,
    missedDecisions,
    onDecideMissed,
    onKindChange,
    activeKind,
    defaultKind = 'all',
    isFilterOpen,
    defaultFilterOpen = false,
    onFilterOpenChange,
    onInbox,
    onSelectSidebar,
    inboxCount,
    inboxOpen: controlledInboxOpen,
    defaultInboxOpen = false,
    onInboxOpenChange,
    inboxItems: controlledInboxItems,
    onMarkAllRead,
}) => {
    const {
        open: isInboxOpen,
        items: currentInboxItems,
        inboxCount: effectiveInboxCount,
        host,
        setHost,
        bellRef,
        handleToggle: handleInboxToggle,
        handleClose: handleInboxClose,
        handleOpenChange: handleInboxOpenChange,
        handleMarkAllRead: handleMarkAllReadLocal,
        handleMarkRead,
    } = useInbox({
        open: controlledInboxOpen,
        defaultOpen: defaultInboxOpen,
        onOpenChange: onInboxOpenChange,
        onInbox,
        items: controlledInboxItems,
        defaultItems: INBOX_ITEMS_SUPERVISOR,
        onMarkAllRead,
        inboxCount,
    });

    return (
        <div ref={setHost} style={{ position: 'relative', blockSize: '100%' }}>
            <Frame
                sidebarDocked
                sidebar={(
                    <SupervisorHomeSidebar
                        account={account}
                        inboxCount={effectiveInboxCount}
                        inboxOpen={isInboxOpen}
                        onInbox={handleInboxToggle}
                        onSelect={onSelectSidebar}
                    />
                )}
            >
                <SupervisorHomePageBody
                    now={now}
                    account={account}
                    todayHero={todayHero}
                    fillIns={fillIns}
                    todoItems={todoItems}
                    keepingUp={keepingUp}
                    status={status}
                    callOffsStatus={callOffsStatus}
                    defaultCallOffsStatus={defaultCallOffsStatus}
                    onRetry={onRetry}
                    onOpenSchedule={onOpenSchedule}
                    onCoaching={onCoaching}
                    onAction={onAction}
                    callOffs={callOffs}
                    onDecide={onDecide}
                    onUndo={onUndo}
                    onMakeLead={onMakeLead}
                    onOpenTutor={onOpenTutor}
                    missedDecisions={missedDecisions}
                    onDecideMissed={onDecideMissed}
                    panelContainer={host}
                    onKindChange={onKindChange}
                    activeKind={activeKind}
                    defaultKind={defaultKind}
                    isFilterOpen={isFilterOpen}
                    defaultFilterOpen={defaultFilterOpen}
                    onFilterOpenChange={onFilterOpenChange}
                />
            </Frame>
            {host ? (
                <PanelOverlay
                    open={isInboxOpen}
                    onOpenChange={handleInboxOpenChange}
                    placement="start"
                    label="Inbox"
                    container={host}
                    triggerRef={bellRef}
                >
                    <InboxPanel
                        items={currentInboxItems}
                        onMarkAllRead={handleMarkAllReadLocal}
                        onMarkRead={handleMarkRead}
                        onClose={handleInboxClose}
                        onOpenItem={(item) => {
                            handleMarkRead(item.id);
                            handleInboxClose();
                            onSelectSidebar?.(item.area);
                        }}
                    />
                </PanelOverlay>
            ) : null}
        </div>
    );
};

SupervisorHomePage.propTypes = {
    now: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    account: PropTypes.object,
    todayHero: PropTypes.object,
    fillIns: PropTypes.object,
    todoItems: PropTypes.array,
    keepingUp: PropTypes.object,
    status: PropTypes.oneOf(['ready', 'loading']),
    callOffsStatus: PropTypes.oneOf(['ready', 'failed']),
    defaultCallOffsStatus: PropTypes.oneOf(['ready', 'failed']),
    onRetry: PropTypes.func,
    onOpenSchedule: PropTypes.func,
    onCoaching: PropTypes.func,
    callOffs: PropTypes.array,
    onDecide: PropTypes.func,
    onUndo: PropTypes.func,
    onMakeLead: PropTypes.func,
    onOpenTutor: PropTypes.func,
    missedDecisions: PropTypes.object,
    onDecideMissed: PropTypes.func,
    onAction: PropTypes.func,
    onKindChange: PropTypes.func,
    activeKind: PropTypes.string,
    defaultKind: PropTypes.string,
    isFilterOpen: PropTypes.bool,
    defaultFilterOpen: PropTypes.bool,
    onFilterOpenChange: PropTypes.func,
    onInbox: PropTypes.func,
    onSelectSidebar: PropTypes.func,
    inboxCount: PropTypes.number,
    inboxItems: PropTypes.array,
    inboxOpen: PropTypes.bool,
    defaultInboxOpen: PropTypes.bool,
    onInboxOpenChange: PropTypes.func,
    onMarkAllRead: PropTypes.func,
};

export default SupervisorHomePage;
