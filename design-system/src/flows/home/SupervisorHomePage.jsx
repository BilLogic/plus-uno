import React, { useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    Heading,
    LinkButton,
    ProgressBar,
    Sidebar,
    Skeleton,
    StatusTag,
} from '@/components';
import { Card, Frame, Page } from '@/templates';
import { SUPERVISOR_SIDEBAR_GROUPS } from '../admin/tutors/fixtures.js';

import {
    DEFAULT_SUPERVISOR_TODO_ITEMS,
    deriveGreeting,
    deriveSupervisorDateLine,
    SUPERVISOR_ACCOUNT,
    SUPERVISOR_DEFAULT_NOW,
    SUPERVISOR_FILL_INS,
    SUPERVISOR_KEEPING_UP,
    SUPERVISOR_TODAY_HERO,
} from './fixtures.js';
import SupervisorToDo from './SupervisorToDo.jsx';

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Indicators', 'Navigation', 'Filtering', 'Common actions', 'Notifications'];

/**
 * Sidebar as drawn for a supervisor on Home: Home is active, Admin and Toolkit groups match the supervisor config.
 */
const SupervisorHomeSidebar = ({
    onInbox,
    inboxCount = 4,
    account = SUPERVISOR_ACCOUNT,
    onSelect,
}) => (
    <Sidebar
        user="supervisor"
        storageKey={null}
        activeId="home"
        account={account}
        inboxCount={inboxCount}
        onInbox={onInbox}
        onSelect={onSelect}
        groups={SUPERVISOR_SIDEBAR_GROUPS}
    />
);

