import React from 'react';

import BadgeArt from './BadgeArt.jsx';
import { AREAS } from './milestones.js';

/** The five skill area badges side by side: what a Certified Tutor earned on the way. */
const AreaBadgeRow = () => (
    <ul
        aria-label="Skill areas completed"
        style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 'var(--inline-sm)', margin: 0, padding: 0, listStyle: 'none' }}
    >
        {AREAS.map(({ id, name }) => (
            <li key={id}>
                <BadgeArt id={id} size={64} alt={name} />
            </li>
        ))}
    </ul>
);

export default AreaBadgeRow;
