import { describe, expect, it } from 'vitest';

import { tutoringMilestones } from './milestones.js';

const ids = (list) => list.map((m) => m.id);

describe('tutoring milestones', () => {
    it('shows a new tutor what earns each badge, and leaves out the lead-only one', () => {
        const list = tutoringMilestones();
        expect(ids(list)).toEqual(['first-session', 'stepped-in', 'grew-from-feedback', 'goal-reached', 'hundred-sessions']);
        expect(list.every((m) => m.done < m.of)).toBe(true);
        expect(list[1].note).toBe('Fill in for another tutor');
    });

    it('earns a moment only when the history says what happened', () => {
        const list = tutoringMilestones({ goalReached: 'Lena met both goals', sessions: 140 });
        const earned = list.filter((m) => m.done >= m.of);
        expect(ids(earned)).toEqual(['goal-reached', 'hundred-sessions']);
        expect(earned[0].note).toBe('Lena met both goals');
    });

    it('shows Led the room once a session has been led', () => {
        expect(ids(tutoringMilestones({ firstLed: 'You led Lincoln Middle, Oct 3' }))).toContain('led-the-room');
    });
});
