import React from 'react';
import PropTypes from 'prop-types';

export const Fact = ({ label, children }) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
        <dt className="body-sm" style={{ color: 'var(--ds-text-subtle)', fontWeight: 'var(--type-weight-regular)' }}>{label}</dt>
        <dd className="body-default" style={{ margin: 0 }}>{children}</dd>
    </div>
);

Fact.propTypes = {
    label: PropTypes.string.isRequired,
    children: PropTypes.node.isRequired,
};

/** A sent report of a session that did not happen, as text: the same for the tutor who wrote it and the supervisor who reads it. */
const ReportFacts = ({ report }) => (
    <dl style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)', margin: 0 }}>
        <Fact label="Why it didn’t happen">{report.reasons.join(', ')}</Fact>
        <Fact label="What happened">{report.whatHappened}</Fact>
        {report.anythingToAdd?.trim() ? <Fact label="Anything to add">{report.anythingToAdd}</Fact> : null}
        <Fact label="Recording">{report.hasRecording === 'yes' ? 'Zoom recording attached' : 'No recording'}</Fact>
    </dl>
);

ReportFacts.propTypes = {
    /** The report's answers, as `ReportCard` keeps them. */
    report: PropTypes.shape({
        reasons: PropTypes.arrayOf(PropTypes.string).isRequired,
        whatHappened: PropTypes.string.isRequired,
        anythingToAdd: PropTypes.string,
        hasRecording: PropTypes.oneOf(['yes', 'no']),
    }).isRequired,
};

export default ReportFacts;
