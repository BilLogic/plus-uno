import { useEffect, useMemo, useRef, useState } from 'react';

import { STEP_OFF_TEXT, openStepIds } from '../../shared/openSteps.js';
import { useToldAgain } from '../../shared/useToldAgain.js';

/** A question nobody has answered yet. `feedbackOn` is the answer its feedback was about. */
const UNANSWERED = { answer: '', feedbackStatus: 'idle', feedback: null, feedbackOn: null, feedbackUsed: 0, rating: null };

/** A lesson's sections with the ones past the tutor's answers off, each saying why; `placeId` is the section they are on. */
export const sectionsWithOff = (sections, placeId) => {
    const openIds = openStepIds(sections.map((s) => s.id), sections.filter((s) => s.done).map((s) => s.id), placeId);
    return sections.map((s) => (openIds.has(s.id) ? s : { ...s, disabled: true, disabledText: STEP_OFF_TEXT }));
};

/** Where a lesson opens when nothing is kept of it: the section its content names, or the first. */
const firstPlaceOf = ({ lesson }) => lesson.currentSectionId || lesson.sections?.[0]?.id;

/** What a lesson holds when nothing is kept of it: its sections as its content has them, and any starting words. */
const newWork = (content, startingAnswer) => ({
    sections: content.lesson.sections || [],
    placeId: firstPlaceOf(content),
    questions: { [firstPlaceOf(content)]: { ...UNANSWERED, answer: startingAnswer } },
    failedSaves: 0,
});

/** What a lesson finished before this visit holds: its content's sample answer and feedback stand in for the tutor's. */
const finishedBefore = (content, sampleAnswer) => {
    const sample = {
        answer: sampleAnswer,
        feedbackStatus: 'rated',
        feedback: content.doneFeedback || null,
        feedbackOn: sampleAnswer,
        rating: content.doneRating || null,
        feedbackUsed: 1,
    };
    const sections = content.lesson.sections || [];
    return { ...newWork(content, sampleAnswer), questions: Object.fromEntries(sections.map(({ id }) => [id, sample])) };
};

/** A lesson's questions with no request to AI left waiting: the answer is the tutor's to edit again. */
const withoutWaits = (questions) => Object.fromEntries(Object.entries(questions).map(([id, question]) => (
    [id, question.feedbackStatus === 'reading' ? { ...question, feedbackStatus: 'idle' } : question]
)));

/** A lesson as the lists show it once some of its sections are done: the percent, and the time left from its length. */
const withProgress = (lesson, sections, source) => {
    const done = sections.filter((section) => section.done).length;
    return {
        ...lesson,
        // An onboarding lesson keeps its own tag.
        status: lesson.status ?? 'in-progress',
        source: lesson.source ?? source,
        progress: Math.round((done / sections.length) * 100),
        timeLeft: lesson.minutes ? `about ${Math.ceil((lesson.minutes * (sections.length - done)) / sections.length)} min left` : undefined,
    };
};

/**
 * Hook managing a lesson session: catalog synchronization, section answers,
 * feedback lifecycle, section navigation, and completion state.
 *
 * Each lesson's work (answers, feedback, ratings, finished sections and place)
 * is kept by lesson for as long as the hook is mounted, or until
 * `resetSession`: leaving a lesson keeps it and opening it again brings it
 * back. A reply from `getFeedback` lands on the question it was asked for,
 * wherever the tutor is by then. Opening the lesson again ends any wait still
 * going, with nothing used, so a reply that never comes locks nothing; one that
 * comes after that is dropped.
 */
