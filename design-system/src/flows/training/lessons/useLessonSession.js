import { useEffect, useRef, useState } from 'react';

/**
 * Hook managing a lesson session: catalog synchronization, section answers,
 * feedback lifecycle, section navigation, and completion state.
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
    const [activeSectionId, setActiveSectionId] = useState(null);
    const [sectionsList, setSectionsList] = useState([]);
    const [isReadOnly, setIsReadOnly] = useState(false);
    const [justCompleted, setJustCompleted] = useState(false);
    const [saveFailed, setSaveFailed] = useState(false);
    const [sectionStates, setSectionStates] = useState({});

    const requestIdRef = useRef(0);

    const openLesson = (lessonId) => {
        const content = lessonContent?.[lessonId];
        if (!content || !content.lesson) {
            onLessonUnavailable?.(lessonId);
            return false;
        }

        // Reset feedback state when a lesson opens
        requestIdRef.current += 1;

        const catalogItem = lessonsList.find((l) => l.id === lessonId) || assignedList.find((a) => a.id === lessonId);
        const readOnly = catalogItem?.status === 'done';
        setIsReadOnly(readOnly);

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
        return true;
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
            return false;
        }
        setSaveFailed(false);
        onExit?.();
        return true;
    };

    const handleExitToLessons = () => {
        requestIdRef.current += 1;
        setSaveFailed(false);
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

    const resetSession = () => {
        requestIdRef.current += 1;
        setLessonsList(lessons);
        setAssignedList(assigned);
        setActiveLessonId(initialActiveLessonId);
        setActiveSectionId(null);
        setSectionsList([]);
        setIsReadOnly(false);
        setJustCompleted(false);
        setSaveFailed(false);
        setSectionStates({});
    };

    return {
        lessonsList,
        setLessonsList,
        assignedList,
        setAssignedList,
        activeLessonId,
        setActiveLessonId,
        activeSectionId,
        setActiveSectionId,
        sectionsList,
        setSectionsList,
        isReadOnly,
        setIsReadOnly,
        justCompleted,
        setJustCompleted,
        saveFailed,
        setSaveFailed,
        sectionStates,
        setSectionStates,
        currentLesson,
        currentQuestion,
        currentAnswer,
        currentFeedbackStatus,
        currentFeedback,
        currentFeedbackUsed,
        currentRating,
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
