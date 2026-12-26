/**
 * Sample weekly debrief for Admin › Coaching: Sam Rivera's meeting with eight
 * leads on Thu, Nov 19, with last week's actions, this week's points and the
 * AI's suggestions. All of it is fictional.
 */
import { NOW } from '../sessions/scheduleFixtures.js';

/** When and where it is, and when the last one was. */
export const DEBRIEF = { startsAt: '2026-11-19T15:00', place: 'Zoom', minutes: 30, lastOn: '2026-11-12' };

export const LEADS = [
    { name: 'Maya R.', school: 'Lincoln Middle' },
    { name: 'Leah P.', school: 'Hawthorne Middle' },
    { name: 'Marcus C.', school: 'Carver Middle' },
    { name: 'Priya S.', school: 'Madison Middle' },
    { name: 'Theo W.', school: 'Garfield Middle' },
    { name: 'Nora B.', school: 'Roosevelt Middle' },
    { name: 'Eli J.', school: 'Lincoln Middle' },
    { name: 'Rosa M.', school: 'Hawthorne Middle' },
];

/** What the leads took on last week. */
export const LAST_WEEK = [
    { id: 'last-model', text: 'Model the 10-minute check for students waiting their turn', lead: 'Maya R.', due: '2026-11-17', isDone: true, note: 'Coverage flags fell from 4 to 1.' },
    { id: 'last-cameras', text: 'Remind tutors to keep cameras on in breakout rooms', lead: 'Leah P.', due: '2026-11-16', isDone: true },
    { id: 'last-tip', text: 'Share the greeting tip at the Carver huddle', lead: 'Marcus C.', due: '2026-11-16', isDone: true },
    { id: 'last-marcus', text: 'Check in with Marcus Bell after the Nov 13 digest note', lead: 'Leah P.', due: '2026-11-18', isDone: false, note: 'Marcus is now a follow-up.' },
];

const WEEKS = ['Oct 30', 'Nov 6', 'Nov 13', 'This week'];

/**
 * - `place`: on the `agenda`, or only `suggested`.
 * - `chart`: `{ label, rows: [[name, value]] }`, the evidence behind a point.
 * - `waitsOn`: the tutor whose yes a point needs before it can be shown.
 */
export const POINTS = [
    {
        id: 'quiet',
        place: 'agenda',
        source: 'AI',
        text: 'Quiet stretches are rising: 17 flags in 4 weeks, across 4 tutors',
        chart: { label: 'Conversational engagement flags each week', rows: WEEKS.map((week, i) => [week, [3, 4, 4, 6][i]]) },
        note: 'Marcus Bell has a follow-up.',
    },
    {
        id: 'worked',
        place: 'agenda',
        source: 'AI',
        text: 'Last week’s action worked: fewer students waited once leads modeled the 10-minute check',
        chart: { label: 'Assigned student coverage flags each week', rows: WEEKS.map((week, i) => [week, [5, 4, 2, 1][i]]) },
        note: 'Maya R.’s action from Nov 12.',
    },
    { id: 'thanksgiving', place: 'agenda', source: 'You', text: 'Thanksgiving week: sessions run Mon and Tue only' },
    {
        id: 'highlight',
        place: 'suggested',
        source: 'AI',
        text: 'Show this month’s new highlight: one first step for a stuck student',
        note: 'A 0:47 clip, approved Nov 13.',
        waitsOn: { tutor: 'Owen Hartley', until: '2026-11-20' },
    },
    {
        id: 'goodbyes',
        place: 'suggested',
        source: 'AI',
        text: 'Breakout goodbyes are missed most at Hawthorne',
        chart: { label: 'Greeting & transitions flags by school', rows: [['Hawthorne', 5], ['Lincoln', 3], ['Carver', 1]] },
    },
];

/** What the leads take on this week. */
export const ACTIONS = [
    { id: 'model', text: 'Model the open check-in question at Monday’s huddle', lead: 'Maya R.', due: '2026-11-23' },
    { id: 'pair', text: 'Pair with Marcus Bell for two sessions on check-ins', lead: 'Leah P.', due: '2026-11-25' },
    { id: 'goodbye', text: 'Remind tutors to say goodbye before leaving a room', lead: 'Leah P.', due: '2026-11-24' },
    { id: 'clip', text: 'Show the “asking before showing” clip at the Tuesday huddle', lead: 'Marcus C.', due: '2026-11-24' },
];

/** When the draft last saved. */
export const DRAFT_SAVED_AT = NOW;
