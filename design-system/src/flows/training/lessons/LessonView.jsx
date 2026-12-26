import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { focusStepTitle } from '@/flows/shared/focusStepTitle';
import PropTypes from 'prop-types';
import { announce } from '@ui-sdk/core';

import {
    Button,
    EmptyState,
    Heading,
    Illustration,
    PageHeader,
    SectionMessage,
    Sidebar,
    Skeleton,
    VisuallyHidden,
    StepStage,
    useBlockedSubmit,
} from '@/components';

import FlowShell from '../../shared/FlowShell.jsx';
import SaveAndExit from '../../shared/SaveAndExit.jsx';
import { useLiveRef } from '../../shared/useLiveRef.js';
import QuestionBlock, { WRONG_PICK_LINE } from './QuestionBlock.jsx';
import ScenarioBlock from './ScenarioBlock.jsx';
import { useAnnounceLoaded } from '@/lib/useAnnounceLoaded';

/** The patterns this view follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = [
    'Forms',
    'Errors',
    'Loading',
    'Notifications',
    'Common actions',
    'Navigation',
    'Disabled',
];

/** What the rating still needs: Send, once a rating that asks why is picked, else the choice picked or the first one. */
const ratingControlOf = (rating) => {
    const buttons = [...rating.querySelectorAll('button')];
    if (rating.querySelector('textarea')) return buttons.at(-1);
    return buttons.find((button) => button.getAttribute('aria-pressed') === 'true') ?? buttons[0];
};

/**
 * The body of the Lesson View: sections, scenario, question, feedback and actions.
 */
