import React, { useRef, useState } from 'react';
import ArrangedCards from './ArrangedCards.jsx';
import PropTypes from 'prop-types';

import {
    Button,
    RowAction,
    Heading,
    Icon,
    FlagGroup,
    Illustration,
    ProgressBar,
    ProgressRing,
    Sidebar,
    Tile,
    VisuallyHidden,
    Card,
    Frame,
    Page,
    PanelOverlay,
    Section,
} from '@/components';

import {
    ANA_SOTO,
    CERTIFIED_TUTOR_CERTIFICATE,
    DEFAULT_CLIPS,
    DEFAULT_NOW,
    DEFAULT_STUDENTS,
    DEFAULT_STUDENTS_MORE_COUNT,
    DEFAULT_STUDENTS_TITLE,
    DEFAULT_TODO_ITEMS,
    deriveDateLine,
    deriveGreeting,
    HOME_SESSION_DEFAULT,
    HOME_SIDEBAR_GROUPS,
    INBOX_ITEMS_LEAD,
    INBOX_ITEMS_TUTOR,
    LEAD_SEMESTER_ACTIVITY,
    LEAD_TUTOR_ROSTER,
    NEW_TUTOR_OPTIONAL,
    NEW_TUTOR_TODO,
    NOW_NEW_TUTOR,
    NOW_ONBOARDED,
    NOW_WAITING,
    ONBOARDED_FILL_IN,
    ONBOARDED_TODO,
    resolveStageDefaults,
    SEMESTER_ACTIVITY,
    STAGE_SIDEBAR_GROUPS,
    TUTOR,
    WAITING_FILL_IN,
    WAITING_FIRST_SESSION,
} from './fixtures.js';
import TodayCard, { Next5DaysCard } from './TodayCard.jsx';
import ToDoSection from './ToDoSection.jsx';
import StudentsCard from './StudentsCard.jsx';
import TutorRoster from './TutorRoster.jsx';
import NoticeMessage from './NoticeMessage.jsx';
import useSaves from '../shared/useSaves.js';
import SemesterMap from './SemesterMap.jsx';
import Clips from './Clips.jsx';
import InboxPanel from './InboxPanel.jsx';
import useInbox from './useInbox.js';
import useHomeStacked, { HOME_SPLIT_WIDTH } from './useHomeStacked.js';
import CertificateModal from './CertificateModal.jsx';
import useCertificateModal from './useCertificateModal.js';
import './HomeColumns.scss';

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Indicators', 'Navigation', 'Filtering', 'Common actions', 'Notifications', 'Loading', 'Errors'];

export { HOME_SIDEBAR_GROUPS, STAGE_SIDEBAR_GROUPS };

/**
 * A repeated row in new-tutor stages: a leading Tile (or custom element),
 * medium title and subtle subtitle, and an optional trailing Button.
 */
const HomeStageRow = ({
    icon,
    elemBefore,
    title,
    subtitle,
    actionLabel,
    actionName = actionLabel,
    actionAppearance = 'default',
    onAction,
    elemAfter,
    style,
}) => {
    const beforeNode = elemBefore || (icon ? (
        <Tile content="icon" icon={icon} hasBorder appearance="subtle" size={32} />
    ) : null);

    // The page's one main button stays filled; every other row asks one word.
    let asks = null;
    if (actionLabel) {
        asks = actionAppearance === 'primary'
            ? <Button appearance="primary" onClick={onAction}>{actionLabel}</Button>
            : <RowAction word={actionLabel} label={actionName} onClick={onAction} width="narrow" />;
    }
    const trailingNode = elemAfter || asks;

    return (
        <div
            style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: 'var(--inline-md)',
                ...style,
            }}
        >
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', flex: '1 1 0', minInlineSize: 'min(100%, var(--width-1000))' }}>
                {beforeNode}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', minInlineSize: 0 }}>
                    <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text)' }}>
                        {title}
                    </span>
                    {subtitle ? (
                        <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                            {subtitle}
                        </span>
                    ) : null}
                </div>
            </div>
            {trailingNode ? <span style={{ marginInlineStart: 'auto' }}>{trailingNode}</span> : null}
        </div>
    );
};

