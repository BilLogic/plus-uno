import React from 'react';
import PropTypes from 'prop-types';

import {
    AiIcon,
    Button,
    Icon,
    RadioGroup,
    Skeleton,
    TextArea,
} from '@/components';

/**
 * AI Feedback Card: draws the feedback block under the tutor's answer.
 *
 * States:
 * - 'reading': loading skeleton lines with "Reading your answer…"
 * - 'shown-unrated' / 'shown-picked': AI feedback content ("What you did well",
 *   "Try next time", "For example") followed by "Rate this feedback" RadioGroup
 *   and "Submit feedback" Button.
 * - 'shown-submitted': AI feedback content followed by "Rating submitted: <choice>".
 */
const AiFeedbackCard = ({
    status = 'shown-unrated',
    feedback,
    selectedRating,
    ratingComment = '',
    submittedRating,
    onRatingChange,
    onCommentChange,
    onSubmitRating,
}) => {
    if (status === 'reading') {
        return (
            <article
                aria-label="AI feedback"
                style={{
                    padding: 'var(--pad-y-lg) var(--pad-x-lg)',
                    borderRadius: 'var(--radius-lg)',
                    backgroundColor: 'var(--ds-background-discovery)',
                    border: 'var(--border-width-default) solid var(--ds-border-discovery-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--stack-md)',
                }}
            >
                <div
                    role="status"
                    aria-label="Getting feedback"
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--inline-sm)',
                    }}
                >
                    <AiIcon name="generate" size={16} />
                    <span
                        style={{
                            font: 'var(--heading-xs)',
                            letterSpacing: 'var(--heading-xs-tracking)',
                            color: 'var(--ds-text)',
                        }}
                    >
                        Reading your answer…
                    </span>
                </div>
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--stack-sm)',
                    }}
                >
                    <Skeleton shape="text" width="100%" height={16} />
                    <Skeleton shape="text" width="90%" height={16} />
                    <Skeleton shape="text" width="95%" height={16} />
                    <Skeleton shape="text" width="60%" height={16} />
                </div>
            </article>
        );
    }

    const isSubmitted = status === 'shown-submitted';
    const displayRating = submittedRating || selectedRating || 'Helpful';

    const radioOptions = [
        { value: 'Helpful', label: 'Helpful' },
        {
            value: 'Not helpful',
            label: 'Not helpful',
            reveal: (
                <TextArea
                    label="What was wrong with this feedback? (optional)"
                    rows={2}
                    value={ratingComment}
                    onChange={(e) => onCommentChange?.(e.target.value)}
                />
            ),
        },
        {
            value: 'Incorrect',
            label: 'Incorrect',
            reveal: (
                <TextArea
                    label="What was incorrect? (optional)"
                    rows={2}
                    value={ratingComment}
                    onChange={(e) => onCommentChange?.(e.target.value)}
                />
            ),
        },
    ];

    return (
        <article
            aria-label="AI feedback"
            style={{
                padding: 'var(--pad-y-lg) var(--pad-x-lg)',
                borderRadius: 'var(--radius-lg)',
                backgroundColor: 'var(--ds-background-discovery)',
                border: 'var(--border-width-default) solid var(--ds-border-discovery-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--stack-md)',
            }}
        >
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--inline-sm)',
                }}
            >
                <AiIcon name="generate" size={16} />
                <span
                    style={{
                        font: 'var(--heading-xs)',
                        letterSpacing: 'var(--heading-xs-tracking)',
                        color: 'var(--ds-text)',
                    }}
                >
                    AI feedback
                </span>
                {feedback?.count && (
                    <span
                        className="body-sm"
                        style={{
                            marginInlineStart: 'auto',
                            color: 'var(--ds-text-subtle)',
                            fontVariantNumeric: 'tabular-nums',
                        }}
                    >
                        {feedback.count}
                    </span>
                )}
            </div>

            {feedback?.whatYouDidWell && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                    <span
                        className="body-sm"
                        style={{
                            fontWeight: 'var(--type-weight-medium)',
                            color: 'var(--ds-text)',
                        }}
                    >
                        What you did well
                    </span>
                    <p style={{ margin: 0, font: 'var(--body-default)', color: 'var(--ds-text)' }}>
                        {feedback.whatYouDidWell}
                    </p>
                </div>
            )}

            {feedback?.tryNextTime && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                    <span
                        className="body-sm"
                        style={{
                            fontWeight: 'var(--type-weight-medium)',
                            color: 'var(--ds-text)',
                        }}
                    >
                        Try next time
                    </span>
                    <p style={{ margin: 0, font: 'var(--body-default)', color: 'var(--ds-text)' }}>
                        {feedback.tryNextTime}
                    </p>
                </div>
            )}

            {feedback?.forExample && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                    <span
                        className="body-sm"
                        style={{
                            fontWeight: 'var(--type-weight-medium)',
                            color: 'var(--ds-text)',
                        }}
                    >
                        For example
                    </span>
                    <blockquote
                        style={{
                            margin: 0,
                            font: 'var(--body-default)',
                            fontStyle: 'italic',
                            color: 'var(--ds-text)',
                        }}
                    >
                        {feedback.forExample}
                    </blockquote>
                </div>
            )}

            {isSubmitted ? (
                <div
                    role="status"
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--inline-sm)',
                        font: 'var(--body-default)',
                        color: 'var(--ds-text)',
                    }}
                >
                    <Icon name="check" size={16} color="success" />
                    <span>{`Rating submitted: ${displayRating}`}</span>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                    <RadioGroup
                        isRequired
                        legend="Rate this feedback"
                        aria-label="Rate this feedback"
                        options={radioOptions}
                        value={selectedRating}
                        onChange={onRatingChange}
                    />
                    <div>
                        <Button
                            appearance="primary"
                            text="Submit feedback"
                            isDisabled={!selectedRating}
                            onClick={onSubmitRating}
                        />
                    </div>
                </div>
            )}
        </article>
    );
};

AiFeedbackCard.propTypes = {
    status: PropTypes.oneOf(['reading', 'shown-unrated', 'shown-picked', 'shown-submitted']),
    feedback: PropTypes.shape({
        count: PropTypes.string,
        whatYouDidWell: PropTypes.string,
        tryNextTime: PropTypes.string,
        forExample: PropTypes.string,
    }),
    selectedRating: PropTypes.string,
    ratingComment: PropTypes.string,
    submittedRating: PropTypes.string,
    onRatingChange: PropTypes.func,
    onCommentChange: PropTypes.func,
    onSubmitRating: PropTypes.func,
};

export default AiFeedbackCard;
