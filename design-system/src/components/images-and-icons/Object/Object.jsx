import React from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import './Object.scss';
import Icon from '../Icon';

export const OBJECT_SIZES = [12, 16];

const objectPropTypes = {
    /** `12` or `16` (the default), in pixels. */
    size: PropTypes.oneOf(OBJECT_SIZES),
    /** The accessible name. An empty string marks the glyph decorative. */
    label: PropTypes.string,
    testId: PropTypes.string,
    className: PropTypes.string,
};

/** Object: a fixed Font Awesome glyph that marks the kind of thing a row or reference names, one component and one accent color per kind of PLUS record (`SessionIcon`, `StudentIcon`, …) built by `createObjectIcon`. */
export function createObjectIcon(iconName, defaultLabel, hue) {
    const ObjectIcon = ({ size = 16, label = defaultLabel, testId, className, ...props }) => (
        <span
            role={label ? 'img' : undefined}
            aria-label={label || undefined}
            aria-hidden={label ? undefined : true}
            data-testid={testId}
            className={clsx('plus-object', `plus-object--${size}`, hue && `plus-object--${hue}`, className)}
            {...props}
        >
            <Icon name={iconName} />
        </span>
    );
    ObjectIcon.propTypes = objectPropTypes;
    ObjectIcon.displayName = `${defaultLabel.replace(/\s+/g, '')}Icon`;
    return ObjectIcon;
}

export const SessionIcon = createObjectIcon('chalkboard-user', 'Session', 'blue');
export const StudentIcon = createObjectIcon('user-graduate', 'Student', 'teal');
export const ReflectionIcon = createObjectIcon('comment-dots', 'Reflection', 'magenta');
export const LessonIcon = createObjectIcon('book-open', 'Lesson', 'green');
export const GoalIcon = createObjectIcon('bullseye', 'Goal', 'orange');
export const NoteIcon = createObjectIcon('note-sticky', 'Note', 'yellow');

createObjectIcon.propTypes = {
    /** `12` or `16` (the default), in pixels. */
    size: PropTypes.oneOf(OBJECT_SIZES),
    /** The accessible name. An empty string marks the glyph decorative. */
    label: PropTypes.string,
    testId: PropTypes.string,
    className: PropTypes.string,
};

export default createObjectIcon;
