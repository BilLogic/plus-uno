/**
 * Training › Onboarding fixtures: the ten required modules in strict order,
 * the five onboarding lessons open beside them, and the people each drawn
 * state is seen by. Story day: Thu, Nov 19.
 */

import { LEAD_ACCOUNT } from '../../home/fixtures.js';
import { ANA_SOTO } from '../lessons/fixtures.js';
import { lessonBanner } from '../lessons/lessonBanners.js';

export { ANA_SOTO, LEAD_ACCOUNT };

// Placeholder covers: lesson banners stand in until each module's art lands
// in assets/images/onboarding/banners/<module-id>.png. A module with no cover
// shows no thumbnail.
const COVERS = {
    'welcome-to-plus': lessonBanner('getting-to-know-students'),
    'your-role-at-plus': lessonBanner('establishing-norms'),
    'tutoring-session-overview': lessonBanner('using-motivational-strategies'),
    'tutoring-session-responsibilities': lessonBanner('building-cultural-competence'),
};

/** The ten modules that gate the Toolkit, in the order they unlock. */
export const MODULES = [
    { id: 'welcome-to-plus', title: 'Welcome to PLUS', minutes: 15 },
    { id: 'your-role-at-plus', title: 'Your Role at PLUS', minutes: 15 },
    { id: 'tutoring-session-overview', title: 'Tutoring Session Overview', minutes: 15 },
    { id: 'tutoring-session-responsibilities', title: 'Tutoring Session Responsibilities', minutes: 15 },
    { id: 'helping-students', title: 'Helping Students', minutes: 15 },
    { id: 'tutoring-tools', title: 'Tutoring Tools', minutes: 15 },
    { id: 'plus-app-overview', title: 'PLUS App Overview', minutes: 15 },
    { id: 'day-to-day-protocols', title: 'Day-to-Day Protocols', minutes: 15 },
    { id: 'goal-setting-practices', title: 'Goal-Setting Practices', minutes: 20 },
    { id: 'handling-difficult-situations', title: 'Handling Difficult Situations', minutes: 15 },
];

/** The five onboarding lessons, open alongside the modules. */
export const LESSONS = [
    { id: 'getting-to-know-students', title: 'Getting to Know Students', minutes: 14 },
    { id: 'establishing-norms', title: 'Establishing Norms', minutes: 12 },
    { id: 'using-motivational-strategies', title: 'Using Motivational Strategies', minutes: 14 },
    { id: 'building-cultural-competence', title: 'Building Cultural Competence', minutes: 11 },
    { id: 'generating-trust', title: 'Generating Trust', minutes: 10 },
];

/** Every onboarding step: the modules and the lessons. */
export const TOTAL_STEPS = MODULES.length + LESSONS.length;

/** Minutes as the page writes them: "15 min", "2 hr 10 min", "3 hr". */
export const formatMinutes = (n) => {
    if (n < 60) return `${n} min`;
    const rest = n % 60;
    return `${Math.floor(n / 60)} hr${rest ? ` ${rest} min` : ''}`;
};

const sumMinutes = (steps) => steps.reduce((total, step) => total + step.minutes, 0);

/**
 * The Progress block for a tutor partway through: steps done of 15, the time
 * left, the bar, and the line saying what opens after the last step.
 */
export const progressOf = (modulesDone, lessonsDone) => {
    const done = modulesDone + lessonsDone;
    const left = TOTAL_STEPS - done;
    const minutesLeft = sumMinutes(MODULES.slice(modulesDone)) + sumMinutes(LESSONS.slice(lessonsDone));
    let lockLine = '';
    if (left === 1) lockLine = 'Sessions, Students, Reflections and Feedback open after this last step.';
    else if (left > 1) lockLine = `Sessions, Students, Reflections and Feedback open after all ${TOTAL_STEPS} steps.`;
    return {
        done: `${done} of ${TOTAL_STEPS}`,
        label: left ? `done · about ${formatMinutes(minutesLeft)} left` : 'done',
        lockLine,
        percent: Math.round((done / TOTAL_STEPS) * 100),
        barLabel: `${modulesDone} of ${MODULES.length} modules and ${lessonsDone} of ${LESSONS.length} lessons done`,
    };
};

/**
 * The module rows: done ones open, the next one in progress with its one
 * action, and every later one locked until the one before it is done.
 */
