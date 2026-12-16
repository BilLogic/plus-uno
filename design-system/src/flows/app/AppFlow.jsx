import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Sidebar } from '@/components';
import { AreaStage, DrillStack, Frame, PanelOverlay, useDrillStack } from '@/templates';

import { LOGIN_USER } from '../login/fixtures.js';
import LoginFlow from '../login/LoginFlow.jsx';
import { reflectionSessionOf, sessionViewOf, SESSIONS_PAGE } from '../toolkit/fixtures.js';
import { BANNER, ReflectionsPageBody, REFLECTIONS_SIDEBAR_GROUPS } from '../toolkit/reflections/ReflectionsPage.jsx';
import {
    owedReflectionsLabel, owedReflectionsOf, RANGES, SessionsOverlay, SessionsPageBody, todaysSessionTabs, useSessionsSession, VIEWS,
} from '../toolkit/sessions/SessionsPage.jsx';
import { ReflectionFlowBody } from '../toolkit/reflection/ReflectionFlow.jsx';
import { SessionFlowBody } from '../toolkit/session/SessionFlow.jsx';
import useSessionView from '../toolkit/session/useSessionView.js';
import { SUBMITTED_REFLECTION_ANSWERS } from '../toolkit/reflection/ReflectionFlow.fixtures.js';
import { NoShowFlowBody } from '../toolkit/no-show/NoShowFlow.jsx';
import { ReportFlowBody } from '../toolkit/report/ReportFlow.jsx';
import { deriveLessonsCount, LessonsPageBody } from '../training/lessons/LessonsPage.jsx';
import { TOP_CARD } from '../training/lessons/LessonsTopCard.jsx';
import { LessonViewBody } from '../training/lessons/LessonView.jsx';
import { SKILL_GROUPS } from '../training/lessons/fixtures.js';
import { DRAWN_ANSWER, JOURNEY_LESSON_CONTENT } from '../training/lessons/lessonFixtures.js';
import useLessonSession from '../training/lessons/useLessonSession.js';

import { HomePageBody } from '../home/HomePage.jsx';
import { SupervisorHomePageBody } from '../home/SupervisorHomePage.jsx';
import { DEFAULT_NOW, HOME_SESSION_DEFAULT, INBOX_ITEMS_SUPERVISOR, INBOX_ITEMS_TUTOR, SUPERVISOR_ACCOUNT, SUPERVISOR_DEFAULT_NOW, TUTOR } from '../home/fixtures.js';
import Inbox from '../home/Inbox.jsx';
import useInbox from '../home/useInbox.js';
import CertificateModal from '../home/CertificateModal.jsx';
import useCertificateModal from '../home/useCertificateModal.js';

import { MY_TUTORS, SUPERVISOR_SIDEBAR_GROUPS } from '../admin/tutors/fixtures.js';
import useTutorsSession from '../admin/tutors/useTutorsSession.js';
import TutorsViews from '../admin/tutors/TutorsViews.jsx';

/** The patterns the Connected App follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Navigation'];

/**
 * Connected app: hosts the built Flows under a single Frame.
 *
 * Runs LoginFlow unchanged first; when LoginFlow completes with onDone,
 * enters the app. A tutor lands on Home; a supervisor lands on Home.
 *
 * Inside the app there is exactly one Frame and one Sidebar, owned by AppFlow,
 * which stay mounted across area changes. Moving between areas uses the Go to
 * another area fade via Frame's areaKey.
 *
 * Moving between Log in and the app uses the same Go to another area fade via
 * AreaStage keyed on signed-out vs signed-in.
 *
 * A tutor's Sessions holds its session here, so what was taken, signed up
 * for and called off, the range and the search outlive a move to another
 * area or a drill into a reflection; Log out resets them. Today's session,
 * and any session tab given in `sessionTabs`, sit under the Sidebar Sessions
 * row with Close and Close all, and the Reflections row counts the
 * reflections the Sessions Earlier group owes.
 *
 * Open session on Sessions (its button or the school's name), Home's Today
 * card and a tutor's session tab all open the session view in Sessions;
 * Back and Save and exit return to Sessions. What the tutor did in each
 * session is kept here until Log out.
 */
