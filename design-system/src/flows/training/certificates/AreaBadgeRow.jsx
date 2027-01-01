import React from 'react';
import PropTypes from 'prop-types';

import BadgeArt from './BadgeArt.jsx';
import { AREAS } from './milestones.js';

/** The five skill area badges side by side: what a Certified Tutor earned on the way. */
const AreaBadgeRow = ({ size = 88 }) => (
    <ul
        aria-label="Skill areas completed"
        style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 'var(--stack-sm)', margin: 0, padding: 0, listStyle: 'none' }}
    >
        {AREAS.map(({ id, name }) => (
            <li key={id}>
                <BadgeArt id={id} size={size} alt={name} />
            </li>
        ))}
    </ul>
);

AreaBadgeRow.propTypes = {
    /** Each badge's width and height: pixels, or a CSS length. */
    size: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
};

export default AreaBadgeRow;
