/**
 * Sample data for Admin › Sessions, Schedule tab: a term of live sessions at
 * fifteen schools, seen by Sam Rivera on Thu, Nov 19 at 1:52 PM. The same
 * sessions meet every week; the week of Nov 16 also holds what changed.
 *
 * Every name and record is fictional, and nothing here is read from or written
 * to a backend. A screen or story copies what it needs into memory.
 */

import { addDays } from '../../toolkit/sessions/slotDates.js';
import { ALL_TUTORS, MY_TUTORS, toIdSlug } from '../tutors/fixtures.js';

/** The moment every Admin Sessions board is drawn at. */
export const NOW = '2026-11-19T13:52';

/** The Mondays the term's first and last weeks start on. */
const FIRST_MONDAY = '2026-09-14';
const LAST_MONDAY = '2026-12-14';

/** The week that holds this week's changes. */
const THIS_MONDAY = '2026-11-16';

/** The schools: how a flow names each one, in full and short, its teacher, where to email them, and the tutors a session needs. */
const SCHOOLS = Object.fromEntries([
    ['Adams', 'Adams Middle', 'Mr. Shaw', 4],
    ['Carver', 'Carver Middle', 'Mr. Grant', 6],
    ['Franklin', 'Franklin Middle', 'Ms. Lund', 6],
    ['Garfield', 'Garfield Middle', 'Ms. Rowe', 5],
    ['Hawthorne', 'Hawthorne Middle', 'Mr. Dunn', 5],
    ['Jefferson', 'Jefferson Middle', 'Ms. Chen', 5],
    ['Kennedy', 'Kennedy Middle', 'Mr. Webb', 6],
    ['Lakeview', 'Lakeview Middle', 'Ms. Ortiz', 5],
    ['Lincoln', 'Lincoln Middle', 'Ms. Whitaker', 5],
    ['Madison', 'Madison Middle', 'Mr. Bell', 5],
    ['Monroe', 'Monroe Middle', 'Ms. Hale', 5],
    ['Riverside', 'Riverside Middle', 'Mr. Cruz', 5],
    ['Roosevelt', 'Roosevelt Middle', 'Ms. Park', 5],
    ['Washington', 'Washington Middle', 'Mr. Ames', 6],
    ['Westview', 'Westview K-8', 'Ms. Frost', 6],
].map(([short, school, teacher, seats]) => [short, {
    schoolShort: short, school, teacher, seats, teacherEmail: `${teacher.split(' ').at(-1)}@${short}.example`.toLowerCase(),
}]));

// One week, Monday to Friday: "HHMM School", with a star where none of Sam's tutors is on the session.
const WEEK = [
    '0750 Riverside, 0810 Garfield, 0810 Roosevelt, 0840 Washington, 0840 Westview*, 0910 Kennedy, 0910 Roosevelt, 0910 Franklin, 0940 Adams, 1020 Madison, 1020 Kennedy*, 1100 Jefferson, 1250 Carver*, 1250 Lincoln*, 1330 Monroe*, 1340 Carver, 1340 Hawthorne, 1410 Garfield, 1430 Adams, 1530 Lincoln, 1530 Lakeview*',
    '0740 Lincoln, 0750 Riverside, 0810 Garfield, 0840 Carver, 0840 Jefferson, 0910 Kennedy, 0910 Washington, 0910 Monroe*, 0940 Adams, 1020 Madison, 1020 Lakeview, 1020 Franklin*, 1100 Jefferson, 1250 Madison*, 1250 Roosevelt*, 1310 Lakeview, 1340 Hawthorne, 1410 Adams, 1410 Washington, 1415 Westview, 1430 Garfield*, 1530 Lincoln, 1530 Kennedy*',
    '0750 Hawthorne, 0750 Adams, 0810 Garfield, 0810 Lincoln, 0810 Riverside*, 0840 Madison, 0840 Carver*, 0910 Kennedy, 0910 Roosevelt, 0910 Washington, 0910 Franklin*, 0910 Monroe*, 0940 Garfield, 1020 Jefferson, 1020 Lakeview, 1020 Westview*, 1250 Lincoln, 1250 Carver, 1250 Hawthorne, 1300 Garfield, 1340 Roosevelt, 1340 Jefferson, 1340 Franklin*, 1340 Madison*, 1410 Garfield, 1410 Carver, 1410 Kennedy*, 1430 Adams, 1530 Lincoln, 1530 Westview*',
    '0750 Riverside, 0810 Garfield, 0810 Roosevelt, 0840 Washington*, 0910 Roosevelt, 0910 Kennedy, 0910 Franklin*, 0940 Adams, 1020 Madison, 1020 Jefferson, 1020 Monroe*, 1100 Westview*, 1250 Lincoln, 1250 Carver, 1250 Kennedy*, 1340 Hawthorne, 1340 Lincoln, 1340 Franklin*, 1410 Garfield, 1430 Adams, 1430 Monroe*, 1530 Lakeview, 1530 Lincoln, 1530 Carver*',
    '0750 Riverside, 0810 Garfield, 0810 Kennedy, 0840 Adams, 0910 Roosevelt, 0910 Washington, 0910 Monroe*, 1020 Madison, 1020 Franklin*, 1100 Jefferson, 1250 Carver*, 1250 Westview*, 1310 Lakeview, 1340 Carver, 1340 Hawthorne*, 1410 Garfield, 1430 Kennedy*, 1530 Lincoln',
].map((day) => day.split(', '));