const AppFlow = ({
    role = 'tutor',
    hasAccepted = false,
    initialSignedIn = false,
    initialArea,
    initialScreen = 'login',
    initialTutorsScreen = 'list',
    initialNotice = 'none',
    contactHref = '#contact',
    onDone,
    onSignOut,
    account,
    now = DEFAULT_NOW,
    homeSession = HOME_SESSION_DEFAULT,
    homeTodoItems,
    onOpenSession,
    onJoinZoom,
    onBackToSession,
    lessons = [],
    assigned = [],
    groups = SKILL_GROUPS,
    lessonContent = JOURNEY_LESSON_CONTENT,
    defaultAnswer = DRAWN_ANSWER,
    getFeedback,
    saveOutcome = 'success',
    onLessonUnavailable,
    onLessonDone,
    onLessonExit,
    onFeedbackError,
    reflectionsState,
    sessionsState = 'open',
    sessionTabs,
    inboxCount,
    onInbox = () => {},
    tutors = MY_TUTORS,
    records = {},
    initialActiveTutorId = 'ben-carter',
    onOpenTutor,
    onBackToList,
    onRemind,
    onRemindSelected,
    onExport,
    onSaveProfile,
    onRemoveTutor,
    onAddTutorsSuccess,
    onImportTutorsSuccess,
    saveProfileOutcome = 'success',
    removeOutcome = 'success',
    remindOutcome = 'sent',
    onCoaching,
    onOpenSchedule,
    onAction,
}) => {
    const [currentRole, setCurrentRole] = useState(role);

    const defaultInitialArea = 'home';
    const [signedIn, setSignedIn] = useState(initialSignedIn);
    const [area, setArea] = useState(initialArea ?? defaultInitialArea);
    const [hasLoggedOut, setHasLoggedOut] = useState(false);
    const [formSidebar, setFormSidebar] = useState(null);
    const [reflectionsView, setReflectionsView] = useState('all');
    const [lessonsFilter, setLessonsFilter] = useState('all');
    const [completionFlag, setCompletionFlag] = useState(false);
    const [sessionsView, setSessionsView] = useState(VIEWS[0].key);
    const [sessionsRange, setSessionsRange] = useState(RANGES[0].key);
    const [sessionsSearch, setSessionsSearch] = useState('');
    // The Schedule's format and the Calendar's week: the week is unset until the tutor moves it, so it opens on today's.
    const [sessionsFormat, setSessionsFormat] = useState('calendar');
    const [sessionsWeek, setSessionsWeek] = useState(undefined);
    const [closedSessionTabs, setClosedSessionTabs] = useState([]);
    const [sessionsHost, setSessionsHost] = useState(null);
    const [sessionsCovered, setSessionsCovered] = useState(false);

    const rootRef = useRef(null);

    const currentAccount = account ?? (currentRole === 'supervisor' ? SUPERVISOR_ACCOUNT : TUTOR);

    const {
        isOpen: isInboxOpen,
        items: inboxItemsState,
        inboxCount: effectiveInboxCount,
        host,
        setHost,
        bellRef,
        handleToggle: handleInboxToggle,
        handleClose: handleInboxClose,
        handleOpenChange: handleInboxOpenChange,
        handleMarkAllRead: handleInboxMarkAllRead,
        resetInbox,
    } = useInbox({
        onInbox,
        defaultItems: currentRole === 'supervisor' ? INBOX_ITEMS_SUPERVISOR : INBOX_ITEMS_TUTOR,
        inboxCount,
    });

    const certificateModal = useCertificateModal();

    const homeDrillController = useDrillStack({ key: 'home' });
    const reflectionsDrillController = useDrillStack({ key: 'reflections' });
    const lessonsDrillController = useDrillStack({ key: 'lessons' });
    const sessionsDrillController = useDrillStack({ key: 'sessions' });
    const sessionsSession = useSessionsSession(SESSIONS_PAGE[sessionsState]);
    const sessionView = useSessionView();
    // Set when a session view opened with no row to return to: climbing out puts focus on the Sessions title.
    const [focusSessionsTitle, setFocusSessionsTitle] = useState(false);
    const openSessionTabs = (sessionTabs ?? todaysSessionTabs(sessionsState)).filter((tab) => !closedSessionTabs.includes(tab.id));
    const owedReflections = owedReflectionsOf(sessionsSession.earlier);
    // A new drawn state (a Storybook control) starts the app's Sessions afresh, as the standalone page does.
    const drawnSessionsState = useRef(sessionsState);
    useEffect(() => {
        if (drawnSessionsState.current === sessionsState) return;
        drawnSessionsState.current = sessionsState;
        sessionsSession.reset();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sessionsState]);

    const handleLessonDone = (completedLessonId) => {
        // Clear returnOriginId on Finish if in lessons area so DrillStack does not light the top card or focus it.
        // Focus returns directly to the Lessons h1.
        // From Home, originId is preserved so focus returns to the opener row's button.
        if (area === 'lessons' && lessonsDrillController.stack[0]) {
            lessonsDrillController.stack[0].originId = null;
        }
        currentDrillController.climb();
        if (area === 'lessons') {
            setCompletionFlag(true);
        }
        onLessonDone?.(completedLessonId);
    };

    const handleLessonExit = () => {
        currentDrillController.climb();
        onLessonExit?.();
    };

    const session = useLessonSession({
        lessons,
        assigned,
        lessonContent,
        defaultAnswer,
        getFeedback,
        saveOutcome,
        onDone: handleLessonDone,
        onExit: handleLessonExit,
        onLessonUnavailable,
        onFeedbackError,
    });

    const tutorsSession = useTutorsSession({
        tutors,
        records,
        account: currentAccount,
        initialScreen: initialTutorsScreen || (initialArea === 'tutors' && initialScreen === 'record' ? 'record' : 'list'),
        initialActiveTutorId,
        saveProfileOutcome,
        removeOutcome,
        remindOutcome,
        onOpenTutor,
        onBackToList,
        onRemind,
        onRemindSelected,
        onSaveProfile,
        onRemoveTutor,
        onAddTutorsSuccess,
        onImportTutorsSuccess,
        onInbox,
    });

    const currentDrillController = area === 'lessons'
        ? lessonsDrillController
        : area === 'tutors'
            ? tutorsSession.drillController
            : area === 'home'
                ? homeDrillController
                : area === 'sessions'
                    ? sessionsDrillController
                    : reflectionsDrillController;

    const stageKey = signedIn ? area : 'signed-out';
    const prevScreenRef = useRef(stageKey);
    const prevDepthRef = useRef(currentDrillController.depth);

    const lessonsLeft = deriveLessonsCount({ lessons: session.lessonsList, assigned: session.assignedList });
    const isDrilled = currentDrillController.depth > 0;

    useEffect(() => {
        if (prevDepthRef.current === currentDrillController.depth) return;
        prevDepthRef.current = currentDrillController.depth;

        if (currentDrillController.depth > 0) {
            let observer = null;
            const tryFocusRecord = () => {
                const drilled = rootRef.current?.querySelector('[data-drill-content] [data-drill-record]')
                    || rootRef.current?.querySelector('[data-drill-record]');
                const h1 = drilled?.querySelector('h1');
                if (h1 && !h1.closest('[data-drill-list-exiting]')) {
                    h1.tabIndex = -1;
                    h1.focus({ preventScroll: true });
                    observer?.disconnect();
                    return true;
                }
                return false;
            };

            if (!tryFocusRecord() && typeof MutationObserver !== 'undefined' && rootRef.current) {
                observer = new MutationObserver(() => {
                    tryFocusRecord();
                });
                observer.observe(rootRef.current, { childList: true, subtree: true });
            }

            return () => {
                observer?.disconnect();
            };
        }
    }, [currentDrillController.depth, area]);

    // Out of a session view opened from Home or a tab, with no row to go back to: the Sessions title takes focus once the view is gone.
    useEffect(() => {
        if (!focusSessionsTitle || sessionsDrillController.depth > 0) return undefined;
        let observer = null;
        const tryFocus = () => {
            if (rootRef.current?.querySelector('[data-drill-record]')) return false;
            const h1 = rootRef.current?.querySelector('[data-area-view="sessions"] h1');
            if (!h1) return false;
            h1.tabIndex = -1;
            h1.focus({ preventScroll: true });
            observer?.disconnect();
            setFocusSessionsTitle(false);
            return true;
        };
        if (!tryFocus() && typeof MutationObserver !== 'undefined' && rootRef.current) {
            observer = new MutationObserver(() => { tryFocus(); });
            observer.observe(rootRef.current, { childList: true, subtree: true });
        }
        return () => observer?.disconnect();
    }, [focusSessionsTitle, sessionsDrillController.depth]);

    useEffect(() => {
        if (!completionFlag) return;
        const h1 = rootRef.current?.querySelector('h1');
        if (h1) {
            h1.tabIndex = -1;
            h1.focus({ preventScroll: true });
        }
    }, [completionFlag]);

    useEffect(() => {
        if (prevScreenRef.current === stageKey) return;
        prevScreenRef.current = stageKey;

        let observer = null;

        const tryFocus = () => {
            const view = rootRef.current?.querySelector(`[data-area-view="${stageKey}"]`);
            // An area entered on a drilled view (a session opened from Home) draws its list leaving: its title is not the page's.
            const h1 = [...(view?.querySelectorAll('h1') ?? [])].find((el) => !el.closest('[data-drill-list-exiting]'));
            if (!h1) return false;

            h1.tabIndex = -1;
            h1.focus({ preventScroll: true });
            observer?.disconnect();
            return true;
        };

        if (!tryFocus() && typeof MutationObserver !== 'undefined' && rootRef.current) {
            observer = new MutationObserver(() => {
                tryFocus();
            });
            observer.observe(rootRef.current, { childList: true, subtree: true });
        }

        return () => {
            observer?.disconnect();
        };
    }, [stageKey]);

    const handleLoginDone = (dest) => {
        setHasLoggedOut(false);
        setSignedIn(true);
        const nextRole = dest === 'Home as a supervisor' ? 'supervisor' : 'tutor';
        setCurrentRole(nextRole);
        resetInbox(nextRole === 'supervisor' ? INBOX_ITEMS_SUPERVISOR : INBOX_ITEMS_TUTOR);
        setArea('home');
        onDone?.(dest);
    };

    const handleSignOut = () => {
        homeDrillController.climbTo(0);
        reflectionsDrillController.climbTo(0);
        lessonsDrillController.climbTo(0);
        sessionsDrillController.climbTo(0);
        sessionsSession.reset();
        sessionView.reset();
        setSessionsView(VIEWS[0].key);
        setSessionsRange(RANGES[0].key);
        setSessionsSearch('');
        setSessionsFormat('calendar');
        setSessionsWeek(undefined);
        setClosedSessionTabs([]);
        session.resetSession();
        tutorsSession.resetSession();
        setLessonsFilter('all');
        setCompletionFlag(false);
        setHasLoggedOut(true);
        setSignedIn(false);
        handleInboxClose();
        setReflectionsView('all');
        onSignOut?.();
    };

    const handleSelect = (rowId) => {
        if (currentRole === 'supervisor') {
            if (rowId === 'home') {
                setArea('home');
            } else if (rowId === 'tutors') {
                tutorsSession.handleBackToList();
                setArea('tutors');
            }
            // Unbuilt areas do nothing
            return;
        }

        if (isDrilled) {
            if (area === 'lessons' || currentDrillController.current?.screen === 'lesson') {
                session.handleOpenSection(rowId);
            } else {
                formSidebar?.onSelect?.(rowId);
            }
            return;
        }
        if (rowId === 'home') {
            setCompletionFlag(false);
            setArea('home');
        } else if (rowId === 'sessions') {
            setCompletionFlag(false);
            setArea('sessions');
        } else if (rowId === 'toolkit-reflections') {
            setCompletionFlag(false);
            setArea('reflections');
        } else if (rowId === 'lessons') {
            setCompletionFlag(false);
            setArea('lessons');
        }
        // Unbuilt areas do nothing
    };

    // The session view, in Sessions: from a Sessions row it grows out of the row's action cell, which takes focus back on the way out.
    const openSessionView = (entry, row = null) => {
        const actionCell = row ? rootRef.current?.querySelector(`[data-drill-row="${CSS.escape(String(row.id))}"]`) : null;
        if (area !== 'sessions') {
            setCompletionFlag(false);
            setArea('sessions');
        }
        // From the top of Sessions' stack, whatever was open in it, so Back always lands on Sessions.
        sessionsDrillController.climbTo(0);
        sessionsDrillController.drill(
            { key: 'session', session: sessionViewOf(entry), hasOrigin: Boolean(row) },
            row ? { fromElement: actionCell?.closest('tr') ?? actionCell, originId: row.id } : {}
        );
    };

    // Every way out of the session view lands on Sessions; one opened with no row to return to puts focus on its title.
    const climbOutOfSessionView = (entry) => {
        sessionsDrillController.climb();
        if (!entry.hasOrigin) setFocusSessionsTitle(true);
    };

    // The session view only owns the sidebar when it is the active view in Sessions' drill stack.
    const handleSessionSidebarChange = useCallback((report) => {
        if (sessionsDrillController.current?.key !== 'session') return;
        setFormSidebar(report);
    }, [sessionsDrillController.current?.key]);

    const handleOpenTabSelect = (tab) => {
        if (currentRole === 'supervisor') {
            if (area !== 'tutors') setArea('tutors');
            tutorsSession.handleSelectTab(tab);
        } else {
            openSessionView(tab);
        }
    };

    const handleCloseTab = (tab) => {
        if (currentRole === 'supervisor') {
            tutorsSession.handleCloseTab(tab);
        } else {
            setClosedSessionTabs((ids) => (ids.includes(tab.id) ? ids : [...ids, tab.id]));
        }
    };

    // A tutor's Close all on the Sessions row closes every session tab.
    const handleCloseAllSessionTabs = () => {
        setClosedSessionTabs((ids) => [...new Set([...ids, ...openSessionTabs.map((tab) => tab.id)])]);
    };

    // A reflection opened from a Sessions row: Start reflection, Upload, or a reflected session's read-only open.
    const openSessionReflection = (form, controller) => (row) => {
        // The row grows into the reflection; climbing back out lands on the action cell that opened it.
        const actionCell = rootRef.current?.querySelector(`[data-drill-row="${CSS.escape(String(row.id))}"]`);
        const fromElement = actionCell?.closest('tr') ?? actionCell;
        controller.drill(
            { key: 'form', form, row, session: reflectionSessionOf(row) },
            { fromElement, originId: row.id }
        );
    };

    const topLesson = session.lessonsList.find((l) => l.status === 'in-progress' || (l.progress != null && l.progress > 0 && l.status !== 'done'))
        || session.assignedList?.[0];

    const handleOpenLesson = (lessonId, source, controller) => {
        const opened = session.openLesson(lessonId);
        if (!opened) return;

        // Find origin element by lesson id, falling back to top card
        const lessonRowEl = rootRef.current?.querySelector(`[data-drill-row="${CSS.escape(String(lessonId))}"]`);
        const topCardEl = rootRef.current?.querySelector(`[data-drill-row="${CSS.escape(TOP_CARD)}"]`);

        let fromElement = null;
        let originId = lessonId;

        if (source === 'top') {
            fromElement = topCardEl ?? lessonRowEl;
            originId = TOP_CARD;
        } else {
            fromElement = lessonRowEl ?? topCardEl;
            // LessonsFlow.jsx lines 136-137:
            // const inProgress = lessonsList.find((l) => l.status === 'in-progress' || (l.progress != null && l.progress > 0 && l.status !== 'done'));
            // const isTop = inProgress ? inProgress.id === lessonId : assignedList[0]?.id === lessonId;
            // If the opened lesson is the one currently in progress on the top card, focus returns to Resume on the top card.
            const inProgress = session.lessonsList.find((l) => l.status === 'in-progress' || (l.progress != null && l.progress > 0 && l.status !== 'done'));
            const isTop = inProgress ? inProgress.id === lessonId : session.assignedList[0]?.id === lessonId;
            originId = isTop ? TOP_CARD : lessonId;
        }

        controller.drill(
            { screen: 'lesson', lessonId },
            { fromElement, originId }
        );
    };

    const isDrilledLesson = isDrilled && (area === 'lessons' || currentDrillController.current?.screen === 'lesson');

    const activeId = currentRole === 'supervisor'
        ? (area === 'home' ? 'home' : tutorsSession.sidebarActiveId)
        : (isDrilled
            ? (isDrilledLesson ? session.activeSectionId : (formSidebar?.activeId ?? (area === 'sessions' ? 'sessions' : 'toolkit-reflections')))
            : ({ lessons: 'lessons', reflections: 'toolkit-reflections', sessions: 'sessions' }[area] ?? 'home'));

    const userFirstName = currentAccount?.firstName
        ?? (currentAccount?.name === LOGIN_USER.name ? LOGIN_USER.firstName : currentAccount?.name?.split(' ')[0])
        ?? LOGIN_USER.firstName;

    // The Reflections row counts the reflections the Sessions Earlier group owes.
    const tutorSidebarGroups = useMemo(() => (owedReflections > 0
        ? REFLECTIONS_SIDEBAR_GROUPS.map((group) => ({
            ...group,
            items: group.items.map((item) => (item.id === 'toolkit-reflections'
                ? { ...item, count: owedReflections, countLabel: owedReflectionsLabel(owedReflections) }
                : item)),
        }))
        : REFLECTIONS_SIDEBAR_GROUPS), [owedReflections]);

    const sidebarGroups = currentRole === 'supervisor'
        ? SUPERVISOR_SIDEBAR_GROUPS
        : tutorSidebarGroups;

    const sidebarTabs = currentRole === 'supervisor'
        ? tutorsSession.sidebarTabs
        : { sessions: openSessionTabs };

    return (
        <div ref={(el) => { rootRef.current = el; setHost(el); }} style={{ blockSize: '100%', position: 'relative' }}>
            <AreaStage areaKey={signedIn ? 'signed-in' : 'signed-out'}>
                {signedIn ? (
                    <>
                        {/* The certificate modal covers the whole Frame: the Sidebar and page behind it are inert and hidden from assistive tech. */}
                        {/* So does a Sessions Modal (sign up, call off), drawn in the host after it. */}
                        <div
                            inert={certificateModal.isOpen || sessionsCovered ? true : undefined}
                            aria-hidden={certificateModal.isOpen || sessionsCovered ? true : undefined}
                            style={{ blockSize: '100%' }}
                        >
                            <Frame
                                areaKey={area}
                                sidebarDocked
                                toggleInPage={isDrilled && (currentDrillController.current?.form === 'write' || currentDrillController.current?.form === 'view'
                                    || (currentDrillController.current?.key === 'session' && Boolean(formSidebar?.toggleInPage)))}
                                sidebar={(
                                    <Sidebar
                                        user={currentRole === 'supervisor' ? 'supervisor' : 'tutor'}
                                        storageKey={null}
                                        activeId={activeId}
                                        lessonsLeft={lessonsLeft}
                                        account={currentAccount}
                                        inboxCount={effectiveInboxCount}
                                        isInboxOpen={isInboxOpen}
                                        onInbox={handleInboxToggle}
                                        groups={sidebarGroups}
                                        tabs={sidebarTabs}
                                        onSelect={handleSelect}
                                        onOpenTabSelect={handleOpenTabSelect}
                                        onCloseTab={handleCloseTab}
                                        onCloseAllTabs={currentRole === 'supervisor' ? undefined : handleCloseAllSessionTabs}
                                        onSignOut={handleSignOut}
                                    inner={isDrilled ? formSidebar?.inner : undefined}
                                    onBack={
                                        isDrilled
                                            ? () => {
                                                if (area === 'lessons' || currentDrillController.current?.screen === 'lesson') {
                                                    session.handleExitToLessons();
                                                } else if (area === 'tutors') {
                                                    tutorsSession.drillController.climb();
                                                    onBackToList?.();
                                                } else if (currentDrillController.current?.key === 'session') {
                                                    climbOutOfSessionView(currentDrillController.current);
                                                } else {
                                                    currentDrillController.climb();
                                                }
                                            }
                                            : undefined
                                    }
                                />
                            )}
                        >
                            {area === 'lessons' ? (
                                <DrillStack
                                    controller={lessonsDrillController}
                                    renderView={(entry, controller) => {
                                        if (entry.screen === 'lesson' && session.currentLesson) {
                                            return (
                                                <div data-drill-record data-drill-content style={{ blockSize: '100%' }}>
                                                    <LessonViewBody
                                                        hasOwnFrame={false}
                                                        lesson={session.currentLesson}
                                                        question={session.currentQuestion}
                                                        answer={session.currentAnswer}
                                                        feedbackStatus={session.currentFeedbackStatus}
                                                        feedback={session.currentFeedback}
                                                        feedbackUsed={session.currentFeedbackUsed}
                                                        rating={session.currentRating}
                                                        isReadOnly={session.isReadOnly}
                                                        saved={!session.saveFailed}
                                                        saveFailed={session.saveFailed}
                                                        onSidebarChange={setFormSidebar}
                                                        onAnswerChange={session.handleAnswerChange}
                                                        onGetFeedback={session.handleGetFeedback}
                                                        onSubmitRating={session.handleSubmitRating}
                                                        onRevise={session.handleRevise}
                                                        onNext={session.handleNext}
                                                        onBack={session.handleBack}
                                                        onOpenSection={session.handleOpenSection}
                                                        onSaveAndExit={session.handleSaveAndExit}
                                                        onExitToLessons={session.handleExitToLessons}
                                                    />
                                                </div>
                                            );
                                        }

                                        return (
                                            <LessonsPageBody
                                                lessons={session.lessonsList}
                                                assigned={session.assignedList}
                                                groups={groups}
                                                filter={lessonsFilter}
                                                onFilterChange={setLessonsFilter}
                                                justCompleted={completionFlag}
                                                onDismissFlag={() => setCompletionFlag(false)}
                                                onResume={(id) => handleOpenLesson(id, 'top', controller)}
                                                onStart={(id) => handleOpenLesson(id, topLesson?.id === id ? 'top' : undefined, controller)}
                                                onOpenLesson={(id) => handleOpenLesson(id, 'catalog', controller)}
                                            />
                                        );
                                    }}
                                />
                            ) : area === 'tutors' ? (
                                <TutorsViews
                                    session={tutorsSession}
                                    account={currentAccount}
                                    inboxCount={effectiveInboxCount}
                                    onExport={onExport}
                                    onImportTutorsSuccess={onImportTutorsSuccess}
                                    onInbox={onInbox}
                                    onBackToList={onBackToList}
                                    recordWrapper={(children) => (
                                        <div data-drill-record data-drill-content style={{ blockSize: '100%' }}>
                                            {children}
                                        </div>
                                    )}
                                />
                            ) : area === 'home' ? (
                                currentRole === 'supervisor' ? (
                                    <SupervisorHomePageBody
                                        now={now === DEFAULT_NOW ? SUPERVISOR_DEFAULT_NOW : now}
                                        account={currentAccount}
                                        onCoaching={onCoaching}
                                        onOpenSchedule={onOpenSchedule}
                                        onAction={onAction}
                                    />
                                ) : (
                                    <DrillStack
                                        controller={homeDrillController}
                                        renderView={(entry, controller) => {
                                            if (entry.key === 'form') {
                                                const { row } = entry;
                                                return (
                                                    <div data-drill-record data-drill-content style={{ blockSize: '100%' }}>
                                                        <ReflectionFlowBody
                                                            from="home"
                                                            session={row.session}
                                                            onLeave={() => controller.climb()}
                                                            onSidebarChange={setFormSidebar}
                                                        />
                                                    </div>
                                                );
                                            }

                                            if (entry.screen === 'lesson' && session.currentLesson) {
                                                return (
                                                    <div data-drill-record data-drill-content style={{ blockSize: '100%' }}>
                                                        <LessonViewBody
                                                            hasOwnFrame={false}
                                                            lesson={session.currentLesson}
                                                            question={session.currentQuestion}
                                                            answer={session.currentAnswer}
                                                            feedbackStatus={session.currentFeedbackStatus}
                                                            feedback={session.currentFeedback}
                                                            feedbackUsed={session.currentFeedbackUsed}
                                                            rating={session.currentRating}
                                                            isReadOnly={session.isReadOnly}
                                                            saved={!session.saveFailed}
                                                            saveFailed={session.saveFailed}
                                                            onSidebarChange={setFormSidebar}
                                                            onAnswerChange={session.handleAnswerChange}
                                                            onGetFeedback={session.handleGetFeedback}
                                                            onSubmitRating={session.handleSubmitRating}
                                                            onRevise={session.handleRevise}
                                                            onNext={session.handleNext}
                                                            onBack={session.handleBack}
                                                            onOpenSection={session.handleOpenSection}
                                                            onSaveAndExit={session.handleSaveAndExit}
                                                            onExitToLessons={session.handleExitToLessons}
                                                        />
                                                    </div>
                                                );
                                            }

                                            return (
                                                <HomePageBody
                                                    now={now}
                                                    session={homeSession}
                                                    account={currentAccount}
                                                    todoItems={homeTodoItems}
                                                    onClaimCertificate={certificateModal.claim}
                                                    onOpenSession={() => {
                                                        openSessionView(homeSession);
                                                        onOpenSession?.(homeSession);
                                                    }}
                                                    onJoinZoom={onJoinZoom}
                                                    onBackToSession={onBackToSession}
                                                    onWriteReflection={(item) => {
                                                        const fromElement = rootRef.current?.querySelector(`[data-drill-row="${CSS.escape(String(item.id))}"]`);
                                                        controller.drill(
                                                            { key: 'form', form: 'write', row: item },
                                                            { fromElement, originId: item.id }
                                                        );
                                                    }}
                                                    onStartLesson={(lessonId, item) => {
                                                        const opened = session.openLesson(lessonId);
                                                        if (!opened) return;
                                                        const fromElement = rootRef.current?.querySelector(`[data-drill-row="${CSS.escape(String(item.id))}"]`);
                                                        controller.drill(
                                                            { screen: 'lesson', lessonId },
                                                            { fromElement, originId: item.id }
                                                        );
                                                    }}
                                                />
                                            );
                                        }}
                                    />
                                )
                            ) : area === 'sessions' ? (
                                <SessionsOverlay.Provider value={{ host: sessionsHost, setCovered: setSessionsCovered }}>
                                    <DrillStack
                                        controller={sessionsDrillController}
                                        renderView={(entry, controller) => {
                                            if (entry.screen === 'lesson' && session.currentLesson) {
                                                return (
                                                    <div data-drill-record data-drill-content style={{ blockSize: '100%' }}>
                                                        <LessonViewBody
                                                            hasOwnFrame={false}
                                                            lesson={session.currentLesson}
                                                            question={session.currentQuestion}
                                                            answer={session.currentAnswer}
                                                            feedbackStatus={session.currentFeedbackStatus}
                                                            feedback={session.currentFeedback}
                                                            feedbackUsed={session.currentFeedbackUsed}
                                                            rating={session.currentRating}
                                                            isReadOnly={session.isReadOnly}
                                                            saved={!session.saveFailed}
                                                            saveFailed={session.saveFailed}
                                                            onSidebarChange={setFormSidebar}
                                                            onAnswerChange={session.handleAnswerChange}
                                                            onGetFeedback={session.handleGetFeedback}
                                                            onSubmitRating={session.handleSubmitRating}
                                                            onRevise={session.handleRevise}
                                                            onNext={session.handleNext}
                                                            onBack={session.handleBack}
                                                            onOpenSection={session.handleOpenSection}
                                                            onSaveAndExit={session.handleSaveAndExit}
                                                            onExitToLessons={session.handleExitToLessons}
                                                        />
                                                    </div>
                                                );
                                            }

                                            if (entry.key === 'session') {
                                                return (
                                                    <div data-drill-record data-drill-content style={{ blockSize: '100%' }}>
                                                        <SessionFlowBody
                                                            session={entry.session}
                                                            view={sessionView}
                                                            onLeave={() => climbOutOfSessionView(entry)}
                                                            onLearnMore={(tip) => {
                                                                const lessonId = tip?.learnMore?.id ?? tip?.learnMore?.lessonId;
                                                                if (lessonId) handleOpenLesson(lessonId, 'tip', controller);
                                                            }}
                                                            onSidebarChange={handleSessionSidebarChange}
                                                        />
                                                    </div>
                                                );
                                            }

                                            if (entry.key === 'form') {
                                                const { form, row, session: reflectionSession } = entry;
                                                const shared = {
                                                    from: 'sessions',
                                                    session: reflectionSession,
                                                    onSubmit: () => sessionsSession.reflect(row),
                                                    onLeave: () => controller.climb(),
                                                    onSidebarChange: setFormSidebar,
                                                };
                                                return (
                                                    <div data-drill-record data-drill-content style={{ blockSize: '100%' }}>
                                                        {form === 'view' ? (
                                                            <ReflectionFlowBody
                                                                readOnly
                                                                initialScreen="students"
                                                                initialAnswers={SUBMITTED_REFLECTION_ANSWERS}
                                                                {...shared}
                                                            />
                                                        ) : (
                                                            <ReflectionFlowBody {...shared} />
                                                        )}
                                                    </div>
                                                );
                                            }

                                            return (
                                                <SessionsPageBody
                                                    state={sessionsState}
                                                    session={sessionsSession}
                                                    view={sessionsView}
                                                    onViewChange={setSessionsView}
                                                    range={sessionsRange}
                                                    onRangeChange={setSessionsRange}
                                                    search={sessionsSearch}
                                                    onSearchChange={setSessionsSearch}
                                                    format={sessionsFormat}
                                                    onFormatChange={setSessionsFormat}
                                                    week={sessionsWeek}
                                                    onWeekChange={setSessionsWeek}
                                                    onOpenSession={(row) => openSessionView(row, row)}
                                                    onStartReflection={openSessionReflection('write', controller)}
                                                    onUpload={openSessionReflection('upload', controller)}
                                                    onOpenReflection={openSessionReflection('view', controller)}
                                                />
                                            );
                                        }}
                                    />
                                </SessionsOverlay.Provider>
                            ) : (
                                <DrillStack
                                    controller={reflectionsDrillController}
                                    renderView={(entry, controller) => {
                                        if (entry.key === 'form') {
                                            const { form, row } = entry;
                                            const shared = {
                                                session: row.session,
                                                onLeave: () => controller.climb(),
                                                onSidebarChange: setFormSidebar,
                                            };
                                            const formView = (() => {
                                                if (form === 'write') {
                                                    return <ReflectionFlowBody from="reflections" {...shared} />;
                                                }
                                                if (form === 'explain-absence') {
                                                    return <NoShowFlowBody {...shared} />;
                                                }
                                                if (form === 'report') {
                                                    return <ReportFlowBody {...shared} />;
                                                }
                                                if (form === 'view') {
                                                    return (
                                                        <ReflectionFlowBody
                                                            from="reflections"
                                                            readOnly
                                                            initialScreen="students"
                                                            initialAnswers={SUBMITTED_REFLECTION_ANSWERS}
                                                            {...shared}
                                                        />
                                                    );
                                                }
                                                return null;
                                            })();

                                            return (
                                                <div data-drill-record data-drill-content style={{ blockSize: '100%' }}>
                                                    {formView}
                                                </div>
                                            );
                                        }

                                        return (
                                            <ReflectionsPageBody
                                                state={reflectionsState}
                                                view={reflectionsView}
                                                onViewChange={setReflectionsView}
                                                onOpen={(row, action) => {
                                                    const fromElement = rootRef.current?.querySelector(`[data-drill-row="${CSS.escape(String(row.id))}"]`);
                                                    controller.drill(
                                                        { key: 'form', form: action, row },
                                                        { fromElement, originId: row.id }
                                                    );
                                                }}
                                                onWriteReflection={(firstOwed) => {
                                                    if (!firstOwed) return;
                                                    const fromElement = rootRef.current?.querySelector(`[data-drill-row="${CSS.escape(BANNER)}"]`);
                                                    controller.drill(
                                                        { key: 'form', form: firstOwed.owed, row: firstOwed },
                                                        { fromElement, originId: BANNER }
                                                    );
                                                }}
                                            />
                                        );
                                    }}
                                />
                            )}
                            </Frame>
                        </div>
                        <div ref={setSessionsHost} />
                        <CertificateModal
                            show={certificateModal.isOpen}
                            name={currentAccount?.name}
                            onClose={certificateModal.close}
                        />
                    {host ? (
                        <PanelOverlay
                            isOpen={isInboxOpen}
                            onOpenChange={handleInboxOpenChange}
                            placement="start"
                            label="Inbox"
                            container={host}
                            triggerRef={bellRef}
                        >
                            <Inbox
                                items={inboxItemsState}
                                onMarkAllRead={handleInboxMarkAllRead}
                                onClose={handleInboxClose}
                                onOpenItem={(item) => {
                                    handleInboxClose();
                                    handleSelect(item.area);
                                }}
                            />
                        </PanelOverlay>
                    ) : null}
                </>
                ) : (
                    <LoginFlow
                        role={role}
                        firstName={userFirstName}
                        hasAccepted={hasAccepted}
                        initialScreen={hasLoggedOut ? 'login' : initialScreen}
                        initialNotice={hasLoggedOut ? 'logged-out' : initialNotice}
                        contactHref={contactHref}
                        onDone={handleLoginDone}
                    />
                )}
            </AreaStage>
        </div>
    );
};

