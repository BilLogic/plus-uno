import React from 'react';
import PropTypes from 'prop-types';

import { Heading, Icon, Tooltip } from '@/components';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Indicators'];

/**
 * One dot per session: a check on a filled dot when the reflection was on
 * time, an outlined clock when it was late, so a late session never relies
 * on color alone.
 */
const Dot = ({ isOnTime }) => (
    <span
        style={{
            display: 'inline-grid',
            placeItems: 'center',
            inlineSize: 'var(--icon-lg)',
            blockSize: 'var(--icon-lg)',
            borderRadius: 'var(--radius-full)',
            background: isOnTime ? 'var(--ds-background-brand-bold)' : 'transparent',
            boxShadow: isOnTime ? 'none' : 'inset 0 0 0 var(--border-width-default) var(--ds-border-bold)',
        }}
    >
        {isOnTime
            ? <Icon name="check" iconStyle="solid" size={12} color="inverse" />
            : <Icon name="clock" iconStyle="regular" size={12} color="subtle" />}
    </span>
);

Dot.propTypes = {
    isOnTime: PropTypes.bool.isRequired,
};

/**
 * Feedback streak: the first block under the Feedback page title, with no
 * card around it. A flame and the headline count the sessions in a row with
 * a reflection on time (within 24 hours); a dot per session in the period
 * marks each one on time or late; the summary gives the sessions, the
 * reflections on time and, when it happened, that the tutor tried last
 * period's tip.
 */
const FeedbackStreak = ({ count, sessions, triedTip }) => {
    const onTime = sessions.filter(Boolean).length;
    return (
        <section aria-label="This period" data-testid="feedback-streak" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
            <Icon name="fire" iconStyle="solid" size={16} style={{ color: 'var(--ds-icon-accent-orange)' }} />
            <Heading size="lg" as="h2">{`You’re on a ${count}-session streak`}</Heading>
            <Tooltip text="One dot per session. Filled is a reflection filed within 24 h; hollow was later. Target 90%.">
                <span role="img" aria-label={`${onTime} of ${sessions.length} sessions had a reflection on time`} style={{ display: 'flex', gap: 'var(--inline-sm)', alignSelf: 'flex-start' }}>
                    {sessions.map((isOnTime, index) => <Dot key={index} isOnTime={isOnTime} />)}
                </span>
            </Tooltip>
            <p className="body-default" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>
                <strong style={{ color: 'var(--ds-text)' }}>{sessions.length}</strong>
                {' sessions · '}
                <strong style={{ color: 'var(--ds-text)' }}>{onTime}</strong>
                {' reflections on time'}
                {triedTip && ` · you tried last time’s tip with ${triedTip}`}
            </p>
        </section>
    );
};

FeedbackStreak.propTypes = {
    /** Sessions in a row with a reflection on time, ending with the latest. */
    count: PropTypes.number.isRequired,
    /** One entry per session in the period, oldest first: true when its reflection was on time. */
    sessions: PropTypes.arrayOf(PropTypes.bool).isRequired,
    /** The student the tutor tried last period's tip with, when they did. */
    triedTip: PropTypes.string,
};

export default FeedbackStreak;