/** The sessions a board draws by name: their lead first, then the rest. */
const DRAWN = {
    '0 1410 Garfield': ['Amelia Blue', 'Kofi Mensah', 'Rosa Mendez', 'Leah Park', 'Ana Ruiz'],
    '1 1415 Westview': ['Marcus Chen', 'Nina Becker', 'Ben Ortega', 'Zoe Adler', 'Chloe Nguyen', 'Nadia Petrov'],
    '1 1530 Lincoln': ['Maya Reyes', 'Jordan Diaz', 'Nina Becker', 'Felix Hart', 'Leah Park'],
    '2 1410 Carver': ['Marcus Chen', 'Grace Kim', 'Aisha Bello', 'Nadia Petrov', 'Noah Kim', 'Rhea Patel'],
    '2 1410 Garfield': ['Kofi Mensah', 'Amelia Blue', 'Rosa Mendez', 'Leah Park', 'Ana Ruiz'],
    '2 1530 Lincoln': ['Maya Reyes', 'Jordan Diaz', 'Nina Becker', 'Felix Hart', 'Leah Park'],
    '3 0910 Kennedy': ['Sofia Bianchi', 'Daniel Ahn', 'Rosa Mendez', 'Tara Iqbal', 'Ben Ortega', 'Zoe Adler'],
    '3 1410 Garfield': ['Amelia Blue', 'Kofi Mensah', 'Elijah Ward', 'Rosa Mendez', 'Leah Park', 'Ana Ruiz'],
    '3 1430 Adams': ['Sofia Bianchi', 'Omar Farouk', 'Chloe Nguyen', 'Lila Richardson', 'Gwen Dalton'],
    '3 1530 Carver': ['Ethan Cole', 'Sara Novak', 'Nadia Petrov', 'Rhea Patel', 'Noah Kim', 'Ben Ortega'],
    '3 1530 Lincoln': ['Maya Reyes', 'Nina Becker', 'Jordan Diaz', 'Hannah Brown', 'Tara Iqbal'],
    '4 1340 Carver': ['Marcus Chen', 'Diego Alvarez', 'Aisha Bello', 'Nadia Petrov', 'Rhea Patel', 'Ethan Cole'],
};

/** What changed in the week of Nov 16, by session: who called off, how many seats it needs, or why it is canceled. */
const THIS_WEEK = {
    '3 1410 Garfield': { seats: 5, calledOff: 'Amelia Blue', roster: 24 },
    '3 1430 Adams': { seats: 4, calledOff: 'Lila Richardson' },
    '3 1530 Carver': { seats: 5, calledOff: 'Sara Novak' },
    '3 1530 Lincoln': { seats: 4, calledOff: 'Nina Becker' },
};

const works = (tutor) => tutor.status === 'Active';
const MINE = new Set(MY_TUTORS.map((tutor) => tutor.name));
const LEADS = new Set([...MY_TUTORS, ...ALL_TUTORS].filter((tutor) => tutor.role === 'Lead').map((tutor) => tutor.name));
const POOLS = {
    myLeads: MY_TUTORS.filter((tutor) => works(tutor) && tutor.role === 'Lead'),
    myTutors: MY_TUTORS.filter((tutor) => works(tutor) && tutor.role === 'Tutor'),
    leads: ALL_TUTORS.filter((tutor) => works(tutor) && !tutor.isMine && tutor.role === 'Lead'),
    tutors: ALL_TUTORS.filter((tutor) => works(tutor) && !tutor.isMine && tutor.role === 'Tutor'),
};

