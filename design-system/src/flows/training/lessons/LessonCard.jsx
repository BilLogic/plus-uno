import React from 'react';
import PropTypes from 'prop-types';

import { Illustration, Image, StatusTag } from '@/components';
import { Card } from '@/templates';

/**
 * A lesson card in the catalog: the lesson's banner picture at 16:9 (or, without
 * one, the skill illustration over a colored band), title, Done / percent tag,
 * length, and an AI feedback tag when the lesson has AI feedback.
 */
export const LessonCard = ({ lesson, character = 'mastering-content', color = 'teal', onOpen }) => {
    const handleKeyDown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen?.(lesson.id);
        }
    };

    const statusTag = lesson.status === 'done' ? (
        <StatusTag appearance="success">Done</StatusTag>
    ) : lesson.status === 'onboarding' ? (
        <StatusTag appearance="neutral">Onboarding</StatusTag>
    ) : lesson.progress != null && lesson.progress > 0 ? (
        <StatusTag appearance="neutral">{`${lesson.progress}% done`}</StatusTag>
    ) : null;

    return (
        <Card
            data-drill-row={lesson.id}
            surface="sunken"
            role="button"
            tabIndex={0}
            onClick={() => onOpen?.(lesson.id)}
            onKeyDown={handleKeyDown}
            image={lesson.banner ? (
                <Image src={lesson.banner} />
            ) : (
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
            title={lesson.title}
            actions={statusTag}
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
        /** URL of the lesson's banner picture; without one the card shows the skill band. */
        banner: PropTypes.string,
    }).isRequired,
    character: PropTypes.string,
    color: PropTypes.string,
    onOpen: PropTypes.func,
};

export default LessonCard;
