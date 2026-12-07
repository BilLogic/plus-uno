import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, Icon, ProgressRing, Sidebar, Tile, VisuallyHidden } from '@/components';
import { Card, Frame, Page, Section } from '@/templates';
import { REFLECTIONS_SIDEBAR_GROUPS } from '../toolkit/reflections/ReflectionsPage.jsx';

import {
    ANA_SOTO,
    DEFAULT_AS_OF,
    DEFAULT_CLIPS,
    DEFAULT_NOW,
    DEFAULT_STUDENTS,
    DEFAULT_STUDENTS_MORE_COUNT,
    DEFAULT_STUDENTS_TITLE,
    DEFAULT_TODO_ITEMS,
    deriveDateLine,
    deriveGreeting,
    HOME_SESSION_DEFAULT,
    NEW_TUTOR_OPTIONAL,
    NEW_TUTOR_TODO,
    NOW_NEW_TUTOR,
    NOW_ONBOARDED,
    NOW_WAITING,
    ONBOARDED_FILL_IN,
    ONBOARDED_TODO,
    SEMESTER_ACTIVITY,
    TUTOR,
    WAITING_FILL_IN,
    WAITING_FIRST_SESSION,
} from './fixtures.js';
import TodayCard, { Next5DaysCard } from './TodayCard.jsx';
import ToDo from './ToDo.jsx';
import StudentsCard from './StudentsCard.jsx';
import Notice from './Notice.jsx';
import SemesterMap from './SemesterMap.jsx';
import Clips from './Clips.jsx';

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Indicators', 'Navigation', 'Filtering', 'Common actions', 'Notifications', 'Loading', 'Errors'];

/** The groups the tutor Sidebar draws on Home: shared with Reflections. */
export const HOME_SIDEBAR_GROUPS = REFLECTIONS_SIDEBAR_GROUPS;

/** The groups the tutor Sidebar draws during onboarding / before establishment. */
export const STAGE_SIDEBAR_GROUPS = [
    {
        id: 'training',
        items: [
            { id: 'onboarding', training: null },
            { id: 'clips', text: 'Clips', icon: 'circle-play' },
        ],
    },
    {
        id: 'toolkit',
        items: [
            { id: 'toolkit-reflections', text: 'Reflections', icon: 'file-lines' },
            { id: 'feedback', text: 'Feedback', icon: 'message' },
        ],
    },
];

/**
 * A horizontal segmented progress bar for multi-step onboarding tracks.
 */
const SegmentedBar = ({ total, completed }) => (
    <div
        role="progressbar"
        aria-valuenow={completed}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-label={`${completed} of ${total} done`}
        style={{
            display: 'flex',
            gap: 'var(--inline-sm)',
            inlineSize: '100%',
        }}
    >
        {Array.from({ length: total }, (_, i) => {
            const isFilled = i < completed;
            return (
                <div
                    key={i}
                    style={{
                        flex: 1,
                        blockSize: 'var(--progress-bar-height)',
                        borderRadius: 'var(--radius-full)',
                        backgroundColor: isFilled ? 'var(--ds-background-brand-bold)' : 'var(--ds-background-neutral)',
                    }}
                />
            );
        })}
    </div>
);

SegmentedBar.propTypes = {
    completed: PropTypes.number.isRequired,
    total: PropTypes.number.isRequired,
};

/**
 * Sidebar as drawn for a tutor on Home: Home is active, Training and Toolkit
 * groups match Reflections, with account notification count.
 */
const HomeSidebar = ({
    onInbox,
    lessonsLeft = 3,
    modulesLeft,
    inboxCount = 3,
    account = TUTOR,
    onSelect,
    stage = 'established',
}) => {
    const isEstablished = stage === 'established';
    const groups = isEstablished ? HOME_SIDEBAR_GROUPS : STAGE_SIDEBAR_GROUPS;
    const tabs = isEstablished ? undefined : {};

    return (
        <Sidebar
            user="tutor"
            storageKey={null}
            activeId="home"
            lessonsLeft={lessonsLeft}
            modulesLeft={modulesLeft}
            account={account}
            inboxCount={inboxCount}
            onInbox={onInbox}
            onSelect={onSelect}
            groups={groups}
            tabs={tabs}
        />
    );
};

