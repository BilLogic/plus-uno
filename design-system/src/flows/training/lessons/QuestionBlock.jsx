import React, { useId } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    Heading,
    IconButton,
    SectionMessage,
    TextArea,
} from '@/components';

import AiFeedbackCard from './AiFeedbackCard.jsx';

/**
 * A lesson question block.
 *
 * In idle or failed state:
 * - Free-text TextArea for answering
 * - Counter row with info icon and "Get feedback" (or "Try again" on failure)
 * - Error SectionMessage when feedback fails to arrive
 *
 * In reading or shown states:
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
    feedbackLeft = 3,
    feedbackMax = 3,
    selectedRating,
    ratingComment = '',
    submittedRating,
    onGetFeedback,
    onRatingChange,
    onCommentChange,
    onSubmitRating,
    onRevise,
    children,
}) => {
    const id = useId();
    const studentName = question.student?.name;
    const questionTitle = question.title;

    const isLocked = ['reading', 'shown-unrated', 'shown-picked', 'shown-submitted'].includes(feedbackStatus);
    const isFailed = feedbackStatus === 'failed';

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

                        {feedbackStatus === 'shown-submitted' && feedbackLeft > 0 && (
                            <Button
                                appearance="subtle"
                                spacing="compact"
                                text={`Revise · ${feedbackLeft} left`}
                                onClick={onRevise}
                            />
                        )}

                        {feedbackStatus === 'shown-submitted' && feedbackLeft === 0 && (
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

                <AiFeedbackCard
                    status={feedbackStatus}
                    feedback={feedback}
                    selectedRating={selectedRating}
                    ratingComment={ratingComment}
                    submittedRating={submittedRating}
                    onRatingChange={onRatingChange}
                    onCommentChange={onCommentChange}
                    onSubmitRating={onSubmitRating}
                />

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
                        text="Try again"
                        onClick={onGetFeedback}
                    />
                ) : (
                    <Button
                        appearance="default"
                        iconBefore="wand-magic-sparkles"
                        text="Get feedback"
                        isDisabled={feedbackLeft === 0}
                        onClick={onGetFeedback}
                    />
                )}
            </div>

            {isFailed && (
                <SectionMessage appearance="warning">
                    Feedback didn’t come through. Your answer is saved and nothing was used.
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
        title: PropTypes.string.isRequired,
        student: PropTypes.shape({
            name: PropTypes.string.isRequired,
            grade: PropTypes.string,
            medium: PropTypes.string,
            line: PropTypes.string,
        }),
    }).isRequired,
    /** The current answer value in the text area. */
    answer: PropTypes.string,
    /** Called when the text area value changes. */
    onChange: PropTypes.func,
    /** Whether validation failed and the short answer error should show. */
    showError: PropTypes.bool,
    /** The AI feedback status. */
    feedbackStatus: PropTypes.oneOf(['idle', 'reading', 'shown-unrated', 'shown-picked', 'shown-submitted', 'failed']),
    /** The feedback data object. */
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
    /** Selected rating value. */
    selectedRating: PropTypes.string,
    /** Comment text for the selected rating. */
    ratingComment: PropTypes.string,
    /** Final submitted rating value. */
    submittedRating: PropTypes.string,
    /** Called when Get feedback (or Try again) is clicked. */
    onGetFeedback: PropTypes.func,
    /** Called when rating changes. */
    onRatingChange: PropTypes.func,
    /** Called when rating comment changes. */
    onCommentChange: PropTypes.func,
    /** Called when Submit feedback is clicked. */
    onSubmitRating: PropTypes.func,
    /** Called when Revise is clicked. */
    onRevise: PropTypes.func,
    /** Extension slot for future feedback states. */
    children: PropTypes.node,
};

export default QuestionBlock;
