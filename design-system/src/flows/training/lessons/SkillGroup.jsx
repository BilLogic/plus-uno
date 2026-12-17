import React from 'react';
import PropTypes from 'prop-types';

import { Icon, Link } from '@/components';
import { Section } from '@/templates';

import LessonCard from './LessonCard';

/**
 * One skill group in the catalog: heading with "N of M done", tagline,
 * "Clips of this skill" link, and the grid of lesson cards.
 *
 * @param {object} props
 * @param {object} props.group
 * @param {Array} [props.lessons]
 * @param {number} [props.doneCount]
 * @param {number} [props.totalCount]
 * @param {Function} [props.onOpenLesson]
 */
export const SkillGroup = ({
    group,
    lessons = [],
    doneCount: doneCountProp,
    totalCount: totalCountProp,
    onOpenLesson,
}) => {
    if (!lessons || lessons.length === 0) return null;

    const doneCount = doneCountProp ?? lessons.filter((l) => l.status === 'done').length;
    const totalCount = totalCountProp ?? lessons.length;

    const titleNode = (
        <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 'var(--inline-sm)' }}>
            <span>{group.title}</span>
            <span
                className="body-sm"
                style={{
                    color: 'var(--ds-text-subtle)',
                    fontVariantNumeric: 'tabular-nums',
                    fontWeight: 'var(--type-weight-regular)',
                }}
            >
                {`${doneCount} of ${totalCount} done`}
            </span>
        </span>
    );

    const clipsAction = (
        <Link
            href={group.clipHref || '#clips'}
            className="body-sm"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' }}
        >
            <Icon name="circle-play" />
            Clips of this skill
        </Link>
    );

    return (
        <Section
            id={`skill-${group.id}`}
            title={titleNode}
            description={group.tagline}
            actions={clipsAction}
        >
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
                        character={group.character}
                        color={group.color}
                        onOpen={onOpenLesson}
                    />
                ))}
            </div>
        </Section>
    );
};

SkillGroup.propTypes = {
    group: PropTypes.shape({
        id: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        tagline: PropTypes.string,
        character: PropTypes.string,
        color: PropTypes.string,
        clipHref: PropTypes.string,
    }).isRequired,
    lessons: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        status: PropTypes.string,
    })),
    doneCount: PropTypes.number,
    totalCount: PropTypes.number,
    onOpenLesson: PropTypes.func,
};

export default SkillGroup;
