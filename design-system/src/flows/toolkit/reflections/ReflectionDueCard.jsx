import React, { useId } from 'react';
import PropTypes from 'prop-types';

import { Button, Card } from '@/components';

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
 * The card at the top of Reflections: how many reflections are owed,
 * the oldest date, the on-time meter and one primary action.
 */
const ReflectionDueCard = ({ owedCount, oldestOwed, onTime, onWriteReflection }) => (
    <Card
        data-testid="due-banner"
        data-drill-row={BANNER}
        surface="raised"
        title={owedCount ? `${owedCount} reflection${owedCount === 1 ? '' : 's'} to write` : "You're caught up"}
        description={oldestOwed ? `The oldest is from ${oldestOwed.date} at ${oldestOwed.school}.` : 'No reflections to write.'}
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
    /** Oldest owed reflection session date and school. Null or omitted when caught up. */
    oldestOwed: PropTypes.shape({ date: PropTypes.string, school: PropTypes.string }),
    /** Reflections written within 24 hours of session end, and total count. */
    onTime: PropTypes.shape({ written: PropTypes.number, of: PropTypes.number }).isRequired,
    /** Handler called when the "Write reflection" button is clicked. */
    onWriteReflection: PropTypes.func,
};

export { ReflectionDueCard, ReflectionDueCard as DueBanner };
export default ReflectionDueCard;
