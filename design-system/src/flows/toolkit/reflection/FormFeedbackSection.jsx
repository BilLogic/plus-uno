import React from 'react';
import PropTypes from 'prop-types';

import { RadioGroup, TextArea, Card } from '@/components';
import { MISSING_ONE, questions } from './WholeSessionSection.jsx';

export const FORM_FEEDBACK_ID = 'wrap-up-form-feedback';

/**
 * Periodic section on the Wrap-up step asking how intuitive the reflection form was: a 1 to 5 scale and two optional open-ended fields.
 */
const FormFeedbackSection = ({ formFeedback, onAnswersChange, isMissing = false }) => {
    const changeFeedback = (patch) => onAnswersChange?.({
        formFeedback: { ...formFeedback, ...patch },
    });

    return (
        <div id={FORM_FEEDBACK_ID} data-testid="form-feedback-section" tabIndex={-1} style={{ borderRadius: 'var(--card-radius)' }}>
            <Card surface="default" title="Form feedback" description="Asked at most every 3 weeks." gap="lg">
                <div style={questions}>
                    <RadioGroup
                        id="wrap-up-form-feedback-rating"
                        legend="On a scale from 1–5, how intuitive did you find the reflection form?"
                        appearance="soft"
                        orientation="inline"
                        options={['1', '2', '3', '4', '5']}
                        value={formFeedback.rating}
                        onValueChange={(rating) => changeFeedback({ rating })}
                        error={isMissing ? MISSING_ONE : undefined}
                    />
                    <TextArea
                        id="wrap-up-form-feedback-experience"
                        label="How was your reflection experience?"
                        labelMarker="optional"
                        caption="Were there any questions within the form that you found unclear or unnecessary?"
                        value={formFeedback.experience}
                        onChange={(event) => changeFeedback({ experience: event.target.value })}
                    />
                    <TextArea
                        id="wrap-up-form-feedback-comments"
                        label="Any additional comments or concerns?"
                        labelMarker="optional"
                        value={formFeedback.comments}
                        onChange={(event) => changeFeedback({ comments: event.target.value })}
                    />
                </div>
            </Card>
        </div>
    );
};

FormFeedbackSection.propTypes = {
    formFeedback: PropTypes.shape({
        rating: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
        experience: PropTypes.string,
        comments: PropTypes.string,
    }).isRequired,
    onAnswersChange: PropTypes.func,
    isMissing: PropTypes.bool,
};

export default FormFeedbackSection;
