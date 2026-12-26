import React from 'react';
import PropTypes from 'prop-types';

import { Button, Section } from '@/components';

import LessonCard from './LessonCard';

/**
 * One skill group in the catalog: heading with "N of M done", tagline, the way
 * to the clips that show the skill, and the grid of lesson cards.
 *
 * @param {object} props
 * @param {object} props.group
 * @param {Array} [props.lessons]
 * @param {number} [props.doneCount]
 * @param {number} [props.totalCount]
 * @param {Function} [props.onOpenLesson]
 * @param {Function} [props.onOpenClips]
 */
export const SkillGroup = ({
    group,
    lessons = [],
    doneCount: doneCountProp,
    totalCount: totalCountProp,
    onOpenLesson,
    onOpenClips,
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

    return (
        <Section
            id={`skill-${group.id}`}
            title={titleNode}
            description={group.tagline}
            actions={onOpenClips ? (
                <Button
                    appearance="link"
                    spacing="default"
                    iconBefore="circle-play"
                    text="Clips in this competency"
                    aria-label={`Clips in this competency: ${group.title}`}
                    onClick={() => onOpenClips(group.id)}
                />
            ) : undefined}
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
        color: PropTypes.string,
    }).isRequired,
    lessons: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        status: PropTypes.string,
    })),
    doneCount: PropTypes.number,
    totalCount: PropTypes.number,
    onOpenLesson: PropTypes.func,
    /** Opens Clips on this group's competency: called with the group's id. Without it the group has no link to its clips. */
    onOpenClips: PropTypes.func,
};

export default SkillGroup;
