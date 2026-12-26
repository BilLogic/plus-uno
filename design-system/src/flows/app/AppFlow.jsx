import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Sidebar, AreaStage, DrillStack, Frame, PanelOverlay, useDrillStack } from '@/components';

import { LOGIN_USER } from '../login/fixtures.js';
import LoginFlow from '../login/LoginFlow.jsx';
import { reflectionSessionOf, sessionViewOf, SESSIONS_PAGE, todaysSessionsWith, TUTOR_SESSIONS } from '../toolkit/fixtures.js';
import { BANNER, ReflectionsPageBody, REFLECTIONS_SIDEBAR_GROUPS } from '../toolkit/reflections/ReflectionsPage.jsx';
import {
    owedReflectionsLabel, owedReflectionsOf, RANGES, SessionsPageBody, todaysSessionTabs, useSessionsSession, VIEWS,
} from '../toolkit/sessions/SessionsPage.jsx';
import { FrameOverlay } from '../shared/FrameOverlay.jsx';
import { ReflectionFlowBody } from '../toolkit/reflection/ReflectionFlow.jsx';
import { SessionFlowBody } from '../toolkit/session/SessionFlow.jsx';
import { LED_SESSIONS } from '../toolkit/session/leadFixtures.js';
import useSessionView from '../toolkit/session/useSessionView.js';
import { NoShowFlowBody } from '../toolkit/no-show/NoShowFlow.jsx';
import { MISSED_TAGS } from '../shared/missedSessions.js';
import useReflectionsList from '../toolkit/reflections/useReflectionsList.js';
import useSessionForms from '../toolkit/useSessionForms.js';
import SubmitFailedFlags from '../toolkit/SubmitFailedFlags.jsx';
import { deriveLessonsCount, LessonsPageBody } from '../training/lessons/LessonsPage.jsx';
import { TOP_CARD } from '../training/lessons/LessonsTopCard.jsx';
import { LessonViewBody } from '../training/lessons/LessonView.jsx';
import { SKILL_GROUPS } from '../training/lessons/fixtures.js';
import { DRAWN_ANSWER, JOURNEY_LESSON_CONTENT } from '../training/lessons/lessonFixtures.js';
import useLessonSession from '../training/lessons/useLessonSession.js';
import ClipsViews from '../training/clips/ClipsViews.jsx';
import useClipsSession, { useClipsFocus } from '../training/clips/useClipsSession.jsx';
import { CLIPS } from '../training/clips/fixtures.js';

import { HomePageBody } from '../home/HomePage.jsx';
import { ProfilePageBody } from '../home/profile/ProfilePage.jsx';
import { FULL_PROFILE } from '../home/profile/fixtures.js';
import useProfile from '../home/profile/useProfile.js';
import { SupervisorHomePageBody } from '../home/SupervisorHomePage.jsx';
import { DEFAULT_NOW, INBOX_ITEMS_LEAD, INBOX_ITEMS_SUPERVISOR, INBOX_ITEMS_TUTOR, LEAD_ACCOUNT, LEAD_STUDENTS, SUPERVISOR_ACCOUNT, SUPERVISOR_DEFAULT_NOW, TUTOR } from '../home/fixtures.js';
import { homeSessionOf } from '../home/homeSession.js';
import InboxPanel from '../home/InboxPanel.jsx';
import useInbox from '../home/useInbox.js';
import CertificateModal from '../home/CertificateModal.jsx';
import useCertificateModal from '../home/useCertificateModal.js';

import { MY_TUTORS } from '../admin/tutors/fixtures.js';
import useTutorsSession from '../admin/tutors/useTutorsSession.js';
import TutorsViews from '../admin/tutors/TutorsViews.jsx';
import { CoachingPageBody } from '../admin/coaching/CoachingPage.jsx';
import { COACHING_TODAY, SCOPE_OPTIONS, SCOPES } from '../admin/coaching/fixtures.js';
import { SessionsPageBody as AdminSessionsPageBody } from '../admin/sessions/SessionsPage.jsx';
import { StudentsPageBody } from '../admin/students/StudentsPage.jsx';
import { RESEARCHER_ACCOUNT } from '../research/ai-accuracy/fixtures.js';
import { AiAccuracyView } from '../research/ai-accuracy/AiAccuracyView.jsx';
import ResearchWork from './ResearchWork.jsx';
import SupervisorWork from './SupervisorWork.jsx';

