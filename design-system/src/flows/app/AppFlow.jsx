import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Sidebar } from '@/components';
import { AreaStage, DrillStack, Frame, useDrillStack } from '@/templates';

import { LOGIN_USER } from '../login/fixtures.js';
import LoginFlow from '../login/LoginFlow.jsx';
import { BANNER, ReflectionsPageBody, REFLECTIONS_SIDEBAR_GROUPS, REFLECTIONS_SIDEBAR_TABS } from '../toolkit/reflections/ReflectionsPage.jsx';
import { ReflectionFlowBody } from '../toolkit/reflection/ReflectionFlow.jsx';
import { SUBMITTED_REFLECTION_ANSWERS } from '../toolkit/reflection/ReflectionFlow.fixtures.js';
import { NoShowFlowBody } from '../toolkit/no-show/NoShowFlow.jsx';
import { ReportFlowBody } from '../toolkit/report/ReportFlow.jsx';
import { deriveLessonsCount, LessonsPageBody } from '../training/lessons/LessonsPage.jsx';
import { TOP_CARD } from '../training/lessons/LessonsTopCard.jsx';
import { LessonViewBody } from '../training/lessons/LessonView.jsx';
import { SKILL_GROUPS } from '../training/lessons/fixtures.js';
import { DRAWN_ANSWER, JOURNEY_LESSON_CONTENT } from '../training/lessons/lessonFixtures.js';
import useLessonSession from '../training/lessons/useLessonSession.js';

/** The patterns the Connected App follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Navigation'];

/**
 * Connected app: hosts the built Flows under a single Frame.
 *
 * Runs LoginFlow unchanged first; when LoginFlow completes with onDone,
 * enters the app. A tutor lands on Reflections.
 *
 * Inside the app there is exactly one Frame and one Sidebar, owned by AppFlow,
 * which stay mounted across area changes. Moving between areas uses the Go to
 * another area fade via Frame's areaKey.
 *
 * Moving between Log in and the app uses the same Go to another area fade via
 * AreaStage keyed on signed-out vs signed-in.
 */
