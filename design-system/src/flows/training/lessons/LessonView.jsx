import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    EmptyState,
    Heading,
    PageHeader,
    Popup,
    SectionMessage,
    Sidebar,
    Skeleton,
    VisuallyHidden,
} from '@/components';

import FlowShell from '../../shared/FlowShell.jsx';
import SaveAndExit from '../../shared/SaveAndExit.jsx';
import QuestionBlock from './QuestionBlock.jsx';
import ScenarioBlock from './ScenarioBlock.jsx';
import { DRAWN_FEEDBACK_1 } from './lessonFixtures.js';

/** The patterns this view follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = [
    'Forms',
    'Errors',
    'Loading',
    'Notifications',
    'Common actions',
    'Navigation',
    'Disabled',
    'Read-only',
];

/**
 * The Lesson View: Frame with the Sidebar in inner mode listing the lesson's
 * sections (done, current, to-do marks) and a back arrow to Lessons; the page
 * at reading width with the lesson title, section meta, section heading,
 * scenario with student chat, question with TextArea / locked answer, feedback
 * block, and the footer group with Save and exit, Saved status, Back and Next.
 */
const LessonView = ({
    lesson,
    question,
    answer,
    defaultAnswer,
    status = 'ready',
    saved = false,
    saveFailed = false,
    feedbackStatus,
    defaultFeedbackStatus = 'idle',
    feedback = null,
    feedbackLeft,
    feedbackMax = 3,
    minAnswerWords = 5,
    readingDurationMs = 100,
    selectedRating,
    defaultSelectedRating = null,
    ratingComment = '',
    submittedRating,
    children,
    onAnswerChange,
    onGetFeedback,
    onSubmitRating,
    onRevise,
    onRatingPicked,
    onBack,
    onNext,
    onSaveAndExit,
    onExitToLessons,
    onOpenSection,
    onRetry,
}) => {
    const root = useRef(null);
    const h1Ref = useRef(null);
    const nextButtonRef = useRef(null);
    const hasSubmittedRef = useRef(false);
    const feedbackTimerRef = useRef(null);

    const lessonTitle = lesson.title;

    // Section tracking
    const controlledSectionId = lesson?.currentSectionId;

    const [internalSectionId, setInternalSectionId] = useState(
        controlledSectionId ?? lesson?.sections?.[0]?.id,
    );

    const activeSectionId = controlledSectionId ?? internalSectionId;
    const lastSectionId = useRef(activeSectionId);

    // Focus moves to the page's h1 when the section changes, never on the first render
    // (the last section is remembered, so an effect that runs twice still does nothing).
    useEffect(() => {
        if (lastSectionId.current === activeSectionId) return;
        lastSectionId.current = activeSectionId;
        if (h1Ref.current) {
            h1Ref.current.tabIndex = -1;
            h1Ref.current.focus();
        }
    }, [activeSectionId]);

    const handleSelectSection = (sectionId) => {
        setInternalSectionId(sectionId);
        onOpenSection?.(sectionId);
    };

    // Answer tracking
    const [draftAnswer, setDraftAnswer] = useState(defaultAnswer ?? '');
    const currentAnswer = answer !== undefined ? answer : draftAnswer;

    const [hasError, setHasError] = useState(false);
    const [shouldFocusAnswer, setShouldFocusAnswer] = useState(false);

    // Feedback status tracking
    const isFeedbackStatusControlled = feedbackStatus !== undefined;
    const [internalFeedbackStatus, setInternalFeedbackStatus] = useState(defaultFeedbackStatus);
    const currentFeedbackStatus = isFeedbackStatusControlled ? feedbackStatus : internalFeedbackStatus;

    // Feedback count tracking
    const isFeedbackLeftControlled = feedbackLeft !== undefined;
    const [internalFeedbackLeft, setInternalFeedbackLeft] = useState(feedbackLeft ?? 3);
    const currentFeedbackLeft = isFeedbackLeftControlled ? feedbackLeft : internalFeedbackLeft;

    // Rating selection tracking
    const isRatingControlled = selectedRating !== undefined;
    const [internalSelectedRating, setInternalSelectedRating] = useState(defaultSelectedRating);
    const currentSelectedRating = isRatingControlled ? selectedRating : internalSelectedRating;

    // Rating comment tracking
    const [internalRatingComment, setInternalRatingComment] = useState(ratingComment);
    const [internalSubmittedRating, setInternalSubmittedRating] = useState(submittedRating);
    const currentSubmittedRating = submittedRating !== undefined ? submittedRating : internalSubmittedRating;

    // Assistive tech live announcements
    const [liveAnnouncement, setLiveAnnouncement] = useState('');

    useEffect(() => {
        if (currentFeedbackStatus === 'reading') {
            setLiveAnnouncement('Reading your answer…');
        } else if (currentFeedbackStatus === 'shown-unrated') {
            setLiveAnnouncement('AI feedback is ready.');
        } else {
            setLiveAnnouncement('');
        }
    }, [currentFeedbackStatus]);

    useEffect(() => {
        return () => {
            if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
        };
    }, []);

    useEffect(() => {
        if (!shouldFocusAnswer) return;
        root.current?.querySelector('textarea')?.focus();
        setShouldFocusAnswer(false);
    }, [shouldFocusAnswer]);

    const wordCount = (currentAnswer || '').trim().split(/\s+/).filter(Boolean).length;
    const isAnswerLongEnough = wordCount >= minAnswerWords;

    const handleAnswerChange = (event) => {
        const val = event?.target?.value ?? (typeof event === 'string' ? event : '');
        if (answer === undefined) {
            setDraftAnswer(val);
        }
        if (hasError) {
            const nextWords = val.trim().split(/\s+/).filter(Boolean).length;
            if (nextWords >= minAnswerWords) {
                setHasError(false);
            }
        }
        onAnswerChange?.(val);
    };

    const handleGetFeedback = () => {
        if (!isAnswerLongEnough) {
            setHasError(true);
            setShouldFocusAnswer(true);
            root.current?.querySelector('textarea')?.focus();
            return;
        }

        setHasError(false);
        onGetFeedback?.(currentAnswer);

        if (!isFeedbackStatusControlled && feedback) {
            setInternalFeedbackStatus('reading');
            if (readingDurationMs > 0) {
                feedbackTimerRef.current = setTimeout(() => {
                    setInternalFeedbackStatus('shown-unrated');
                }, readingDurationMs);
            } else {
                setInternalFeedbackStatus('shown-unrated');
            }
        }
    };

    const handleRatingChange = (choice) => {
        if (!isRatingControlled) {
            setInternalSelectedRating(choice);
        }
        onRatingPicked?.(choice);
    };

    const handleSubmitRating = () => {
        if (hasSubmittedRef.current) return;
        hasSubmittedRef.current = true;

        const ratingVal = currentSelectedRating || 'Helpful';
        const commentVal = internalRatingComment || '';

        onSubmitRating?.({ rating: ratingVal, comment: commentVal });

        if (!isFeedbackStatusControlled) {
            setInternalSubmittedRating(ratingVal);
            setInternalFeedbackStatus('shown-submitted');
        }
    };

    const handleRevise = () => {
        hasSubmittedRef.current = false;
        if (!isFeedbackLeftControlled) {
            setInternalFeedbackLeft((prev) => Math.max(0, prev - 1));
        }
        if (!isFeedbackStatusControlled) {
            setInternalFeedbackStatus('idle');
            setInternalSelectedRating(null);
            setInternalRatingComment('');
        }
        onRevise?.();
    };

    const isReady = status === 'ready';

    // Next button state & Popup
    const isNextBlockedByFeedback = currentFeedbackStatus === 'shown-unrated' || currentFeedbackStatus === 'shown-picked';
    const isNextDisabled = !isAnswerLongEnough || currentFeedbackStatus === 'reading' || isNextBlockedByFeedback;

    // Question and scenario data
    const sectionMeta = question?.sectionMeta;
    const sectionTitle = question?.sectionTitle;
    const scenarioText = question?.scenario;
    const student = question?.student;

    // Inner mode Sidebar (empty section rows on loading/error)
    const sidebarContent = (
        <Sidebar
            user="tutor"
            storageKey={null}
            activeId={isReady ? activeSectionId : undefined}
            inner={{
                areaLabel: 'Lessons',
                label: 'Lesson sections',
                rows: isReady ? (lesson?.sections || []).map((sec) => ({
                    id: sec.id,
                    text: sec.title || sec.text || '',
                    done: Boolean(sec.done),
                    disabled: Boolean(sec.disabled),
                })) : [],
            }}
            onBack={onExitToLessons}
            onSelect={handleSelectSection}
        />
    );

    const pageHeader = (
        <PageHeader
            disableTitleStyles
            title={(
                <Heading ref={h1Ref} size="xxl" as="h1">
                    {lessonTitle}
                </Heading>
            )}
        />
    );

    if (status === 'loading') {
        return (
            <FlowShell
                ref={root}
                sidebar={sidebarContent}
                header={<Skeleton shape="text" width="60%" height={32} />}
            >
                <div
                    role="status"
                    aria-busy="true"
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--stack-md)',
                    }}
                >
                    <VisuallyHidden>Loading lesson…</VisuallyHidden>
                    <Skeleton shape="text" width="30%" height={16} />
                    <Skeleton shape="text" width="50%" height={24} />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                        <Skeleton shape="text" width="100%" height={16} />
                        <Skeleton shape="text" width="90%" height={16} />
                        <Skeleton shape="text" width="60%" height={16} />
                    </div>
                    <Skeleton shape="rect" width="100%" height={140} radius="element-radius-md" />
                </div>
            </FlowShell>
        );
    }

    if (status === 'error') {
        return (
            <FlowShell
                ref={root}
                sidebar={sidebarContent}
                header={(
                    <VisuallyHidden>
                        <h1>Lesson</h1>
                    </VisuallyHidden>
                )}
            >
                <EmptyState
                    header="Couldn't load this lesson"
                    description="Check your connection and try again."
                    primaryAction={(
                        <Button
                            appearance="primary"
                            text="Try again"
                            onClick={onRetry}
                        />
                    )}
                />
            </FlowShell>
        );
    }

    return (
        <FlowShell
            ref={root}
            sidebar={sidebarContent}
            header={pageHeader}
            actionsLabel="Lesson steps"
            leadingAction={(
                <SaveAndExit
                    appearance="link"
                    spacing="default"
                    saved={saved && !saveFailed}
                    onExit={onSaveAndExit}
                />
            )}
            actions={[
                <Button
                    key="back"
                    appearance="default"
                    spacing="compact"
                    text="Back"
                    onClick={onBack}
                />,
                <Button
                    ref={nextButtonRef}
                    key="next"
                    appearance="primary"
                    spacing="compact"
                    text="Next"
                    isDisabled={isNextDisabled}
                    onClick={onNext}
                />,
            ]}
        >
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--stack-2xl)',
                }}
            >
                <div className="visually-hidden" role="status" aria-live="polite">
                    {liveAnnouncement}
                </div>

                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--stack-sm)',
                    }}
                >
                    {sectionMeta ? (
                        <div className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                            {sectionMeta}
                        </div>
                    ) : null}
                    {sectionTitle ? (
                        <Heading as="h2" size="lg">
                            {sectionTitle}
                        </Heading>
                    ) : null}
                </div>

                <ScenarioBlock
                    scenario={scenarioText}
                    student={student}
                />

                <QuestionBlock
                    question={question}
                    answer={currentAnswer}
                    onChange={handleAnswerChange}
                    showError={hasError}
                    feedbackStatus={currentFeedbackStatus}
                    feedback={feedback}
                    feedbackLeft={currentFeedbackLeft}
                    feedbackMax={feedbackMax}
                    selectedRating={currentSelectedRating}
                    ratingComment={internalRatingComment}
                    submittedRating={currentSubmittedRating}
                    onGetFeedback={handleGetFeedback}
                    onRatingChange={handleRatingChange}
                    onCommentChange={setInternalRatingComment}
                    onSubmitRating={handleSubmitRating}
                    onRevise={handleRevise}
                >
                    {children}
                </QuestionBlock>

                {saveFailed ? (
                    <SectionMessage
                        appearance="warning"
                        title="Couldn't save your answer."
                        dismissible={false}
                    >
                        Check your connection, then choose Save and exit again.
                    </SectionMessage>
                ) : null}

                <Popup
                    anchor={nextButtonRef}
                    show={isNextBlockedByFeedback}
                    triggerType="manual"
                    placement="top"
                    title="Before you go on"
                    label="What’s left before you go on"
                >
                    Rate the AI feedback on this answer
                </Popup>
            </div>
        </FlowShell>
    );
};