/** Home shows the newest clips; See all opens the library. */
const HOME_CLIPS = CLIPS.slice(0, 3);

/** The patterns the Connected App follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Navigation'];

/** What each role starts from: its account, its Inbox and where Log in lands. */
const ROLES = {
    tutor: { account: TUTOR, inbox: INBOX_ITEMS_TUTOR, landing: 'home' },
    supervisor: { account: SUPERVISOR_ACCOUNT, inbox: INBOX_ITEMS_SUPERVISOR, landing: 'home' },
    // No board draws a researcher's Home, so Log in lands on their one page and the Sidebar has no Home row.
    researcher: { account: RESEARCHER_ACCOUNT, inbox: [], landing: 'ai-accuracy' },
};
const [LED_SESSION] = Object.values(LED_SESSIONS);
const LED_TUTORS = LED_SESSION.tutors;
/** A tutor who leads today's session: every page is a tutor's, and that session opens as its lead. */
const LEAD = {
    account: LEAD_ACCOUNT,
    inbox: INBOX_ITEMS_LEAD,
    landing: 'home',
    sessions: LED_SESSIONS,
    home: {
        isLead: true,
        students: LEAD_STUDENTS,
        studentsTitle: `${LEAD_STUDENTS.length} students in your group`,
        studentsMoreCount: 0,
        tutorRoster: {
            title: 'Tutor roster',
            filledCount: LED_TUTORS.length,
            totalCount: LED_TUTORS.length,
            tutors: LED_TUTORS,
        },
    },
};
const ROLE_AT = { 'Home as a supervisor': 'supervisor', 'AI accuracy': 'researcher' };

