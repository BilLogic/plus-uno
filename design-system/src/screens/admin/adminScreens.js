import * as applicationFlows from '@/flows/application/applicationFlows.js';
import * as inSessionFlows from '@/flows/in-session/inSessionFlows.js';
import * as preSessionFlows from '@/flows/pre-session/preSessionFlows.js';
import * as postSessionFlows from '@/flows/post-session/postSessionFlows.js';
import * as programAdministrationFlows from '@/flows/program-administration/programAdministrationFlows.js';
import { COACHING_DOCS_ID, COACHING_PURPOSE } from './coaching/coachingScreen.js';
import { TUTORS_DOCS_ID, TUTORS_PURPOSE } from './tutors/tutorsScreen.js';
import { TUTOR_RECORD_DOCS_ID, TUTOR_RECORD_PURPOSE } from './tutor-record/tutorRecordScreen.js';
import { SESSIONS_DOCS_ID, SESSIONS_PURPOSE } from './sessions/sessionsScreen.js';
import { SESSION_VIEW_DOCS_ID, SESSION_VIEW_PURPOSE } from './session-view/sessionViewScreen.js';
import { STUDENTS_DOCS_ID, STUDENTS_PURPOSE } from './students/studentsScreen.js';

/** Purpose line for Admin Overview. */
export const ADMIN_PURPOSE = 'Admin is the supervisor workspace for reviewing flagged recordings, managing the tutor roster and records, running sessions (the schedule, each session as it runs, late call-offs, weekly slot changes, escalations and reflections) and keeping every school roster right.';

/**
 * The Admin Screens in sidebar order, with docs ids and purposes read from
 * each Screen's module.
 *
 * @type {Array<{ name: string, key: string, docsId: string, purpose: string }>}
 */
export const ADMIN_SCREEN_LIST = [
    { name: 'Coaching', key: 'Admin/Coaching/Overview', docsId: COACHING_DOCS_ID, purpose: COACHING_PURPOSE },
    { name: 'Tutors', key: 'Admin/Tutors/Overview', docsId: TUTORS_DOCS_ID, purpose: TUTORS_PURPOSE },
    { name: 'Tutor record', key: 'Admin/Tutors/Detail', docsId: TUTOR_RECORD_DOCS_ID, purpose: TUTOR_RECORD_PURPOSE },
    { name: 'Sessions', key: 'Admin/Sessions/Overview', docsId: SESSIONS_DOCS_ID, purpose: SESSIONS_PURPOSE },
    { name: 'Session', key: 'Admin/Sessions/Detail', docsId: SESSION_VIEW_DOCS_ID, purpose: SESSION_VIEW_PURPOSE },
    { name: 'Students', key: 'Admin/Students/Overview', docsId: STUDENTS_DOCS_ID, purpose: STUDENTS_PURPOSE },
];

const ADMIN_SCREEN_KEYS = new Set(ADMIN_SCREEN_LIST.map((scr) => scr.key));

/**
 * The Admin Flows by blueprint phase, in phase order, derived from the phase
 * flow modules for Screens owned by Admin.
 *
 * @type {Array<{ phase: string, flows: Array<object> }>}
 */
export const ADMIN_FLOWS_BY_PHASE = [
    ['Application', applicationFlows],
    ['Pre-session', preSessionFlows],
    ['In-session', inSessionFlows],
    ['Post-session', postSessionFlows],
    ['Program Administration', programAdministrationFlows],
].map(([phase, records]) => ({
    phase,
    flows: Object.values(records).filter(
        (f) => f && Array.isArray(f.steps) && f.steps.some((st) => ADMIN_SCREEN_KEYS.has(st.screen)),
    ),
}));
