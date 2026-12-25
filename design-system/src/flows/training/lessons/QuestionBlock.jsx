import React, { useId } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    Heading,
    Icon,
    IconButton,
    Popup,
    RadioGroup,
    SectionMessage,
    TextArea,
} from '@/components';

import AiFeedbackCard from './AiFeedbackCard.jsx';

/** What a wrong pick is told, on screen and aloud. Next still works. */
export const WRONG_PICK_LINE = 'Not quite. Pick again.';

/**
 * A lesson question block.
 *
 * In choice mode (check-yourself):
 * - Question heading (h3)
 * - Soft RadioGroup with choices (or plain text when read-only)
 * - Revealed model answer once answered correctly, or "Not quite. Pick again." on a wrong pick
 *
 * In idle or failed state (free-text):
 * - Free-text TextArea for answering
 * - Counter row with "About AI feedback" Popup and "Get feedback" (or "Try again" on failure)
 * - Error SectionMessage when feedback fails to arrive
 *
 * In reading, shown, or rated states (free-text):
 * - Question heading (h3)
 * - Locked answer row under "Your answer" with optional "Revise · N left" or "All 3 feedback used"
 * - Locked answer box
 * - AiFeedbackCard
 */
const QuestionBlock = ({
    kind,
    question,
    answer = '',
    onChange,
    heldBy = null,
    feedbackStatus = 'idle',
    feedback,
    feedbackUsed = 0,
    feedbackMax = 3,
    rating,
    readOnly = false,
    onGetFeedback,
    onSubmitRating,
    onRevise,
    headingRef,
    readingStatusRef,
    textareaRef,
    ratingRef,
    children,
}) => {
    const id = useId();
    const studentName = question.student?.name;
    const questionTitle = question.title;

    const resolvedKind = kind ?? question?.kind;
    const isCheckYourself = resolvedKind === 'check-yourself';

    if (isCheckYourself) {
        const options = question?.options || [];
        const modelAnswer = question?.modelAnswer || '';
        const correctValue = question?.correctValue;
        const isCorrect = Boolean(answer && answer === correctValue);
        const isWrong = Boolean(answer && correctValue !== undefined && answer !== correctValue);

        if (readOnly) {
            const chosenOption = options.find((opt) => (
                typeof opt === 'object' ? opt.value === answer : opt === answer
            ));
            const chosenLabel = typeof chosenOption === 'object' ? chosenOption.label : (chosenOption || answer);

            return (
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--stack-md)',
                    }}
                >
                    <Heading id={id} as="h3" size="sm">
                        {questionTitle}
                    </Heading>

                    {chosenLabel ? (
                        <p
                            className="body-md"
                            style={{
                                margin: 0,
                                color: 'var(--ds-text)',
                            }}
                        >
                            {chosenLabel}
                        </p>
                    ) : null}

                    {/* A done lesson can't be picked again, so a wrong pick kept in it gets no line. */}
                    {isCorrect && modelAnswer ? (
                        <p
                            className="body-md"
                            style={{
                                margin: 0,
                                display: 'flex',
                                alignItems: 'center',
                                gap: 'var(--inline-sm)',
                                color: 'var(--ds-text-success)',
                            }}
                        >
                            <Icon name="check" size={16} color="success" />
                            <span>{modelAnswer}</span>
                        </p>
                    ) : null}

                    {children}
                </div>
            );
        }

        return (
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--stack-md)',
                }}
            >
                <Heading id={id} as="h3" size="sm">
                    {questionTitle}
                </Heading>

                <RadioGroup
                    aria-labelledby={id}
                    appearance="soft"
                    options={options}
                    value={answer || null}
                    onValueChange={onChange}
                    error={heldBy ? 'Choose one' : undefined}
                />

                {(isCorrect && modelAnswer) || isWrong ? (
                    <p
                        className="body-md"
                        style={{
                            margin: 0,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--inline-sm)',
                            color: isWrong ? 'var(--ds-text-danger)' : 'var(--ds-text-success)',
                        }}
                    >
                        <Icon name={isWrong ? 'xmark' : 'check'} size={16} color={isWrong ? 'danger' : 'success'} />
                        <span>{isWrong ? WRONG_PICK_LINE : modelAnswer}</span>
                    </p>
                ) : null}

                {children}
            </div>
        );
    }

    const isLocked = readOnly || ['reading', 'shown', 'rated'].includes(feedbackStatus);
    const isFailed = feedbackStatus === 'failed';
    const feedbackLeft = Math.max(0, feedbackMax - feedbackUsed);
    const feedbackConfirm = `Uses one of the feedback turns on this answer\nLeaves ${Math.max(0, feedbackLeft - 1)} of ${feedbackMax} turns`;

    if (isLocked) {
        return (
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--stack-xl)',
                }}
            >
                <Heading as="h3" size="sm">
                    {questionTitle}
                </Heading>

                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--stack-sm)',
                    }}
                >
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 'var(--inline-md)',
                            flexWrap: 'wrap',
                        }}
                    >
                        <span
                            className="body-sm"
                            style={{
                                fontWeight: 'var(--type-weight-medium)',
                                color: 'var(--ds-text)',
                            }}
                        >
                            Your answer
                        </span>

                        {!readOnly && feedbackStatus === 'rated' && feedbackLeft > 0 && (
                            <Button
                                appearance="subtle"
                                spacing="compact"
                                text={`Revise · ${feedbackLeft} left`}
                                onClick={onRevise}
                            />
                        )}

                        {!readOnly && feedbackStatus === 'rated' && feedbackLeft === 0 && (
                            <span
                                className="body-sm"
                                style={{
                                    color: 'var(--ds-text-subtle)',
                                }}
                            >
                                {`All ${feedbackMax} feedback used on this answer`}
                            </span>
                        )}
                    </div>

                    <div
                        style={{
                            padding: 'var(--pad-y-md) var(--pad-x-md)',
                            borderRadius: 'var(--radius-md)',
                            backgroundColor: 'var(--ds-surface)',
                            border: 'var(--border-width-default) solid var(--ds-border)',
                            font: 'var(--body-default)',
                            letterSpacing: 'var(--body-default-tracking)',
                            color: 'var(--ds-text)',
                            whiteSpace: 'pre-wrap',
                            overflowWrap: 'anywhere',
                        }}
                    >
                        {answer}
                    </div>
                </div>

                {(feedback || feedbackStatus !== 'idle') && (
                    <AiFeedbackCard
                        status={feedbackStatus}
                        feedback={feedback}
                        feedbackUsed={feedbackUsed}
                        feedbackMax={feedbackMax}
                        rating={rating}
                        readOnly={readOnly}
                        onSubmitRating={onSubmitRating}
                        headingRef={headingRef}
                        readingStatusRef={readingStatusRef}
                        ratingRef={ratingRef}
                        isRatingMissing={Boolean(heldBy)}
                    />
                )}

                {children}
            </div>
        );
    }

    const placeholder = studentName
        ? `Write it the way you would say it to ${studentName}`
        : undefined;

    // After Get feedback the count below says that the press cost no turn.
    const isFeedbackHeld = heldBy === 'feedback';
    const writeMore = studentName
        ? `Write what you would say to ${studentName} in a full sentence.`
        : 'Write your answer in a full sentence.';
    const warningMessage = heldBy ? writeMore : undefined;

    const countText = isFeedbackHeld || isFailed
        ? `${feedbackLeft} of ${feedbackMax} feedback left · nothing used`
        : `${feedbackLeft} of ${feedbackMax} feedback left`;

    return (
        <div
            style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--stack-sm)',
            }}
        >
            <Heading as="h3" size="sm">
                {questionTitle}
            </Heading>
            {/* The heading is what's read on screen; the field keeps the question as its name. */}
            <TextArea
                ref={textareaRef}
                id={id}
                label={questionTitle}
                isLabelHidden
                placeholder={placeholder}
                rows={5}
                value={answer}
                onChange={onChange}
                warningMessage={warningMessage}
            />

            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    gap: 'var(--inline-md)',
                    flexWrap: 'wrap',
                }}
            >
                <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                    {countText}
                </span>
                <Popup
                    title="About AI feedback"
                    trigger={(
                        <IconButton
                            appearance="subtle"
                            icon="circle-info"
                            label="About AI feedback"
                        />
                    )}
                >
                    AI feedback reads your answer and suggests one change.
                </Popup>
                {isFailed ? (
                    <Button
                        appearance="default"
                        iconBefore="wand-magic-sparkles"
                        text="Try again"
                        onClick={() => onGetFeedback?.(answer)}
                        data-agent-confirm={feedbackConfirm}
                    />
                ) : (
                    <Button
                        appearance="default"
                        iconBefore="wand-magic-sparkles"
                        text="Get feedback"
                        disabled={feedbackLeft === 0}
                        onClick={() => onGetFeedback?.(answer)}
                        data-agent-confirm={feedbackConfirm}
                    />
                )}
            </div>

            {isFailed && (
                <SectionMessage
                    appearance="warning"
                    title="Feedback didn’t come through."
                    dismissible={false}
                >
                    Your answer is saved.
                </SectionMessage>
            )}

            {children}
        </div>
    );
};

