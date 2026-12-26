import React from 'react';

import MilestoneShelf from '@/flows/training/certificates/MilestoneShelf.jsx';
import { AREAS, tutoringMilestones } from '@/flows/training/certificates/milestones.js';

export default {
    title: 'Screens/Training/Certificates/Badges',
    tags: ['autodocs'],
};

const moments = tutoringMilestones({
    firstSession: 'Your first session',
    firstFillIn: 'You covered a session',
    tookAdvice: { confirmedBy: 'Sam R.', what: 'your greeting' },
    goalReached: 'You helped a student meet a goal',
    firstLed: 'You led a session',
    sessions: 100,
});

const areas = (done) => AREAS.map(({ id, name }) => ({ id, name, done, of: 1, unit: 'lesson' }));

const Sheet = ({ isEarned }) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
        <MilestoneShelf label="Tutoring milestones" milestones={isEarned ? moments : tutoringMilestones()} />
        <MilestoneShelf label="Competency area badges" milestones={areas(isEarned ? 1 : 0)} size={120} />
    </div>
);

/** All eleven, earned. */
export const Earned = { render: () => <Sheet isEarned /> };

/** Still ahead. Led the room is not listed until it is earned. */
export const NotEarnedYet = { render: () => <Sheet isEarned={false} /> };
