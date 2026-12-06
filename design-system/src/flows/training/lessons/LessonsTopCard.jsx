import React from 'react';
import PropTypes from 'prop-types';

import { Button, ProgressBar, Tile } from '@/components';
import { Card } from '@/templates';

/** The top card drill row identifier. */
export const TOP_CARD = 'top-card';

/**
 * The top card on Training › Lessons: Continue with progress, Start next when
 * assigned, or Suggested next. Absent when every lesson is done.
 */
export const LessonsTopCard = ({ lesson, onResume, onStart }) => {
    if (!lesson) return null;

    const hasProgress = lesson.progress != null && lesson.progress > 0;
    const eyebrow = lesson.eyebrow || (hasProgress ? 'Continue' : 'Start next');
    const actionText = hasProgress ? 'Resume' : 'Start';
    const tileIcon = lesson.hasAi ? 'wand-magic-sparkles' : 'book';
    const handleAction = () => {
        if (hasProgress) {
            onResume?.(lesson.id);
        } else {
            onStart?.(lesson.id);
        }
    };

    const cardTitle = (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-lg)' }}>
            <Tile
                size={48}
                icon={tileIcon}
                label={lesson.hasAi ? 'AI feedback' : 'Lesson'}
                style={{ flexShrink: 0 }}
            />
            <span style={{ display: 'inline-flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                <span className="body-sm" style={{ color: 'var(--ds-text-subtle)', fontWeight: 'var(--type-weight-regular)' }}>
                    {eyebrow}
                </span>
                <span>{lesson.title}</span>
            </span>
        </span>
    );

    return (
        <Card
            data-drill-row={TOP_CARD}
            surface="raised"
            className="plus-lessons-top-card"
            title={cardTitle}
            actions={<Button appearance="primary" text={actionText} onClick={handleAction} />}
        >
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--stack-sm)',
                    paddingInlineStart: 'calc(var(--control-xl) + var(--inline-lg))',
                }}
            >
                {lesson.source ? (
                    <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                        {lesson.source}
                    </span>
                ) : null}
                {hasProgress ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', flexWrap: 'wrap' }}>
                        <div style={{ inlineSize: 'var(--width-1400)', maxWidth: '100%' }}>
                            <ProgressBar value={lesson.progress} ariaLabel={`${lesson.title} progress`} />
                        </div>
                        <span className="body-sm" style={{ color: 'var(--ds-text-subtle)', fontVariantNumeric: 'tabular-nums' }}>
                            {`${lesson.progress}% · ${lesson.timeLeft || 'in progress'}`}
                        </span>
                    </div>
                ) : (
                    <span className="body-sm" style={{ color: 'var(--ds-text-subtle)', fontVariantNumeric: 'tabular-nums' }}>
                        {`${lesson.length || '15 min'}${lesson.hasAi ? ' · AI feedback on your answers' : ''}`}
                    </span>
                )}
            </div>
        </Card>
    );
};

LessonsTopCard.propTypes = {
    lesson: PropTypes.shape({
        id: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        eyebrow: PropTypes.string,
        source: PropTypes.string,
        progress: PropTypes.number,
        timeLeft: PropTypes.string,
        length: PropTypes.string,
        hasAi: PropTypes.bool,
    }),
    onResume: PropTypes.func,
    onStart: PropTypes.func,
};

export default LessonsTopCard;