AppFlow.propTypes = {
    /** The user's role: tutor or supervisor. */
    role: PropTypes.oneOf(['tutor', 'supervisor']),
    /** Whether agreements were previously accepted. */
    hasAccepted: PropTypes.bool,
    /** Whether the app starts in the signed-in state. */
    initialSignedIn: PropTypes.bool,
    /** Initial area when signed in. */
    initialArea: PropTypes.oneOf(['home', 'reflections', 'sessions', 'lessons', 'tutors']),
    /** Fixed reference now (Date object or ISO string). */
    now: PropTypes.oneOfType([PropTypes.instanceOf(Date), PropTypes.string]),
    /** Session fixture object for Home. */
    homeSession: PropTypes.object,
    /** To do items for the tutor's Home, such as the finished Certified Tutor row whose Claim certificate opens the certificate. */
    homeTodoItems: PropTypes.array,
    /** Handlers for Today card actions. */
    onOpenSession: PropTypes.func,
    onJoinZoom: PropTypes.func,
    onBackToSession: PropTypes.func,
    /** Initial screen for LoginFlow when not signed in. */
    initialScreen: PropTypes.oneOf(['login', 'before-you-start', 'demo']),
    /** Initial screen for Tutors area when starting on a tutor record. */
    initialTutorsScreen: PropTypes.oneOf(['list', 'record']),
    /** Initial notice banner for LoginFlow. */
    initialNotice: PropTypes.oneOf(['none', 'logged-out', 'session-ended']),
    /** Contact help href on Log in. */
    contactHref: PropTypes.string,
    /** Called when login journey completes. */
    onDone: PropTypes.func,
    /** Called when log out completes. */
    onSignOut: PropTypes.func,
    /** Account details for Sidebar. */
    account: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        role: PropTypes.string,
        firstName: PropTypes.string,
    }),
    /** Lessons catalog for LessonsPage and Sidebar badge derivation. */
    lessons: PropTypes.array,
    /** Assigned lessons for LessonsPage and Sidebar badge derivation. */
    assigned: PropTypes.array,
    /** Skill groups for the catalog. */
    groups: PropTypes.array,
    /** Lesson content by lesson ID. */
    lessonContent: PropTypes.object,
    /** Default free-text answer string. */
    defaultAnswer: PropTypes.string,
    /** Async handler providing feedback for an answer. */
    getFeedback: PropTypes.func,
    /** Outcome when Save and exit is chosen. */
    saveOutcome: PropTypes.oneOf(['success', 'failure']),
    /** Handler called when an unmapped lesson identifier is opened. */
    onLessonUnavailable: PropTypes.func,
    /** Handler called when a lesson is completed. */
    onLessonDone: PropTypes.func,
    /** Handler called when exiting a lesson back to Lessons. */
    onLessonExit: PropTypes.func,
    /** Handler called on feedback error. */
    onFeedbackError: PropTypes.func,
    /** State for ReflectionsPageBody ('owed' or 'caughtUp'). */
    reflectionsState: PropTypes.oneOf(['owed', 'caughtUp']),
    /** Which drawn state Sessions opens in (`open`, `earlier`, `uploadStopped`...); its Earlier group's owed reflections are what the Reflections row counts. */
    sessionsState: PropTypes.oneOf(Object.keys(SESSIONS_PAGE)),
    /** The session tabs open under the Sidebar Sessions row at sign-in, each `{ id, label, tooltip }`; defaults to today's session. */
    sessionTabs: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
        tooltip: PropTypes.string,
    })),
    /** Inbox notification count for Sidebar. */
    inboxCount: PropTypes.number,
    /** Notifications bell click handler. */
    onInbox: PropTypes.func,
    /** Tutors roster list. */
    tutors: PropTypes.arrayOf(PropTypes.object),
    /** Map of tutor identifier to detailed record. */
    records: PropTypes.objectOf(PropTypes.object),
    /** Initial active tutor ID when drilled into record. */
    initialActiveTutorId: PropTypes.string,
    /** Callback when a tutor record is opened. */
    onOpenTutor: PropTypes.func,
    /** Callback when returning from record to list. */
    onBackToList: PropTypes.func,
    /** Callback when a single tutor is reminded. */
    onRemind: PropTypes.func,
    /** Callback when selected tutors are reminded. */
    onRemindSelected: PropTypes.func,
    /** Callback when an export is triggered. */
    onExport: PropTypes.func,
    /** Callback when profile changes are saved. */
    onSaveProfile: PropTypes.func,
    /** Callback when a tutor is removed. */
    onRemoveTutor: PropTypes.func,
    /** Callback when a new tutor is added. */
    onAddTutorsSuccess: PropTypes.func,
    /** Callback when multiple tutors are imported. */
    onImportTutorsSuccess: PropTypes.func,
    /** Outcome when saving profile. */
    saveProfileOutcome: PropTypes.oneOf(['success', 'failure', 'fail-first']),
    /** Outcome when removing tutor. */
    removeOutcome: PropTypes.oneOf(['success', 'failure', 'fail-first']),
    /** Outcome when reminding tutors. */
    remindOutcome: PropTypes.oneOf(['sent', 'failed', 'fail-first']),
    /** Callback when Coaching is opened in supervisor Home. */
    onCoaching: PropTypes.func,
    /** Callback when Open schedule is clicked in supervisor Home. */
    onOpenSchedule: PropTypes.func,
    /** Callback when an action is triggered in supervisor To do. */
    onAction: PropTypes.func,
};

export default AppFlow;
