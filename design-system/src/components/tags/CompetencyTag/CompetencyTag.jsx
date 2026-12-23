import React from 'react';
import PropTypes from 'prop-types';

import Tag, { TAG_COLOR_OF_CURRICULUM } from '../Tag/Tag';
import Icon from '../../images-and-icons/Icon';
import './CompetencyTag.scss';

/**
 * `CompetencyTag` — a competency area.
 *
 * A THIN WRAPPER ON TAG. A competency area is a category, not a condition that
 * changes, so it is a Tag: `subject` fixes the color and the leading icon,
 * everything else (`isSelected`, `isRemovable`, `href`, `maxWidth`, ...) is
 * Tag's own prop, passed straight through.
 */

export const COMPETENCY_TAG_SUBJECTS = ['social-emotional', 'mastering-content', 'advocacy', 'relationship', 'technology-tools'];
export const COMPETENCY_TAG_SPACINGS = ['default', 'spacious'];

/** Spellings carried over from the area as it used to be written. */
const SUBJECT_ALIASES = {
    'socio-emotional': 'social-emotional',
    relationships: 'relationship',
};

/** The label shown when the caller passes neither `children` nor `text`. */
const SUBJECT_LABELS = {
    'social-emotional': 'Social-emotional',
    'mastering-content': 'Mastering content',
    advocacy: 'Advocacy',
    relationship: 'Relationship',
    'technology-tools': 'Technology tools',
};

/** The fixed Font Awesome Free glyph per subject. */
const SUBJECT_ICONS = {
    'social-emotional': 'heart',
    'mastering-content': 'book',
    advocacy: 'bullhorn',
    relationship: 'handshake',
    'technology-tools': 'laptop-code',
};

const warn = (message) => {
    if (process.env.NODE_ENV === 'production') return;
    // eslint-disable-next-line no-console
    console.warn(`[CompetencyTag] ${message}`);
};

/**
 * A tag for one of the five competency areas. The `subject` fixes its color and leading icon, and the rest is passed to Tag.
 *
 * @passes-props-to Tag
 */
export const CompetencyTag = ({ subject, spacing = 'default', children, text, className = '', ...rest }) => {
    const normalized = SUBJECT_ALIASES[subject] || subject;
    let effectiveSubject = normalized;
    if (!COMPETENCY_TAG_SUBJECTS.includes(effectiveSubject)) {
        warn(`subject="${subject}" is not one of ${COMPETENCY_TAG_SUBJECTS.join(', ')}; it falls back to social-emotional.`);
        effectiveSubject = 'social-emotional';
    }

    let effectiveSpacing = spacing;
    if (!COMPETENCY_TAG_SPACINGS.includes(spacing)) {
        warn(`spacing="${spacing}" is not one of ${COMPETENCY_TAG_SPACINGS.join(', ')}; it falls back to default.`);
        effectiveSpacing = 'default';
    }

    const label = children ?? text ?? SUBJECT_LABELS[effectiveSubject];
    const classes = [
        'plus-competency-tag',
        `plus-competency-tag--${effectiveSpacing}`,
        className,
    ].filter(Boolean).join(' ');

    return (
        <Tag
            {...rest}
            className={classes}
            color={TAG_COLOR_OF_CURRICULUM[effectiveSubject]}
            elemBefore={<Icon name={SUBJECT_ICONS[effectiveSubject]} className="plus-competency-tag__icon" />}
        >
            {label}
        </Tag>
    );
};

CompetencyTag.propTypes = {
    /** The competency area. Fixes the Tag color and the leading icon. */
    subject: PropTypes.oneOf([
        'social-emotional', 'mastering-content', 'advocacy', 'relationship', 'technology-tools',
        'socio-emotional', 'relationships',
    ]).isRequired,
    /** `default` (20) in rows, lists and sentences; `spacious` (32) beside a heading. */
    spacing: PropTypes.oneOf(COMPETENCY_TAG_SPACINGS),
    /** The label (alternative to `text`). Defaults to the subject's own name. */
    children: PropTypes.node,
    /** The label (alternative to `children`). Defaults to the subject's own name. */
    text: PropTypes.string,
    /** Extra class on the tag element. */
    className: PropTypes.string,
};

export default CompetencyTag;
