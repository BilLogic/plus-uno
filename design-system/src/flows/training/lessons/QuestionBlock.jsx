import React, { useId } from 'react';
import PropTypes from 'prop-types';

import { Button, IconButton, TextArea } from '@/components';

/**
 * A lesson question block with a free-text TextArea, feedback counter,
 * info tooltip, "Get feedback" button, and an extension slot for future feedback states.
 */
const QuestionBlock = ({
    question,
    answer = '',
    onChange,
    showError = false,
    feedbackLeft = 3,
    feedbackMax = 3,
    onGetFeedback,
    children,
}) => {
    const id = useId();
    const studentName = question.student?.name;
    const questionTitle = question.title;

    const placeholder = studentName
        ? `Write it the way you would say it to ${studentName}`
        : undefined;

    const warningMessage = showError && studentName
        ? `Write what you would say to ${studentName} in a full sentence. Nothing was used.`
        : undefined;

    const countText = showError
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
                <Button
                    appearance="default"
                    iconBefore="wand-magic-sparkles"
                    text="Get feedback"
                    onClick={onGetFeedback}
                />
            </div>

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
    /** Number of feedback requests remaining. */
    feedbackLeft: PropTypes.number,
    /** Maximum number of feedback requests allowed. */
    feedbackMax: PropTypes.number,
    /** Called when Get feedback is clicked. */
    onGetFeedback: PropTypes.func,
    /** Extension slot for future feedback states. */
    children: PropTypes.node,
};

export default QuestionBlock;
