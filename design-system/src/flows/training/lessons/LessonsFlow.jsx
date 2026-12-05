import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import LessonView from './LessonView.jsx';
import LessonsPage from './LessonsPage.jsx';

/** The patterns the Lessons journey follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Common actions', 'Navigation'];

/**
 * The Lessons journey: wires the catalog and lesson view together with
 * in-memory state across screens.
 *
 * Catalog:
 * - Resume, Start, or Start next opens the lesson with content from the map prop.
 * - Opening a Done lesson from the catalog opens it read-only.
 * - An unmapped lesson identifier does not open and triggers onLessonUnavailable.
 *
 * Lesson view:
 * - Free-text answering, requesting AI feedback, rating feedback, advancing
 *   through sections, and finishing on the last section.
 * - Finishing marks the lesson done, increments the completed count, shows the
 *   "Lesson complete" Flag, and sets the next assigned lesson as "Start next".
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
    const [lessonsList, setLessonsList] = useState(lessons);
    const [assignedList, setAssignedList] = useState(assigned);

    const prevLessonsRef = useRef(lessons);
    const prevAssignedRef = useRef(assigned);

    // Prop sync effects do not wipe in-memory progress when an array only changes identity.
    useEffect(() => {
        const prev = prevLessonsRef.current;
        prevLessonsRef.current = lessons;
        const sameContent = prev.length === lessons.length &&
            lessons.every((l, i) => l.id === prev[i]?.id && l.status === prev[i]?.status);
        if (!sameContent) {
            setLessonsList(lessons);
        }
    }, [lessons]);

    useEffect(() => {
        const prev = prevAssignedRef.current;
        prevAssignedRef.current = assigned;
        const sameContent = prev.length === assigned.length &&
            assigned.every((a, i) => a.id === prev[i]?.id);
        if (!sameContent) {
            setAssignedList(assigned);
        }
    }, [assigned]);

    const [activeLessonId, setActiveLessonId] = useState(initialActiveLessonId);
    const [activeSectionId, setActiveSectionId] = useState(null);
    const [sectionsList, setSectionsList] = useState([]);
    const [isReadOnly, setIsReadOnly] = useState(false);
    const [justCompleted, setJustCompleted] = useState(false);
    const [saveFailed, setSaveFailed] = useState(false);
    const [sectionStates, setSectionStates] = useState({});

    const rootRef = useRef(null);
    const returnToOpenerRef = useRef(null);
    const prevScreenRef = useRef(screen);
    const requestIdRef = useRef(0);

    useEffect(() => {
        setScreen(initialScreen);
    }, [initialScreen]);

    // Focus management across screens
    useEffect(() => {
        if (prevScreenRef.current === screen) return;
        prevScreenRef.current = screen;

        if (screen === 'lessons') {
            if (returnToOpenerRef.current) {
                const { lessonId, isTopCard, topAction } = returnToOpenerRef.current;
                returnToOpenerRef.current = null;
                // LessonsPage gives no ref to that button, so it is found by its text or role.
                const elements = rootRef.current?.querySelectorAll('button, [role="button"]') ?? [];
                let openerBtn = null;
                if (isTopCard) {
                    openerBtn = Array.from(elements).find((b) => b.textContent?.trim() === topAction);
                }
                if (!openerBtn) {
                    const target = lessonsList.find((l) => l.id === lessonId);
                    openerBtn = Array.from(elements).find((b) => (
                        b.getAttribute('role') === 'button' && target && b.textContent?.includes(target.title)
                    ));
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
    }, [screen, lessonsList]);

    const handleOpen = (lessonId) => {
        const content = lessonContent?.[lessonId];
        if (!content || !content.lesson) {
            onLessonUnavailable?.(lessonId);
            return;
        }

        // Reset feedback state when a lesson opens
        requestIdRef.current += 1;

        const catalogItem = lessonsList.find((l) => l.id === lessonId) || assignedList.find((a) => a.id === lessonId);
        const readOnly = catalogItem?.status === 'done';
        setIsReadOnly(readOnly);

        // Record opener info before navigating
        const inProgress = lessonsList.find((l) => l.status === 'in-progress' || (l.progress != null && l.progress > 0 && l.status !== 'done'));
        const isTop = inProgress ? inProgress.id === lessonId : assignedList[0]?.id === lessonId;
        const topAction = inProgress ? 'Resume' : 'Start';
        returnToOpenerRef.current = { lessonId, isTopCard: Boolean(isTop), topAction };

        setActiveLessonId(lessonId);

        const lessonSections = content.lesson.sections || [];
        const initialSecId = content.lesson.currentSectionId || lessonSections[0]?.id;
        setActiveSectionId(initialSecId);

        if (readOnly) {
            setSectionsList(lessonSections.map((s) => ({ ...s, done: true })));
            const initialStates = {};
            for (const sec of lessonSections) {
                initialStates[sec.id] = {
                    answer: defaultAnswer || '',
                    feedbackStatus: 'rated',
                    feedback: content.doneFeedback || null,
                    rating: content.doneRating || null,
                    feedbackUsed: 1,
                };
            }
            setSectionStates(initialStates);
        } else {
            setSectionsList(lessonSections);
            setSectionStates({
                [initialSecId]: {
                    answer: defaultAnswer || '',
                    feedbackStatus: 'idle',
                    feedback: null,
                    feedbackUsed: 0,
                    rating: null,
                },
            });
        }

        setSaveFailed(false);
        setJustCompleted(false);
        setScreen('lesson');
    };

    const handleAnswerChange = (val) => {
        setSectionStates((prev) => ({
            ...prev,
            [activeSectionId]: {
                ...prev[activeSectionId],
                answer: val,
            },
        }));
    };

    const handleGetFeedback = async (currentAns) => {
        const reqId = ++requestIdRef.current;
        if (!getFeedback) {
            setSectionStates((prev) => ({
                ...prev,
                [activeSectionId]: {
                    ...prev[activeSectionId],
                    feedbackStatus: 'failed',
                },
            }));
            onFeedbackError?.(new Error('getFeedback handler is not provided'));
            return;
        }

        setSectionStates((prev) => ({
            ...prev,
            [activeSectionId]: {
                ...prev[activeSectionId],
                feedbackStatus: 'reading',
            },
        }));

        try {
            const result = await getFeedback(currentAns);
            if (reqId !== requestIdRef.current) return;
            setSectionStates((prev) => {
                const cur = prev[activeSectionId] || {};
                return {
                    ...prev,
                    [activeSectionId]: {
                        ...cur,
                        feedback: result,
                        feedbackStatus: 'shown',
                        feedbackUsed: (cur.feedbackUsed ?? 0) + 1,
                    },
                };
            });
        } catch (err) {
            if (reqId !== requestIdRef.current) return;
            setSectionStates((prev) => ({
                ...prev,
                [activeSectionId]: {
                    ...prev[activeSectionId],
                    feedbackStatus: 'failed',
                },
            }));
            onFeedbackError?.(err);
        }
    };

    const handleSubmitRating = (payload) => {
        setSectionStates((prev) => ({
            ...prev,
            [activeSectionId]: {
                ...prev[activeSectionId],
                rating: payload.rating,
                feedbackStatus: 'rated',
            },
        }));
    };

    const handleRevise = () => {
        setSectionStates((prev) => ({
            ...prev,
            [activeSectionId]: {
                ...prev[activeSectionId],
                feedbackStatus: 'idle',
                rating: null,
            },
        }));
    };

    const handleNext = () => {
        requestIdRef.current += 1;
        const currentIndex = sectionsList.findIndex((s) => s.id === activeSectionId);
        const isLast = currentIndex >= 0 && currentIndex === sectionsList.length - 1;

        if (isLast) {
            if (isReadOnly) {
                setScreen('lessons');
                onExit?.();
                return;
            }
            setLessonsList((prev) => prev.map((l) => (
                l.id === activeLessonId
                    ? { ...l, status: 'done', progress: undefined, timeLeft: undefined, source: undefined }
                    : l
            )));
            setAssignedList((prev) => prev.filter((a) => a.id !== activeLessonId));
            setJustCompleted(true);
            returnToOpenerRef.current = null;
            setScreen('lessons');
            onDone?.(activeLessonId);
        } else if (currentIndex >= 0) {
            setSectionsList((prev) => prev.map((s, idx) => (
                idx === currentIndex ? { ...s, done: true } : s
            )));
            const nextSec = sectionsList[currentIndex + 1];
            if (nextSec) {
                setActiveSectionId(nextSec.id);
            }
        }
    };

    const handleBack = () => {
        requestIdRef.current += 1;
        const currentIndex = sectionsList.findIndex((s) => s.id === activeSectionId);
        if (currentIndex > 0) {
            setActiveSectionId(sectionsList[currentIndex - 1].id);
        }
    };

    const handleOpenSection = (secId) => {
        requestIdRef.current += 1;
        setActiveSectionId(secId);
    };

    const handleSaveAndExit = () => {
        requestIdRef.current += 1;
        if (saveOutcome === 'failure') {
            setSaveFailed(true);
            return;
        }
        setSaveFailed(false);
        setScreen('lessons');
        onExit?.();
    };

    const handleExitToLessons = () => {
        requestIdRef.current += 1;
        setSaveFailed(false);
        setScreen('lessons');
        onExit?.();
    };

    const content = lessonContent?.[activeLessonId];
    const currentLesson = content?.lesson ? {
        ...content.lesson,
        sections: sectionsList,
        currentSectionId: activeSectionId,
    } : null;
    const currentQuestion = content?.questions?.[activeSectionId] ?? null;

    const currentSectionState = sectionStates[activeSectionId] || {};
    const currentAnswer = currentSectionState.answer ?? '';
    const currentFeedbackStatus = currentSectionState.feedbackStatus ?? (isReadOnly ? 'rated' : 'idle');
    const currentFeedback = currentSectionState.feedback ?? null;
    const currentFeedbackUsed = currentSectionState.feedbackUsed ?? 0;
    const currentRating = currentSectionState.rating ?? null;

    return (
        <div ref={rootRef}>
            {screen === 'lessons' ? (
                <LessonsPage
                    lessons={lessonsList}
                    assigned={assignedList}
                    groups={groups}
                    account={account}
                    inboxCount={inboxCount}
                    modulesLeft={modulesLeft}
                    justCompleted={justCompleted}
                    onResume={handleOpen}
                    onStart={handleOpen}
                    onOpenLesson={handleOpen}
                />
            ) : currentLesson ? (
                <LessonView
                    lesson={currentLesson}
                    question={currentQuestion}
                    answer={currentAnswer}
                    feedbackStatus={currentFeedbackStatus}
                    feedback={currentFeedback}
                    feedbackUsed={currentFeedbackUsed}
                    rating={currentRating}
                    isReadOnly={isReadOnly}
                    saved={!saveFailed}
                    saveFailed={saveFailed}
                    onAnswerChange={handleAnswerChange}
                    onGetFeedback={handleGetFeedback}
                    onSubmitRating={handleSubmitRating}
                    onRevise={handleRevise}
                    onNext={handleNext}
                    onBack={handleBack}
                    onOpenSection={handleOpenSection}
                    onSaveAndExit={handleSaveAndExit}
                    onExitToLessons={handleExitToLessons}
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
    /** Async function returning AI feedback. */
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
