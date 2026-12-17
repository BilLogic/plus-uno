import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import TrainingOverview, {
    TRAINING_FLOWS_BY_PHASE,
    TRAINING_SCREENS,
} from './TrainingOverview.jsx';
import * as lessonsStories from './lessons/Lessons.stories.jsx';
import * as lessonStories from './lesson/Lesson.stories.jsx';
import * as onboardingStories from './onboarding/Onboarding.stories.jsx';
import * as clipsStories from './clips/Clips.stories.jsx';
import * as onboardingStepsTableStories from './onboarding/OnboardingStepsTable.stories.jsx';
import * as certificateCardStories from './onboarding/CertificateCard.stories.jsx';
import * as onboardingModuleCardStories from './onboarding/OnboardingModuleCard.stories.jsx';
import * as clipLibrarySectionStories from './clips/ClipLibrarySection.stories.jsx';
import { ONBOARDING_PARTS, ONBOARDING_PART_LINKS } from './onboarding/onboardingScreen.js';
import { CLIPS_PARTS, CLIPS_PART_LINKS } from './clips/clipsScreen.js';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

/**
 * Storybook's id for a story: the kebab-cased title, then the kebab-cased export name.
 *
 * @param {string} value
 * @returns {string}
 */
const kebab = (value) => value
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * Collects exported story keys for a states story module (excluding default and hidden stories).
 *
 * @param {Record<string, { tags?: string[] }>} storiesModule
 * @returns {Set<string>}
 */
const offeredStateKeys = (storiesModule) => new Set(
    Object.entries(storiesModule)
        .filter(([key, story]) => key !== 'default' && !(story.tags ?? []).includes('!dev'))
        .map(([key]) => key),
);

const STATE_KEYS_BY_SCREEN = {
    Lessons: offeredStateKeys(lessonsStories),
    Lesson: offeredStateKeys(lessonStories),
    Onboarding: offeredStateKeys(onboardingStories),
    Clips: offeredStateKeys(clipsStories),
};

const WALK_KEYS_BY_SCREEN = {
    Lessons: new Set(Object.keys(lessonsStories).filter((key) => key !== 'default')),
    Lesson: new Set(Object.keys(lessonStories).filter((key) => key !== 'default')),
    Onboarding: new Set(Object.keys(onboardingStories).filter((key) => key !== 'default')),
    Clips: new Set(Object.keys(clipsStories).filter((key) => key !== 'default')),
};

const PART_DOCS_IDS = new Set([
    onboardingStepsTableStories,
    certificateCardStories,
    onboardingModuleCardStories,
    clipLibrarySectionStories,
].map((module) => `${kebab(module.default.title)}--docs`));

const PART_LINKS_BY_SCREEN = {
    Onboarding: ONBOARDING_PART_LINKS,
    Clips: CLIPS_PART_LINKS,
    Lessons: {},
    Lesson: {},
};

const TRAINING_FLOWS = TRAINING_FLOWS_BY_PHASE.flatMap(({ flows }) => flows);

/** Shipped docs name stories and Parts, never a board file or a ruling date. */
const BOARD_WORDS = /\.dc\.html|HM-[A-Z]|Final, \d|\b\d{1,2} (Nov|Dec)\b/;

describe('Screens › Training › Overview', () => {
    it('renders the purpose, roles, scenarios, Flows and Screens, in the shape every Overview shares', () => {
        render(<TrainingOverview />);

        expect(screen.getByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument();
        expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent))
            .toEqual(['Roles', 'Blueprint scenarios', 'Flows', 'Screens']);
        expect(screen.getByText(/Lessons: the tutor's training catalog on one page\./)).toBeInTheDocument();

        expect(document.body.textContent).not.toMatch(BOARD_WORDS);
    });

    it('lists every Training Flow with its phase and kind, and all four Training Screens', () => {
        render(<TrainingOverview />);
        const flows = document.querySelector('section[aria-labelledby="heading-flows"]');

        for (const { phase, flows: phaseFlows } of TRAINING_FLOWS_BY_PHASE) {
            for (const flow of phaseFlows) {
                const row = within(flows).getByText(flow.name).closest('tr');
                expect(within(row).getByText(phase)).toBeInTheDocument();
                expect(within(row).getByText(flow.kind)).toBeInTheDocument();
                expect(within(row).getByRole('link', { name: `Open ${flow.name}` })).toHaveAttribute('href', `./?path=/docs/${flow.docsId}`);
            }
        }

        const screens = document.querySelector('section[aria-labelledby="heading-screens"]');
        for (const { name, docsId } of TRAINING_SCREENS) {
            const row = within(screens).getByText(name).closest('tr');
            expect(within(row).getByRole('link', { name: `Open ${name}` })).toHaveAttribute('href', `./?path=/docs/${docsId}`);
        }
    });
});

describe('Screens › Training › Flow records', () => {
    it('gives each Flow a story, steps and a Done when line', () => {
        expect(TRAINING_FLOWS).toHaveLength(9);
        for (const flow of TRAINING_FLOWS) {
            expect(flow.story, `${flow.name} has no user story`).toMatch(/^As an? /);
            expect(flow.steps.length, `${flow.name} has no steps`).toBeGreaterThan(0);
            expect(flow.doneWhen).toMatch(/^Done when /);
        }
        expect(document.body.textContent).not.toMatch(BOARD_WORDS);
    });

    it('points every step at an offered Screen state and every Part at its Part page', () => {
        for (const flow of TRAINING_FLOWS) {
            for (const step of flow.steps) {
                expect(STATE_KEYS_BY_SCREEN[step.screen].has(step.state), `${flow.name}: ${step.screen}/${step.state} is not offered`).toBe(true);
                for (const part of step.parts) {
                    expect(PART_LINKS_BY_SCREEN[step.screen][part], `${part} has no Part link on ${step.screen}`).toBeTruthy();
                }
            }
            if (flow.walk) {
                expect(WALK_KEYS_BY_SCREEN[flow.walk.screen].has(flow.walk.state), `${flow.name}: walk ${flow.walk.screen}/${flow.walk.state} does not exist`).toBe(true);
            }
        }
        for (const { name, docsId } of [...ONBOARDING_PARTS, ...CLIPS_PARTS]) {
            expect(PART_DOCS_IDS.has(docsId), `${name}: ${docsId} is not a Part docs page`).toBe(true);
        }
    });
});
