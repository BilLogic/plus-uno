import React from 'react';
import PropTypes from 'prop-types';

import { Button, Card, ProgressBar } from '@/components';

export const BANNER = 'banner';

const column = (gapVar) => ({ display: 'flex', flexDirection: 'column', gap: `var(${gapVar})` });
const subtle = { color: 'var(--ds-text-subtle)' };
const tabular = { fontVariantNumeric: 'tabular-nums' };

/**
 * The on-time meter: reflections written within 24 hours of the session
 * ending, of all. A meter, not progress: it measures a share, nothing is
 * loading toward it.
 */
const OnTimeMeter = ({ written, of }) => (
    <div style={{ ...column('--stack-sm'), inlineSize: 'var(--width-1500)', maxInlineSize: '100%' }}>
        <div
            data-testid="due-banner-meter-label"
            style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--inline-md)' }}
        >
            <span className="body-sm" style={subtle}>Written within 24 hours</span>
            <span className="body-sm" style={tabular}>{`${written} of ${of}`}</span>
        </div>
        <ProgressBar
            type="measurement"
            value={written}
            min={0}
            // With no sessions yet the range would be empty, and an empty range draws full.
            max={of || 1}
            ariaLabel="Written within 24 hours"
            getValueLabel={(val) => `${val ?? 0} of ${of}`}
        />
    </div>
);

OnTimeMeter.propTypes = {
    written: PropTypes.number.isRequired,
    of: PropTypes.number.isRequired,
};

/**
 * What the card says under its title: the reflection its button opens and when
 * that is due, then the oldest one owed when it is another.
 */
const owedLine = (nextOwed, oldestOwed) => {
    if (!nextOwed) return undefined;
    const next = `Next is ${nextOwed.date}, ${nextOwed.due.charAt(0).toLowerCase()}${nextOwed.due.slice(1)}.`;
    return oldestOwed && oldestOwed.date !== nextOwed.date ? `${next} The oldest is from ${oldestOwed.date}.` : next;
};

/**
 * The card at the top of Reflections: how many reflections are owed, the
 * next one to write and the oldest, the on-time meter and one primary action.
 */
const ReflectionDueCard = ({ owedCount, nextOwed, oldestOwed, onTime, onWriteReflection }) => (
    <Card
        data-testid="due-banner"
        data-drill-row={BANNER}
        surface="raised"
        title={owedCount ? `${owedCount} reflection${owedCount === 1 ? '' : 's'} to write` : "You're caught up"}
        description={owedCount ? owedLine(nextOwed, oldestOwed) : undefined}
        actions={(
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: 'var(--inline-xl)' }}>
                <OnTimeMeter written={onTime.written} of={onTime.of} />
                {owedCount ? <Button data-testid="due-banner-write-button" text="Write reflection" appearance="primary" onClick={() => onWriteReflection?.()} /> : null}
            </div>
        )}
    />
);

ReflectionDueCard.propTypes = {
    /** The number of owed reflections to write. If 0, the card shows "You're caught up". */
    owedCount: PropTypes.number.isRequired,
    /** The owed reflection "Write reflection" opens: its session date and its status, "Due in 5 h" or "Overdue". Null or omitted when caught up. */
    nextOwed: PropTypes.shape({ date: PropTypes.string.isRequired, due: PropTypes.string.isRequired }),
    /** The oldest owed reflection's session date, named only when it is not the next one. Null or omitted when caught up. */
    oldestOwed: PropTypes.shape({ date: PropTypes.string }),
    /** Reflections written within 24 hours of session end, and total count. */
    onTime: PropTypes.shape({ written: PropTypes.number, of: PropTypes.number }).isRequired,
    /** Handler called when the "Write reflection" button is clicked. */
    onWriteReflection: PropTypes.func,
};

export { ReflectionDueCard, ReflectionDueCard as DueBanner };
export default ReflectionDueCard;
