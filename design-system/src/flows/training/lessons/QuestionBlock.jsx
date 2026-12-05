import React, { useId } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    Heading,
    IconButton,
    RadioGroup,
    SectionMessage,
    TextArea,
} from '@/components';

import AiFeedbackCard from './AiFeedbackCard.jsx';

/**
 * A lesson question block.
 *
 * In choice mode (check-yourself):
 * - Question heading (h3)
 * - Soft RadioGroup with choices
 * - Revealed model answer once answered
 *
 * In idle or failed state (free-text):
 * - Free-text TextArea for answering
 * - Counter row with info icon and "Get feedback" (or "Try again" on failure)
 * - Error SectionMessage when feedback fails to arrive
 *
 * In reading, shown, or rated states (free-text):
 * - Question heading (h3)
 * - Locked answer row under "Your answer" with optional "Revise · N left" or "All 3 feedback used"
 * - Locked answer box
 * - AiFeedbackCard
 */
const QuestionBlock = ({
    question,
    answer = '',
    onChange,
    showError = false,
    feedbackStatus = 'idle',
    feedback,
    feedbackUsed = 0,
    feedbackMax = 3,
    rating,
    isReadOnly = false,
    onGetFeedback,
    onSubmitRating,
    onRevise,
    headingRef,
    readingStatusRef,
    textareaRef,
    children,
}) => {
    const id = useId();
    const studentName = question.student?.name;
    const questionTitle = question.title;

    const isChoice = question?.kind === 'check-yourself'
        || question?.kind === 'choice'
        || question?.noAi
        || Boolean(question?.options || question?.choices);

    if (isChoice) {
        const options = question?.options || question?.choices || [];
        const modelAnswer = question?.modelAnswer || question?.explanation || question?.noAiWhy || '';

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
                    onChange={onChange}
                    isReadOnly={isReadOnly}
                />

                {Boolean(answer) && modelAnswer ? (
                    <p
                        role="status"
                        className="body-md"
                        style={{
                            margin: 0,
                            color: 'var(--ds-text)',
                        }}
                    >
                        {modelAnswer}
                    </p>
                ) : null}

                {children}
            </div>
        );
    }

    const isLocked = isReadOnly || ['reading', 'shown', 'rated'].includes(feedbackStatus);
    const isFailed = feedbackStatus === 'failed';
    const feedbackLeft = Math.max(0, feedbackMax - feedbackUsed);

    if (isLocked) {
        return (
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--stack-md)',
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

                        {!isReadOnly && feedbackStatus === 'rated' && feedbackLeft > 0 && (
                            <Button
                                appearance="subtle"
                                spacing="compact"
                                text={`Revise · ${feedbackLeft} left`}
                                onClick={onRevise}
                            />
                        )}

                        {!isReadOnly && feedbackStatus === 'rated' && feedbackLeft === 0 && (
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
                        status={feedbackStatus === 'idle' ? 'rated' : feedbackStatus}
                        feedback={feedback}
                        feedbackUsed={feedbackUsed}
                        feedbackMax={feedbackMax}
                        rating={rating}
                        isReadOnly={isReadOnly}
                        onSubmitRating={onSubmitRating}
                        headingRef={headingRef}
                        readingStatusRef={readingStatusRef}
                    />
                )}

                {children}
            </div>
        );
    }

    const placeholder = studentName
        ? `Write it the way you would say it to ${studentName}`
        : undefined;

    const warningMessage = showError && studentName
        ? `Write what you would say to ${studentName} in a full sentence. Nothing was used.`
        : undefined;

    const countText = showError || isFailed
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
            <TextArea
                ref={textareaRef}
                id={id}
                label={questionTitle}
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
                <IconButton
                    appearance="subtle"
                    icon="circle-info"
                    label="About AI feedback"
                    tooltip="AI feedback reads your answer and suggests one change."
                />
                {isFailed ? (
                    <Button
                        appearance="default"
                        iconBefore="wand-magic-sparkles"
                        text="Try again"
                        onClick={() => onGetFeedback?.(answer)}
                    />
                ) : (
                    <Button
                        appearance="default"
                        iconBefore="wand-magic-sparkles"
                        text="Get feedback"
                        isDisabled={feedbackLeft === 0}
                        onClick={() => onGetFeedback?.(answer)}
                    />
                )}
            </div>

            {isFailed && (
                <SectionMessage
                    appearance="warning"
                    title="Feedback didn’t come through."
                    dismissible={false}
                >
                    Your answer is saved and nothing was used.
                </SectionMessage>
            )}

            {children}
        </div>
    );
};

QuestionBlock.propTypes = {
    /** The question definition. */
    question: PropTypes.shape({
        id: PropTypes.string,
        kind: PropTypes.string,
        noAi: PropTypes.bool,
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
        options: PropTypes.arrayOf(PropTypes.oneOfType([
            PropTypes.string,
            PropTypes.shape({
                value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
                label: PropTypes.node.isRequired,
            }),
        ])),
        choices: PropTypes.arrayOf(PropTypes.oneOfType([
            PropTypes.string,
            PropTypes.shape({
                value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
                label: PropTypes.node.isRequired,
            }),
        ])),
        modelAnswer: PropTypes.string,
        explanation: PropTypes.string,
        noAiWhy: PropTypes.string,
    }).isRequired,
    /** The current answer value in the text area or selected choice. */
    answer: PropTypes.string,
    /** Called when the text area value or selected choice changes. */
    onChange: PropTypes.func,
    /** Whether validation failed and the short answer error should show. */
    showError: PropTypes.bool,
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
    /** Whether the question block is rendered in read-only mode. */
    isReadOnly: PropTypes.bool,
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
    /** Extension slot for future feedback states. */
    children: PropTypes.node,
};

export default QuestionBlock;