HomeStageRow.propTypes = {
    actionAppearance: PropTypes.oneOf(['default', 'primary']),
    actionLabel: PropTypes.string,
    /** The full sentence the word is named by, with the word in it. */
    actionName: PropTypes.string,
    elemAfter: PropTypes.node,
    elemBefore: PropTypes.node,
    icon: PropTypes.string,
    onAction: PropTypes.func,
    style: PropTypes.object,
    subtitle: PropTypes.node,
    title: PropTypes.node,
};

/**
 * Sidebar as drawn for a tutor on Home: Home is active, Training and Toolkit
 * groups match Reflections, with account notification count.
 */
const HomeSidebar = ({
    onInbox,
    inboxOpen = false,
    lessonsLeft,
    modulesLeft,
    inboxCount,
    account,
    onSelect,
    stage = 'established',
    groups,
}) => {
    const isEstablished = stage === 'established';
    const resolvedGroups = groups !== undefined ? groups : (isEstablished ? HOME_SIDEBAR_GROUPS : STAGE_SIDEBAR_GROUPS);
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
            inboxOpen={inboxOpen}
            onInbox={onInbox}
            onSelect={onSelect}
            groups={resolvedGroups}
            tabs={tabs}
        />
    );
};

HomeSidebar.propTypes = {
    account: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        preferredName: PropTypes.string,
        role: PropTypes.string,
    }),
    groups: PropTypes.array,
    inboxCount: PropTypes.number,
    inboxOpen: PropTypes.bool,
    lessonsLeft: PropTypes.number,
    modulesLeft: PropTypes.number,
    onInbox: PropTypes.func,
    onSelect: PropTypes.func,
    stage: PropTypes.oneOf(['established', 'new', 'onboarded', 'waiting']),
};

/**
 * The inner body of the Home page (greeting, date line, notice, Today card,
 * To do, Semester map, Clips, Next 5 days, and Students card).
 *
 * Take session and a notice's action may answer with a promise: the button
 * waits and takes no second press, and one that rejects is said by a danger
 * Flag with Try again that stays.
 */
