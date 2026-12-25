import React, { useId } from 'react';
import PropTypes from 'prop-types';

import {
    AiIcon,
    FeedbackRating,
    Icon,
    Skeleton,
} from '@/components';
import { FieldCaption } from '@/lib/field';

const RATING_LABELS = {
    helpful: 'Helpful',
    'not-helpful': 'Not helpful',
    inaccurate: 'Inaccurate',
};

/**
 * AI Feedback Card: draws the feedback block under the tutor's answer.
 *
 * States:
 * - 'reading': loading skeleton lines with "Reading your answer…"
 * - 'shown': AI feedback content ("What you did well", "Try next time", "For example")
 *   followed by Core `FeedbackRating` component with "Rate this feedback".
 * - 'rated': AI feedback content followed by Core `FeedbackRating` with the chosen rating.
 */
const AiFeedbackCard = ({
    status = 'shown',
    feedback,
    feedbackUsed,
    feedbackMax = 3,
    rating,
    readOnly = false,
    onSubmitRating,
    headingRef,
    readingStatusRef,
    ratingRef,
    isRatingMissing = false,
}) => {
    const missingId = useId();

    if (status === 'reading') {
        return (
            <article
                aria-label="AI feedback"
                aria-busy="true"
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
                    ref={readingStatusRef}
                    tabIndex={-1}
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

    const ratingValue = (typeof rating === 'object' ? rating?.rating : rating) || undefined;

    // A finished lesson whose feedback was never rated ends with the feedback.
    const showsRating = !readOnly || Boolean(ratingValue);

    const handleFeedback = ({ rating: nextRating, comment }) => {
        if (!nextRating) {
            return;
        }
        // A change of a given rating counts on the press: held back, the old rating would stay chosen and the follow-up would never open.
        const isChange = Boolean(ratingValue) && nextRating !== ratingValue;
        if (nextRating === 'helpful' || isChange) {
            onSubmitRating?.({ rating: nextRating, comment });
        } else if (comment !== undefined) {
            onSubmitRating?.({ rating: nextRating, comment });
        }
    };

    return (
        <article
            aria-label="AI feedback"
            aria-describedby={isRatingMissing ? missingId : undefined}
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
                ref={headingRef}
                tabIndex={-1}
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
                {feedbackUsed > 0 && (
                    <span
                        className="body-sm"
                        style={{
                            marginInlineStart: 'auto',
                            color: 'var(--ds-text-subtle)',
                            fontVariantNumeric: 'tabular-nums',
                        }}
                    >
                        {`Feedback ${feedbackUsed} of ${feedbackMax}`}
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
                    <p
                        style={{
                            margin: 0,
                            font: 'var(--body-default)',
                            letterSpacing: 'var(--body-default-tracking)',
                            color: 'var(--ds-text)',
                        }}
                    >
                        {feedback.whatYouDidWell}
                    </p>
                </div>
            )}

            <div
                style={{
                    borderBlockStart: 'var(--border-width-default) solid var(--ds-border)',
                }}
            />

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
                    <p
                        style={{
                            margin: 0,
                            font: 'var(--body-default)',
                            letterSpacing: 'var(--body-default-tracking)',
                            color: 'var(--ds-text)',
                        }}
                    >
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
                            letterSpacing: 'var(--body-default-tracking)',
                            fontStyle: 'italic',
                            color: 'var(--ds-text)',
                        }}
                    >
                        {feedback.forExample}
                    </blockquote>
                </div>
            )}

            {showsRating ? (
                <div
                    style={{
                        borderBlockStart: 'var(--border-width-default) solid var(--ds-border)',
                    }}
                />
            ) : null}

            {showsRating && readOnly ? (
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--inline-sm)',
                        font: 'var(--body-default)',
                        letterSpacing: 'var(--body-default-tracking)',
                        color: 'var(--ds-text)',
                    }}
                >
                    <Icon name="check" size={16} color="success" />
                    <span>{`Rating submitted: ${RATING_LABELS[ratingValue] || ratingValue}`}</span>
                </div>
            ) : null}

            {!readOnly ? (
                <div ref={ratingRef}>
                    <FeedbackRating
                        label="Rate this feedback"
                        value={ratingValue}
                        // The lesson calls feedback rated once a rating has gone.
                        defaultSent={status === 'rated'}
                        onFeedback={handleFeedback}
                    />
                </div>
            ) : null}

            <FieldCaption
                tone="warning"
                message={isRatingMissing
                    ? <span id={missingId} data-group-message="">Rate this feedback to go on.</span>
                    : undefined}
            />
        </article>
    );
};

AiFeedbackCard.propTypes = {
    /** The feedback lifecycle status within the card. */
    status: PropTypes.oneOf(['reading', 'shown', 'rated']),
    /** The feedback content object with recommendations. */
    feedback: PropTypes.shape({
        whatYouDidWell: PropTypes.string,
        tryNextTime: PropTypes.string,
        forExample: PropTypes.string,
    }),
    /** Number of feedback requests used so far. */
    feedbackUsed: PropTypes.number,
    /** Maximum number of feedback requests allowed. */
    feedbackMax: PropTypes.number,
    /** Current rating value or rating payload object. */
    rating: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
    /** When true, hides the FeedbackRating controls and displays the submitted rating line, or nothing when no rating was sent. */
    readOnly: PropTypes.bool,
    /** Handler called with `{ rating, comment }` when feedback is rated. */
    onSubmitRating: PropTypes.func,
    /** Optional ref attached to the card heading for focus management. */
    headingRef: PropTypes.oneOfType([
        PropTypes.func,
        PropTypes.shape({ current: PropTypes.any }),
    ]),
    /** Optional ref attached to the reading status line for focus management. */
    readingStatusRef: PropTypes.oneOfType([
        PropTypes.func,
        PropTypes.shape({ current: PropTypes.any }),
    ]),
    /** Optional ref attached to the rating and its follow-up, for going to it when it is missing. */
    ratingRef: PropTypes.oneOfType([
        PropTypes.func,
        PropTypes.shape({ current: PropTypes.any }),
    ]),
    /** The tutor chose Next before rating: a warning under the rating says so. */
    isRatingMissing: PropTypes.bool,
};

export default AiFeedbackCard;
