import React from 'react';
import PropTypes from 'prop-types';

import { Button, ProgressBar, Tile } from '@/components';
import { Card } from '@/templates';

/**
 * The top card on Training › Lessons: Continue with progress, Start next when
 * assigned, or Suggested next. Absent when every lesson is done.
 */
export const LessonsTopCard = ({ lesson, onResume, onStart }) => {
    if (!lesson) return null;

    const hasProgress = lesson.progress != null && lesson.progress > 0;
    const eyebrow = lesson.eyebrow || (hasProgress ? 'Continue' : 'Start next');
    const actionText = hasProgress ? 'Resume' : 'Start';
    const isFeedback = (lesson.source && lesson.source.toLowerCase().includes('feedback')) || Boolean(lesson.isFeedback);
    const tileIcon = isFeedback ? 'wand-magic-sparkles' : 'book';
    const handleAction = () => {
        if (hasProgress) {
            onResume?.(lesson.id);
        } else {
            onStart?.(lesson.id);
        }
    };

    return (
        <Card surface="raised" className="plus-lessons-top-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-xl)', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-lg)', flex: 1, minWidth: 'var(--card-min-width-md)' }}>
                    <Tile size={48} icon={tileIcon} style={{ flexShrink: 0 }} />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', flex: 1, minWidth: 0 }}>
                        <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                            {eyebrow}
                        </span>
                        <h2 style={{ margin: 0, font: 'var(--heading-md)' }}>
                            {lesson.title}
                        </h2>
                        {lesson.source ? (
                            <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                                {lesson.source}
                            </span>
                        ) : null}
                        {hasProgress ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', marginTop: 'var(--stack-sm)', flexWrap: 'wrap' }}>
                                <div style={{ width: 'var(--width-1400)', maxWidth: '100%' }}>
                                    <ProgressBar value={lesson.progress} />
                                </div>
                                <span className="body-sm" style={{ color: 'var(--ds-text-subtle)', fontVariantNumeric: 'tabular-nums' }}>
                                    {lesson.progress}% · {lesson.timeLeft}
                                </span>
                            </div>
                        ) : (
                            <span className="body-sm" style={{ color: 'var(--ds-text-subtle)', fontVariantNumeric: 'tabular-nums' }}>
                                {lesson.length}{lesson.hasAi ? ' · AI feedback on your answers' : ''}
                            </span>
                        )}
                    </div>
                </div>
                <Button
                    text={actionText}
                    appearance="primary"
                    spacing="spacious"
                    onClick={handleAction}
                />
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
        length: PropTypes.string,
        minutes: PropTypes.number,
        hasAi: PropTypes.bool,
        progress: PropTypes.number,
        timeLeft: PropTypes.string,
    }),
    onResume: PropTypes.func,
    onStart: PropTypes.func,
};

export default LessonsTopCard;