export const moduleRowsOf = (modulesDone) => MODULES.map((module, index) => {
    const position = index + 1;
    const base = { ...module, number: position, time: formatMinutes(module.minutes), cover: COVERS[module.id] };
    if (index < modulesDone) return { ...base, status: 'done' };
    if (index === modulesDone) {
        return modulesDone
            ? { ...base, status: 'in-progress', action: 'Continue module' }
            : { ...base, status: 'not-started', action: 'Start module' };
    }
    return { ...base, status: 'locked', lockTip: `Unlocks after ${MODULES[index - 1].title}` };
});

/** The lesson rows: done ones, then each one not started with its Start. */
export const lessonRowsOf = (lessonsDone) => LESSONS.map((lesson, index) => {
    const base = { ...lesson, number: index + 1, time: formatMinutes(lesson.minutes) };
    if (index < lessonsDone) return { ...base, status: 'done' };
    return { ...base, status: 'not-started', action: 'Start' };
});

/** "Also before your first session": the profile still missing, and the tutor Slack. */
export const ALSO_BEFORE = [
    { id: 'profile', title: 'Profile', meta: 'Add graduation year and languages', action: 'Edit profile', icon: 'id-card' },
    { id: 'slack', title: 'Tutor Slack', meta: 'Questions go to #in-session-support', action: 'Open Slack', icon: 'fa-brands fa-slack', href: 'https://slack.com/', external: true },
];

const ALL_DONE_MINUTES = sumMinutes(MODULES) + sumMinutes(LESSONS);

/** Lead Tutor Onboarding, Module 11: for leads only, and it gates nothing. */
const LEAD_MODULE_MINUTES = 15;

/** Where Ana Soto is in the drawn in-progress state. */
const MODULES_DONE = 4;
const LESSONS_DONE = 2;

/** What the Sidebar counts for a tutor partway through: lessons and modules left. */
const sidebarCountsOf = (modulesDone, lessonsDone) => ({
    lessonsLeft: LESSONS.length - lessonsDone,
    modulesLeft: MODULES.length - modulesDone,
});

/**
 * The drawn states of the page, by name.
 *
 * - `modules`: Ana Soto, 4 of 10 modules and 2 of 5 lessons done, Module 5 in progress.
 * - `done`: Ana Soto, all 15 steps done: the certificate, and the steps folded away.
 * - `lead`: Maya R., a lead tutor: Lead Tutor Onboarding above her onboarding record.
 * - `loading`: the page while onboarding loads.
 */
export const ONBOARDING_PAGE = {
    modules: {
        account: ANA_SOTO,
        ...sidebarCountsOf(MODULES_DONE, LESSONS_DONE),
        progress: progressOf(MODULES_DONE, LESSONS_DONE),
        modules: { meta: `${MODULES_DONE} of ${MODULES.length} done`, rows: moduleRowsOf(MODULES_DONE) },
        lessons: { meta: `${LESSONS_DONE} of ${LESSONS.length} done`, rows: lessonRowsOf(LESSONS_DONE) },
        also: ALSO_BEFORE,
    },
    done: {
        account: ANA_SOTO,
        lessonsLeft: 0,
        modulesLeft: 0,
        certificate: {
            name: ANA_SOTO.name,
            detail: `${MODULES.length} modules and ${LESSONS.length} lessons · about ${formatMinutes(ALL_DONE_MINUTES)} · Thursday, Nov 19`,
            action: 'Pick your first session',
        },
        modules: { meta: `${MODULES.length} of ${MODULES.length} done`, rows: moduleRowsOf(MODULES.length) },
        lessons: { meta: `${LESSONS.length} of ${LESSONS.length} done`, rows: lessonRowsOf(LESSONS.length) },
    },
    lead: {
        account: LEAD_ACCOUNT,
        lessonsLeft: 0,
        modulesLeft: 0,
        leadModule: { title: 'Lead Tutor Onboarding', time: formatMinutes(LEAD_MODULE_MINUTES), action: 'Start module' },
        record: { title: 'Onboarding complete', detail: `${MODULES.length} modules and ${LESSONS.length} lessons · Oct 2` },
    },
    loading: {
        account: ANA_SOTO,
        ...sidebarCountsOf(MODULES_DONE, LESSONS_DONE),
    },
};

/** The unread count on the account row's bell. */
export const INBOX_COUNT = 1;