/** An hour after a "HHMM" clock. */
const hourAfter = (clock) => `${String(Number(clock.slice(0, 2)) + 1).padStart(2, '0')}${clock.slice(2)}`;

const overlaps = (a, b) => a.weekday === b.weekday && a.clock < hourAfter(b.clock) && b.clock < hourAfter(a.clock);

/** One week of sessions with their tutors, taken from the pools in turn so nobody is on two sessions at once. */
const buildWeek = () => {
    const slots = WEEK.flatMap((day, weekday) => day.map((entry) => {
        const [clock, name] = entry.replace('*', '').split(' ');
        const slot = `${weekday} ${clock} ${name}`;
        return { slot, weekday, clock, isOthers: entry.endsWith('*'), ...SCHOOLS[name], names: DRAWN[slot] ?? [] };
    }));
    const turn = {};
    slots.filter((slot) => slot.names.length === 0).forEach((slot) => {
        const isFree = (name) => !slots.some((other) => overlaps(slot, other) && other.names.includes(name));
        const take = (pool) => {
            const { length } = POOLS[pool];
            const from = (turn[pool] ?? -1) + 1;
            const step = POOLS[pool].findIndex((_, i) => isFree(POOLS[pool][(from + i) % length].name));
            if (step < 0) return false;
            turn[pool] = from + step;
            slot.names.push(POOLS[pool][turn[pool] % length].name);
            return true;
        };
        if (slot.isOthers || slot.weekday % 2 === 0 || !take('myLeads')) take('leads');
        if (!slot.isOthers) take('myTutors');
        while (slot.names.length < slot.seats && take('tutors'));
    });
    return slots.map(({ isOthers, ...slot }) => ({ ...slot, seats: slot.names.length }));
};

const WEEKLY_SESSIONS = buildWeek();

const at = (day, clock) => `${day}T${clock.slice(0, 2)}:${clock.slice(2)}`;
const sessionOn = (monday, { slot, weekday, clock, names, ...school }) => {
    const day = addDays(monday, weekday);
    const { calledOff, ...changes } = (monday === THIS_MONDAY && THIS_WEEK[slot]) || {};
    return {
        ...school,
        roster: school.seats * 4 + (weekday % 3),
        ...changes,
        id: `${day}-${clock}-${toIdSlug(school.schoolShort)}`,
        startsAt: at(day, clock),
        endsAt: at(day, hourAfter(clock)),
        tutors: names.map((name, index) => ({
            id: toIdSlug(name),
            name,
            isMine: MINE.has(name),
            isLead: index === 0,
            canLead: index > 0 && LEADS.has(name),
            hasCalledOff: name === calledOff,
        })),
    };
};

const mondays = () => {
    const all = [];
    for (let monday = FIRST_MONDAY; monday <= LAST_MONDAY; monday = addDays(monday, 7)) all.push(monday);
    return all;
};

/**
 * Every session of the term, in time order.
 *
 * - `startsAt`, `endsAt`: local time.
 * - `seats`: the tutors it needs; `roster`: the students on it.
 * - `tutors`: everyone signed up, the lead first. `isMine` is one of Sam's own,
 *   `canLead` has led before, and `hasCalledOff` won't be there.
 * - `teacherEmail`: where its teacher is reached, outside the app.
 * - `canceled`: why it won't run, on a canceled one.
 */
export const SESSIONS = [
    ...mondays().flatMap((monday) => WEEKLY_SESSIONS.map((session) => sessionOn(monday, session))),
    {
        ...sessionOn(THIS_MONDAY, { ...WEEKLY_SESSIONS.find((s) => s.slot === '3 1430 Monroe'), slot: '4 1430 Monroe', weekday: 4, names: ['Daniel Ahn', 'Owen Hartley', 'Zoe Adler', 'Ben Ortega', 'Chloe Nguyen'] }),
        canceled: 'Assembly at the school',
    },
].sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.school.localeCompare(b.school));
