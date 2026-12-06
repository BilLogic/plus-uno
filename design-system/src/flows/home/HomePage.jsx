import React, { useState } from 'react';
import PropTypes from 'prop-types';

import { Sidebar, VisuallyHidden } from '@/components';
import { Frame, Page } from '@/templates';
import { REFLECTIONS_SIDEBAR_GROUPS } from '../toolkit/reflections/ReflectionsPage.jsx';

import {
    DEFAULT_CLIPS,
    DEFAULT_NOW,
    DEFAULT_STUDENTS,
    DEFAULT_STUDENTS_MORE_COUNT,
    DEFAULT_STUDENTS_TITLE,
    DEFAULT_TODO_ITEMS,
    deriveDateLine,
    deriveGreeting,
    HOME_SESSION_DEFAULT,
    SEMESTER_ACTIVITY,
    TUTOR,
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
}) => (
    <Sidebar
        user="tutor"
        storageKey={null}
        activeId="home"
        lessonsLeft={lessonsLeft}
        modulesLeft={modulesLeft}
        account={account}
        inboxCount={inboxCount}
        onInbox={onInbox}
        groups={HOME_SIDEBAR_GROUPS}
    />
);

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
    sessionStatus,
    sessionsStatus,
    initialSessionStatus,
    defaultSessionStatus,
    todoStatus,
    initialTodoStatus,
    defaultTodoStatus,
    studentsStatus,
    initialStudentsStatus,
    defaultStudentsStatus,
    semesterStatus,
    initialSemesterStatus,
    defaultSemesterStatus,
    clipsStatus,
    initialClipsStatus,
    defaultClipsStatus,
    next5DaysStatus,
    initialNext5DaysStatus,
    defaultNext5DaysStatus,
    onRetry,
    onRetrySession,
}) => {
    const greeting = deriveGreeting(now, account?.name);
    const dateLine = deriveDateLine(now);

    const [internalStatuses, setInternalStatuses] = useState(() => ({
        session: initialSessionStatus ?? defaultSessionStatus ?? (status === 'error' ? 'error' : (status === 'loading' ? 'loading' : 'ready')),
        todo: initialTodoStatus ?? defaultTodoStatus ?? (status === 'loading' ? 'loading' : 'ready'),
        students: initialStudentsStatus ?? defaultStudentsStatus ?? (status === 'loading' ? 'loading' : 'ready'),
        semester: initialSemesterStatus ?? defaultSemesterStatus ?? (status === 'loading' ? 'loading' : 'ready'),
        clips: initialClipsStatus ?? defaultClipsStatus ?? (status === 'loading' ? 'loading' : 'ready'),
        next5Days: initialNext5DaysStatus ?? defaultNext5DaysStatus ?? (status === 'loading' ? 'loading' : 'ready'),
    }));

    const isSessionControlled = sessionStatus !== undefined || sessionsStatus !== undefined;
    const activeSessionStatus = isSessionControlled
        ? (sessionStatus ?? sessionsStatus)
        : internalStatuses.session;

    const isTodoControlled = todoStatus !== undefined;
    const activeTodoStatus = isTodoControlled ? todoStatus : internalStatuses.todo;

    const isStudentsControlled = studentsStatus !== undefined;
    const activeStudentsStatus = isStudentsControlled ? studentsStatus : internalStatuses.students;

    const isSemesterControlled = semesterStatus !== undefined;
    const activeSemesterStatus = isSemesterControlled ? semesterStatus : internalStatuses.semester;

    const isClipsControlled = clipsStatus !== undefined;
    const activeClipsStatus = isClipsControlled ? clipsStatus : internalStatuses.clips;

    const isNext5DaysControlled = next5DaysStatus !== undefined;
    const activeNext5DaysStatus = isNext5DaysControlled ? next5DaysStatus : internalStatuses.next5Days;

    const isAnyLoading = status === 'loading'
        || activeSessionStatus === 'loading'
        || activeTodoStatus === 'loading'
        || activeStudentsStatus === 'loading'
        || activeSemesterStatus === 'loading'
        || activeClipsStatus === 'loading'
        || activeNext5DaysStatus === 'loading';

    const handleRetrySession = () => {
        if (!isSessionControlled) {
            setInternalStatuses((prev) => ({ ...prev, session: 'ready' }));
        }
        onRetrySession?.();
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

    return (
        <Page
            header={(
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                    {isAnyLoading && <VisuallyHidden role="status">Loading Home…</VisuallyHidden>}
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
                        status={activeSessionStatus}
                        onRetry={handleRetrySession}
                    />
                    <ToDo
                        items={todoItems}
                        activeFilter={todoFilter}
                        onFilterChange={onTodoFilterChange}
                        onWriteReflection={onWriteReflection}
                        onStartLesson={onStartLesson}
                        onAction={onTodoAction}
                        onSeeAllSessions={onSeeAllSessions}
                        status={activeTodoStatus}
                    />
                    <SemesterMap
                        data={semesterData}
                        semester={activeSemester}
                        onSemesterChange={handleSemesterChange}
                        status={activeSemesterStatus}
                    />
                    <Clips
                        clips={clips}
                        onSeeAll={onSeeAllClips}
                        onSelectClip={onSelectClip}
                        status={activeClipsStatus}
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
                    <Next5DaysCard session={session} status={activeNext5DaysStatus} />
                    <StudentsCard
                        title={studentsTitle || (students.length === 0 ? 'Student progress' : DEFAULT_STUDENTS_TITLE)}
                        moreCount={studentsMoreCount ?? (students.length > 0 ? DEFAULT_STUDENTS_MORE_COUNT : 0)}
                        students={students}
                        onAllStudents={onAllStudents}
                        onMoreGroup={onMoreGroup}
                        onSelectStudent={onSelectStudent}
                        status={activeStudentsStatus}
                    />
                </div>
            </div>
        </Page>
    );
};

HomePageBody.propTypes = {
    /** Page status: 'ready', 'loading', or 'error'. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Status of the sessions/today card. */
    sessionStatus: PropTypes.oneOf(['ready', 'loading', 'error', 'failed']),
    sessionsStatus: PropTypes.oneOf(['ready', 'loading', 'error', 'failed']),
    /** Initial status for uncontrolled session card. */
    initialSessionStatus: PropTypes.oneOf(['ready', 'loading', 'error', 'failed']),
    defaultSessionStatus: PropTypes.oneOf(['ready', 'loading', 'error', 'failed']),
    /** Status of the To do section. */
    todoStatus: PropTypes.oneOf(['ready', 'loading']),
    initialTodoStatus: PropTypes.oneOf(['ready', 'loading']),
    defaultTodoStatus: PropTypes.oneOf(['ready', 'loading']),
    /** Status of the Students card. */
    studentsStatus: PropTypes.oneOf(['ready', 'loading']),
    initialStudentsStatus: PropTypes.oneOf(['ready', 'loading']),
    defaultStudentsStatus: PropTypes.oneOf(['ready', 'loading']),
    /** Status of the Semester map. */
    semesterStatus: PropTypes.oneOf(['ready', 'loading']),
    initialSemesterStatus: PropTypes.oneOf(['ready', 'loading']),
    defaultSemesterStatus: PropTypes.oneOf(['ready', 'loading']),
    /** Status of the Clips section. */
    clipsStatus: PropTypes.oneOf(['ready', 'loading']),
    initialClipsStatus: PropTypes.oneOf(['ready', 'loading']),
    defaultClipsStatus: PropTypes.oneOf(['ready', 'loading']),
    /** Status of the Next 5 days card. */
    next5DaysStatus: PropTypes.oneOf(['ready', 'loading']),
    initialNext5DaysStatus: PropTypes.oneOf(['ready', 'loading']),
    defaultNext5DaysStatus: PropTypes.oneOf(['ready', 'loading']),
    /** Handler called when a card retries. */
    onRetry: PropTypes.func,
    /** Handler called when the session card retries. */
    onRetrySession: PropTypes.func,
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
    inboxCount = 3,
    onInbox = () => {},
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
    notice,
    onDismissNotice,
    onNoticeAction,
    semester,
    onSemesterChange,
    clips,
    onSeeAllClips,
    onSelectClip,
    status,
    sessionStatus,
    sessionsStatus,
    initialSessionStatus,
    defaultSessionStatus,
    todoStatus,
    initialTodoStatus,
    defaultTodoStatus,
    studentsStatus,
    initialStudentsStatus,
    defaultStudentsStatus,
    semesterStatus,
    initialSemesterStatus,
    defaultSemesterStatus,
    clipsStatus,
    initialClipsStatus,
    defaultClipsStatus,
    next5DaysStatus,
    initialNext5DaysStatus,
    defaultNext5DaysStatus,
    onRetry,
    onRetrySession,
}) => (
    <Frame
        sidebarDocked
        sidebar={(
            <HomeSidebar
                onInbox={onInbox}
                account={account}
                lessonsLeft={lessonsLeft}
                inboxCount={inboxCount}
            />
        )}
    >
        <HomePageBody
            now={now}
            session={session}
            account={account}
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
            sessionStatus={sessionStatus}
            sessionsStatus={sessionsStatus}
            initialSessionStatus={initialSessionStatus}
            defaultSessionStatus={defaultSessionStatus}
            todoStatus={todoStatus}
            initialTodoStatus={initialTodoStatus}
            defaultTodoStatus={defaultTodoStatus}
            studentsStatus={studentsStatus}
            initialStudentsStatus={initialStudentsStatus}
            defaultStudentsStatus={defaultStudentsStatus}
            semesterStatus={semesterStatus}
            initialSemesterStatus={initialSemesterStatus}
            defaultSemesterStatus={defaultSemesterStatus}
            clipsStatus={clipsStatus}
            initialClipsStatus={initialClipsStatus}
            defaultClipsStatus={defaultClipsStatus}
            next5DaysStatus={next5DaysStatus}
            initialNext5DaysStatus={initialNext5DaysStatus}
            defaultNext5DaysStatus={defaultNext5DaysStatus}
            onRetry={onRetry}
            onRetrySession={onRetrySession}
        />
    </Frame>
);

HomePage.propTypes = {
    ...HomePageBody.propTypes,
    inboxCount: PropTypes.number,
    lessonsLeft: PropTypes.number,
    onInbox: PropTypes.func,
};

export default HomePage;
