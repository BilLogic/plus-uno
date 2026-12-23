import React, { useId } from 'react';
import PropTypes from 'prop-types';

import { Button, Card, Tag } from '@/components';

export const BANNER = 'banner';

const column = (gapVar) => ({ display: 'flex', flexDirection: 'column', gap: `var(${gapVar})` });
const subtle = { color: 'var(--ds-text-subtle)' };
const tabular = { fontVariantNumeric: 'tabular-nums' };

/**
 * The on-time meter: reflections written within 24 hours of the session
 * ending, of all. A meter, not progress: it measures a share, nothing is
 * loading toward it.
 */
const OnTimeMeter = ({ written, of }) => {
    const labelId = useId();
    const percent = of ? (written / of) * 100 : 0;
    return (
        <div style={{ ...column('--stack-sm'), inlineSize: 'var(--width-1500)', maxInlineSize: '100%' }}>
            <div
                data-testid="due-banner-meter-label"
                style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--inline-md)' }}
            >
                <span id={labelId} className="body-sm" style={subtle}>Written within 24 hours</span>
                <span className="body-sm" style={tabular}>{`${written} of ${of}`}</span>
            </div>
            <div
                role="meter"
                aria-labelledby={labelId}
                aria-valuemin={0}
                aria-valuemax={of}
                aria-valuenow={written}
                aria-valuetext={`${written} of ${of}`}
                style={{
                    blockSize: 'var(--progress-bar-height)',
                    borderRadius: 'var(--radius-full)',
                    background: 'var(--ds-background-neutral)',
                    printColorAdjust: 'exact',
                    overflow: 'hidden',
                }}
            >
                <div
                    style={{
                        blockSize: '100%',
                        inlineSize: `${percent}%`,
                        borderRadius: 'var(--radius-full)',
                        background: 'var(--ds-background-brand-bold)',
                    }}
                />
            </div>
        </div>
    );
};

OnTimeMeter.propTypes = {
    written: PropTypes.number.isRequired,
    of: PropTypes.number.isRequired,
};

/**
 * What the card says under its title: the reflection its button opens and when
 * that is due, then the oldest one owed when it is another. Nothing once none is owed.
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
const ReflectionDueCard = ({ owedCount, nextOwed, oldestOwed, onTime, isExample = false, onWriteReflection }) => (
    <Card
        data-testid="due-banner"
        data-drill-row={BANNER}
        surface="raised"
        title={owedCount ? `${owedCount} reflection${owedCount === 1 ? '' : 's'} to write` : "You're caught up"}
        description={owedLine(nextOwed, oldestOwed)}
        actions={isExample ? <Tag>Example</Tag> : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-xl)' }}>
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
    /** Reflections written within 24 hours of session end, and total count. Left out of an example, which has no meter. */
    onTime: PropTypes.shape({ written: PropTypes.number, of: PropTypes.number }),
    /** A new tutor's example: an Example tag in place of the meter and the button. */
    isExample: PropTypes.bool,
    /** Handler called when the "Write reflection" button is clicked. */
    onWriteReflection: PropTypes.func,
};

export { ReflectionDueCard, ReflectionDueCard as DueBanner };
export default ReflectionDueCard;
