import React from 'react';
import PropTypes from 'prop-types';

import { StatusTag } from '@/components';

import { MISSED_TAGS } from './missedSessions.js';
import { Fact } from './ReportFacts.jsx';

/** The tag for a missed session's outcome: `pending`, `excused` or `unexcused`. */
export const MissedTag = ({ decision }) => (
    <StatusTag appearance={MISSED_TAGS[decision].appearance}>{MISSED_TAGS[decision].text}</StatusTag>
);

MissedTag.propTypes = {
    decision: PropTypes.oneOf(Object.keys(MISSED_TAGS)).isRequired,
};

/** A sent explanation of a missed session, as text: the same for the tutor who wrote it and the supervisor who reads it. */
const MissedFacts = ({ explanation, decision }) => (
    <dl style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)', margin: 0 }}>
        {decision ? <Fact label="Decision"><MissedTag decision={decision} /></Fact> : null}
        <Fact label="Reason">{explanation.reason}</Fact>
        {explanation.reason === 'Other' && explanation.other?.trim() ? <Fact label="What happened">{explanation.other}</Fact> : null}
        {explanation.notes?.trim() ? <Fact label="Anything to add">{explanation.notes}</Fact> : null}
    </dl>
);

MissedFacts.propTypes = {
    /** The explanation's answers, as `NoShowFlow` sends them. */
    explanation: PropTypes.shape({
        reason: PropTypes.string.isRequired,
        other: PropTypes.string,
        notes: PropTypes.string,
    }).isRequired,
    /** Drawn as a tag above the reason. Left out, no Decision row. */
    decision: PropTypes.oneOf(Object.keys(MISSED_TAGS)),
};

export default MissedFacts;
