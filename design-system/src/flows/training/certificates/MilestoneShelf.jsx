import React from 'react';
import PropTypes from 'prop-types';

import BadgeArt from './BadgeArt.jsx';

/**
 * A row of milestone badges. An earned badge is in color; one still ahead is
 * gray. Its line says what happened, or what would earn it, so color is never
 * the only sign.
 */
const MilestoneShelf = ({ label, milestones, size = 144 }) => (
    <ul
        aria-label={label}
        style={{
            display: 'grid',
            gridTemplateColumns: `repeat(auto-fill, minmax(${size}px, 1fr))`,
            gap: 'var(--grid-gutter)',
            margin: 0,
            padding: 0,
            listStyle: 'none',
        }}
    >
        {milestones.map(({ id, name, meaning, done, of, unit, note }) => {
            const isEarned = done >= of;
            return (
                <li key={id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--stack-sm)', textAlign: 'center' }}>
                    <BadgeArt id={id} size={size} isLocked={!isEarned} />
                    <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text)' }}>{name}</span>
                    {meaning ? <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text)' }}>{meaning}</span> : null}
                    <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)', fontVariantNumeric: 'tabular-nums' }}>
                        {note ?? (isEarned ? 'Earned' : `${done} of ${of} ${unit}`)}
                    </span>
                </li>
            );
        })}
    </ul>
);

MilestoneShelf.propTypes = {
    /** The list's accessible name. */
    label: PropTypes.string.isRequired,
    /** Each badge: its art `id`, `name`, how many are `done` `of` how many, and either a `note` or the `unit` counted. */
    milestones: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        /** What the nickname stands for, written under it. */
        meaning: PropTypes.string,
        done: PropTypes.number.isRequired,
        of: PropTypes.number.isRequired,
        unit: PropTypes.string,
        note: PropTypes.string,
    })).isRequired,
    /** The art's width and height in pixels; skill area badges show smaller than the moments. */
    size: PropTypes.number,
};

export default MilestoneShelf;