QuestionBlock.propTypes = {
    /** The kind of question: 'check-yourself' for a question with model answer comparison, or undefined for free-text. */
    kind: PropTypes.oneOf(['check-yourself']),
    /** The question definition. */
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
            line: PropTypes.string,
        }),
        title: PropTypes.string.isRequired,
        options: PropTypes.arrayOf(PropTypes.shape({
            value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
            label: PropTypes.node.isRequired,
        })),
        correctValue: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        modelAnswer: PropTypes.string,
    }).isRequired,
    /** The current answer value in the text area or selected choice. */
    answer: PropTypes.string,
    /** Called when the text area value or selected choice changes. */
    onChange: PropTypes.func,
    /** The button that found this question unfinished, `next` or `feedback`: what is missing is said in place. */
    heldBy: PropTypes.oneOf(['next', 'feedback']),
    /** The AI feedback status. */
    feedbackStatus: PropTypes.oneOf(['idle', 'reading', 'shown', 'rated', 'failed']),
    /** The feedback data object. */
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
    /** When true, hides the answering textarea, feedback actions, revision button, counter, and choice RadioGroup, presenting answers as text. */
    readOnly: PropTypes.bool,
    /** Called when Get feedback (or Try again) is clicked. */
    onGetFeedback: PropTypes.func,
    /** Called when a rating is submitted. */
    onSubmitRating: PropTypes.func,
    /** Called when Revise is clicked. */
    onRevise: PropTypes.func,
    /** Optional ref attached to the feedback card heading for focus management. */
    headingRef: PropTypes.oneOfType([
        PropTypes.func,
        PropTypes.shape({ current: PropTypes.any }),
    ]),
    /** Optional ref attached to the reading status line for focus management. */
    readingStatusRef: PropTypes.oneOfType([
        PropTypes.func,
        PropTypes.shape({ current: PropTypes.any }),
    ]),
    /** Optional ref attached to the answer textarea for focus management. */
    textareaRef: PropTypes.oneOfType([
        PropTypes.func,
        PropTypes.shape({ current: PropTypes.any }),
    ]),
    /** Optional ref attached to the feedback rating, for going to it when it is missing. */
    ratingRef: PropTypes.oneOfType([
        PropTypes.func,
        PropTypes.shape({ current: PropTypes.any }),
    ]),
    /** Extension slot for future feedback states. */
    children: PropTypes.node,
};

export default QuestionBlock;
