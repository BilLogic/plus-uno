import React from 'react';

import { BADGE_ART } from './art.js';
import { AREAS } from './milestones.js';

/** The five skill area badges side by side, small: what a Certified Tutor earned on the way. */
const AreaBadgeRow = () => (
    <ul
        aria-label="Skill areas completed"
        style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 'var(--inline-sm)', margin: 0, padding: 0, listStyle: 'none' }}
    >
        {AREAS.map(({ id, name }) => (
            <li key={id}>
                <img src={BADGE_ART[id]} alt={name} width={40} height={40} />
            </li>
        ))}
    </ul>
);

export default AreaBadgeRow;
