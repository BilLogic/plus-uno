import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import LessonView from '@/flows/training/lessons/LessonView.jsx';
import LessonsPage from './LessonsPage.jsx';

/** The patterns the Lessons journey follows, declared for its agent view (`npm run generate:flow-views`). */
export const SCREEN_PATTERNS = ['Common actions', 'Navigation'];
export const FLOW_PATTERNS = SCREEN_PATTERNS;

/**
 * The Lessons journey: wires the Lessons catalog and the lesson view together
 * with in-memory state.
 *
 * Lessons page:
 * - Resume, Start, or Start next opens the lesson in an interactive state.
 * - Opening a Done lesson from the catalog opens it read-only.
 *
 * Lesson view:
 * - Free-text answering, requesting AI feedback, rating feedback, advancing
 *   through sections, and finishing on the last section.
 * - Finishing marks the lesson done, increments the completed count, shows the
 *   "Lesson complete" Flag, and sets the next assigned lesson as "Start next".
 * - Save and exit and the Sidebar back button return to Lessons. Focus returns
 *   to the opener button/card, or if it no longer exists (after Finish), the
 *   Lessons page h1.
 */
const LessonsFlow = ({
    lessons = [],
    assigned = [],
    groups = [],
    account,
    inboxCount,
    modulesLeft,
    lesson,
    question,
    defaultAnswer = '',
    getFeedback,
    saveOutcome = 'success',
    initialScreen = 'lessons',
    initialActiveLessonId = null,
    onDone,
    onExit,
}) => {
    const [screen, setScreen] = useState(initialScreen);
    const [lessonsList, setLessonsList] = useState(lessons);
    const [assignedList, setAssignedList] = useState(assigned);

    useEffect(() => { setLessonsList(lessons); }, [lessons]);
    useEffect(() => { setAssignedList(assigned); }, [assigned]);

    const [activeLessonId, setActiveLessonId] = useState(() => {
        if (initialActiveLessonId) return initialActiveLessonId;
        if (initialScreen === 'lesson') {
            return lesson?.id || lessons[0]?.id || null;
        }
        return null;
    });

    const [isReadOnly, setIsReadOnly] = useState(false);
    const [justCompleted, setJustCompleted] = useState(false);
    const [saveFailed, setSaveFailed] = useState(false);

    // Section state
    const [sectionsList, setSectionsList] = useState(() => lesson?.sections || []);
    const [activeSectionId, setActiveSectionId] = useState(() => (
        lesson?.currentSectionId || lesson?.sections?.[0]?.id || null
    ));

    // Interaction state within lesson
    const [answer, setAnswer] = useState(defaultAnswer);
    const [feedbackStatus, setFeedbackStatus] = useState('idle');
    const [feedback, setFeedback] = useState(null);
    const [feedbackUsed, setFeedbackUsed] = useState(0);
    const [rating, setRating] = useState(null);

    const rootRef = useRef(null);
    const openerRef = useRef(null);
    const openerInfoRef = useRef(null);
    const prevScreenRef = useRef(screen);

    // Focus management across screens
    useEffect(() => {
        if (prevScreenRef.current === screen) return;
        prevScreenRef.current = screen;

        if (screen === 'lessons') {
            let target = null;
            if (openerRef.current && rootRef.current?.contains(openerRef.current)) {
                target = openerRef.current;
            } else if (openerInfoRef.current?.text) {
                const buttons = rootRef.current?.querySelectorAll('button, [role="button"]') ?? [];
                target = Array.from(buttons).find((b) => b.textContent?.trim() === openerInfoRef.current.text);
            }

            if (target && rootRef.current?.contains(target)) {
                target.focus();
            } else {
                const h1 = rootRef.current?.querySelector('h1');
                if (h1) {
                    h1.tabIndex = -1;
                    h1.focus();
                }
            }
            openerRef.current = null;
            openerInfoRef.current = null;
        } else if (screen === 'lesson') {
            const h1 = rootRef.current?.querySelector('h1');
            if (h1) {
                h1.tabIndex = -1;
                h1.focus();
            }
        }
    }, [screen]);

    const handleOpen = (lessonId, event) => {
        openerRef.current = event?.currentTarget || document.activeElement;
        openerInfoRef.current = {
            id: lessonId,
            text: (event?.currentTarget || document.activeElement)?.textContent?.trim(),
        };

        const target = lessonsList.find((l) => l.id === lessonId) || assignedList.find((a) => a.id === lessonId);
        const readOnly = target?.status === 'done';

        setIsReadOnly(readOnly);
        setActiveLessonId(lessonId);
        setSaveFailed(false);
        setJustCompleted(false);

        if (readOnly) {
            setFeedbackStatus('rated');
            setRating('helpful');
            const allDoneSections = (lesson?.sections || []).map((s) => ({ ...s, done: true }));
            setSectionsList(allDoneSections);
            setActiveSectionId(lesson?.currentSectionId || allDoneSections[0]?.id || null);
            setAnswer(defaultAnswer);
        } else {
            setFeedbackStatus('idle');
            setRating(null);
            setFeedbackUsed(0);
            const baseSections = lesson?.sections || [];
            setSectionsList(baseSections);
            const firstUndone = baseSections.find((s) => !s.done);
            setActiveSectionId(lesson?.currentSectionId || firstUndone?.id || baseSections[0]?.id || null);
            setAnswer(defaultAnswer);
        }

        setScreen('lesson');
    };

    const handleGetFeedback = async (currentAns) => {
        setFeedbackStatus('reading');
        if (getFeedback) {
            try {
                const result = await getFeedback(currentAns);
                setFeedback(result);
                setFeedbackStatus('shown');
                setFeedbackUsed((u) => u + 1);
            } catch {
                setFeedbackStatus('failed');
            }
        }
    };

    const handleSubmitRating = (payload) => {
        setRating(payload.rating);
        setFeedbackStatus('rated');
    };

    const handleRevise = () => {
        setFeedbackStatus('idle');
        setRating(null);
    };

    const handleNext = () => {
        const currentIndex = sectionsList.findIndex((s) => s.id === activeSectionId);
        const isLast = currentIndex >= 0 && currentIndex === sectionsList.length - 1;

        if (isLast) {
            // Finish lesson
            setLessonsList((prev) => prev.map((l) => (
                l.id === activeLessonId
                    ? { ...l, status: 'done', progress: undefined, timeLeft: undefined, source: undefined }
                    : l
            )));
            setAssignedList((prev) => prev.filter((a) => a.id !== activeLessonId));
            setJustCompleted(true);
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
        const currentIndex = sectionsList.findIndex((s) => s.id === activeSectionId);
        if (currentIndex > 0) {
            setActiveSectionId(sectionsList[currentIndex - 1].id);
        }
    };

    const handleSaveAndExit = () => {
        if (saveOutcome === 'failure') {
            setSaveFailed(true);
            return;
        }
        setSaveFailed(false);
        setScreen('lessons');
        onExit?.();
    };

    const handleExitToLessons = () => {
        setSaveFailed(false);
        setScreen('lessons');
        onExit?.();
    };

    const activeLesson = lessonsList.find((l) => l.id === activeLessonId) || assignedList.find((a) => a.id === activeLessonId);

    const currentLesson = {
        id: activeLessonId || lesson?.id || 'lesson',
        title: activeLesson?.title || lesson?.title || 'Lesson',
        sections: sectionsList,
        currentSectionId: activeSectionId,
    };

    const currentSectionIndex = sectionsList.findIndex((s) => s.id === activeSectionId);
    const currentSection = sectionsList[currentSectionIndex] || sectionsList[0];

    const currentQuestion = {
        ...question,
        sectionMeta: sectionsList.length > 0
            ? `Section ${currentSectionIndex + 1} of ${sectionsList.length}`
            : question?.sectionMeta,
        sectionTitle: currentSection?.title || question?.sectionTitle,
        title: currentSection?.title && currentSectionIndex > 2 ? currentSection.title : (question?.title || 'Question'),
    };

    const renderScreen = () => {
        if (screen === 'lesson') {
            return (
                <LessonView
                    lesson={currentLesson}
                    question={currentQuestion}
                    answer={answer}
                    saved={!saveFailed}
                    saveFailed={saveFailed}
                    feedbackStatus={feedbackStatus}
                    feedback={feedback}
                    feedbackUsed={feedbackUsed}
                    feedbackMax={3}
                    rating={rating}
                    isReadOnly={isReadOnly}
                    onAnswerChange={setAnswer}
                    onGetFeedback={handleGetFeedback}
                    onSubmitRating={handleSubmitRating}
                    onRevise={handleRevise}
                    onBack={handleBack}
                    onNext={handleNext}
                    onSaveAndExit={handleSaveAndExit}
                    onExitToLessons={handleExitToLessons}
                    onOpenSection={setActiveSectionId}
                />
            );
        }

        return (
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
        );
    };

    return (
        <div ref={rootRef} style={{ display: 'contents' }}>
            {renderScreen()}
        </div>
    );
};

LessonsFlow.propTypes = {
    /** The catalog of 27 lessons. */
    lessons: PropTypes.arrayOf(PropTypes.object),
    /** Supervisor assignments or onboarding lessons. */
    assigned: PropTypes.arrayOf(PropTypes.object),
    /** The curriculum skill groups. */
    groups: PropTypes.arrayOf(PropTypes.object),
    /** The tutor account. */
    account: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        role: PropTypes.string,
    }),
    /** Number of unseen notifications. */
    inboxCount: PropTypes.number,
    /** Number of incomplete modules remaining. */
    modulesLeft: PropTypes.number,
    /** The active lesson model. */
    lesson: PropTypes.shape({
        id: PropTypes.string,
        title: PropTypes.string,
        sections: PropTypes.arrayOf(PropTypes.object),
        currentSectionId: PropTypes.string,
    }),
    /** The active question model. */
    question: PropTypes.object,
    /** Initial default answer text. */
    defaultAnswer: PropTypes.string,
    /** Host-provided function returning or rejecting AI feedback. */
    getFeedback: PropTypes.func,
    /** Outcome when Save and exit is chosen. */
    saveOutcome: PropTypes.oneOf(['success', 'failure']),
    /** Initial screen to display. */
    initialScreen: PropTypes.oneOf(['lessons', 'lesson']),
    /** Initial active lesson identifier. */
    initialActiveLessonId: PropTypes.string,
    /** Callback when a lesson is finished. */
    onDone: PropTypes.func,
    /** Callback when the tutor exits the lesson. */
    onExit: PropTypes.func,
};

export default LessonsFlow;
