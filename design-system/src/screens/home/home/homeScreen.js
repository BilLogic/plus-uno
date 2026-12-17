import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import * as onboardingFlows from '@/flows/onboarding/onboardingFlows.js';
import * as preSessionFlows from '@/flows/pre-session/preSessionFlows.js';
import * as inSessionFlows from '@/flows/in-session/inSessionFlows.js';
import * as postSessionFlows from '@/flows/post-session/postSessionFlows.js';
import * as programAdministrationFlows from '@/flows/program-administration/programAdministrationFlows.js';
import screenStoriesRaw from './HomeScreen.stories.jsx?raw';

/**
 * Extracts the first paragraph of the JSDoc docblock directly above `export default`.
 */
export function purposeOf(src) {
    const block = src.match(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*export\s+default/)?.[1];
    if (!block) return '';
    const body = block.split('\n').map((line) => line.replace(/^\s*\*\s?/, '')).join('\n').trim();
    return body.split('\n\n')[0].replace(/\s+/g, ' ').trim();
}

/** The Screen's purpose, read from the meta docblock of HomeScreen.stories.jsx */
export const HOME_PURPOSE = purposeOf(screenStoriesRaw);

/**
 * Extracts the role sentences from the second paragraph of the meta docblock
 * directly above `export default`.
 */
export function rolesOf(src) {
    const block = src.match(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*export\s+default/)?.[1];
    if (!block) return { roles: [], shared: '' };
    const body = block.split('\n').map((line) => line.replace(/^\s*\*\s?/, '')).join('\n').trim();
    const lines = (body.split('\n\n')[1] || '').split('\n').map((l) => l.trim()).filter(Boolean);
    const roles = [];
    let shared = '';
    for (const line of lines) {
        if (/^Tutors see /i.test(line)) roles.push({ role: 'Tutor', sees: line });
        else if (/^Lead tutors see /i.test(line)) roles.push({ role: 'Lead tutor', sees: line });
        else if (/^Supervisors see /i.test(line)) roles.push({ role: 'Supervisor', sees: line });
        else shared = line;
    }
    return { roles, shared };
}

const parsedRoles = rolesOf(screenStoriesRaw);

/** What each role sees on Home, read from the meta docblock of HomeScreen.stories.jsx */
export const HOME_ROLES = parsedRoles.roles;

/** Shared UI note across roles, read from the meta docblock of HomeScreen.stories.jsx */
export const HOME_ROLES_SHARED = parsedRoles.shared;

/** The Storybook story prefix for Home state stories */
export const HOME_STATES_PREFIX = 'screens-home-home-states';

/** The Screen's docs page id, which every Home Flow links to. */
export const HOME_DOCS_ID = 'screens-home-home--docs';

/**
 * Owned parts for the Home screen, with purposes read directly from flow-parts.json.
 */
export const HOME_PARTS = [
    { name: 'Today card', purpose: FLOW_PARTS_DATA.Home.TodayCard.description, docsId: 'screens-home-home-today-card--docs' },
    { name: 'Today card (Lead tutor)', purpose: FLOW_PARTS_DATA.Home.TodayCardLeadTutor.description, docsId: 'screens-home-home-today-card-lead-tutor--docs' },
    { name: 'Notice message', purpose: FLOW_PARTS_DATA.Home.NoticeMessage.description, docsId: 'screens-home-home-notice-message--docs' },
    { name: 'To do section', purpose: FLOW_PARTS_DATA.Home.ToDoSection.description, docsId: 'screens-home-home-to-do-section--docs' },
    { name: 'To do section (Supervisor)', purpose: FLOW_PARTS_DATA.Home.ToDoSectionSupervisor.description, docsId: 'screens-home-home-to-do-section-supervisor--docs' },
    { name: 'Students card', purpose: FLOW_PARTS_DATA.Home.StudentsCard.description, docsId: 'screens-home-home-students-card--docs' },
    { name: 'Inbox panel', purpose: FLOW_PARTS_DATA.Home.InboxPanel.description, docsId: 'screens-home-home-inbox-panel--docs' },
    { name: 'Profile menu', purpose: FLOW_PARTS_DATA.Home.ProfileMenu.description, docsId: 'screens-home-home-profile-menu--docs' },
];

/** A Part's docs page by display name, for the Flow pages' step links. */
export const HOME_PART_LINKS = Object.fromEntries(HOME_PARTS.map((p) => [p.name, p.docsId]));

/**
 * Derives the list of flows touching a screen from flow data records.
 */
export function flowsForScreen(screenName, recordFiles = [onboardingFlows, preSessionFlows, inSessionFlows, postSessionFlows, programAdministrationFlows]) {
    return recordFiles.flatMap((file) => Object.values(file))
        .filter((f) => f && typeof f === 'object' && Array.isArray(f.steps) && f.steps.some((st) => st.screen === screenName))
        .map((f) => ({
            name: f.name,
            docsId: f.docsId,
        }));
}

/** The Flows that cross the Home screen */
export const HOME_FLOWS = flowsForScreen('Home');

/** The Home Flows by blueprint phase, in phase order, each with its kind. */
export const HOME_FLOWS_BY_PHASE = [
    ['Onboarding', onboardingFlows],
    ['Pre-session', preSessionFlows],
    ['In-session', inSessionFlows],
    ['Post-session', postSessionFlows],
    ['Program Administration', programAdministrationFlows],
].map(([phase, records]) => ({
    phase,
    flows: Object.values(records).filter((f) => f && Array.isArray(f.steps) && f.steps.some((st) => st.screen === 'Home')),
}));
