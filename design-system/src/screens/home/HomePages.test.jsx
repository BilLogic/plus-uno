import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import HomeOverview from './HomeOverview.jsx';

import * as homeStories from '@/screens/home/home/Home.stories.jsx';
import * as todayCardStories from '@/screens/home/home/TodayCard.stories.jsx';
import * as todayCardLeadTutorStories from '@/screens/home/home/TodayCardLeadTutor.stories.jsx';
import * as noticeMessageStories from '@/screens/home/home/NoticeMessage.stories.jsx';
import * as toDoSectionStories from '@/screens/home/home/ToDoSection.stories.jsx';
import * as toDoSectionSupervisorStories from '@/screens/home/home/ToDoSectionSupervisor.stories.jsx';
import * as studentsCardStories from '@/screens/home/home/StudentsCard.stories.jsx';
import * as inboxPanelStories from '@/screens/home/home/InboxPanel.stories.jsx';
import * as profileMenuStories from '@/screens/home/home/ProfileMenu.stories.jsx';
import { HOME_FLOWS_BY_PHASE, HOME_PARTS, HOME_PART_LINKS } from '@/screens/home/home/homeScreen.js';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

/** Storybook's id for a story: the kebab-cased title, then the kebab-cased export name. */
const kebab = (value) => value
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const HOME_STATE_KEYS = new Set(
    Object.entries(homeStories)
        .filter(([key, story]) => key !== 'default' && !(story.tags ?? []).includes('!dev'))
        .map(([key]) => key),
);
const PART_DOCS_IDS = new Set([
    todayCardStories,
    todayCardLeadTutorStories,
    noticeMessageStories,
    toDoSectionStories,
    toDoSectionSupervisorStories,
    studentsCardStories,
    inboxPanelStories,
    profileMenuStories,
].map((module) => `${kebab(module.default.title)}--docs`));

const HOME_FLOWS = HOME_FLOWS_BY_PHASE.flatMap(({ flows }) => flows)
    .filter((flow) => flow.steps.some((step) => step.screen === 'Home'));

/** Only the steps that show Home are checked against Home: other Screens have their own pickers. */
const homeStepsOf = (flow) => [
    ...flow.steps.filter((step) => step.screen === 'Home'),
    ...(flow.walk?.screen === 'Home' ? [{ ...flow.walk, parts: [] }] : []),
];

/** Shipped docs name stories and Parts, never a board file or a ruling date. */
const BOARD_WORDS = /\.dc\.html|HM-[A-Z]|Final, \d|\b\d{1,2} (Nov|Dec)\b/;

describe('Screens › Home › Overview', () => {
    it('renders the purpose, roles, scenarios, Flows and Screens, in the shape every area Overview shares', () => {
        render(<HomeOverview />);

        expect(screen.getByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument();
        expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent))
            .toEqual(['Roles', 'Blueprint scenarios', 'Flows', 'Screens']);
        expect(screen.getByText(/^Home holds each role's start page/)).toBeInTheDocument();
        expect(screen.queryByText(/^Home is the landing page after logging in/)).toBeNull();

        expect(document.body.textContent).not.toMatch(BOARD_WORDS);
    });

    it('lists every Home Flow with its phase and kind, and the Home Screen', () => {
        render(<HomeOverview />);
        const flows = document.querySelector('section[aria-labelledby="heading-flows"]');

        for (const { phase, flows: phaseFlows } of HOME_FLOWS_BY_PHASE) {
            for (const flow of phaseFlows) {
                const row = within(flows).getByText(flow.name).closest('tr');
                expect(within(row).getByText(phase)).toBeInTheDocument();
                expect(within(row).getByText(flow.kind)).toBeInTheDocument();
                expect(within(row).getByRole('link', { name: `Open ${flow.name}` })).toHaveAttribute('href', `./?path=/docs/${flow.docsId}`);
            }
        }

        const screens = document.querySelector('section[aria-labelledby="heading-screens"]');
        expect(within(screens).getByText('Home')).toBeInTheDocument();
        expect(within(screens).getByRole('link', { name: 'Open Home' })).toHaveAttribute('href', './?path=/docs/screens-home-home--docs');
    });
});

describe('Flows › Home › Flow records', () => {
    it('gives each Flow a story, steps and a Done when line', () => {
        expect(HOME_FLOWS).toHaveLength(16);
        for (const flow of HOME_FLOWS) {
            expect(flow.story, `${flow.name} has no user story`).toMatch(/^As an? /);
            expect(flow.steps.length, `${flow.name} has no steps`).toBeGreaterThan(0);
            expect(flow.doneWhen).toMatch(/^Done when /);
        }
        expect(document.body.textContent).not.toMatch(BOARD_WORDS);
    });

    it('points every step at a state the Home picker offers and every Part at its Part page', () => {
        for (const flow of HOME_FLOWS) {
            for (const step of homeStepsOf(flow)) {
                expect(HOME_STATE_KEYS.has(step.state), `${flow.name}: ${step.state} is not a Home state`).toBe(true);
            }
            for (const part of flow.steps.filter((step) => step.screen === 'Home').flatMap((step) => step.parts)) {
                expect(HOME_PART_LINKS[part], `${part} has no Part link`).toBeTruthy();
            }
        }
        for (const { name, docsId } of HOME_PARTS) {
            expect(PART_DOCS_IDS.has(docsId), `${name}: ${docsId} is not a Part docs page`).toBe(true);
        }
    });
});
