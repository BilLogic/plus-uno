import React from 'react';
import PropTypes from 'prop-types';

import { BADGE_ART } from './art.js';

/** A badge still ahead: a pale gray cast of the art, so its shape shows and its color waits. */
const LOCKED_STYLE = { filter: 'grayscale(1) contrast(0.55) brightness(1.18)', opacity: 0.6 };

/**
 * A row of milestone badges. An earned badge is in color; one still ahead is
 * gray. Its line says what happened, or what would earn it, so color is never
 * the only sign.
 */
const MilestoneShelf = ({ label, milestones }) => (
    <ul
        aria-label={label}
        style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(calc(var(--width-1000) * 0.8), 1fr))',
            gap: 'var(--grid-gutter)',
            margin: 0,
            padding: 0,
            listStyle: 'none',
        }}
    >
        {milestones.map(({ id, name, done, of, unit, note }) => {
            const isEarned = done >= of;
            return (
                <li key={id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--stack-sm)', textAlign: 'center' }}>
                    <img
                        src={BADGE_ART[id]}
                        alt=""
                        width={112}
                        height={112}
                        style={isEarned ? undefined : LOCKED_STYLE}
                    />
                    <span style={{ font: 'var(--body-default)', fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text)' }}>{name}</span>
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
        done: PropTypes.number.isRequired,
        of: PropTypes.number.isRequired,
        unit: PropTypes.string,
        note: PropTypes.string,
    })).isRequired,
};

export default MilestoneShelf;