HomeSidebar.propTypes = {
    account: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        role: PropTypes.string,
    }),
    inboxCount: PropTypes.number,
    lessonsLeft: PropTypes.number,
    modulesLeft: PropTypes.number,
    onInbox: PropTypes.func,
    onSelect: PropTypes.func,
    stage: PropTypes.oneOf(['established', 'new', 'onboarded', 'waiting']),
};

/**
 * The inner body of the Home page (greeting, date line, notice, Today card,
 * To do, Semester map, Clips, Next 5 days, and Students card).
 */
export const HomePageBody = ({
    now = DEFAULT_NOW,
    session = HOME_SESSION_DEFAULT,
    account = TUTOR,
    selectedSessionId,
    selectedSession,
    onOpenSession,
    onJoinZoom,
    onBackToSession,
    onSelectSession,
    todoItems = DEFAULT_TODO_ITEMS,
    todoFilter,
    onTodoFilterChange,
    onWriteReflection,
    onStartLesson,
    onTodoAction,
    onSeeAllSessions,
    students = DEFAULT_STUDENTS,
    studentsTitle,
    studentsMoreCount,
    onAllStudents,
    onMoreGroup,
    onSelectStudent,
    notice = null,
    onDismissNotice,
    onNoticeAction,
    semester,
    onSemesterChange,
    clips = DEFAULT_CLIPS,
    onSeeAllClips,
    onSelectClip,
    status = 'ready',
    sessionsStatus,
    onRetry,
    isReflectionsOwed,
    asOf,
    stage = 'established',
    onContinueModule,
    onEditProfile,
    onOpenSlack,
    onSignUpSessions,
    onTakeFillIn,
    onSeeInSessions,
}) => {
    const isNew = stage === 'new';
    const isOnboarded = stage === 'onboarded';
    const isWaiting = stage === 'waiting';
    const isStage = isNew || isOnboarded || isWaiting;

    const resolvedNow = now !== DEFAULT_NOW ? now : (
        isNew ? NOW_NEW_TUTOR :
        isOnboarded ? NOW_ONBOARDED :
        isWaiting ? NOW_WAITING : DEFAULT_NOW
    );
    const resolvedAccount = account !== TUTOR ? account : (isStage ? ANA_SOTO : TUTOR);

    const greeting = deriveGreeting(resolvedNow, resolvedAccount?.name);
    const dateLine = deriveDateLine(resolvedNow);

    const [retried, setRetried] = useState(false);
    const prevSessionsStatusRef = useRef(sessionsStatus);

    useEffect(() => {
        if (prevSessionsStatusRef.current !== sessionsStatus) {
            setRetried(false);
            prevSessionsStatusRef.current = sessionsStatus;
        }
    }, [sessionsStatus]);

    const activeSessionsStatus = retried
        ? 'ready'
        : (sessionsStatus !== undefined ? sessionsStatus : status);

    const isPageLoading = status === 'loading' || activeSessionsStatus === 'loading';

    const handleRetry = () => {
        setRetried(true);
        onRetry?.('sessions');
    };

    const [dismissedNotices, setDismissedNotices] = useState(() => new Set());
    const noticeKey = notice ? (typeof notice === 'string' ? notice : notice.id) : null;
    const isDismissed = noticeKey ? dismissedNotices.has(noticeKey) : false;
    const activeNotice = notice && !isDismissed ? notice : null;

    const handleDismiss = (n) => {
        const key = typeof n === 'string' ? n : n.id;
        setDismissedNotices((prev) => new Set(prev).add(key));
        onDismissNotice?.(n);
    };

    const [internalSemester, setInternalSemester] = useState('2026-fall');
    const activeSemester = semester !== undefined ? semester : internalSemester;
    const semesterData = SEMESTER_ACTIVITY[activeSemester] || SEMESTER_ACTIVITY['2026-fall'];

    const handleSemesterChange = (newSemester) => {
        if (semester === undefined) {
            setInternalSemester(newSemester);
        }
        onSemesterChange?.(newSemester);
    };

    const renderStageContent = () => {
        if (isNew) {
            return (
                <div
                    data-testid="home-columns"
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'minmax(0, 2fr) minmax(var(--width-1400), 1fr)',
                        gap: 'var(--inline-lg)',
                        alignItems: 'start',
                    }}
                >
                    {/* Left column */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)', minInlineSize: 0 }}>
                        <Section title="To do">
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                <p style={{ margin: 0, font: 'var(--body-default)', color: 'var(--ds-text-subtle)' }}>
                                    {NEW_TUTOR_TODO.subtitle}
                                </p>

                                {/* Onboarding modules block */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-semibold)', color: 'var(--ds-text)' }}>
                                            {NEW_TUTOR_TODO.modules.title}
                                        </span>
                                        <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                            {NEW_TUTOR_TODO.modules.statusLabel}
                                        </span>
                                    </div>
                                    <SegmentedBar total={NEW_TUTOR_TODO.modules.total} completed={NEW_TUTOR_TODO.modules.completed} />
                                    <Card surface="sunken" gap="md">
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-md)' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', minInlineSize: 0 }}>
                                                <Tile content="icon" icon="book" hasBorder appearance="subtle" size={32} />
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', minInlineSize: 0 }}>
                                                    <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-semibold)', color: 'var(--ds-text)' }}>
                                                        {NEW_TUTOR_TODO.modules.currentTitle}
                                                    </span>
                                                    <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                                        {NEW_TUTOR_TODO.modules.currentSubtitle}
                                                    </span>
                                                </div>
                                            </div>
                                            <Button appearance="primary" onClick={onContinueModule}>
                                                {NEW_TUTOR_TODO.modules.actionLabel}
                                            </Button>
                                        </div>
                                    </Card>
                                </div>

                                {/* Assigned lessons block */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-semibold)', color: 'var(--ds-text)' }}>
                                            {NEW_TUTOR_TODO.lessons.title}
                                        </span>
                                        <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                            {NEW_TUTOR_TODO.lessons.statusLabel}
                                        </span>
                                    </div>
                                    <SegmentedBar total={NEW_TUTOR_TODO.lessons.total} completed={NEW_TUTOR_TODO.lessons.completed} />
                                    <Card surface="sunken" gap="md">
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-md)' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', minInlineSize: 0 }}>
                                                <Tile content="icon" icon="lightbulb" hasBorder appearance="subtle" size={32} />
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', minInlineSize: 0 }}>
                                                    <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-semibold)', color: 'var(--ds-text)' }}>
                                                        {NEW_TUTOR_TODO.lessons.currentTitle}
                                                    </span>
                                                    <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                                        {NEW_TUTOR_TODO.lessons.currentSubtitle}
                                                    </span>
                                                </div>
                                            </div>
                                            <Button
                                                appearance="default"
                                                onClick={() => onStartLesson?.('using-motivational-strategies', { id: 'using-motivational-strategies', title: NEW_TUTOR_TODO.lessons.currentTitle })}
                                            >
                                                {NEW_TUTOR_TODO.lessons.actionLabel}
                                            </Button>
                                        </div>
                                    </Card>
                                </div>

                                {/* Certified Tutor row */}
                                <Card surface="sunken" gap="md">
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                                        <Tile content="icon" icon="lock" hasBorder appearance="subtle" size={32} />
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                            <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-semibold)', color: 'var(--ds-text)' }}>
                                                {NEW_TUTOR_TODO.certified.title}
                                            </span>
                                            <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                                {NEW_TUTOR_TODO.certified.subtitle}
                                            </span>
                                        </div>
                                    </div>
                                </Card>
                            </div>
                        </Section>
                    </div>

                    {/* Right column */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)', minInlineSize: 0, alignSelf: 'start' }}>
                        <Card surface="sunken" title={NEW_TUTOR_OPTIONAL.title} gap="md">
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-md)', paddingBlockEnd: 'var(--stack-md)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', minInlineSize: 0 }}>
                                        <Tile content="icon" icon="user" hasBorder appearance="subtle" size={32} />
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', minInlineSize: 0 }}>
                                            <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-semibold)', color: 'var(--ds-text)' }}>
                                                {NEW_TUTOR_OPTIONAL.profile.title}
                                            </span>
                                            <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                                {NEW_TUTOR_OPTIONAL.profile.subtitle}
                                            </span>
                                        </div>
                                    </div>
                                    <Button appearance="default" onClick={onEditProfile}>
                                        {NEW_TUTOR_OPTIONAL.profile.actionLabel}
                                    </Button>
                                </div>
                                <div style={{ inlineSize: '100%', blockSize: 'var(--border-width-default)', backgroundColor: 'var(--ds-border)' }} />
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-md)', paddingBlockStart: 'var(--stack-md)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', minInlineSize: 0 }}>
                                        <Tile content="icon" icon="fa-brands fa-slack" hasBorder appearance="subtle" size={32} />
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', minInlineSize: 0 }}>
                                            <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-semibold)', color: 'var(--ds-text)' }}>
                                                {NEW_TUTOR_OPTIONAL.slack.title}
                                            </span>
                                            <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                                {NEW_TUTOR_OPTIONAL.slack.subtitle}
                                            </span>
                                        </div>
                                    </div>
                                    <Button appearance="default" onClick={onOpenSlack}>
                                        {NEW_TUTOR_OPTIONAL.slack.actionLabel}
                                    </Button>
                                </div>
                            </div>
                        </Card>
                    </div>
                </div>
            );
        }

        if (isOnboarded) {
            return (
                <div
                    data-testid="home-columns"
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'minmax(0, 2fr) minmax(var(--width-1400), 1fr)',
                        gap: 'var(--inline-lg)',
                        alignItems: 'start',
                    }}
                >
                    {/* Left column */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)', minInlineSize: 0 }}>
                        <Section title="To do">
                            <Card surface="sunken" gap="md">
                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-md)', paddingBlockEnd: 'var(--stack-md)' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', minInlineSize: 0 }}>
                                            <Tile content="icon" icon="calendar" hasBorder appearance="subtle" size={32} />
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', minInlineSize: 0 }}>
                                                <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-semibold)', color: 'var(--ds-text)' }}>
                                                    {ONBOARDED_TODO.weeklySessions.title}
                                                </span>
                                                <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                                    {ONBOARDED_TODO.weeklySessions.subtitle}
                                                </span>
                                            </div>
                                        </div>
                                        <Button appearance="primary" onClick={onSignUpSessions}>
                                            {ONBOARDED_TODO.weeklySessions.actionLabel}
                                        </Button>
                                    </div>
                                    <div style={{ inlineSize: '100%', blockSize: 'var(--border-width-default)', backgroundColor: 'var(--ds-border)' }} />
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-md)', paddingBlockStart: 'var(--stack-md)' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', minInlineSize: 0 }}>
                                            <div style={{ position: 'relative', inlineSize: 'var(--control-md)', blockSize: 'var(--control-md)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                <ProgressRing
                                                    value={Math.round((ONBOARDED_TODO.certified.completed / ONBOARDED_TODO.certified.total) * 100)}
                                                    size={24}
                                                    label={`Certified Tutor progress: ${ONBOARDED_TODO.certified.completed} of ${ONBOARDED_TODO.certified.total} lessons`}
                                                />
                                                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                    <Icon name="graduation-cap" size={16} color="subtle" />
                                                </div>
                                            </div>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', minInlineSize: 0 }}>
                                                <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-semibold)', color: 'var(--ds-text)' }}>
                                                    {ONBOARDED_TODO.certified.title}
                                                </span>
                                                <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                                    {ONBOARDED_TODO.certified.subtitle}
                                                </span>
                                            </div>
                                        </div>
                                        <Button
                                            appearance="default"
                                            onClick={() => onStartLesson?.('building-cultural-competence', { id: 'building-cultural-competence', title: 'Building Cultural Competence' })}
                                        >
                                            {ONBOARDED_TODO.certified.actionLabel}
                                        </Button>
                                    </div>
                                </div>
                            </Card>
                        </Section>
                    </div>

                    {/* Right column */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)', minInlineSize: 0, alignSelf: 'start' }}>
                        <Card surface="sunken" title={ONBOARDED_FILL_IN.title} gap="md">
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                    <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-semibold)', color: 'var(--ds-text)' }}>
                                        {ONBOARDED_FILL_IN.time}
                                    </span>
                                    <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                        {ONBOARDED_FILL_IN.school}
                                    </span>
                                </div>
                                <div>
                                    <Button appearance="default" onClick={onTakeFillIn}>
                                        {ONBOARDED_FILL_IN.actionLabel}
                                    </Button>
                                </div>
                            </div>
                        </Card>
                    </div>
                </div>
            );
        }

        if (isWaiting) {
            return (
                <div
                    data-testid="home-columns"
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'minmax(0, 2fr) minmax(var(--width-1400), 1fr)',
                        gap: 'var(--inline-lg)',
                        alignItems: 'start',
                    }}
                >
                    {/* Left column */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)', minInlineSize: 0 }}>
                        <Card
                            surface="raised"
                            title={WAITING_FIRST_SESSION.title}
                            description={WAITING_FIRST_SESSION.description}
                            gap="md"
                        >
                            <div>
                                <Button appearance="default" onClick={onSeeInSessions}>
                                    {WAITING_FIRST_SESSION.actionLabel}
                                </Button>
                            </div>
                        </Card>
                    </div>

                    {/* Right column */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)', minInlineSize: 0, alignSelf: 'start' }}>
                        <Card surface="sunken" title={WAITING_FILL_IN.title} gap="md">
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                    <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-semibold)', color: 'var(--ds-text)' }}>
                                        {WAITING_FILL_IN.time}
                                    </span>
                                    <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                        {WAITING_FILL_IN.school}
                                    </span>
                                </div>
                                <div>
                                    <Button appearance="default" onClick={onTakeFillIn}>
                                        {WAITING_FILL_IN.actionLabel}
                                    </Button>
                                </div>
                            </div>
                        </Card>
                    </div>
                </div>
            );
        }

        return (
            <div
                data-testid="home-columns"
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 2fr) minmax(var(--width-1400), 1fr)',
                    gap: 'var(--inline-lg)',
                    alignItems: 'start',
                }}
            >
                {/* Left column */}
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--stack-lg)',
                        minInlineSize: 0,
                    }}
                >
                    <TodayCard
                        showNextDays={false}
                        now={now}
                        session={session}
                        selectedSessionId={selectedSessionId}
                        selectedSession={selectedSession}
                        onOpenSession={onOpenSession}
                        onJoinZoom={onJoinZoom}
                        onBackToSession={onBackToSession}
                        onSelectSession={onSelectSession}
                        status={activeSessionsStatus}
                        onRetry={handleRetry}
                        asOf={asOf ?? (activeSessionsStatus === 'error' ? DEFAULT_AS_OF : undefined)}
                    />
                    <ToDo
                        items={todoItems}
                        activeFilter={todoFilter}
                        onFilterChange={onTodoFilterChange}
                        onWriteReflection={onWriteReflection}
                        onStartLesson={onStartLesson}
                        onAction={onTodoAction}
                        onSeeAllSessions={onSeeAllSessions}
                        isReflectionsOwed={isReflectionsOwed ?? (activeSessionsStatus === 'error')}
                        status={status}
                    />
                    <SemesterMap
                        data={semesterData}
                        semester={activeSemester}
                        onSemesterChange={handleSemesterChange}
                        status={status}
                    />
                    <Clips
                        clips={clips}
                        onSeeAll={onSeeAllClips}
                        onSelectClip={onSelectClip}
                        status={status}
                    />
                </div>

                {/* Right column */}
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--stack-lg)',
                        minInlineSize: 0,
                        alignSelf: 'start',
                    }}
                >
                    <Next5DaysCard
                        session={session}
                        status={status}
                        asOf={asOf ?? (activeSessionsStatus === 'error' ? DEFAULT_AS_OF : undefined)}
                    />
                    <StudentsCard
                        title={studentsTitle || (students.length === 0 ? 'Student progress' : DEFAULT_STUDENTS_TITLE)}
                        moreCount={studentsMoreCount ?? (students.length > 0 ? DEFAULT_STUDENTS_MORE_COUNT : 0)}
                        students={students}
                        onAllStudents={onAllStudents}
                        onMoreGroup={onMoreGroup}
                        onSelectStudent={onSelectStudent}
                        status={status}
                    />
                </div>
            </div>
        );
    };

    return (
        <Page
            header={(
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                    <VisuallyHidden role="status" aria-live="polite">
                        {isPageLoading ? 'Loading Home…' : ''}
                    </VisuallyHidden>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                        <h1 className="plus-template-page-title">{greeting}</h1>
                        <p style={{ margin: 0, font: 'var(--body-default)', color: 'var(--ds-text-subtle)' }}>
                            {dateLine}
                        </p>
                    </div>
                    {activeNotice && (
                        <Notice
                            notice={activeNotice}
                            onDismiss={handleDismiss}
                            onAction={onNoticeAction}
                        />
                    )}
                </div>
            )}
        >
            {renderStageContent()}
        </Page>
    );
};