/**
 * Connected app: hosts the built Flows under a single Frame.
 *
 * Runs LoginFlow unchanged first; when LoginFlow completes with onDone,
 * enters the app. A tutor lands on Home; a supervisor lands on Home; a
 * researcher lands on AI accuracy.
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
 * Home reads the same session: its Today card and Next 5 days follow what
 * was taken, signed up for, called off, undone or withdrawn in Sessions.
 *
 * Clips keeps what the tutor saved, liked, wrote and started to suggest here
 * too. A clip on Home opens in Clips, and Back from it lands on the library.
 *
 * Open session on Sessions (its button or the school's name), Home's Today
 * card and a tutor's session tab all open the session view in Sessions, each
 * on the session it names;
 * Back and Save and exit return to Sessions. What the tutor did in each
 * session is kept here until Log out, and so is what they wrote in a
 * reflection, a report or an explained absence they left before sending.
 *
 * A lead tutor (`role="lead"`) has a tutor's pages. Home says they lead and
 * lists the tutors they lead, and today's session opens with Roster and
 * Assignments.
 *
 * A supervisor's work in Admin is held by `SupervisorWork` until Log out: what
 * they decided on Home, in Coaching and in Sessions agrees everywhere, and the
 * Sidebar counts what still waits.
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
    now: givenNow,
    homeSession,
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
    onSubmitForm,
    onSaveMyProfile,
}) => {
    const isLead = role === 'lead';
    const [currentRole, setCurrentRole] = useState(isLead ? 'tutor' : role);
    const starts = (of) => (isLead && of === 'tutor' ? LEAD : ROLES[of]);
    const { account: roleAccount, inbox: roleInbox, sessions: ledSessions, home: leadHome } = starts(currentRole);
    // A state drawn on another day has its own "now", as on Sessions.
    const now = givenNow ?? SESSIONS_PAGE[sessionsState].now ?? DEFAULT_NOW;

    const defaultInitialArea = 'home';
    const [signedIn, setSignedIn] = useState(initialSignedIn);
    const [area, setArea] = useState(initialArea ?? defaultInitialArea);
    const [hasLoggedOut, setHasLoggedOut] = useState(false);
    const [formSidebar, setFormSidebar] = useState(null);
    const reflectionsList = useReflectionsList();
    // What the tutor wrote about a session, in whichever area they opened the form.
    const sessionForms = useSessionForms({ onSend: onSubmitForm });
    // Missed sessions decided this visit, by record id: Home and the tutor's page read the same ones.
    const profile = useProfile({ initialValues: FULL_PROFILE, onSave: onSaveMyProfile });
    const [missedDecisions, setMissedDecisions] = useState({});
    const decideMissed = (record, outcome) => setMissedDecisions((all) => ({ ...all, [record.id]: outcome }));
    const [lessonsFilter, setLessonsFilter] = useState('all');
    const [completionFlag, setCompletionFlag] = useState(false);
    const [sessionsView, setSessionsView] = useState(VIEWS[0].key);
    const [sessionsRange, setSessionsRange] = useState(RANGES[0].key);
    const [sessionsSearch, setSessionsSearch] = useState('');
    // The Schedule's format and the Calendar's week: the week is unset until the tutor moves it, so it opens on today's.
    const [sessionsFormat, setSessionsFormat] = useState('calendar');
    const [sessionsWeek, setSessionsWeek] = useState(undefined);
    const [closedSessionTabs, setClosedSessionTabs] = useState([]);
    const [modalHost, setModalHost] = useState(null);

    const rootRef = useRef(null);

    const currentAccount = account ?? roleAccount;

    const {
        open: isInboxOpen,
        items: inboxItemsState,
        inboxCount: effectiveInboxCount,
        host,
        setHost,
        bellRef,
        handleToggle: handleInboxToggle,
        handleClose: handleInboxClose,
        handleOpenChange: handleInboxOpenChange,
        handleMarkAllRead: handleInboxMarkAllRead,
        handleMarkRead: handleInboxMarkRead,
        resetInbox,
    } = useInbox({
        onInbox,
        defaultItems: roleInbox,
        inboxCount,
    });

    const certificateModal = useCertificateModal();

    const homeDrillController = useDrillStack({ key: 'home' });
    const reflectionsDrillController = useDrillStack({ key: 'reflections' });
    const lessonsDrillController = useDrillStack({ key: 'lessons' });
    const sessionsDrillController = useDrillStack({ key: 'sessions' });
    const sessionsSession = useSessionsSession(SESSIONS_PAGE[sessionsState], { didNotHappen: sessionForms.didNotHappen, missed: sessionForms.missed });
    // Home's day is read from Sessions on every render, never kept beside it.
    const homeDay = homeSession ?? homeSessionOf(sessionsSession, now);
    // Joined into a string so `useMemo` tracks the ids themselves, not the new array each render builds.
    const todaysIds = (homeDay.sessions ?? []).map((s) => s.id).join(' ');
    const todaysSessions = useMemo(() => todaysSessionsWith(todaysIds.split(' ').map((id) => ({ id }))), [todaysIds]);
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

    const clipsSession = useClipsSession({ account: currentAccount });
    useClipsFocus(clipsSession.controller, rootRef);

    const currentDrillController = area === 'lessons'
        ? lessonsDrillController
        : area === 'clips'
        ? clipsSession.controller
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
    // Profile has nothing to drill into, whatever is open in another area.
    const isDrilled = area !== 'profile' && currentDrillController.depth > 0;
    // An open clip keeps the app's own Sidebar: only a form or a lesson lists its steps there.
    const isSidebarInner = isDrilled && !(area === 'clips' && currentDrillController.current?.key === 'clip');

    useEffect(() => {
        const isDeeper = currentDrillController.depth > prevDepthRef.current;
        prevDepthRef.current = currentDrillController.depth;

        if (isDeeper) {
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
        const nextRole = ROLE_AT[dest] ?? 'tutor';
        setCurrentRole(nextRole);
        resetInbox(starts(nextRole).inbox);
        setArea(starts(nextRole).landing);
        onDone?.(dest);
    };

    const doSignOut = () => {
        homeDrillController.climbTo(0);
        reflectionsDrillController.climbTo(0);
        lessonsDrillController.climbTo(0);
        sessionsDrillController.climbTo(0);
        clipsSession.reset();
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
        reflectionsList.reset();
        sessionForms.reset();
        profile.reset();
        setMissedDecisions({});
        onSignOut?.();
    };

    const handleSignOut = () => {
        if (currentRole === 'supervisor' && tutorsSession.isRecordDirty && area === 'tutors') {
            tutorsSession.confirmLeave(doSignOut);
            return;
        }
        doSignOut();
    };

    // A supervisor's move to another area asks first when a tutor's record has unsaved edits.
    const leaveFor = (next) => {
        if (tutorsSession.isRecordDirty && area === 'tutors') {
            tutorsSession.confirmLeave(() => setArea(next));
            return;
        }
        setArea(next);
    };

    const handleSelect = (rowId) => {
        // A researcher has one page so far.
        if (currentRole === 'researcher') return;
        if (currentRole === 'supervisor') {
            if (rowId === 'home' || rowId === 'coaching' || rowId === 'admin-sessions' || rowId === 'admin-students') {
                leaveFor(rowId);
                return;
            }
            if (rowId === 'tutors') {
                tutorsSession.handleBackToList();
                setArea('tutors');
                return;
            }
            // Unbuilt areas do nothing
            return;
        }

        if (isSidebarInner) {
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
        } else if (rowId === 'clips') {
            setCompletionFlag(false);
            clipsSession.openLibrary();
            setArea('clips');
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

    // The session Home shows, by its id: its row in Sessions when it has one.
    const openHomeSession = (shown) => {
        const row = Object.values(sessionsSession.mine).flat().flatMap((week) => week.rows).find((r) => r.id === shown.id);
        openSessionView(row ?? shown);
    };

    // A form's session switcher opens the session picked, as the session view does. The form's draft stays in `sessionForms`.
    const switchSession = (id) => {
        // The form's area is left at its list, so coming back to it does not open the form again.
        reflectionsDrillController.climbTo(0);
        homeDrillController.climbTo(0);
        openHomeSession(TUTOR_SESSIONS.find((s) => s.id === id) ?? { id });
    };

    // Every way out of the session view lands on Sessions; one opened with no row to return to puts focus on its title.
    const climbOutOfSessionView = (entry) => {
        sessionsDrillController.climb();
        if (!entry.hasOrigin) setFocusSessionsTitle(true);
    };

    // The callback's change of identity is what makes the session view report its Sidebar again on return.
    const sessionViewOnTop = sessionsDrillController.current?.key === 'session';
    const handleSessionSidebarChange = useCallback((report) => {
        if (!sessionViewOnTop) return;
        setFormSidebar(report);
    }, [sessionViewOnTop]);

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

    const renderLessonView = () => (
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
                readOnly={session.isReadOnly}
                saved={session.saved}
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

    // A clip's lesson, by its title: opens in Lessons, or at the Lessons list when it has no content yet.
    const openClipLesson = (title) => {
        const lesson = session.lessonsList.find((l) => l.title === title) ?? session.assignedList.find((l) => l.title === title);
        setCompletionFlag(false);
        setArea('lessons');
        lessonsDrillController.climbTo(0);
        if (lesson && session.openLesson(lesson.id)) lessonsDrillController.drill({ screen: 'lesson', lessonId: lesson.id }, { originId: lesson.id });
    };
    const openLessonsOf = () => {
        setCompletionFlag(false);
        lessonsDrillController.climbTo(0);
        setLessonsFilter('all');
        setArea('lessons');
    };

    const isDrilledLesson = isDrilled && (area === 'lessons' || currentDrillController.current?.screen === 'lesson');

    const activeId = currentRole !== 'tutor'
        ? (area === 'tutors' ? tutorsSession.sidebarActiveId : area)
        : (isSidebarInner
            ? (isDrilledLesson ? session.activeSectionId : (formSidebar?.activeId ?? ({ sessions: 'sessions', clips: 'clips' }[area] ?? 'toolkit-reflections')))
            : ({ lessons: 'lessons', clips: 'clips', reflections: 'toolkit-reflections', sessions: 'sessions' }[area] ?? (area === 'profile' ? null : 'home')));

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

    const sidebarTabs = {
        tutor: { sessions: openSessionTabs },
        supervisor: tutorsSession.sidebarTabs,
    }[currentRole];

    const openTutorNamed = (name) => {
        const [firstName, ...rest] = name.split(' ');
        const tutor = tutorsSession.tutorsList.find((t) => t.name === name);
        setArea('tutors');
        tutorsSession.handleOpenTutor(tutor?.id ?? { name, firstName, lastName: rest.join(' ') });
    };

    // A supervisor's work in Admin, and a researcher's, lives from Log in to Log out, above the areas.
    const Work = { supervisor: SupervisorWork, researcher: ResearchWork }[currentRole];
    const withWork = (draw) => (Work ? <Work account={currentAccount}>{draw}</Work> : draw(null));

    return (
        <div ref={(el) => { rootRef.current = el; setHost(el); }} style={{ blockSize: '100%', position: 'relative' }}>
            <AreaStage areaKey={signedIn ? 'signed-in' : 'signed-out'} style={{ blockSize: '100%' }}>
                {signedIn ? withWork((work) => (
                    <>
                        {/* The certificate Modal, and an area's own (sign up, call off, add tutors, remove a tutor), draw after the Frame and cover all of it. */}
                        <div style={{ blockSize: '100%' }}>
                            <Frame
                                areaKey={area}
                                sidebarDocked
                                toggleInPage={isDrilled && (currentDrillController.current?.form === 'write' || currentDrillController.current?.form === 'view'
                                    || (currentDrillController.current?.key === 'session' && Boolean(formSidebar?.toggleInPage)))}
                                sidebar={(
                                    <Sidebar
                                        // A researcher's rows are the Sidebar's only rows, so no role adds its own.
                                        user={currentRole === 'researcher' ? undefined : currentRole}
                                        storageKey={null}
                                        activeId={activeId}
                                        lessonsLeft={lessonsLeft}
                                        account={currentAccount}
                                        inboxCount={effectiveInboxCount}
                                        inboxOpen={isInboxOpen}
                                        onInbox={handleInboxToggle}
                                        groups={work ? work.groups : tutorSidebarGroups}
                                        tabs={sidebarTabs}
                                        onSelect={handleSelect}
                                        onOpenTabSelect={handleOpenTabSelect}
                                        onCloseTab={handleCloseTab}
                                        onCloseAllTabs={currentRole === 'tutor' ? handleCloseAllSessionTabs : undefined}
                                        onProfile={currentRole === 'tutor' ? () => setArea('profile') : undefined}
                                        onSignOut={handleSignOut}
                                    inner={isSidebarInner ? formSidebar?.inner : undefined}
                                    onBack={
                                        isSidebarInner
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
                                    {...(area === 'coaching' || area === 'admin-sessions' ? work?.inside : undefined)}
                                />
                            )}
                        >
                            {area === 'profile' ? (
                                <ProfilePageBody account={currentAccount} profile={profile} />
                            ) : area === 'lessons' ? (
                                <DrillStack
                                    controller={lessonsDrillController}
                                    renderView={(entry, controller) => {
                                        if (entry.screen === 'lesson' && session.currentLesson) {
                                            return renderLessonView();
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
                                                onOpenClips={(competency) => {
                                                    clipsSession.openLibrary(competency);
                                                    setArea('clips');
                                                }}
                                            />
                                        );
                                    }}
                                />
                            ) : area === 'clips' ? (
                                <FrameOverlay.Provider value={modalHost}>
                                    <ClipsViews session={clipsSession} onOpenLesson={openClipLesson} onOpenLessons={openLessonsOf} onSidebarChange={setFormSidebar} />
                                </FrameOverlay.Provider>
                            ) : area === 'tutors' ? (
                                <FrameOverlay.Provider value={modalHost}>
                                    <TutorsViews
                                        session={tutorsSession}
                                        missedDecisions={missedDecisions}
                                        onDecideMissed={decideMissed}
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
                                </FrameOverlay.Provider>
                            ) : area === 'coaching' && work ? (
                                <FrameOverlay.Provider value={host}>
                                    <CoachingPageBody
                                        coaching={work.coaching}
                                        scopes={SCOPES}
                                        scopeOptions={SCOPE_OPTIONS}
                                        today={COACHING_TODAY}
                                        defaultTab={work.coachingTab}
                                        onTabChange={work.setCoachingTab}
                                        host={host}
                                        onSidebarChange={work.setInside}
                                        onOpenEscalation={(escalation) => {
                                            work.sessions.openIn('escalations', escalation.id);
                                            setArea('admin-sessions');
                                        }}
                                    />
                                </FrameOverlay.Provider>
                            ) : area === 'admin-sessions' && work ? (
                                <FrameOverlay.Provider value={host}>
                                    <AdminSessionsPageBody
                                        admin={work.sessions}
                                        host={host}
                                        onSidebarChange={work.setInside}
                                        onOpenTutor={(picked) => openTutorNamed(picked.name ?? picked)}
                                        onJoinZoom={onJoinZoom}
                                    />
                                </FrameOverlay.Provider>
                            ) : area === 'admin-students' && work ? (
                                <FrameOverlay.Provider value={host}>
                                    <StudentsPageBody session={work.students} host={host} onExport={onExport} />
                                </FrameOverlay.Provider>
                            ) : area === 'ai-accuracy' && work ? (
                                <FrameOverlay.Provider value={host}>
                                    <AiAccuracyView session={work.research} host={host} />
                                </FrameOverlay.Provider>
                            ) : area === 'home' ? (
                                currentRole === 'supervisor' ? (
                                    <SupervisorHomePageBody
                                        now={now === DEFAULT_NOW ? SUPERVISOR_DEFAULT_NOW : now}
                                        account={currentAccount}
                                        onCoaching={() => {
                                            work.setCoachingTab('flags');
                                            setArea('coaching');
                                            onCoaching?.();
                                        }}
                                        onOpenSchedule={() => {
                                            work.sessions.go('schedule');
                                            setArea('admin-sessions');
                                            onOpenSchedule?.();
                                        }}
                                        callOffs={work.homeCallOffs}
                                        onDecide={work.decideOnHome}
                                        onMakeLead={work.makeLeadOnHome}
                                        onAction={(action, item) => {
                                            const tab = { 'review-flags': 'flags', 'prep-debrief': 'debrief' }[action];
                                            if (tab) {
                                                work.setCoachingTab(tab);
                                                setArea('coaching');
                                            }
                                            onAction?.(action, item);
                                        }}
                                        panelContainer={modalHost}
                                        missedDecisions={missedDecisions}
                                        onDecideMissed={decideMissed}
                                        onOpenTutor={(picked) => {
                                            // A session report names its tutor's record; other Panels on Home don't yet.
                                            if (!picked.tutorId) return;
                                            setArea('tutors');
                                            tutorsSession.handleOpenTutor(picked.tutorId);
                                        }}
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
                                                            {...sessionForms.propsOf('write', row.session?.id ?? row.id)}
                                                            session={row.session}
                                                            onLeave={() => controller.climb()}
                                                            onSwitchSession={switchSession}
                                                            onSidebarChange={setFormSidebar}
                                                        />
                                                    </div>
                                                );
                                            }

                                            if (entry.screen === 'lesson' && session.currentLesson) {
                                                return renderLessonView();
                                            }

                                            return (
                                                <HomePageBody
                                                    {...leadHome}
                                                    now={now}
                                                    session={homeDay}
                                                    account={currentAccount}
                                                    todoItems={homeTodoItems}
                                                    clips={HOME_CLIPS}
                                                    onSeeAllClips={() => {
                                                        clipsSession.openLibrary();
                                                        setArea('clips');
                                                    }}
                                                    onSelectClip={(clip) => {
                                                        clipsSession.openFromOutside(clip.id);
                                                        setArea('clips');
                                                    }}
                                                    onClaimCertificate={certificateModal.claim}
                                                    onOpenSession={(shown) => {
                                                        openHomeSession(shown);
                                                        onOpenSession?.(shown);
                                                    }}
                                                    onJoinZoom={onJoinZoom}
                                                    onBackToSession={(shown) => {
                                                        openHomeSession(shown);
                                                        onBackToSession?.(shown);
                                                    }}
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
                                <FrameOverlay.Provider value={modalHost}>
                                    <DrillStack
                                        controller={sessionsDrillController}
                                        renderView={(entry, controller) => {
                                            if (entry.screen === 'lesson' && session.currentLesson) {
                                                return renderLessonView();
                                            }

                                            if (entry.key === 'session') {
                                                return (
                                                    <div data-drill-record data-drill-content style={{ blockSize: '100%' }}>
                                                        <SessionFlowBody
                                                            session={entry.session}
                                                            sessions={todaysSessions}
                                                            view={sessionView}
                                                            leads={ledSessions}
                                                            now={now}
                                                            onJoinZoom={onJoinZoom}
                                                            onLeave={() => climbOutOfSessionView(entry)}
                                                            onLearnMore={(tip) => {
                                                                const lessonId = tip?.learnMore?.lessonId;
                                                                if (!lessonId) return;
                                                                const opened = session.openLesson(lessonId);
                                                                if (!opened) return;
                                                                const fromElement = rootRef.current?.querySelector(`[data-drill-row="${CSS.escape(String(tip.id))}"]`);
                                                                controller.drill(
                                                                    { screen: 'lesson', lessonId },
                                                                    { fromElement, originId: tip.id }
                                                                );
                                                            }}
                                                            onSidebarChange={handleSessionSidebarChange}
                                                        />
                                                    </div>
                                                );
                                            }

                                            if (entry.key === 'form') {
                                                const { form, row, session: reflectionSession } = entry;
                                                // A missed session's row opens what was sent about it, not a reflection.
                                                if (MISSED_TAGS[row.reflection]) {
                                                    return (
                                                        <div data-drill-record data-drill-content style={{ blockSize: '100%' }}>
                                                            <NoShowFlowBody
                                                                {...sessionForms.propsOf('explain-absence', reflectionSession.id, undefined, row.explanation)}
                                                                decision={row.reflection}
                                                                session={reflectionSession}
                                                                onLeave={() => controller.climb()}
                                                                onSwitchSession={switchSession}
                                                                onSidebarChange={setFormSidebar}
                                                            />
                                                        </div>
                                                    );
                                                }
                                                return (
                                                    <div data-drill-record data-drill-content style={{ blockSize: '100%' }}>
                                                        <ReflectionFlowBody
                                                            from="sessions"
                                                            {...sessionForms.propsOf(form, reflectionSession.id, () => sessionsSession.reflect(row))}
                                                            session={reflectionSession}
                                                            onLeave={() => controller.climb()}
                                                            onSwitchSession={switchSession}
                                                            onSidebarChange={setFormSidebar}
                                                        />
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
                                </FrameOverlay.Provider>
                            ) : (
                                <DrillStack
                                    controller={reflectionsDrillController}
                                    renderView={(entry, controller) => {
                                        if (entry.key === 'form') {
                                            const { form, row } = entry;
                                            const shared = {
                                                ...sessionForms.propsOf(form, row.session?.id ?? row.id, undefined, row.report ?? row.explanation),
                                                session: row.session,
                                                onLeave: () => controller.climb(),
                                                onSwitchSession: switchSession,
                                                onSidebarChange: setFormSidebar,
                                            };
                                            const formView = (() => {
                                                if (form === 'write' || form === 'view') {
                                                    return <ReflectionFlowBody from="reflections" {...shared} />;
                                                }
                                                if (form === 'explain-absence') {
                                                    return <NoShowFlowBody {...shared} decision={row.missed} />;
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
                                                {...reflectionsList.listProps}
                                                listed={sessionForms.listed}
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
                            <SubmitFailedFlags failures={sessionForms.failures} />
                        </div>
                        <div ref={setModalHost} />
                        <CertificateModal
                            show={certificateModal.isOpen}
                            name={currentAccount?.name}
                            onClose={certificateModal.close}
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
                                items={inboxItemsState}
                                onMarkAllRead={handleInboxMarkAllRead}
                                onMarkRead={handleInboxMarkRead}
                                onClose={handleInboxClose}
                                onOpenItem={(item) => {
                                    handleInboxMarkRead(item.id);
                                    handleInboxClose();
                                    if (item.area === 'admin-sessions' && item.tab) work?.sessions.go(item.tab);
                                    if (item.area === 'admin-students' && item.tab) work?.students.setTab(item.tab);
                                    handleSelect(item.area);
                                }}
                            />
                        </PanelOverlay>
                    ) : null}
                </>
                )) : (
                    <LoginFlow
                        role={isLead ? 'tutor' : role}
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
    /** The user's role: tutor, supervisor or researcher, or lead: a tutor who leads today's session. */
    role: PropTypes.oneOf(['tutor', 'lead', 'supervisor', 'researcher']),
    /** Whether agreements were previously accepted. */
    hasAccepted: PropTypes.bool,
    /** Whether the app starts in the signed-in state. */
    initialSignedIn: PropTypes.bool,
    /** Initial area when signed in. */
    initialArea: PropTypes.oneOf(['home', 'reflections', 'sessions', 'lessons', 'clips', 'tutors', 'profile', 'coaching', 'admin-sessions', 'admin-students', 'ai-accuracy']),
    /** Home's fixed "now" (Date object or ISO string). Defaults to the day the Sessions state is drawn on. */
    now: PropTypes.oneOfType([PropTypes.instanceOf(Date), PropTypes.string]),
    /** A day drawn for Home by hand, in place of the one read from Sessions; Home then no longer follows Sessions. */
    homeSession: PropTypes.object,
    /** To do items for the tutor's Home, such as the finished Certified Tutor row whose Claim certificate opens the certificate. */
    homeTodoItems: PropTypes.array,
    /** Today card actions, each called with the session the card shows. */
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
    /** Called when a tutor saves a section of their own Profile, with the section and its answers; may return a promise. */
    onSaveMyProfile: PropTypes.func,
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
    /** Sends a reflection or absence form: called with the form, the session's id and the answers. Return a promise and the form waits for it, and says when it fails. */
    onSubmitForm: PropTypes.func,
};

export default AppFlow;
