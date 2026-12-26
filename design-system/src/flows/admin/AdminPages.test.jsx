import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ADMIN_FLOWS_BY_PHASE } from '@/screens/admin/adminScreens.js';

import * as coachingStories from '@/screens/admin/coaching/Coaching.stories.jsx';
import * as tutorsStories from '@/screens/admin/tutors/Tutors.stories.jsx';
import * as tutorRecordStories from '@/screens/admin/tutor-record/TutorRecord.stories.jsx';
import * as sessionsStories from '@/screens/admin/sessions/Sessions.stories.jsx';
import * as sessionViewStories from '@/screens/admin/session-view/SessionView.stories.jsx';
import { COACHING_PART_LINKS } from '@/screens/admin/coaching/coachingScreen.js';
import { TUTOR_RECORD_PART_LINKS } from '@/screens/admin/tutor-record/tutorRecordScreen.js';
import { SESSIONS_PART_LINKS } from '@/screens/admin/sessions/sessionsScreen.js';
import { SESSION_VIEW_PART_LINKS } from '@/screens/admin/session-view/sessionViewScreen.js';
import * as studentsStories from '@/screens/admin/students/Students.stories.jsx';
import { STUDENTS_PART_LINKS } from '@/screens/admin/students/studentsScreen.js';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

const stateKeysOf = (mod) => new Set(
    Object.entries(mod)
        .filter(([key, story]) => key !== 'default' && !(story.tags ?? []).includes('!dev'))
        .map(([key]) => key),
);

const SCREEN_STATE_KEYS = {
    'Admin/Coaching/Overview': stateKeysOf(coachingStories),
    'Admin/Tutors/Overview': stateKeysOf(tutorsStories),
    'Admin/Tutors/Detail': stateKeysOf(tutorRecordStories),
    'Admin/Sessions/Overview': stateKeysOf(sessionsStories),
    'Admin/Sessions/Detail': stateKeysOf(sessionViewStories),
    'Admin/Students/Overview': stateKeysOf(studentsStories),
};

const ALL_PART_LINKS = {
    ...COACHING_PART_LINKS,
    ...TUTOR_RECORD_PART_LINKS,
    ...SESSIONS_PART_LINKS,
    ...SESSION_VIEW_PART_LINKS,
    ...STUDENTS_PART_LINKS,
};

const ADMIN_FLOWS = ADMIN_FLOWS_BY_PHASE.flatMap(({ flows }) => flows);

describe('Flows › Admin › Flow records', () => {
    it('gives each of the 22 Flows a story, steps and a Done when line', () => {
        expect(ADMIN_FLOWS).toHaveLength(22);
        for (const flow of ADMIN_FLOWS) {
            expect(flow.story, `${flow.name} has no user story`).toMatch(/^As an? /);
            expect(flow.steps.length, `${flow.name} has no steps`).toBeGreaterThan(0);
            expect(flow.doneWhen).toMatch(/^Done when /);
            expect(flow.role).toBe('Supervisor');
        }
    });

    it('points every step at a state the Screen picker offers and every Part at its Part page', () => {
        for (const flow of ADMIN_FLOWS) {
            for (const step of flow.steps) {
                const keys = SCREEN_STATE_KEYS[step.screen];
                expect(keys, `${flow.name}: unknown screen ${step.screen}`).toBeTruthy();
                expect(keys.has(step.state), `${flow.name}: ${step.state} is not an offered state on ${step.screen}`).toBe(true);
            }
            for (const part of flow.steps.flatMap((step) => step.parts)) {
                expect(ALL_PART_LINKS[part], `${part} has no Part link`).toBeTruthy();
            }
        }
    });
});
