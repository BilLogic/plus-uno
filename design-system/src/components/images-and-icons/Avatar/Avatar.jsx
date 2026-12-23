import React from 'react';
import PropTypes from 'prop-types';
import { Avatar as AvatarRoot, AvatarFallback, AvatarImage } from '@ui-sdk/react/avatar';
import { avatarLookOf, AVATAR_TYPES } from '../../../lib/avatarTypes';
import Icon from '../Icon';
import './Avatar.scss';

/**
 * A person, an agent or a team, as a picture, their initials or an icon.
 *
 * One frame for every kind of face, so a list of people lines up whether or not
 * each has a photo. The picture shows once it loads; until then, or when it is
 * missing or fails, the initials stand in, then the icon. `type` sets the look:
 * a person is round, in a color of their own; an agent is square and purple with a robot
 * in place of initials; a team is square and teal.
 */

export { AVATAR_TYPES };

/** 16 to 40 are the Media sizes; 96 and 128 are the profile sizes, set in `Avatar.scss`. */
export const AVATAR_SIZES = [16, 24, 32, 40, 96, 128];

export const AVATAR_SHAPES = ['circle', 'square'];

export const AVATAR_STATUSES = ['online', 'away', 'busy', 'offline'];

/** A category color from the Tag set; never a status. */
export const AVATAR_COLORS = ['blue', 'gray', 'green', 'purple', 'magenta', 'yellow', 'teal'];

/** The first letters of the first and last words of a name: "Jane Park" is "JP". */
export const initialsOf = (name = '', max = 2) => {
    const words = String(name).trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return '';
    const firsts = words.length === 1 ? [words[0]] : [words[0], words[words.length - 1]];
    return firsts
        .map((w) => Array.from(w)[0])
        .join('')
        .slice(0, max)
        .toUpperCase();
};

const renderIcon = (icon) => {
    if (typeof icon !== 'string') return icon;
    return <Icon name={icon} />;
};

/** The profile picture of a person, an agent or a team, or their initials or an icon, round for a person in a color of their own, square and purple for an agent, square and teal for a team. The picture shows once it loads; until then the initials do, then the icon. */
export const Avatar = ({
    src,
    name,
    initials,
    icon,
    type = 'person',
    size = 32,
    shape,
    color,
    colorFrom,
    status,
    label,
    className = '',
    ...rest
}) => {
    const look = avatarLookOf(type, colorFrom || name);
    // An agent is a robot, not letters. Too small to read two letters: the 16 avatar keeps one.
    const letters = initials ?? (type === 'agent' ? '' : initialsOf(name, size <= 20 ? 1 : 2));

    // Decorative beside a name; one image with a name when it stands alone. The
    // status is said in the name too, since a dot's color says nothing to a
    // screen reader.
    const accessibleName = label ?? name;
    const named = accessibleName ? (status ? `${accessibleName}, ${status}` : accessibleName) : null;
    const a11y = named
        ? { role: 'img', 'aria-label': named }
        : { 'aria-hidden': 'true' };

    const classes = ({ loadingStatus }) => [
        'plus-avatar',
        `plus-avatar--${size}`,
        `plus-avatar--${shape ?? look.shape}`,
        loadingStatus === 'loaded' ? 'plus-avatar--photo' : `plus-avatar--${color ?? look.color}`,
        className,
    ].filter(Boolean).join(' ');

    return (
        <AvatarRoot className={classes} {...a11y} {...rest}>
            {src && <AvatarImage className="plus-avatar__image" src={src} alt="" />}
            <AvatarFallback className={letters ? 'plus-avatar__initials' : 'plus-avatar__icon'}>
                {letters || renderIcon(icon ?? look.icon)}
            </AvatarFallback>
            {status && <span className={`plus-avatar__status plus-avatar__status--${status}`} data-status={status} />}
        </AvatarRoot>
    );
};

Avatar.propTypes = {
    /** The picture's URL. While it loads, and if it is missing or fails, the initials show. */
    src: PropTypes.string,
    /** The person's, agent's or team's name. Gives the initials (an agent has none) and, unless `label` is set, the accessible name. */
    name: PropTypes.string,
    /** Overrides the initials taken from `name`. */
    initials: PropTypes.string,
    /** The fallback when there is no picture and no initials: a Font Awesome Free name (`robot`), a class list, or a node. Defaults to the type's own: `user`, `robot` or `user-group`. */
    icon: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
    /** Who it stands for. Sets the shape and color together: a `person` is round, in a color worked out from who they are; an `agent` is square and purple; a `team` is square and teal. */
    type: PropTypes.oneOf(AVATAR_TYPES),
    /** 16 to 40 follow the Media sizes; 96 and 128 are for profiles. */
    size: PropTypes.oneOf(AVATAR_SIZES),
    /** Overrides the type's shape. Leave it out for a person, an agent or a team. */
    shape: PropTypes.oneOf(AVATAR_SHAPES),
    /** Who a person's color is worked out from, when `name` is missing or not enough: a stable id, else their full name. Give the same one on every screen. Defaults to `name`. Never shown or read aloud. */
    colorFrom: PropTypes.string,
    /** Overrides the type's or the person's color, the ground of the initials and icon, from the Tag color set. Leave it out for a person, an agent or a team. */
    color: PropTypes.oneOf(AVATAR_COLORS),
    /** A presence dot at the bottom right. It is said in the accessible name. */
    status: PropTypes.oneOf(AVATAR_STATUSES),
    /** The accessible name when it should differ from `name`. Without a name or a label the avatar is decorative and hidden. */
    label: PropTypes.string,
    /** Extra class names added to the avatar element beside the component's own. */
    className: PropTypes.string,
};

export default Avatar;
