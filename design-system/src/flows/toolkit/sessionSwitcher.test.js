import { describe, expect, it } from 'vitest';

import { switcherOptions, switcherSessions } from './sessionSwitcher.js';

/** The session switcher every Toolkit session flow draws in its inner Sidebar: which sessions it lists, and how. */
const today = [
    { id: 'westview-today', school: 'Westview K-8', teacher: 'Mr. Okafor', startLabel: 'today 2:15 PM' },
    { id: 'lincoln-today', school: 'Lincoln Middle', teacher: 'Ms. Whitaker', startLabel: 'today 3:30 PM' },
];

describe('the session switcher', () => {
    it('writes each line as school, teacher and start', () => {
        expect(switcherOptions(today)).toEqual([
            { id: 'westview-today', text: 'Westview K-8 · Mr. Okafor · today 2:15 PM' },
            { id: 'lincoln-today', text: 'Lincoln Middle · Ms. Whitaker · today 3:30 PM' },
        ]);
    });

    it('lists the sessions as given when the session is among them', () => {
        expect(switcherSessions(today, today[1])).toBe(today);
    });

    it('adds an earlier session before today\'s, and a later one after, in time order', () => {
        const earlier = { id: 'lincoln-nov-5', startLabel: 'Thu Nov 5 3:30 PM' };
        const later = { id: 'westview-nov-23', startLabel: 'Mon Nov 23 2:15 PM' };
        expect(switcherSessions(today, earlier).map((s) => s.id)).toEqual(['lincoln-nov-5', 'westview-today', 'lincoln-today']);
        expect(switcherSessions(today, later).map((s) => s.id)).toEqual(['westview-today', 'lincoln-today', 'westview-nov-23']);
    });

    it('adds a session whose start names no date last', () => {
        const undated = { id: 'lincoln-thu', startLabel: 'Thu 3:30 PM' };
        expect(switcherSessions(today, undated).map((s) => s.id)).toEqual(['westview-today', 'lincoln-today', 'lincoln-thu']);
    });
});