HomePageBody.propTypes = {
    /** Page status: 'ready' or 'loading'. */
    status: PropTypes.oneOf(['ready', 'loading']),
    /** Status of the sessions card: 'ready', 'loading', or 'error'. */
    sessionsStatus: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Handler called when a card retries. */
    onRetry: PropTypes.func,
    /** Whether reflection items in To do are owed (promotes first action to primary). */
    isReflectionsOwed: PropTypes.bool,
    /** As of note displayed at the right of Next 5 days heading in error state. */
    asOf: PropTypes.string,
    /** Fixed reference now (Date object or ISO string). */
    now: PropTypes.oneOfType([PropTypes.instanceOf(Date), PropTypes.string]),
    /** Session fixture object. */
    session: PropTypes.object,
    /** Tutor account details. */
    account: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        role: PropTypes.string,
    }),
    /** Controlled selected session object. */
    selectedSession: PropTypes.object,
    /** Controlled selected session ID on multi-session days. */
    selectedSessionId: PropTypes.string,
    /** Handlers for Today card actions. */
    onOpenSession: PropTypes.func,
    onJoinZoom: PropTypes.func,
    onBackToSession: PropTypes.func,
    onSelectSession: PropTypes.func,
    /** To do items array. */
    todoItems: PropTypes.array,
    /** Controlled To do filter tab. */
    todoFilter: PropTypes.string,
    /** Called when To do filter changes. */
    onTodoFilterChange: PropTypes.func,
    /** Called when Write reflection is chosen. */
    onWriteReflection: PropTypes.func,
    /** Called when Start lesson is chosen. */
    onStartLesson: PropTypes.func,
    /** Generic handler for To do actions. */
    onTodoAction: PropTypes.func,
    /** Called when See all in Sessions link in To do is clicked. */
    onSeeAllSessions: PropTypes.func,
    /** Group students array for Students card. */
    students: PropTypes.array,
    /** Called when All students link is clicked. */
    onAllStudents: PropTypes.func,
    /** Called when +N more in this group is clicked. */
    onMoreGroup: PropTypes.func,
    /** Called when a student row is clicked. */
    onSelectStudent: PropTypes.func,
    /** Notice data or key to show under greeting (null for none). */
    notice: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
    /** Called when the notice is dismissed. */
    onDismissNotice: PropTypes.func,
    /** Called when the notice action is clicked. */
    onNoticeAction: PropTypes.func,
    /** Controlled semester value. */
    semester: PropTypes.string,
    /** Called when the semester select changes. */
    onSemesterChange: PropTypes.func,
    /** Clips array. */
    clips: PropTypes.array,
    /** Called when See all clips is clicked. */
    onSeeAllClips: PropTypes.func,
    /** Called when a clip card is clicked. */
    onSelectClip: PropTypes.func,
    /** Tutor stage: 'established', 'new', 'onboarded', or 'waiting'. */
    stage: PropTypes.oneOf(['established', 'new', 'onboarded', 'waiting']),
    /** Called when Continue is clicked on New tutor onboarding module. */
    onContinueModule: PropTypes.func,
    /** Called when Edit is clicked on New tutor profile. */
    onEditProfile: PropTypes.func,
    /** Called when Open is clicked on New tutor Slack. */
    onOpenSlack: PropTypes.func,
    /** Called when Sign up for sessions is clicked. */
    onSignUpSessions: PropTypes.func,
    /** Called when Take fill-in is clicked. */
    onTakeFillIn: PropTypes.func,
    /** Called when See it in Sessions is clicked. */
    onSeeInSessions: PropTypes.func,
};