export const HomePageBody = ({
    now,
    session,
    account,
    selectedSessionId,
    selectedSession,
    onOpenSession,
    onJoinZoom,
    onBackToSession,
    onSelectSession,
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
    asOf,
    failureAsOf,
    stage = 'established',
    isLead,
    tutorRoster,
    semesterData: customSemesterData,
    onContinueModule,
    onEditProfile,
    onOpenSlack,
    onSignUpSessions,
    onTakeFillIn,
    onSeeInSessions,
    newTodo = NEW_TUTOR_TODO,
    newOptional = NEW_TUTOR_OPTIONAL,
    onboardedTodo = ONBOARDED_TODO,
    onboardedFillIn = ONBOARDED_FILL_IN,
    waitingFirstSession = WAITING_FIRST_SESSION,
    waitingFillIn = WAITING_FILL_IN,
    onClaimCertificate,
}) => {
    const isNew = stage === 'new';
    const isOnboarded = stage === 'onboarded';
    const isWaiting = stage === 'waiting';

    const resolved = resolveStageDefaults(stage, {
        now,
        account,
        isLead,
        session,
        todoItems,
        students,
        studentsTitle,
        studentsMoreCount,
        semesterData: customSemesterData,
        tutorRoster,
        asOf,
        failureAsOf,
    });

    const greeting = deriveGreeting(resolved.now, resolved.account?.name);
    const dateLine = deriveDateLine(resolved.now);

    // Only the host knows when the sessions have loaded, so Try again asks and the card keeps its message until then.
    const activeSessionsStatus = sessionsStatus !== undefined ? sessionsStatus : status;

    const isPageLoading = status === 'loading' || activeSessionsStatus === 'loading';

    const handleRetry = () => onRetry?.('sessions');

    const [dismissedNotices, setDismissedNotices] = useState(() => new Set());
    // A take or a notice's action whose promise rejects is said by a Flag with Try again; one already on its way is not sent twice.
    const saves = useSaves();
    const inFlight = useRef(new Map());
    const tell = (key, title, send) => {
        if (inFlight.current.has(key)) return inFlight.current.get(key);
        const answer = send();
        if (typeof answer?.then !== 'function') {
            saves.forget(key);
            return undefined;
        }
        let first = answer;
        const run = () => {
            const sent = first ?? send();
            first = null;
            return Promise.resolve(sent);
        };
        const pending = saves.save(key, run, { title }).then(() => true, () => false);
        inFlight.current.set(key, pending);
        pending.then(() => inFlight.current.delete(key));
        return pending;
    };
    const takeFillIn = onTakeFillIn && ((event) => tell('take', 'Fill-in wasn’t taken', () => onTakeFillIn(event)));
    const noticeAction = onNoticeAction && ((pressed) => tell(
        `notice:${pressed.id}`,
        pressed.id === 'fillin' ? 'Fill-in wasn’t taken' : `${pressed.actionText} didn’t go through`,
        () => onNoticeAction(pressed),
    ));
    const failedFlags = Object.entries(saves.entries)
        .filter(([, entry]) => entry.status === 'failed' && !entry.dismissed)
        .map(([key, entry]) => ({
            id: `failed-${key}`,
            appearance: 'error',
            icon: <Icon name="triangle-exclamation" color="danger" />,
            defaultExpanded: true,
            sound: false,
            title: entry.title,
            children: 'Check your connection, then Try again.',
            actions: [{ text: 'Try again', onClick: () => saves.retry(key) }],
            autohide: false,
            onDismiss: () => saves.dismiss(key),
        }));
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
    const defaultActivity = resolved.isLead ? LEAD_SEMESTER_ACTIVITY : SEMESTER_ACTIVITY;
    const semesterData = resolved.semesterData?.[activeSemester] || defaultActivity[activeSemester] || defaultActivity['2026-fall'];

    const handleSemesterChange = (newSemester) => {
        if (semester === undefined) {
            setInternalSemester(newSemester);
        }
        onSemesterChange?.(newSemester);
    };

    const { ref: stackRef, probeRef, stacked } = useHomeStacked();

    const renderStageContent = () => {
        if (isNew) {
            const lesson = newTodo.lessons.lesson ?? { id: newTodo.lessons.id, title: newTodo.lessons.currentTitle };
            return (
                <div
                    data-testid="home-columns"
                    className="plus-home-columns"
                >
                    {/* Left column */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)' }}>
                        <Section title="To do">
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                <p style={{ margin: 0, font: 'var(--body-default)', color: 'var(--ds-text-subtle)' }}>
                                    {newTodo.subtitle}
                                </p>

                                {/* Onboarding modules block */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--inline-md)' }}>
                                        <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text)' }}>
                                            {newTodo.modules.title}
                                        </span>
                                        <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                            {newTodo.modules.statusLabel}
                                        </span>
                                    </div>
                                    <ProgressBar
                                        value={newTodo.modules.completed}
                                        max={newTodo.modules.total}
                                        segments={newTodo.modules.total > 1 ? newTodo.modules.total : undefined}
                                        ariaLabel={newTodo.modules.title}
                                        getValueLabel={(value, details) => `${value} of ${details.max} done`}
                                    />
                                    <Card surface="sunken" gap="md">
                                        <HomeStageRow
                                            icon="book"
                                            title={newTodo.modules.currentTitle}
                                            subtitle={newTodo.modules.currentSubtitle}
                                            actionLabel={newTodo.modules.actionLabel}
                                            actionAppearance="primary"
                                            onAction={onContinueModule}
                                        />
                                    </Card>
                                </div>

                                {/* Assigned lessons block */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--inline-md)' }}>
                                        <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text)' }}>
                                            {newTodo.lessons.title}
                                        </span>
                                        <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                            {newTodo.lessons.statusLabel}
                                        </span>
                                    </div>
                                    <ProgressBar
                                        value={newTodo.lessons.completed}
                                        max={newTodo.lessons.total}
                                        segments={newTodo.lessons.total > 1 ? newTodo.lessons.total : undefined}
                                        ariaLabel={newTodo.lessons.title}
                                        getValueLabel={(value, details) => `${value} of ${details.max} done`}
                                    />
                                    <Card surface="sunken" gap="md">
                                        <HomeStageRow
                                            icon="lightbulb"
                                            title={newTodo.lessons.currentTitle}
                                            subtitle={newTodo.lessons.currentSubtitle}
                                            actionLabel={newTodo.lessons.actionLabel}
                                            actionName={`Start lesson: ${newTodo.lessons.currentTitle}`}
                                            actionAppearance="default"
                                            onAction={() => onStartLesson?.(lesson.id, lesson)}
                                        />
                                    </Card>
                                </div>

                                {/* Certified Tutor row */}
                                <Card surface="sunken" gap="md">
                                    <HomeStageRow
                                        icon="lock"
                                        title={newTodo.certified.title}
                                        subtitle={newTodo.certified.subtitle}
                                    />
                                </Card>
                            </div>
                        </Section>
                    </div>

                    {/* Right column */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)', alignSelf: 'start' }}>
                        <Card surface="sunken" title={newOptional.title} gap="md">
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <HomeStageRow
                                    icon="user"
                                    title={newOptional.profile.title}
                                    subtitle={newOptional.profile.subtitle}
                                    actionLabel={newOptional.profile.actionLabel}
                                    actionName="Edit profile"
                                    actionAppearance="default"
                                    onAction={onEditProfile}
                                    style={{ paddingBlockEnd: 'var(--stack-md)' }}
                                />
                                <div style={{ inlineSize: '100%', blockSize: 'var(--border-width-default)', backgroundColor: 'var(--ds-border)' }} />
                                <HomeStageRow
                                    icon="fa-brands fa-slack"
                                    title={newOptional.slack.title}
                                    subtitle={newOptional.slack.subtitle}
                                    actionLabel={newOptional.slack.actionLabel}
                                    actionName="Open Tutor Slack"
                                    actionAppearance="default"
                                    onAction={onOpenSlack}
                                    style={{ paddingBlockStart: 'var(--stack-md)' }}
                                />
                            </div>
                        </Card>
                    </div>
                </div>
            );
        }

        if (isOnboarded) {
            const lesson = onboardedTodo.certified.lesson ?? { id: onboardedTodo.certified.id, title: onboardedTodo.certified.title };
            return (
                <div
                    data-testid="home-columns"
                    className="plus-home-columns"
                >
                    {/* Left column */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)' }}>
                        <Section title="To do">
                            <Card surface="sunken" gap="md">
                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                    <HomeStageRow
                                        icon="calendar"
                                        title={onboardedTodo.weeklySessions.title}
                                        subtitle={onboardedTodo.weeklySessions.subtitle}
                                        actionLabel={onboardedTodo.weeklySessions.actionLabel}
                                        actionAppearance="primary"
                                        onAction={onSignUpSessions}
                                        style={{ paddingBlockEnd: 'var(--stack-md)' }}
                                    />
                                    <div style={{ inlineSize: '100%', blockSize: 'var(--border-width-default)', backgroundColor: 'var(--ds-border)' }} />
                                    <HomeStageRow
                                        elemBefore={(
                                            <div style={{ position: 'relative', inlineSize: 'var(--control-md)', blockSize: 'var(--control-md)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                <ProgressRing
                                                    value={Math.round((onboardedTodo.certified.completed / onboardedTodo.certified.total) * 100)}
                                                    size={24}
                                                    label={`Certified Tutor progress: ${onboardedTodo.certified.completed} of ${onboardedTodo.certified.total} lessons`}
                                                />
                                                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                    <Icon name="graduation-cap" size={16} color="subtle" />
                                                </div>
                                            </div>
                                        )}
                                        title={onboardedTodo.certified.title}
                                        subtitle={onboardedTodo.certified.subtitle}
                                        actionLabel={onboardedTodo.certified.actionLabel}
                                        actionName={`Start lesson: ${onboardedTodo.certified.lesson.title}`}
                                        actionAppearance="default"
                                        onAction={() => onStartLesson?.(lesson.id, lesson)}
                                        style={{ paddingBlockStart: 'var(--stack-md)' }}
                                    />
                                </div>
                            </Card>
                        </Section>
                    </div>

                    {/* Right column */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)', alignSelf: 'start' }}>
                        <Card surface="sunken" title={onboardedFillIn.title} gap="md">
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                    <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text)' }}>
                                        {onboardedFillIn.time}
                                    </span>
                                    <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                        {onboardedFillIn.school}
                                    </span>
                                </div>
                                <div>
                                    <Button appearance="default" onClick={takeFillIn} data-agent-confirm={`Takes the fill-in at ${onboardedFillIn.school}\nPuts ${onboardedFillIn.time} on your schedule`}>
                                        {onboardedFillIn.actionLabel}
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
                    className="plus-home-columns"
                >
                    {/* Left column */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)' }}>
                        <Card
                            surface="raised"
                            header={(
                                <div className="plus-container-card-heading">
                                    <Heading size="lg" as="h2">
                                        {waitingFirstSession.title}
                                    </Heading>
                                    <p className="plus-container-card-description">
                                        {waitingFirstSession.description}
                                    </p>
                                </div>
                            )}
                            gap="md"
                        >
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--stack-md)' }}>
                                <Illustration scene="first-sign-in" size={240} />
                                <Button appearance="default" onClick={onSeeInSessions}>
                                    {waitingFirstSession.actionLabel}
                                </Button>
                            </div>
                        </Card>
                    </div>

                    {/* Right column */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)', alignSelf: 'start' }}>
                        <Card surface="sunken" title={waitingFillIn.title} gap="md">
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                    <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text)' }}>
                                        {waitingFillIn.time}
                                    </span>
                                    <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                        {waitingFillIn.school}
                                    </span>
                                </div>
                                <div>
                                    <Button appearance="default" onClick={takeFillIn} data-agent-confirm={`Takes the fill-in at ${waitingFillIn.school}\nPuts ${waitingFillIn.time} on your schedule`}>
                                        {waitingFillIn.actionLabel}
                                    </Button>
                                </div>
                            </div>
                        </Card>
                    </div>
                </div>
            );
        }

        const nextSession = (
            <TodayCard
                showNextDays={false}
                now={resolved.now}
                session={resolved.session}
                selectedSessionId={selectedSessionId}
                selectedSession={selectedSession}
                onOpenSession={onOpenSession}
                onJoinZoom={onJoinZoom}
                onBackToSession={onBackToSession}
                onSelectSession={onSelectSession}
                status={activeSessionsStatus}
                onRetry={handleRetry}
                asOf={resolved.asOf ?? (activeSessionsStatus === 'error' ? resolved.failureAsOf : undefined)}
                isLead={resolved.isLead}
            />
        );
        const toDo = (
            <ToDoSection
                items={resolved.todoItems}
                activeFilter={todoFilter}
                onFilterChange={onTodoFilterChange}
                onWriteReflection={onWriteReflection}
                onStartLesson={onStartLesson}
                onClaimCertificate={onClaimCertificate}
                onAction={onTodoAction}
                onSeeAllSessions={onSeeAllSessions}
                status={status}
                hasTabs={!resolved.isLead}
            />
        );
        const semesterMap = (
            <SemesterMap
                data={semesterData}
                semester={activeSemester}
                onSemesterChange={handleSemesterChange}
                status={status}
            />
        );
        const clipsCard = (
            <Clips
                clips={clips}
                onSeeAll={onSeeAllClips}
                onSelectClip={onSelectClip}
                status={status}
            />
        );
        const nextDays = (
            <Next5DaysCard
                session={resolved.session}
                status={status}
                asOf={resolved.asOf ?? (activeSessionsStatus === 'error' ? resolved.failureAsOf : undefined)}
            />
        );
        const studentsCard = (
            <StudentsCard
                title={resolved.studentsTitle || (resolved.students.length === 0 ? 'Student progress' : DEFAULT_STUDENTS_TITLE)}
                moreCount={resolved.studentsMoreCount ?? (resolved.students.length > 0 ? DEFAULT_STUDENTS_MORE_COUNT : 0)}
                students={resolved.students}
                onAllStudents={onAllStudents}
                onMoreGroup={onMoreGroup}
                onSelectStudent={onSelectStudent}
                status={status}
            />
        );
        const roster = resolved.isLead && (
            <TutorRoster
                title={resolved.tutorRoster?.title}
                filledCount={resolved.tutorRoster?.filledCount}
                totalCount={resolved.tutorRoster?.totalCount}
                tutors={resolved.tutorRoster?.tutors}
                status={status}
            />
        );

        const column = { display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)' };
        return (
            <ArrangedCards
                stacked={stacked}
                // In the order one list reads them.
                cards={[
                    ['nextSession', nextSession],
                    ['nextDays', nextDays],
                    ['toDo', toDo],
                    ['semesterMap', semesterMap],
                    ['clips', clipsCard],
                    ['students', studentsCard],
                    ['roster', roster],
                ]}
                columns={[
                    { keys: ['nextSession', 'toDo', 'semesterMap', 'clips'], style: column },
                    { keys: ['nextDays', 'students', 'roster'], style: { ...column, alignSelf: 'start' } },
                ]}
            />
        );
    };

    return (
        <>
            <Page
                header={(
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                        <VisuallyHidden role="status" aria-live="polite">
                            {isPageLoading ? 'Loading Home…' : ''}
                        </VisuallyHidden>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <h1 className="plus-container-page-title" style={{ margin: 0 }}>{greeting}</h1>
                            <p style={{ margin: 0, font: 'var(--body-default)', color: 'var(--ds-text-subtle)' }}>
                                {dateLine}
                            </p>
                        </div>
                        {activeNotice && (
                            <NoticeMessage
                                notice={activeNotice}
                                onDismiss={handleDismiss}
                                onAction={noticeAction}
                            />
                        )}
                    </div>
                )}
            >
                <div className="plus-home-fit" ref={stackRef}>
                    <span
                        ref={probeRef}
                        aria-hidden="true"
                        style={{ position: 'fixed', visibility: 'hidden', pointerEvents: 'none', blockSize: 0, overflow: 'hidden', inlineSize: HOME_SPLIT_WIDTH }}
                    />
                    {renderStageContent()}
                </div>
            </Page>
            {failedFlags.length ? <FlagGroup position="top-end" containerPosition="fixed" data-testid="home-save-flags" flags={failedFlags} /> : null}
        </>
    );
};