export const LessonViewBody = ({
    lesson,
    question,
    answer,
    defaultAnswer,
    status = 'ready',
    saved = false,
    saveFailed = false,
    feedbackStatus = 'idle',
    feedback = null,
    feedbackUsed = 0,
    feedbackMax = 3,
    rating = null,
    readOnly = false,
    minAnswerWords = 5,
    children,
    onAnswerChange,
    onGetFeedback,
    onSubmitRating,
    onRevise,
    onBack,
    onNext,
    onSaveAndExit,
    onExitToLessons,
    onOpenSection,
    onRetry,
    onSidebarChange,
    hasOwnFrame = false,
}) => {
    const root = useRef(null);
    const h1Ref = useRef(null);
    const [feedbackHeadingRef, setFeedbackHeadingRef] = useLiveRef();
    const [readingStatusRef, setReadingStatusRef] = useLiveRef();
    const [textareaRef, setTextareaRef] = useLiveRef();
    const [ratingRef, setRatingRef] = useLiveRef();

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
        focusStepTitle(root.current);
    }, [activeSectionId]);

    // Focus management for AI feedback lifecycle, never on first render
    const lastFeedbackStatus = useRef(feedbackStatus);
    const feedbackSection = useRef(activeSectionId);
    useEffect(() => {
        // Another section's status is not a change in this one: Next is not Revise.
        const isSameSection = feedbackSection.current === activeSectionId;
        feedbackSection.current = activeSectionId;
        if (lastFeedbackStatus.current === feedbackStatus) return;
        const prev = lastFeedbackStatus.current;
        lastFeedbackStatus.current = feedbackStatus;
        if (!isSameSection) return;

        if (feedbackStatus === 'reading') {
            readingStatusRef.current?.focus();
        } else if (feedbackStatus === 'shown' && (prev === 'idle' || prev === 'reading')) {
            feedbackHeadingRef.current?.focus();
        } else if ((feedbackStatus === 'idle' && prev === 'rated') || feedbackStatus === 'failed') {
            textareaRef.current?.focus();
        }
    }, [feedbackStatus, activeSectionId]);

    const handleSelectSection = useCallback((sectionId) => {
        setInternalSectionId(sectionId);
        onOpenSection?.(sectionId);
    }, [onOpenSection]);

    // Answer tracking
    const [draftAnswer, setDraftAnswer] = useState(defaultAnswer ?? '');
    const currentAnswer = answer !== undefined ? answer : draftAnswer;

    // The button that found something missing, by question: what it said stays with its own question.
    const [heldBy, setHeldBy] = useState({});
    const questionKey = [lesson.id, activeSectionId, question?.id].join('/');
    const hold = (button) => setHeldBy((all) => ({ ...all, [questionKey]: button }));
    // An answer too short and feedback not rated are warnings, which mark nothing as invalid, so they are named here.
    const { showField, showFirstField } = useBlockedSubmit(root);

    const isCheckYourself = question?.kind === 'check-yourself';
    const kind = isCheckYourself ? 'check-yourself' : undefined;
    const isCorrectChoice = isCheckYourself && Boolean(currentAnswer && currentAnswer === question?.correctValue);

    useEffect(() => {
        if (isCheckYourself) {
            if (isCorrectChoice) announce(question?.modelAnswer);
            else if (!readOnly && currentAnswer && question?.correctValue !== undefined) announce(WRONG_PICK_LINE);
        } else if (feedbackStatus === 'reading') {
            announce('Reading your answer…');
        } else if (feedbackStatus === 'shown') {
            announce('AI feedback');
        }
    }, [isCheckYourself, isCorrectChoice, currentAnswer, readOnly, question?.id, question?.modelAnswer, question?.correctValue, feedbackStatus]);

    const wordCount = (currentAnswer || '').trim().split(/\s+/).filter(Boolean).length;
    const isAnswerLongEnough = wordCount >= minAnswerWords;

    const handleAnswerChange = (event) => {
        const val = event?.target?.value ?? (typeof event === 'string' ? event : '');
        if (answer === undefined) {
            setDraftAnswer(val);
        }
        if (heldBy[questionKey]) {
            const nextWords = val.trim().split(/\s+/).filter(Boolean).length;
            if (isCheckYourself || nextWords >= minAnswerWords) hold(null);
        }
        onAnswerChange?.(val);
    };

    const handleGetFeedback = () => {
        if (!isAnswerLongEnough) {
            hold('feedback');
            showField(textareaRef.current);
            return;
        }

        hold(null);
        onGetFeedback?.(currentAnswer);
    };

    const isReady = status === 'ready';
    useAnnounceLoaded(status, 'Lesson loaded');
    const isLastSection = isReady && Boolean(lesson?.sections?.length) &&
        activeSectionId === lesson.sections[lesson.sections.length - 1].id;
    // A finished lesson ends where it came from, so its last button says so.
    const lastText = readOnly ? 'Back to lessons' : 'Finish';
    const nextButtonText = isLastSection ? lastText : 'Next';

    // The one thing Next still needs on this question. While AI reads, nothing is missing and there is only the wait.
    const isAsking = Boolean(question) && !readOnly;
    const isReading = isAsking && !isCheckYourself && feedbackStatus === 'reading';
    let missing = null;
    if (isAsking && isCheckYourself) missing = currentAnswer ? null : 'choice';
    else if (isAsking && feedbackStatus === 'shown') missing = 'rating';
    else if (isAsking && !isAnswerLongEnough) missing = 'answer';

    const handleNext = (event) => {
        if (!missing) {
            onNext?.(event);
            return;
        }
        hold('next');
        if (missing === 'choice') showFirstField();
        else showField(missing === 'rating' ? ratingControlOf(ratingRef.current) : textareaRef.current);
    };

    const handleSubmitRating = (payload) => {
        hold(null);
        onSubmitRating?.(payload);
    };

    // Question and scenario data
    const currentSection = (lesson?.sections || []).find((s) => s.id === activeSectionId) || lesson?.sections?.[0];
    const sectionMeta = question?.sectionMeta ?? currentSection?.meta;
    const sectionTitle = question?.sectionTitle ?? currentSection?.title;
    const scenarioText = question?.scenario;
    const student = question?.student;

    // Inner mode Sidebar (empty section rows on loading/error)
    const sidebarInner = useMemo(() => ({
        areaLabel: 'Lessons',
        label: 'Lesson sections',
        rows: isReady ? (lesson?.sections || []).map((sec) => ({
            id: sec.id,
            text: sec.title || sec.text || '',
            done: Boolean(sec.done),
            disabled: Boolean(sec.disabled),
            disabledText: sec.disabledText,
        })) : [],
    }), [isReady, lesson?.sections]);

    useEffect(() => {
        onSidebarChange?.({ inner: sidebarInner });
        return () => onSidebarChange?.(null);
    }, [onSidebarChange, sidebarInner]);

    const sidebarContent = (
        <Sidebar
            user="tutor"
            storageKey={null}
            activeId={isReady ? activeSectionId : undefined}
            inner={sidebarInner}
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
                hasOwnFrame={hasOwnFrame}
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
                hasOwnFrame={hasOwnFrame}
                sidebar={sidebarContent}
                header={(
                    <VisuallyHidden>
                        <h1>Lesson</h1>
                    </VisuallyHidden>
                )}
            >
                <EmptyState
                    image={<Illustration scene="couldnt-load" size={240} />}
                    header="This lesson didn't load"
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

    const sectionIndex = Math.max(0, (lesson?.sections || []).findIndex((s) => s.id === activeSectionId));

    return (
        <FlowShell
            ref={root}
            hasOwnFrame={hasOwnFrame}
            sidebar={sidebarContent}
            header={pageHeader}
            actionsLabel="Lesson steps"
            leadingAction={readOnly ? null : (
                <SaveAndExit
                    appearance="link"
                    spacing="default"
                    saved={saved && !saveFailed}
                    onExit={onSaveAndExit}
                />
            )}
            // A key for each section's action, so the rest of a double press never lands on the next section's.
            actions={[
                sectionIndex === 0 ? null : (
                    <Button
                        key={`back-${activeSectionId}`}
                        appearance="default"
                        spacing="default"
                        text="Back"
                        onClick={onBack}
                    />
                ),
                <Button
                    key={`next-${activeSectionId}`}
                    appearance="primary"
                    spacing="default"
                    text={nextButtonText}
                    disabled={isReading}
                    onClick={handleNext}
                    data-agent-confirm={!readOnly && isLastSection ? 'Finishes the lesson\nMakes your answers read-only' : undefined}
                />,
            ]}
        >
            <StepStage
                step={sectionIndex}
                axis="down"
            >
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--stack-2xl)',
                    }}
                >
                    {saveFailed && !readOnly ? (
                        <SectionMessage
                            appearance="danger"
                            title="Your answer didn’t save."
                            dismissible={false}
                        >
                            Check your connection, then choose Save and exit again.
                        </SectionMessage>
                    ) : null}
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

                    {scenarioText || student ? (
                        <ScenarioBlock
                            scenario={scenarioText}
                            student={student}
                        />
                    ) : null}

                    {question ? (
                        <QuestionBlock
                            kind={kind}
                            question={question}
                            answer={currentAnswer}
                            onChange={handleAnswerChange}
                            heldBy={missing ? heldBy[questionKey] : null}
                            feedbackStatus={feedbackStatus}
                            feedback={feedback}
                            feedbackUsed={feedbackUsed}
                            feedbackMax={feedbackMax}
                            rating={rating}
                            readOnly={readOnly}
                            onGetFeedback={handleGetFeedback}
                            onSubmitRating={handleSubmitRating}
                            onRevise={onRevise}
                            headingRef={setFeedbackHeadingRef}
                            readingStatusRef={setReadingStatusRef}
                            textareaRef={setTextareaRef}
                            ratingRef={setRatingRef}
                        >
                            {children}
                        </QuestionBlock>
                    ) : (
                        (currentSection?.reading || currentSection?.text) ? (
                            <p className="body-md" style={{ margin: 0, color: 'var(--ds-text)' }}>
                                {currentSection.reading || currentSection.text}
                            </p>
                        ) : children
                    )}
                </div>
            </StepStage>
        </FlowShell>
    );
};