/**
 * Home › Tutor: the tutor's home page inside the Frame with the PLUS Sidebar.
 * The greeting, date line, and the full Home layout.
 */
const HomePage = ({
    now = DEFAULT_NOW,
    session = HOME_SESSION_DEFAULT,
    account = TUTOR,
    selectedSessionId,
    selectedSession,
    lessonsLeft = 3,
    modulesLeft,
    inboxCount = 3,
    onInbox = () => {},
    onOpenSession,
    onJoinZoom,
    onBackToSession,
    onSelectSession,
    onSelectSidebarItem,
    todoItems,
    todoFilter,
    onTodoFilterChange,
    onWriteReflection,
    onStartLesson,
    onTodoAction,
    onSeeAllSessions,
    students,
    studentsTitle,
    studentsMoreCount,
    onAllStudents,
    onMoreGroup,
    onSelectStudent,
    notice,
    onDismissNotice,
    onNoticeAction,
    semester,
    onSemesterChange,
    clips,
    onSeeAllClips,
    onSelectClip,
    status,
    sessionsStatus,
    onRetry,
    isReflectionsOwed,
    asOf,
    stage = 'established',
    onContinueModule,
    onEditProfile,
    onOpenSlack,
    onSignUpSessions,
    onTakeFillIn,
    onSeeInSessions,
}) => {
    const isNew = stage === 'new';
    const isOnboarded = stage === 'onboarded';
    const isWaiting = stage === 'waiting';
    const isStage = isNew || isOnboarded || isWaiting;

    const resolvedAccount = account !== TUTOR ? account : (isStage ? ANA_SOTO : TUTOR);
    const resolvedNow = now !== DEFAULT_NOW ? now : (
        isNew ? NOW_NEW_TUTOR :
        isOnboarded ? NOW_ONBOARDED :
        isWaiting ? NOW_WAITING : DEFAULT_NOW
    );
    const resolvedLessonsLeft = lessonsLeft !== 3 ? lessonsLeft : (
        (isOnboarded || isWaiting) ? 0 : 3
    );
    const resolvedModulesLeft = modulesLeft !== undefined ? modulesLeft : (
        isNew ? 6 : 0
    );
    const resolvedInboxCount = inboxCount !== 3 ? inboxCount : (
        isStage ? 1 : 3
    );

    return (
        <Frame
            sidebarDocked
            sidebar={(
                <HomeSidebar
                    onInbox={onInbox}
                    account={resolvedAccount}
                    lessonsLeft={resolvedLessonsLeft}
                    modulesLeft={resolvedModulesLeft}
                    inboxCount={resolvedInboxCount}
                    onSelect={onSelectSidebarItem}
                    stage={stage}
                />
            )}
        >
            <HomePageBody
                now={resolvedNow}
                session={session}
                account={resolvedAccount}
                selectedSessionId={selectedSessionId}
                selectedSession={selectedSession}
                onOpenSession={onOpenSession}
                onJoinZoom={onJoinZoom}
                onBackToSession={onBackToSession}
                onSelectSession={onSelectSession}
                todoItems={todoItems}
                todoFilter={todoFilter}
                onTodoFilterChange={onTodoFilterChange}
                onWriteReflection={onWriteReflection}
                onStartLesson={onStartLesson}
                onTodoAction={onTodoAction}
                onSeeAllSessions={onSeeAllSessions}
                students={students}
                studentsTitle={studentsTitle}
                studentsMoreCount={studentsMoreCount}
                onAllStudents={onAllStudents}
                onMoreGroup={onMoreGroup}
                onSelectStudent={onSelectStudent}
                notice={notice}
                onDismissNotice={onDismissNotice}
                onNoticeAction={onNoticeAction}
                semester={semester}
                onSemesterChange={onSemesterChange}
                clips={clips}
                onSeeAllClips={onSeeAllClips}
                onSelectClip={onSelectClip}
                status={status}
                sessionsStatus={sessionsStatus}
                onRetry={onRetry}
                isReflectionsOwed={isReflectionsOwed}
                asOf={asOf}
                stage={stage}
                onContinueModule={onContinueModule}
                onEditProfile={onEditProfile}
                onOpenSlack={onOpenSlack}
                onSignUpSessions={onSignUpSessions}
                onTakeFillIn={onTakeFillIn}
                onSeeInSessions={onSeeInSessions}
            />
        </Frame>
    );
};

HomePage.propTypes = {
    ...HomePageBody.propTypes,
    inboxCount: PropTypes.number,
    lessonsLeft: PropTypes.number,
    modulesLeft: PropTypes.number,
    onInbox: PropTypes.func,
    onSelectSidebarItem: PropTypes.func,
};

export default HomePage;
