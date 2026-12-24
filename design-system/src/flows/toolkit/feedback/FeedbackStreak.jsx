import React from 'react';
import PropTypes from 'prop-types';

import { Heading, Icon } from '@/components';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Indicators'];

/**
 * One dot per session: a check on a filled dot when the reflection was on
 * time, an outlined clock when it was late, so a late session never relies
 * on color alone.
 */
const Dot = ({ isOnTime }) => (
    <span
        className="plus-icon-fit"
        style={{
            display: 'inline-grid',
            placeItems: 'center',
            inlineSize: 'var(--icon-lg)',
            blockSize: 'var(--icon-lg)',
            borderRadius: 'var(--radius-full)',
            background: isOnTime ? 'var(--ds-background-brand-bold)' : 'transparent',
            printColorAdjust: 'exact',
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

/** Headline naming the on-time reflections in a row for the current or an earlier period. */
const streakHeadline = (count, isEarlier) => {
    if (isEarlier) {
        if (count === 0) return 'You ended without an on-time reflection';
        if (count === 1) return 'Your last reflection was on time';
        return `You ended with ${count} on-time reflections in a row`;
    }
    if (count === 0) return 'No on-time reflections in a row yet';
    if (count === 1) return 'Your latest reflection was on time';
    return `You have ${count} on-time reflections in a row`;
};

/**
 * Feedback streak: the first block under the Feedback page title, with no
 * card around it. A flame and the headline count the on-time reflections in
 * a row, or what an earlier period ended with; a dot per session in the
 * period marks each one on time or late; the summary gives the sessions,
 * the reflections on time and, when it happened, that the tutor tried last
 * period's tip.
 */
const FeedbackStreak = ({ count, sessions, triedTip, isEarlier = false }) => {
    const onTime = sessions.filter(Boolean).length;
    return (
        <section
            aria-label="This period"
            data-testid="feedback-streak"
            style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--stack-md)',
                maxInlineSize: 'calc(100vw - var(--page-pad) * 2)',
            }}
        >
            <Icon name="fire" iconStyle="solid" size={16} style={{ color: 'var(--ds-icon-accent-orange)' }} />
            <Heading size="lg" as="h2">{streakHeadline(count, isEarlier)}</Heading>
            <span role="img" aria-label={`${onTime} of ${sessions.length} sessions had a reflection on time`} style={{ display: 'flex', gap: 'var(--inline-sm)', alignSelf: 'flex-start' }}>
                {sessions.map((isOnTime, index) => <Dot key={index} isOnTime={isOnTime} />)}
            </span>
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
    /** Whether the streak is for an earlier period rather than the current one. */
    isEarlier: PropTypes.bool,
};

export default FeedbackStreak;