const AppFlow = ({
    role = 'tutor',
    hasAccepted = false,
    initialSignedIn = false,
    initialArea = 'reflections',
    initialScreen = 'login',
    initialNotice = 'none',
    contactHref = '#contact',
    onDone,
    account,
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
    inboxCount,
    onInbox = () => {},
}) => {
    const [signedIn, setSignedIn] = useState(initialSignedIn);
    const [area, setArea] = useState(initialArea);
    const [hasLoggedOut, setHasLoggedOut] = useState(false);
    const [formSidebar, setFormSidebar] = useState(null);
    const [reflectionsView, setReflectionsView] = useState('all');
    const [lessonsFilter, setLessonsFilter] = useState('all');
    const [completionFlag, setCompletionFlag] = useState(false);

    const reflectionsDrillController = useDrillStack({ key: 'reflections' });
    const lessonsDrillController = useDrillStack({ key: 'lessons' });
    const currentDrillController = area === 'lessons' ? lessonsDrillController : reflectionsDrillController;

    const handleLessonDone = (completedLessonId) => {
        // Clear returnOriginId on Finish so DrillStack does not light the top card or focus it.
        // Focus returns directly to the Lessons h1.
        if (lessonsDrillController.stack[0]) {
            lessonsDrillController.stack[0].originId = null;
        }
        lessonsDrillController.climb();
        setCompletionFlag(true);
        onLessonDone?.(completedLessonId);
    };

    const handleLessonExit = () => {
        lessonsDrillController.climb();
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

    const rootRef = useRef(null);
    const stageKey = signedIn ? area : 'signed-out';
    const prevScreenRef = useRef(stageKey);
    const prevDepthRef = useRef(currentDrillController.depth);

    const lessonsLeft = deriveLessonsCount({ lessons: session.lessonsList, assigned: session.assignedList });
    const isDrilled = currentDrillController.depth > 0;

    useEffect(() => {
        if (prevDepthRef.current === currentDrillController.depth) return;
        prevDepthRef.current = currentDrillController.depth;

        if (currentDrillController.depth > 0) {
            const formH1 = rootRef.current?.querySelector('[data-drill-content] h1');
            if (formH1) {
                formH1.tabIndex = -1;
                formH1.focus({ preventScroll: true });
            }
        }
    }, [currentDrillController.depth]);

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
            const h1 = view?.querySelector('h1');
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
        // Tutor lands on Reflections
        setArea('reflections');
        onDone?.(dest);
    };

    const handleSignOut = () => {
        if (currentDrillController.depth > 0) {
            currentDrillController.climbTo(0);
        }
        setCompletionFlag(false);
        setHasLoggedOut(true);
        setSignedIn(false);
        setArea('reflections');
        setReflectionsView('all');
    };

    const handleSelect = (rowId) => {
        if (isDrilled) {
            if (area === 'lessons') {
                session.handleOpenSection(rowId);
            }
            return;
        }
        if (rowId === 'toolkit-reflections') {
            setCompletionFlag(false);
            setArea('reflections');
        } else if (rowId === 'lessons') {
            setCompletionFlag(false);
            setArea('lessons');
        }
        // Unbuilt areas do nothing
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

    const activeId = isDrilled
        ? (area === 'lessons' ? session.activeSectionId : 'toolkit-reflections')
        : (area === 'lessons' ? 'lessons' : 'toolkit-reflections');

    const userFirstName = account?.firstName
        ?? (account?.name === LOGIN_USER.name ? LOGIN_USER.firstName : account?.name?.split(' ')[0])
        ?? LOGIN_USER.firstName;

    return (
        <div ref={rootRef} style={{ blockSize: '100%' }}>
            <AreaStage areaKey={signedIn ? 'signed-in' : 'signed-out'}>
                {signedIn ? (
                    <Frame
                        areaKey={area}
                        sidebarDocked
                        toggleInPage={isDrilled && (currentDrillController.current?.form === 'write' || currentDrillController.current?.form === 'view')}
                        sidebar={(
                            <Sidebar
                                user="tutor"
                                storageKey={null}
                                activeId={activeId}
                                lessonsLeft={lessonsLeft}
                                account={account}
                                inboxCount={inboxCount}
                                onInbox={onInbox}
                                groups={REFLECTIONS_SIDEBAR_GROUPS}
                                tabs={REFLECTIONS_SIDEBAR_TABS}
                                onSelect={handleSelect}
                                onSignOut={handleSignOut}
                                inner={isDrilled ? (formSidebar?.inner ?? formSidebar) : undefined}
                                onBack={
                                    isDrilled
                                        ? () => {
                                            if (area === 'lessons') {
                                                session.handleExitToLessons();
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
                                    }
                                    return (
                                        <ReflectionsPageBody
                                            state={reflectionsState}
                                            view={reflectionsView}
                                            onViewChange={setReflectionsView}
                                            onOpen={(row, actionId) => {
                                                const fromElement = rootRef.current?.querySelector(`[data-drill-row="${CSS.escape(String(row.id))}"]`);
                                                controller.drill(
                                                    { key: 'form', form: actionId, row },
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
    /** The user's role: tutor. */
    role: PropTypes.oneOf(['tutor']),
    /** Whether agreements were previously accepted. */
    hasAccepted: PropTypes.bool,
    /** Whether the app starts in the signed-in state. */
    initialSignedIn: PropTypes.bool,
    /** Initial area when signed in. */
    initialArea: PropTypes.oneOf(['reflections', 'lessons']),
    /** Initial screen for LoginFlow. */
    initialScreen: PropTypes.oneOf(['login', 'before-you-start', 'demo']),
    /** Initial notice banner for LoginFlow. */
    initialNotice: PropTypes.oneOf(['none', 'logged-out', 'session-ended']),
    /** Contact help href on Log in. */
    contactHref: PropTypes.string,
    /** Called when login journey completes. */
    onDone: PropTypes.func,
    /** Account details for Sidebar. */
    account: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        role: PropTypes.string,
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
    /** Inbox notification count for Sidebar. */
    inboxCount: PropTypes.number,
    /** Notifications bell click handler. */
    onInbox: PropTypes.func,
};

export default AppFlow;