HomePageBody.propTypes = {
    /** Page status: 'ready' or 'loading'. */
    status: PropTypes.oneOf(['ready', 'loading']),
    /** Status of the sessions card: 'ready', 'loading', or 'error'. */
    sessionsStatus: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called with `sessions` on Try again. The host loads them and moves `sessionsStatus`; the card keeps its message until then, and after another failure. */
    onRetry: PropTypes.func,
    /** Whether reflection items in To do are owed (promotes first action to primary). */
    /** As of note displayed at the right of Next 5 days heading in error state. */
    asOf: PropTypes.string,
    /** As of note displayed when sessions fail to load, if asOf override is not provided. */
    failureAsOf: PropTypes.string,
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
    /** Today card actions, each called with the session the card shows. */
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
    /** Called when Take session is clicked. */
    onTakeFillIn: PropTypes.func,
    /** Called when See it in Sessions is clicked. */
    onSeeInSessions: PropTypes.func,
    /** Stage data fixtures. */
    newTodo: PropTypes.object,
    newOptional: PropTypes.object,
    onboardedTodo: PropTypes.object,
    onboardedFillIn: PropTypes.object,
    waitingFirstSession: PropTypes.object,
    waitingFillIn: PropTypes.object,
    /** Called when Claim certificate is chosen on the To do row; the host that owns the Frame opens the certificate modal over it. */
    onClaimCertificate: PropTypes.func,
    /** Whether the viewer is a lead tutor. */
    isLead: PropTypes.bool,
    /** Tutor roster data for lead tutor. */
    tutorRoster: PropTypes.object,
    /** Semester map activity data override (per-semester map). */
    semesterData: PropTypes.objectOf(
        PropTypes.shape({
            heading: PropTypes.string.isRequired,
            months: PropTypes.arrayOf(PropTypes.string).isRequired,
            weeks: PropTypes.arrayOf(PropTypes.arrayOf(PropTypes.number)).isRequired,
            todayWeekIndex: PropTypes.number,
            todayDayIndex: PropTypes.number,
            totalSessions: PropTypes.number,
        })
    ),
};

