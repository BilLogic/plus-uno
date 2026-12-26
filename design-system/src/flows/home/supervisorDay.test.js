import { describe, expect, it } from 'vitest';

import { MY_CALL_OFFS } from '../admin/sessions/fixtures.js';
import { NOW, SESSIONS } from '../admin/sessions/scheduleFixtures.js';
import { DEFAULT_SUPERVISOR_TODO_ITEMS, SUPERVISOR_FILL_INS, SUPERVISOR_TODAY_HERO } from './fixtures.js';
import { coachingToDosOf, supervisorDayOf } from './supervisorDay.js';

const GARFIELD = '2026-11-19-1410-garfield';
const dayOf = (change = {}) => supervisorDayOf({ sessions: SESSIONS, callOffs: MY_CALL_OFFS, decided: {}, leadsMade: {}, now: NOW, ...change });
const without = (id) => SESSIONS.map((session) => (session.id === id ? { ...session, canceled: 'School is closed' } : session));
const fixes = ({ todayHero }) => todayHero.needsFix.map(({ tag, text }) => `${tag}: ${text}`);

describe('supervisorDayOf', () => {
    it('says what the Home board says before anything is done', () => {
        const { todayHero, fillIns } = dayOf();
        expect(todayHero.title).toBe(SUPERVISOR_TODAY_HERO.title);
        expect(todayHero.nextSession).toBe(SUPERVISOR_TODAY_HERO.nextSession);
        expect(fixes({ todayHero })).toEqual(SUPERVISOR_TODAY_HERO.needsFix.map(({ tag, text }) => `${tag}: ${text}`));
        expect(fillIns.count).toBe(SUPERVISOR_FILL_INS.count);
        expect(fillIns.countSubtitle).toBe(SUPERVISOR_FILL_INS.countSubtitle);
        expect(fillIns.items).toEqual(SUPERVISOR_FILL_INS.items.map((item) => ({ ...item, id: GARFIELD })));
        expect(todayHero.timelineSessions).toHaveLength(16);
    });

    it('asks for a lead until one is made, whatever the call-off’s answer', () => {
        expect(fixes(dayOf({ decided: { 'amelia-blue': 'excused' } }))).toContain('No lead: Garfield 2:10 PM');
        const led = dayOf({ leadsMade: { 'amelia-blue': true } });
        expect(fixes(led)).toEqual(['Call-off: Garfield 2:10 PM', 'Call-off: Lincoln 3:30 PM']);
        expect(led.fillIns).toMatchObject({ count: 0, items: [] });
        expect(fixes(dayOf({ leadsMade: { 'amelia-blue': true }, decided: { 'amelia-blue': 'excused', 'nina-becker': 'excused' } }))).toEqual([]);
    });

    it('says how many seats are filled where tutors are short', () => {
        const short = SESSIONS.map((session) => (session.id === '2026-11-19-1530-lakeview' ? { ...session, tutors: session.tutors.slice(0, 3) } : session));
        expect(dayOf({ sessions: short }).fillIns.items[1]).toMatchObject({ needsLead: false, filled: 3, seats: 5, detail: '3 of 5 tutors' });
    });

    it('leaves a canceled session out of every count', () => {
        const { todayHero, fillIns } = dayOf({ sessions: without(GARFIELD) });
        expect(todayHero.title).toMatch(/^Today · 15 sessions at /);
        expect(todayHero.nextSession).toBe('Next: Adams 2:30 PM in 38 min');
        expect(fixes({ todayHero })).toEqual(['Call-off: Lincoln 3:30 PM']);
        expect(fillIns.count).toBe(0);
    });

    it('says how far off the next session is in hours, and nothing when none is left', () => {
        const only = (id) => SESSIONS.filter((session) => session.id === id);
        expect(dayOf({ sessions: only('2026-11-19-1530-lincoln') }).todayHero.nextSession).toBe('Next: Lincoln 3:30 PM in 1 h 38 min');
        expect(dayOf({ sessions: only('2026-11-19-0750-riverside') }).todayHero).toMatchObject({ title: 'Today · 1 session at 1 school', nextSession: undefined });
    });
});

describe('coachingToDosOf', () => {
    const debrief = { agenda: [1, 2, 3], lastWeek: [{ isDone: true }, { isDone: false }], sentAt: null };
    const factOf = (coaching, id) => coachingToDosOf(DEFAULT_SUPERVISOR_TODO_ITEMS, coaching).find((item) => item.id === id)?.fact;

    it('counts what is left in Coaching', () => {
        const followUps = [{ status: 'todo' }, { status: 'todo' }, { status: 'progress' }];
        expect(factOf({ left: 14, followUps, debrief }, 'flags-review')).toBe('14 open, 2 due');
        expect(factOf({ left: 14, followUps, debrief }, 'debrief-thursday')).toBe('3 items, 1 open action');
        expect(factOf({ left: 0, followUps, debrief }, 'flags-review')).toBe('2 due');
    });

    it('drops a row once its work is done, and leaves the others alone', () => {
        const items = coachingToDosOf(DEFAULT_SUPERVISOR_TODO_ITEMS, { left: 0, followUps: [], debrief: { ...debrief, sentAt: NOW } });
        expect(items.map(({ id }) => id)).toEqual(DEFAULT_SUPERVISOR_TODO_ITEMS.map(({ id }) => id).filter((id) => !['flags-review', 'debrief-thursday'].includes(id)));
    });
});
