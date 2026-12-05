import React from 'react';
import PropTypes from 'prop-types';

import LessonCard from './LessonCard';

/**
 * One skill group in the catalog: heading with "N of M done", tagline,
 * "Clips of this skill" link, and the grid of lesson cards.
 */
export const SkillGroup = ({ group, lessons = [], onOpenLesson }) => {
    if (!lessons || lessons.length === 0) return null;

    const doneCount = lessons.filter((l) => l.status === 'done').length;

    return (
        <section aria-labelledby={`skill-${group.id}`} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--inline-md)', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--inline-sm)' }}>
                        <h3 id={`skill-${group.id}`} style={{ margin: 0, font: 'var(--heading-md)' }}>
                            {group.title}
                        </h3>
                        <span className="body-sm" style={{ color: 'var(--ds-text-subtle)', fontVariantNumeric: 'tabular-nums' }}>
                            {doneCount} of {lessons.length} done
                        </span>
                    </div>
                    {group.tagline ? (
                        <p className="body-sm" style={{ color: 'var(--ds-text-subtle)', margin: 0 }}>
                            {group.tagline}
                        </p>
                    ) : null}
                </div>
                <a
                    href={group.clipHref || '#clips'}
                    className="plus-link body-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' }}
                >
                    <i className="fa-solid fa-circle-play" aria-hidden="true" />
                    Clips of this skill
                </a>
            </div>
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(var(--card-min-width-sm), 1fr))',
                    gap: 'var(--grid-gutter)',
                }}
            >
                {lessons.map((lesson) => (
                    <LessonCard
                        key={lesson.id}
                        lesson={lesson}
                        competency={group.competency}
                        character={group.character}
                        color={group.color}
                        onOpen={onOpenLesson}
                    />
                ))}
            </div>
        </section>
    );
};

SkillGroup.propTypes = {
    group: PropTypes.shape({
        id: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        tagline: PropTypes.string,
        competency: PropTypes.string,
        character: PropTypes.string,
        color: PropTypes.string,
        clipHref: PropTypes.string,
    }).isRequired,
    lessons: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        status: PropTypes.string,
    })),
    onOpenLesson: PropTypes.func,
};

export default SkillGroup;