/**
 * Home › Tutor: the tutor's home page inside the Frame with the PLUS Sidebar.
 * The greeting, date line, and the full Home layout.
 */
const HomePage = ({
    stage = 'established',
    now,
    session,
    account,
    selectedSessionId,
    selectedSession,
    lessonsLeft,
    modulesLeft,
    inboxCount,
    onInbox = () => {},
    inboxOpen: controlledInboxOpen,
    defaultInboxOpen = false,
    onInboxOpenChange,
    inboxItems: controlledInboxItems,
    onMarkAllRead,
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
    asOf,
    failureAsOf,
    isLead,
    tutorRoster,
    semesterData,
    onContinueModule,
    onEditProfile,
    onOpenSlack,
    onSignUpSessions,
    onTakeFillIn,
    onSeeInSessions,
    newTodo,
    newOptional,
    onboardedTodo,
    onboardedFillIn,
    waitingFirstSession,
    waitingFillIn,
    certificate = CERTIFIED_TUTOR_CERTIFICATE,
    onClaimCertificate,
    onCopyCertificateLink,
    onDownloadCertificate,
    onAddCertificateToLinkedIn,
}) => {
    const certificateModal = useCertificateModal({ onClaimCertificate });

    const resolved = resolveStageDefaults(stage, {
        now,
        account,
        lessonsLeft,
        modulesLeft,
        inboxCount,
        isLead,
        session,
        todoItems,
        students,
        studentsTitle,
        studentsMoreCount,
        semesterData,
        tutorRoster,
        asOf,
        failureAsOf,
    });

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
        defaultItems: resolved.isLead ? INBOX_ITEMS_LEAD : INBOX_ITEMS_TUTOR,
        onMarkAllRead,
        inboxCount,
    });

    return (
        <div ref={setHost} style={{ position: 'relative', blockSize: '100%' }}>
            {/* The certificate Modal draws after the Frame and covers all of it. */}
            <div style={{ blockSize: '100%' }}>
                <Frame
                    sidebarDocked
                    sidebar={(
                        <HomeSidebar
                            onInbox={handleInboxToggle}
                            inboxOpen={isInboxOpen}
                            account={resolved.account}
                            lessonsLeft={resolved.lessonsLeft}
                            modulesLeft={resolved.modulesLeft}
                            inboxCount={effectiveInboxCount}
                            onSelect={onSelectSidebarItem}
                            stage={stage}
                            groups={resolved.sidebarGroups}
                        />
                    )}
                >
                    <HomePageBody
                        now={resolved.now}
                        session={resolved.session}
                        account={resolved.account}
                        selectedSessionId={selectedSessionId}
                        selectedSession={selectedSession}
                        onOpenSession={onOpenSession}
                        onJoinZoom={onJoinZoom}
                        onBackToSession={onBackToSession}
                        onSelectSession={onSelectSession}
                        todoItems={resolved.todoItems}
                        todoFilter={todoFilter}
                        onTodoFilterChange={onTodoFilterChange}
                        onWriteReflection={onWriteReflection}
                        onStartLesson={onStartLesson}
                        onTodoAction={onTodoAction}
                        onSeeAllSessions={onSeeAllSessions}
                        students={resolved.students}
                        studentsTitle={resolved.studentsTitle}
                        studentsMoreCount={resolved.studentsMoreCount}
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
                        asOf={asOf}
                        failureAsOf={resolved.failureAsOf}
                        stage={stage}
                        isLead={resolved.isLead}
                        tutorRoster={resolved.tutorRoster}
                        semesterData={resolved.semesterData}
                        onContinueModule={onContinueModule}
                        onEditProfile={onEditProfile}
                        onOpenSlack={onOpenSlack}
                        onSignUpSessions={onSignUpSessions}
                        onTakeFillIn={onTakeFillIn}
                        onSeeInSessions={onSeeInSessions}
                        newTodo={newTodo}
                        newOptional={newOptional}
                        onboardedTodo={onboardedTodo}
                        onboardedFillIn={onboardedFillIn}
                        waitingFirstSession={waitingFirstSession}
                        waitingFillIn={waitingFillIn}
                        onClaimCertificate={certificateModal.claim}
                    />
                </Frame>
            </div>
            <CertificateModal
                show={certificateModal.isOpen}
                name={resolved.account?.name}
                certificate={certificate}
                onClose={certificateModal.close}
                onCopyLink={onCopyCertificateLink}
                onDownload={onDownloadCertificate}
                onAddToLinkedIn={onAddCertificateToLinkedIn}
            />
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
                            onSelectSidebarItem?.(item.area);
                        }}
                    />
                </PanelOverlay>
            ) : null}
        </div>
    );
};

HomePage.propTypes = {
    ...HomePageBody.propTypes,
    /** The Certified Tutor certificate the Certificate earned modal shows. */
    certificate: PropTypes.shape({
        id: PropTypes.string,
        program: PropTypes.string,
        title: PropTypes.string,
        issuedLine: PropTypes.string,
        link: PropTypes.string,
    }),
    /** Called when Claim certificate is chosen on the To do row; the modal opens either way. */
    onClaimCertificate: PropTypes.func,
    /** Copy link in the Certificate earned modal. */
    onCopyCertificateLink: PropTypes.func,
    /** Download in the Certificate earned modal. */
    onDownloadCertificate: PropTypes.func,
    /** Add to LinkedIn, the modal's one primary. */
    onAddCertificateToLinkedIn: PropTypes.func,
    inboxCount: PropTypes.number,
    inboxItems: PropTypes.array,
    inboxOpen: PropTypes.bool,
    defaultInboxOpen: PropTypes.bool,
    onInboxOpenChange: PropTypes.func,
    onMarkAllRead: PropTypes.func,
    lessonsLeft: PropTypes.number,
    modulesLeft: PropTypes.number,
    onInbox: PropTypes.func,
    onSelectSidebarItem: PropTypes.func,
};

export default HomePage;
