import React from 'react';
import PropTypes from 'prop-types';

import { Illustration, StatusTag } from '@/components';
import { Card } from '@/templates';

/**
 * A lesson card in the catalog: skill illustration over a colored band, title,
 * Done / percent tag, length, and an AI feedback tag when the lesson has AI feedback.
 */
export const LessonCard = ({ lesson, competency = 'mastering-content', character = 'mastering-content', color = 'teal', onOpen }) => {
    const handleKeyDown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen?.(lesson.id);
        }
    };

    return (
        <Card
            surface="sunken"
            role="button"
            tabIndex={0}
            onClick={() => onOpen?.(lesson.id)}
            onKeyDown={handleKeyDown}
            aria-label={`${lesson.title}, ${lesson.length}`}
            image={(
                <div
                    style={{
                        backgroundColor: `var(--ds-background-accent-${color}-subtler)`,
                        inlineSize: '100%',
                        blockSize: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <Illustration character={character} size={76} />
                </div>
            )}
            title={(
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--inline-sm)', inlineSize: '100%' }}>
                    <span style={{ font: 'var(--heading-sm)' }}>
                        {lesson.title}
                    </span>
                    {lesson.status === 'done' ? (
                        <StatusTag appearance="success">Done</StatusTag>
                    ) : lesson.status === 'onboarding' ? (
                        <StatusTag appearance="neutral">Onboarding</StatusTag>
                    ) : lesson.progress != null && lesson.progress > 0 ? (
                        <StatusTag appearance="neutral">{`${lesson.progress}% done`}</StatusTag>
                    ) : null}
                </div>
            )}
        >
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-sm)', flexWrap: 'wrap' }}>
                <span className="body-sm" style={{ color: 'var(--ds-text-subtle)', fontVariantNumeric: 'tabular-nums' }}>
                    {lesson.length}
                </span>
                {lesson.hasAi ? <StatusTag>AI feedback</StatusTag> : null}
            </div>
        </Card>
    );
};

LessonCard.propTypes = {
    lesson: PropTypes.shape({
        id: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        length: PropTypes.string.isRequired,
        hasAi: PropTypes.bool,
        status: PropTypes.string,
        progress: PropTypes.number,
    }).isRequired,
    competency: PropTypes.string,
    character: PropTypes.string,
    color: PropTypes.string,
    onOpen: PropTypes.func,
};

export default LessonCard;