SupervisorHomeSidebar.propTypes = {
    account: PropTypes.object,
    inboxCount: PropTypes.number,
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
    onKindChange,
    activeKind,
    defaultKind = 'all',
    isFilterOpen,
    defaultFilterOpen = false,
    onFilterOpenChange,
}) => {
    const isStatusControlled = statusProp !== undefined;
    const [internalStatus, setInternalStatus] = useState('ready');
    const status = isStatusControlled ? statusProp : internalStatus;

    const isCallOffsControlled = callOffsStatusProp !== undefined;
    const [internalCallOffsStatus, setInternalCallOffsStatus] = useState(defaultCallOffsStatus);
    const callOffsStatus = isCallOffsControlled ? callOffsStatusProp : internalCallOffsStatus;

    const isLoading = status === 'loading';

    const handleRetry = () => {
        if (!isCallOffsControlled) {
            setInternalCallOffsStatus('ready');
        }
        onRetry?.();
    };

    const greeting = deriveGreeting(now, account?.name);
    const dateLine = deriveSupervisorDateLine(now);

    return (
        <Page
            header={(
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                    <h1 className="plus-template-page-title">{greeting}</h1>
                    <p style={{ margin: 0, font: 'var(--body-default)', color: 'var(--ds-text-subtle)' }}>
                        {dateLine}
                    </p>
                </div>
            )}
        >
            <div
                data-testid="home-columns"
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 2fr) minmax(var(--width-1400), 1fr)',
                    gap: 'var(--inline-lg)',
                    alignItems: 'start',
                }}
            >
                {/* Main Column */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
                    {/* Today Session Hero */}
                    <Card
                        data-testid="today-sessions-hero"
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 'var(--stack-md)',
                        }}
                    >
                        {isLoading ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                <Skeleton shape="text" width="var(--width-2000)" height="var(--control-sm)" />
                                <Skeleton shape="text" width="var(--width-1400)" height="var(--control-lg)" />
                                <Skeleton shape="text" width="var(--width-3000)" height="var(--control-sm)" />
                                <Skeleton shape="rect" width="100%" height="var(--height-300)" />
                                <div style={{ display: 'flex', gap: 'var(--inline-md)' }}>
                                    <Skeleton shape="rect" width="var(--width-1000)" height="var(--control-sm)" />
                                    <Skeleton shape="rect" width="var(--width-1000)" height="var(--control-sm)" />
                                </div>
                            </div>
                        ) : (
                            <>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                    <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                        {todayHero.title}
                                    </span>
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
                                                    font: 'var(--heading-lg)',
                                                    color: 'var(--ds-text)',
                                                }}
                                            >
                                                {todayHero.liveCount}
                                            </span>
                                            <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                                {todayHero.liveDetail}
                                            </span>
                                        </div>
                                        <Button
                                            appearance="default"
                                            onClick={onOpenSchedule}
                                        >
                                            {todayHero.scheduleActionLabel}
                                        </Button>
                                    </div>
                                </div>

                                {/* Day timeline track */}
                                <div
                                    data-testid="day-timeline"
                                    style={{
                                        position: 'relative',
                                        paddingBlockStart: 'var(--stack-lg)',
                                        paddingBlockEnd: 'var(--stack-md)',
                                    }}
                                >
                                    {/* Timeline bar */}
                                    <div
                                        style={{
                                            position: 'relative',
                                            inlineSize: '100%',
                                            blockSize: 'var(--progress-bar-height)',
                                            backgroundColor: 'var(--ds-surface-sunken)',
                                            borderRadius: 'var(--radius-sm)',
                                            overflow: 'hidden',
                                        }}
                                    >
                                        {/* Completed and live bars */}
                                        <div
                                            style={{
                                                position: 'absolute',
                                                insetBlock: 0,
                                                insetInlineStart: '0%',
                                                inlineSize: '73%',
                                                backgroundColor: 'var(--ds-background-accent-gray-subtle)',
                                            }}
                                        />
                                        <div
                                            style={{
                                                position: 'absolute',
                                                insetBlock: 0,
                                                insetInlineStart: '70%',
                                                inlineSize: '10%',
                                                backgroundColor: 'var(--ds-background-accent-blue-subtle)',
                                            }}
                                        />
                                    </div>

                                    {/* Now marker */}
                                    <div
                                        data-testid="now-marker"
                                        style={{
                                            position: 'absolute',
                                            insetInlineStart: '73%',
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
                                                fontWeight: 'var(--type-weight-semibold)',
                                                color: 'var(--ds-text-inverse)',
                                                backgroundColor: 'var(--ds-text)',
                                                paddingInline: 'var(--pad-x-sm)',
                                                borderRadius: 'var(--radius-sm)',
                                                lineHeight: 1,
                                            }}
                                        >
                                            Now
                                        </span>
                                        <div
                                            style={{
                                                inlineSize: 'var(--border-width-default)',
                                                blockSize: 'var(--pad-y-md)',
                                                backgroundColor: 'var(--ds-text)',
                                            }}
                                        />
                                    </div>

                                    {/* Hour ticks and labels */}
                                    <div
                                        style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            paddingBlockStart: 'var(--stack-sm)',
                                        }}
                                    >
                                        {todayHero.timelineHourLabels.map((lbl) => (
                                            <span
                                                key={lbl}
                                                style={{
                                                    font: 'var(--body-sm)',
                                                    color: 'var(--ds-text-subtle)',
                                                }}
                                            >
                                                {lbl}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                {/* Needs a fix section */}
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
                                            fontWeight: 'var(--type-weight-semibold)',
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
                                            <StatusTag appearance={fix.appearance}>
                                                {fix.tag}
                                            </StatusTag>
                                            <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text)' }}>
                                                {fix.text}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </Card>

                    {/* To do Part */}
                    <SupervisorToDo
                        items={todoItems}
                        activeKind={activeKind}
                        defaultKind={defaultKind}
                        onKindChange={onKindChange}
                        onAction={onAction}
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
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
                    {/* Fill-ins needed today */}
                    <Card
                        data-testid="fill-ins-card"
                        header={<Heading as="h2" size="sm">{fillIns.title}</Heading>}
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 'var(--stack-md)',
                        }}
                    >
                        {isLoading ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                <Skeleton shape="text" width="var(--width-500)" height="var(--height-500)" />
                                <Skeleton shape="text" width="var(--width-1400)" height="var(--control-sm)" />
                                <Skeleton shape="rect" width="100%" height="var(--height-150)" />
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                <div>
                                    <span
                                        style={{
                                            font: 'var(--heading-xl)',
                                            color: 'var(--ds-text)',
                                            lineHeight: 1,
                                            display: 'block',
                                        }}
                                    >
                                        {fillIns.count}
                                    </span>
                                    <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                        {fillIns.countSubtitle}
                                    </span>
                                </div>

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
                                        <div key={item.id} style={{ display: 'flex', flexDirection: 'column' }}>
                                            <span
                                                style={{
                                                    font: 'var(--body-default)',
                                                    fontWeight: 'var(--type-weight-semibold)',
                                                    color: 'var(--ds-text)',
                                                }}
                                            >
                                                {item.schoolTime}
                                            </span>
                                            <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                                {item.detail}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </Card>

                    {/* Are tutors keeping up? */}
                    <Card
                        data-testid="keeping-up-card"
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
                                {!isLoading && (
                                    <LinkButton
                                        appearance="subtle"
                                        onClick={onCoaching}
                                    >
                                        {keepingUp.linkText}
                                    </LinkButton>
                                )}
                            </div>
                        )}
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 'var(--stack-md)',
                        }}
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
                                        <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text)' }}>
                                            {metric.label}
                                        </span>
                                        <div style={{ position: 'relative', inlineSize: '100%' }}>
                                            <ProgressBar
                                                value={metric.value}
                                                ariaLabel={`${metric.label}: ${metric.labelValue}`}
                                            />
                                            <div
                                                aria-hidden="true"
                                                style={{
                                                    position: 'absolute',
                                                    insetInlineStart: `${metric.goal}%`,
                                                    insetBlock: 0,
                                                    inlineSize: 'var(--page-border-width)',
                                                    backgroundColor: 'var(--ds-text)',
                                                }}
                                            />
                                        </div>
                                        <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                            {metric.labelValue}
                                        </span>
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
    onKindChange,
    activeKind,
    defaultKind = 'all',
    isFilterOpen,
    defaultFilterOpen = false,
    onFilterOpenChange,
    onInbox,
    onSelectSidebar,
    inboxCount = 4,
}) => (
    <Frame
        sidebarDocked
        sidebar={(
            <SupervisorHomeSidebar
                account={account}
                inboxCount={inboxCount}
                onInbox={onInbox}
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
            onKindChange={onKindChange}
            activeKind={activeKind}
            defaultKind={defaultKind}
            isFilterOpen={isFilterOpen}
            defaultFilterOpen={defaultFilterOpen}
            onFilterOpenChange={onFilterOpenChange}
        />
    </Frame>
);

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
};

export default SupervisorHomePage;