LessonViewBody.propTypes = {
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
            /** Why the section is off, in its row's tooltip. */
            disabledText: PropTypes.string,
        })),
        currentSectionId: PropTypes.string,
    }).isRequired,
    /** The active question in the section. */
    question: PropTypes.shape({
        id: PropTypes.string,
        kind: PropTypes.oneOf(['check-yourself']),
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
        options: PropTypes.arrayOf(PropTypes.shape({
            value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
            label: PropTypes.node.isRequired,
        })),
        correctValue: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        modelAnswer: PropTypes.string,
    }),
    /** Controlled answer string. */
    answer: PropTypes.string,
    /** Uncontrolled default answer string. */
    defaultAnswer: PropTypes.string,
    /** Page status: 'ready', 'loading', or 'error'. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Whether work has been saved (shows Saved beside Save and exit). */
    saved: PropTypes.bool,
    /** Whether Save and exit failed: shows the message above the section, hides Saved. */
    saveFailed: PropTypes.bool,
    /** AI feedback lifecycle status. */
    feedbackStatus: PropTypes.oneOf(['idle', 'reading', 'shown', 'rated', 'failed']),
    /** The AI feedback object content. */
    feedback: PropTypes.shape({
        whatYouDidWell: PropTypes.string,
        tryNextTime: PropTypes.string,
        forExample: PropTypes.string,
    }),
    /** Number of feedback requests used. */
    feedbackUsed: PropTypes.number,
    /** Maximum number of feedback requests allowed. */
    feedbackMax: PropTypes.number,
    /** Selected or submitted rating value. */
    rating: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
    /** When true, hides Save and exit, the Saved indicator and interactive question controls. */
    readOnly: PropTypes.bool,
    /** The fewest words an answer needs before Get feedback or Next takes it. */
    minAnswerWords: PropTypes.number,
    /** Extension slot for future feedback states under the question. */
    children: PropTypes.node,
    /** Handler called with the answer string when the text area value changes. */
    onAnswerChange: PropTypes.func,
    /** Handler called when Get feedback is pressed with a valid answer. */
    onGetFeedback: PropTypes.func,
    /** Handler called with `{ rating, comment }` when feedback is rated. */
    onSubmitRating: PropTypes.func,
    /** Handler called when Revise is pressed. */
    onRevise: PropTypes.func,
    /** Handler called when the Back button is pressed. */
    onBack: PropTypes.func,
    /** Handler called when Next is pressed with nothing missing. Pressed too soon, Next goes to what is missing instead. */
    onNext: PropTypes.func,
    /** Handler called when Save and exit is pressed. Required unless readOnly. */
    onSaveAndExit: PropTypes.func,
    /** Handler called by the inner Sidebar back button to return to Lessons. */
    onExitToLessons: PropTypes.func,
    /** Handler called when a section row is selected in the Sidebar. */
    onOpenSection: PropTypes.func,
    /** Handler called by Try again in the error state. */
    onRetry: PropTypes.func,
    /** Optional: called with `{ inner }`, the inner Sidebar config, when hosted in an outer Frame (null on leaving). */
    onSidebarChange: PropTypes.func,
    /** When false, skips rendering Frame around the view so the host app Frame can be used. */
    hasOwnFrame: PropTypes.bool,
};

/**
 * The Lesson View: Frame with the Sidebar in inner mode listing the lesson's
 * sections (done, current, to-do marks) and a back arrow to Lessons; the page
 * at reading width with the lesson title, section meta, section heading,
 * scenario with student chat, question with TextArea / locked answer, feedback
 * block, and the footer group with Save and exit, Saved status, Back and Next.
 * Next stays pressable: with an answer, a choice or a rating missing, it goes
 * there and says so in place.
 */
const LessonView = (props) => (
    <LessonViewBody {...props} hasOwnFrame={true} />
);

const {
    hasOwnFrame: _unusedHasOwnFrame,
    onSidebarChange: _unusedOnSidebarChange,
    ...lessonViewPropTypes
} = LessonViewBody.propTypes;

LessonView.propTypes = lessonViewPropTypes;

export default LessonView;