export function useLessonSession({
    lessons = [],
    assigned = [],
    lessonContent = {},
    defaultAnswer = '',
    getFeedback,
    saveOutcome = 'success',
    initialActiveLessonId = null,
    onDone,
    onExit,
    onLessonUnavailable,
    onFeedbackError,
} = {}) {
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
    const [isReadOnly, setIsReadOnly] = useState(false);
    const [justCompleted, setJustCompleted] = useState(false);
    // Each lesson's work, by lesson id.
    const [works, setWorks] = useState({});

    // The latest request of each question, by lesson then question, so an older reply, or one no longer waited for, changes nothing.
    const requestsRef = useRef({});

    const content = lessonContent?.[activeLessonId];
    const work = works[activeLessonId] ?? (content?.lesson ? newWork(content, defaultAnswer || '') : null);
    const activeSectionId = work?.placeId ?? null;

    const changeWork = (lessonId, change) => setWorks((all) => {
        const before = all[lessonId] ?? newWork(lessonContent[lessonId], defaultAnswer || '');
        return { ...all, [lessonId]: { ...before, ...change(before) } };
    });

    const changeQuestion = (lessonId, sectionId, change) => changeWork(lessonId, ({ questions }) => {
        const before = questions[sectionId] ?? UNANSWERED;
        return { questions: { ...questions, [sectionId]: { ...before, ...change(before) } } };
    });

    const moveTo = (placeId) => changeWork(activeLessonId, () => ({ placeId }));

    const openLesson = (lessonId) => {
        const opened = lessonContent?.[lessonId];
        if (!opened || !opened.lesson) {
            onLessonUnavailable?.(lessonId);
            return false;
        }

        const catalogItem = lessonsList.find((l) => l.id === lessonId) || assignedList.find((a) => a.id === lessonId);
        const readOnly = catalogItem?.status === 'done';
        setIsReadOnly(readOnly);
        setActiveLessonId(lessonId);
        setJustCompleted(false);
        requestsRef.current[lessonId] = {};
        setWorks((all) => {
            const kept = all[lessonId] && { ...all[lessonId], questions: withoutWaits(all[lessonId].questions) };
            if (!readOnly) return { ...all, [lessonId]: kept ?? newWork(opened, defaultAnswer || '') };
            const finished = kept ?? finishedBefore(opened, defaultAnswer || '');
            return {
                ...all,
                [lessonId]: {
                    ...finished,
                    placeId: firstPlaceOf(opened),
                    sections: finished.sections.map((s) => ({ ...s, done: true })),
                },
            };
        });
        return true;
    };

    const handleAnswerChange = (val) => {
        changeQuestion(activeLessonId, activeSectionId, () => ({ answer: val }));
    };

    const handleGetFeedback = async (currentAns) => {
        const lessonId = activeLessonId;
        const sectionId = activeSectionId;
        if (!getFeedback) {
            changeQuestion(lessonId, sectionId, () => ({ feedbackStatus: 'failed' }));
            onFeedbackError?.(new Error('getFeedback handler is not provided'));
            return;
        }

        const request = Symbol(sectionId);
        requestsRef.current[lessonId] = { ...requestsRef.current[lessonId], [sectionId]: request };
        const isLatest = () => requestsRef.current[lessonId]?.[sectionId] === request;

        changeQuestion(lessonId, sectionId, () => ({ feedbackStatus: 'reading' }));

        try {
            const result = await getFeedback(currentAns);
            if (!isLatest()) return;
            changeQuestion(lessonId, sectionId, ({ feedbackUsed }) => ({
                feedback: result,
                feedbackOn: currentAns,
                feedbackStatus: 'shown',
                feedbackUsed: feedbackUsed + 1,
            }));
        } catch (err) {
            if (!isLatest()) return;
            changeQuestion(lessonId, sectionId, () => ({ feedbackStatus: 'failed' }));
            onFeedbackError?.(err);
        }
    };

    const handleSubmitRating = (payload) => {
        changeQuestion(activeLessonId, activeSectionId, () => ({ rating: payload.rating, feedbackStatus: 'rated' }));
    };

    const handleRevise = () => {
        changeQuestion(activeLessonId, activeSectionId, () => ({ feedbackStatus: 'idle', rating: null }));
    };

    const sectionIds = (work?.sections ?? []).map((section) => section.id);
    const currentIndex = sectionIds.indexOf(activeSectionId);

    const handleNext = () => {
        if (currentIndex < 0) return;
        if (currentIndex === sectionIds.length - 1) {
            if (isReadOnly) {
                onExit?.();
                return;
            }
            setLessonsList((prev) => prev.map((l) => (
                l.id === activeLessonId
                    ? { ...l, status: 'done', progress: undefined, timeLeft: undefined, source: undefined }
                    : l
            )));
            setAssignedList((prev) => prev.filter((a) => a.id !== activeLessonId));
            changeWork(activeLessonId, () => ({ failedSaves: 0 }));
            setJustCompleted(true);
            onDone?.(activeLessonId);
            return;
        }

        const nextSections = work.sections.map((s, idx) => (idx === currentIndex ? { ...s, done: true } : s));
        changeWork(activeLessonId, () => ({ sections: nextSections, placeId: sectionIds[currentIndex + 1] }));
        if (!work.sections[currentIndex].done) {
            const source = assignedList.find((a) => a.id === activeLessonId)?.source;
            setLessonsList((prev) => prev.map((l) => (l.id === activeLessonId ? withProgress(l, nextSections, source) : l)));
        }
    };

    const handleBack = () => {
        if (currentIndex > 0) moveTo(sectionIds[currentIndex - 1]);
    };

    // One list until the work changes: the host redraws its Sidebar on each new one.
    const sections = work?.sections;
    const sectionsList = useMemo(() => sectionsWithOff(sections ?? [], activeSectionId), [sections, activeSectionId]);

    const handleOpenSection = (secId) => {
        if (sectionsList.some((s) => s.id === secId && !s.disabled)) moveTo(secId);
    };

    const failedSaves = work?.failedSaves ?? 0;
    const isTold = useToldAgain(failedSaves);

    const handleSaveAndExit = () => {
        if (saveOutcome === 'failure') {
            changeWork(activeLessonId, (before) => ({ failedSaves: before.failedSaves + 1 }));
            return false;
        }
        changeWork(activeLessonId, () => ({ failedSaves: 0 }));
        onExit?.();
        return true;
    };

    // Leaving by the Sidebar saves nothing more, so a save that failed is still failed when the lesson opens again.
    const handleExitToLessons = () => {
        onExit?.();
    };

    const currentLesson = work && content?.lesson ? {
        ...content.lesson,
        sections: sectionsList,
        currentSectionId: activeSectionId,
    } : null;
    const currentQuestion = content?.questions?.[activeSectionId] ?? null;

    const current = work?.questions[activeSectionId] ?? UNANSWERED;
    // A finished lesson shows feedback only on the answer it was about; without any, a question shows only its answer.
    const feedback = isReadOnly && current.feedbackOn !== current.answer ? null : current.feedback;

    const resetSession = () => {
        requestsRef.current = {};
        setLessonsList(lessons);
        setAssignedList(assigned);
        setActiveLessonId(initialActiveLessonId);
        setIsReadOnly(false);
        setJustCompleted(false);
        setWorks({});
    };

    return {
        lessonsList,
        assignedList,
        activeLessonId,
        activeSectionId,
        sectionsList,
        isReadOnly,
        justCompleted,
        /** Whether the last save worked, so Saved can show. */
        saved: failedSaves === 0,
        /** Whether to show the failed save's message. */
        saveFailed: failedSaves > 0 && isTold,
        currentLesson,
        currentQuestion,
        currentAnswer: current.answer,
        currentFeedbackStatus: isReadOnly && !feedback ? 'idle' : current.feedbackStatus,
        currentFeedback: feedback,
        currentFeedbackUsed: current.feedbackUsed,
        currentRating: current.rating,
        openLesson,
        handleAnswerChange,
        handleGetFeedback,
        handleSubmitRating,
        handleRevise,
        handleNext,
        handleBack,
        handleOpenSection,
        handleSaveAndExit,
        handleExitToLessons,
        resetSession,
    };
}

export default useLessonSession;
