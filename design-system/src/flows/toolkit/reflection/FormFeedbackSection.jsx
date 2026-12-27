import React, { useId } from 'react';
import PropTypes from 'prop-types';

import { RadioGroup, TextArea, Card } from '@/components';
import { MISSING_ONE, questions } from './WholeSessionSection.jsx';

export const FORM_FEEDBACK_ID = 'wrap-up-form-feedback';

/**
 * Periodic section on the Wrap-up step asking how intuitive the reflection form was: a 1 to 5 scale and two optional open-ended fields.
 */
const FormFeedbackSection = ({ id, formFeedback, onAnswersChange, isMissing = false }) => {
    const ownId = useId();
    const fieldId = id ?? ownId;
    const changeFeedback = (patch) => onAnswersChange?.({
        formFeedback: { ...formFeedback, ...patch },
    });

    return (
        <div id={id} data-testid="form-feedback-section" tabIndex={-1} style={{ borderRadius: 'var(--card-radius)' }}>
            <Card surface="default" title="Form feedback" description="Asked at most every 3 weeks." gap="lg">
                <div style={questions}>
                    <RadioGroup
                        id={`${fieldId}-rating`}
                        legend="On a scale from 1–5, how intuitive did you find the reflection form?"
                        appearance="soft"
                        orientation="inline"
                        options={['1', '2', '3', '4', '5']}
                        value={formFeedback.rating}
                        onValueChange={(rating) => changeFeedback({ rating })}
                        error={isMissing ? MISSING_ONE : undefined}
                    />
                    <TextArea
                        id={`${fieldId}-experience`}
                        label="How was your reflection experience?"
                        labelMarker="optional"
                        caption="Were there any questions within the form that you found unclear or unnecessary?"
                        value={formFeedback.experience}
                        onChange={(event) => changeFeedback({ experience: event.target.value })}
                    />
                    <TextArea
                        id={`${fieldId}-comments`}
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
    /** The section's `id`, which its fields' ids are built from. Generated for the fields when omitted. */
    id: PropTypes.string,
    /** The answers so far: the `rating` of the form, the `experience` and any `comments`. */
    formFeedback: PropTypes.shape({
        rating: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
        experience: PropTypes.string,
        comments: PropTypes.string,
    }).isRequired,
    /** Called with `{ formFeedback }` holding the changed answers. */
    onAnswersChange: PropTypes.func,
    /** Marks the rating as still needed. */
    isMissing: PropTypes.bool,
};

export default FormFeedbackSection;
