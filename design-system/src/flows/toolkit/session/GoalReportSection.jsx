import React from 'react';
import PropTypes from 'prop-types';

import { Facts, SectionMessage, TextArea } from '@/components';

/** What the form asks for when it is sent empty. */
export const EXPECTED_ERROR = 'Say what you expected to see';

/**
 * Report goal data: what PLUS shows for the student, filled in by the app, and
 * what the tutor expected. The student pop-up switches to it from its More
 * menu. The Slack post links to the student and leaves out their name.
 */
const GoalReportSection = ({ shown, value = '', error, failed = false, sending = false, onChange }) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
        {failed ? (
            <SectionMessage appearance="danger" title="Report wasn’t sent" dismissible={false}>
                What you wrote is kept. Check your connection, then Try again.
            </SectionMessage>
        ) : null}
        <Facts items={shown} />
        <TextArea
            data-autofocus
            label="What did you expect?"
            placeholder="Such as: IXL shows 45 minutes this week"
            rows={3}
            value={value}
            invalid={Boolean(error)}
            errorMessage={error}
            readOnly={sending}
            onChange={(event) => onChange?.(event.target.value)}
        />
    </div>
);

GoalReportSection.propTypes = {
    /** What PLUS shows for the student's goals, as Facts items. */
    shown: PropTypes.arrayOf(PropTypes.shape({ label: PropTypes.string, value: PropTypes.string })).isRequired,
    /** What the tutor expected. */
    value: PropTypes.string,
    /** What to fix, after a blocked send. */
    error: PropTypes.string,
    /** The last send failed. */
    failed: PropTypes.bool,
    /** The report is on its way: the field is read-only. */
    sending: PropTypes.bool,
    /** Called with the text on every change. */
    onChange: PropTypes.func,
};

export default GoalReportSection;
