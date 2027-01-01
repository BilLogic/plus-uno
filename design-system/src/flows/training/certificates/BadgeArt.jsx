import React from 'react';
import PropTypes from 'prop-types';

import { BADGE_ART } from './art.js';
import { AREAS } from './milestones.js';

/** The soft shield every badge sits on, on the art's 96-unit square. */
const SHIELD = 'M17 21Q48 7 79 21Q87 24 87 33Q87 44 85 56Q82 79 56 91Q48 95 40 91Q14 79 11 56Q9 44 9 33Q9 24 17 21Z';

/** A tint means a skill area. A moment belongs to no area, so it takes the neutral one. */
const tintFor = (id) => {
    const area = AREAS.find((a) => a.id === id);
    return area ? `var(--ds-background-competency-${area.subject})` : 'var(--ds-background-neutral)';
};

/** A badge still ahead: its art in pale gray, so its shape shows and its color waits. */
const LOCKED_ART = { filter: 'grayscale(1)', opacity: 0.75 };

/** One badge: the drawing on its tinted shield. The tint comes from tokens, so it follows the theme. */
const BadgeArt = ({ id, size, alt = '', isLocked = false }) => (
    <span style={{ position: 'relative', display: 'inline-block', width: size, height: size }}>
        <svg aria-hidden="true" viewBox="0 0 96 96" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
            <path d={SHIELD} style={{ fill: tintFor(id), opacity: isLocked ? 0.6 : 1 }} />
        </svg>
        <img
            src={BADGE_ART[id]}
            alt={alt}
            style={{ position: 'relative', display: 'block', width: '100%', height: '100%', ...(isLocked ? LOCKED_ART : null) }}
        />
    </span>
);

BadgeArt.propTypes = {
    /** The milestone or skill area id, which names the art file. */
    id: PropTypes.string.isRequired,
    /** Width and height: pixels, or a CSS length. */
    size: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
    /** The image's accessible name; empty when the name is written beside it. */
    alt: PropTypes.string,
    /** Not earned yet. */
    isLocked: PropTypes.bool,
};

export default BadgeArt;
