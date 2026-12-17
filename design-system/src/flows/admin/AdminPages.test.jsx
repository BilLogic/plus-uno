import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import AdminOverview, { ADMIN_FLOWS_BY_PHASE, ADMIN_SCREEN_LIST } from './AdminOverview.jsx';
import * as coachingStories from '@/screens/admin/coaching/Coaching.stories.jsx';
import * as tutorsStories from '@/screens/admin/tutors/Tutors.stories.jsx';
import * as tutorRecordStories from '@/screens/admin/tutor-record/TutorRecord.stories.jsx';
import * as sessionsStories from '@/screens/admin/sessions/Sessions.stories.jsx';
import { COACHING_PART_LINKS } from '@/screens/admin/coaching/coachingScreen.js';
import { TUTOR_RECORD_PART_LINKS } from '@/screens/admin/tutor-record/tutorRecordScreen.js';
import { SESSIONS_PART_LINKS } from '@/screens/admin/sessions/sessionsScreen.js';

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
};

const ALL_PART_LINKS = {
    ...COACHING_PART_LINKS,
    ...TUTOR_RECORD_PART_LINKS,
    ...SESSIONS_PART_LINKS,
};

const ADMIN_FLOWS = ADMIN_FLOWS_BY_PHASE.flatMap(({ flows }) => flows);

describe('Flows › Admin › Overview', () => {
    it('renders the purpose, roles, scenarios, Flows and Screens', () => {
        render(<AdminOverview />);

        expect(screen.getByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument();
        expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent))
            .toEqual(['Roles', 'Blueprint scenarios', 'Flows', 'Screens']);
    });

    it('lists all 14 Admin Flows and all 4 Admin Screens', () => {
        render(<AdminOverview />);
        const flowsSection = document.querySelector('section[aria-labelledby="heading-flows"]');

        for (const { phase, flows } of ADMIN_FLOWS_BY_PHASE) {
            for (const flow of flows) {
                const row = within(flowsSection).getByText(flow.name).closest('tr');
                expect(within(row).getByText(phase)).toBeInTheDocument();
                expect(within(row).getByText(flow.kind)).toBeInTheDocument();
                expect(within(row).getByRole('link', { name: `Open ${flow.name}` })).toHaveAttribute('href', `./?path=/docs/${flow.docsId}`);
            }
        }

        const screensSection = document.querySelector('section[aria-labelledby="heading-screens"]');
        for (const scr of ADMIN_SCREEN_LIST) {
            expect(within(screensSection).getByText(scr.name)).toBeInTheDocument();
            expect(within(screensSection).getByRole('link', { name: `Open ${scr.name}` })).toHaveAttribute('href', `./?path=/docs/${scr.docsId}`);
        }
    });
});

describe('Flows › Admin › Flow records', () => {
    it('gives each of the 14 Flows a story, steps and a Done when line', () => {
        expect(ADMIN_FLOWS).toHaveLength(14);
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