LessonView.propTypes = {
    /** The lesson model: title, sections, current section id. */
    lesson: PropTypes.shape({
        id: PropTypes.string,
        title: PropTypes.string.isRequired,
        sections: PropTypes.arrayOf(PropTypes.shape({
            id: PropTypes.string.isRequired,
            title: PropTypes.string,
            text: PropTypes.string,
            done: PropTypes.bool,
            disabled: PropTypes.bool,
        })),
        currentSectionId: PropTypes.string,
    }).isRequired,
    /** The active question in the section. */
    question: PropTypes.shape({
        id: PropTypes.string,
        sectionMeta: PropTypes.string,
        sectionTitle: PropTypes.string,
        scenario: PropTypes.string,
        student: PropTypes.shape({
            name: PropTypes.string.isRequired,
            grade: PropTypes.string,
            medium: PropTypes.string,
            line: PropTypes.string.isRequired,
        }),
        title: PropTypes.string.isRequired,
    }).isRequired,
    /** Controlled answer string. */
    answer: PropTypes.string,
    /** Uncontrolled default answer string. */
    defaultAnswer: PropTypes.string,
    /** Page status: 'ready', 'loading', or 'error'. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Whether work has been saved (shows Saved beside Save and exit). */
    saved: PropTypes.bool,
    /** Whether Save and exit failed: shows warning message, hides Saved. */
    saveFailed: PropTypes.bool,
    /** AI feedback lifecycle status. */
    feedbackStatus: PropTypes.oneOf(['idle', 'reading', 'shown-unrated', 'shown-picked', 'shown-submitted', 'failed']),
    /** Initial AI feedback status when uncontrolled. */
    defaultFeedbackStatus: PropTypes.oneOf(['idle', 'reading', 'shown-unrated', 'shown-picked', 'shown-submitted', 'failed']),
    /** The AI feedback object content. */
    feedback: PropTypes.shape({
        count: PropTypes.string,
        whatYouDidWell: PropTypes.string,
        tryNextTime: PropTypes.string,
        forExample: PropTypes.string,
    }),
    /** Number of feedback requests remaining. */
    feedbackLeft: PropTypes.number,
    /** Maximum number of feedback requests allowed. */
    feedbackMax: PropTypes.number,
    /** Minimum words required for an answer to be valid and allow Next. */
    minAnswerWords: PropTypes.number,
    /** Time in ms to stay in reading state before feedback arrives. */
    readingDurationMs: PropTypes.number,
    /** Controlled selected rating. */
    selectedRating: PropTypes.string,
    /** Default selected rating. */
    defaultSelectedRating: PropTypes.string,
    /** Comment text for the selected rating. */
    ratingComment: PropTypes.string,
    /** Submitted rating string. */
    submittedRating: PropTypes.string,
    /** Extension slot for future feedback states under the question. */
    children: PropTypes.node,
    /** Handler called with the answer string when the text area value changes. */
    onAnswerChange: PropTypes.func,
    /** Handler called when Get feedback is pressed with a valid answer. */
    onGetFeedback: PropTypes.func,
    /** Handler called with `{ rating, comment }` when Submit feedback is pressed. */
    onSubmitRating: PropTypes.func,
    /** Handler called when Revise is pressed. */
    onRevise: PropTypes.func,
    /** Handler called when a rating choice is picked. */
    onRatingPicked: PropTypes.func,
    /** Handler called when the Back button is pressed. */
    onBack: PropTypes.func,
    /** Handler called when the Next button is pressed. */
    onNext: PropTypes.func,
    /** Handler called when Save and exit is pressed. */
    onSaveAndExit: PropTypes.func.isRequired,
    /** Handler called by the inner Sidebar back button to return to Lessons. */
    onExitToLessons: PropTypes.func,
    /** Handler called when a section row is selected in the Sidebar. */
    onOpenSection: PropTypes.func,
    /** Handler called by Try again in the error state. */
    onRetry: PropTypes.func,
};

export default LessonView;
