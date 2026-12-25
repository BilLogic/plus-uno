import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import LessonView from './LessonView.jsx';
import LessonsPage from './LessonsPage.jsx';
import { TOP_CARD } from './LessonsTopCard.jsx';
import useLessonSession from './useLessonSession.js';

/** The patterns the Lessons journey follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Common actions', 'Navigation'];

/**
 * The Lessons journey: wires the catalog and lesson view together with
 * in-memory state across screens.
 *
 * Catalog:
 * - Resume, Start, or Start next opens the lesson with content from the map prop.
 * - A lesson opened before opens where the tutor left it, with their answers,
 *   feedback and finished sections; the top card and the lesson's card show how
 *   far along it is.
 * - Opening a Done lesson from the catalog opens it read-only, with the tutor's
 *   own answers when they finished it here.
 * - An unmapped lesson identifier does not open and triggers onLessonUnavailable.
 *
 * Lesson view:
 * - Free-text answering, requesting AI feedback, rating feedback, advancing
 *   through sections, and finishing on the last section. Sections past the
 *   tutor's answers are off in the Sidebar; one finished before stays open.
 * - Leaving a question while AI reads the answer keeps waiting: the reply lands
 *   on that question, wherever the tutor is by then. Opening the lesson again
 *   before it lands ends the wait, with the answer ready to edit and nothing used.
 * - Finishing marks the lesson done, increments the completed count, shows the
 *   "Lesson complete" Flag, and sets the next assigned lesson as "Start next".
 * - A failed save (`saveOutcome="failure"`) keeps the tutor on the lesson with a
 *   warning, told again each time it fails.
 * - Save and exit and the Sidebar back button return to Lessons. Focus returns
 *   to the opener button or card, or if it no longer exists (after Finish), the
 *   Lessons page h1.
 */
const LessonsFlow = ({
    lessons = [],
    assigned = [],
    groups = [],
    account,
    inboxCount,
    modulesLeft,
    lessonContent = {},
    defaultAnswer = '',
    getFeedback,
    saveOutcome = 'success',
    initialScreen = 'lessons',
    initialActiveLessonId = null,
    onDone,
    onExit,
    onLessonUnavailable,
    onFeedbackError,
}) => {
    const [screen, setScreen] = useState(initialScreen);
    const [filter, setFilter] = useState('all');
    const rootRef = useRef(null);
    const returnToOpenerRef = useRef(null);
    const prevScreenRef = useRef(screen);

    const session = useLessonSession({
        lessons,
        assigned,
        lessonContent,
        defaultAnswer,
        getFeedback,
        saveOutcome,
        initialActiveLessonId,
        onDone: (lessonId) => {
            returnToOpenerRef.current = null;
            setScreen('lessons');
            onDone?.(lessonId);
        },
        onExit: () => {
            setScreen('lessons');
            onExit?.();
        },
        onLessonUnavailable,
        onFeedbackError,
    });

    useEffect(() => {
        setScreen(initialScreen);
    }, [initialScreen]);

    // Focus management across screens
    useEffect(() => {
        if (prevScreenRef.current === screen) return;
        prevScreenRef.current = screen;

        if (screen === 'lessons') {
            if (returnToOpenerRef.current) {
                const { lessonId, isTopCard } = returnToOpenerRef.current;
                returnToOpenerRef.current = null;
                // LessonsPage gives no ref to that button, so it is found in the top card, or a lesson card by its lesson.
                // The top card's button can read Resume now where it read Start.
                const elements = rootRef.current?.querySelectorAll('button') ?? [];
                let openerBtn = null;
                if (isTopCard) {
                    openerBtn = rootRef.current?.querySelector(`[data-drill-row="${TOP_CARD}"] button`);
                }
                if (!openerBtn) {
                    openerBtn = Array.from(elements).find((b) => b.dataset.drillRow === String(lessonId));
                }
                if (openerBtn) {
                    openerBtn.focus();
                    return;
                }
            }
            const h1 = rootRef.current?.querySelector('h1');
            if (h1) {
                h1.tabIndex = -1;
                h1.focus();
            }
        } else if (screen === 'lesson') {
            const h1 = rootRef.current?.querySelector('h1');
            if (h1) {
                h1.tabIndex = -1;
                h1.focus();
            }
        }
    }, [screen, session.lessonsList]);

    const handleOpen = (lessonId) => {
        // Record opener info before navigating
        const inProgress = session.lessonsList.find((l) => l.status === 'in-progress' || (l.progress != null && l.progress > 0 && l.status !== 'done'));
        const isTop = inProgress ? inProgress.id === lessonId : session.assignedList[0]?.id === lessonId;
        returnToOpenerRef.current = { lessonId, isTopCard: Boolean(isTop) };

        const opened = session.openLesson(lessonId);
        if (opened) {
            setScreen('lesson');
        }
    };

    return (
        <div ref={rootRef} style={{ blockSize: '100%' }}>
            {screen === 'lessons' ? (
                <LessonsPage
                    lessons={session.lessonsList}
                    assigned={session.assignedList}
                    groups={groups}
                    filter={filter}
                    onFilterChange={setFilter}
                    account={account}
                    inboxCount={inboxCount}
                    modulesLeft={modulesLeft}
                    justCompleted={session.justCompleted}
                    onResume={handleOpen}
                    onStart={handleOpen}
                    onOpenLesson={handleOpen}
                />
            ) : session.currentLesson ? (
                <LessonView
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
            ) : null}
        </div>
    );
};

LessonsFlow.propTypes = {
    /** The lesson catalog. */
    lessons: PropTypes.arrayOf(PropTypes.object),
    /** Lessons assigned to the tutor. */
    assigned: PropTypes.arrayOf(PropTypes.object),
    /** Skill groups for catalog display. */
    groups: PropTypes.arrayOf(PropTypes.object),
    /** The logged in user account. */
    account: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        role: PropTypes.string,
    }),
    /** Unread count for notifications. */
    inboxCount: PropTypes.number,
    /** Modules left for onboarding. */
    modulesLeft: PropTypes.number,
    /** Map of lesson identifier to { lesson, questions, doneFeedback, doneRating }. */
    lessonContent: PropTypes.objectOf(PropTypes.shape({
        lesson: PropTypes.object.isRequired,
        questions: PropTypes.object,
        doneFeedback: PropTypes.object,
        doneRating: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
    })),
    /** Initial draft answer string. */
    defaultAnswer: PropTypes.string,
    /** Async function returning AI feedback. The question reads until it resolves or rejects, or until the lesson opens again. */
    getFeedback: PropTypes.func,
    /** Save outcome: 'success' or 'failure'. */
    saveOutcome: PropTypes.oneOf(['success', 'failure']),
    /** Initial screen to display. */
    initialScreen: PropTypes.oneOf(['lessons', 'lesson']),
    /** Initial lesson id if starting on the lesson screen. */
    initialActiveLessonId: PropTypes.string,
    /** Handler called when a lesson is finished. */
    onDone: PropTypes.func,
    /** Handler called when leaving a lesson. */
    onExit: PropTypes.func,
    /** Handler called when an unmapped lesson identifier is opened. */
    onLessonUnavailable: PropTypes.func,
    /** Handler called when AI feedback request encounters an error or is missing. */
    onFeedbackError: PropTypes.func,
};

export default LessonsFlow;
