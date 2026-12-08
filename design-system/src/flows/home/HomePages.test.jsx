import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import HomeKeyFlows, { KEY_FLOWS, PART_LINKS } from './HomeKeyFlows.jsx';
import HomeOverview, { SCENARIOS } from './HomeOverview.jsx';
import * as tutorStories from './Home.stories.jsx';
import * as supervisorStories from './SupervisorHome.stories.jsx';
import * as todayCardStories from './TodayCard.stories.jsx';
import * as todayLeadCardStories from './TodayLeadCard.stories.jsx';
import * as noticeStories from './Notice.stories.jsx';
import * as toDoStories from './ToDo.stories.jsx';
import * as supervisorToDoStories from './SupervisorToDo.stories.jsx';
import * as studentsCardStories from './StudentsCard.stories.jsx';
import * as inboxStories from './Inbox.stories.jsx';
import * as profileMenuStories from './ProfileMenu.stories.jsx';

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

const storyIdsOf = (module) => Object.keys(module)
    .filter((key) => key !== 'default' && !(module.default.excludeStories ?? []).includes(key))
    .map((key) => `${kebab(module.default.title)}--${kebab(key)}`);

const HOME_STORY_IDS = new Set([...storyIdsOf(tutorStories), ...storyIdsOf(supervisorStories)]);
const PART_STORY_IDS = new Set([
    todayCardStories,
    todayLeadCardStories,
    noticeStories,
    toDoStories,
    supervisorToDoStories,
    studentsCardStories,
    inboxStories,
    profileMenuStories,
].flatMap(storyIdsOf));

/** Shipped docs name stories and Parts, never a board file or a ruling date. */
const BOARD_WORDS = /\.dc\.html|HM-[A-Z]|Final, \d|\b\d{1,2} (Nov|Dec)\b/;

describe('Flows › Home › Overview', () => {
    it('renders scenarios for every role, what is not drawn, the parts and the patterns', () => {
        render(<HomeOverview />);

        expect(screen.getByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument();
        for (const name of ['Tutor', 'Lead tutor', 'Supervisor', 'Every role', 'Not drawn', 'Flow-local parts', 'Patterns']) {
            expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument();
        }

        const parts = document.querySelector('section[aria-labelledby="heading-parts"]');
        for (const name of ['Today card', 'Today card, lead tutor', 'Notice', 'To do', 'Supervisor To do', 'Students card', 'Inbox', 'Profile menu']) {
            expect(within(parts).getByRole('heading', { level: 3, name })).toBeInTheDocument();
        }

        expect(document.body.textContent).not.toMatch(BOARD_WORDS);
    });

    it('links every scenario to a story that exists', () => {
        const rows = SCENARIOS.flatMap((group) => group.rows);
        for (const row of rows) {
            expect(HOME_STORY_IDS.has(row.storyId), `${row.storyId} is not a Home story`).toBe(true);
        }
    });

    it('names the certificate scenario with its story', () => {
        render(<HomeOverview />);
        const tutor = document.querySelector('section[aria-labelledby="heading-tutor"]');
        expect(within(tutor).getByText(/Certificate earned: Accredible Certified Tutor modal over Home/)).toBeInTheDocument();
        expect(within(tutor).getByRole('link', { name: 'Open the Certificate earned story' }))
            .toHaveAttribute('href', './?path=/story/flows-home-tutor--certificate-earned');
    });
});

describe('Flows › Home › Key flows', () => {
    it('renders each walk with its steps and Done when line', () => {
        render(<HomeKeyFlows />);

        expect(screen.getByRole('heading', { level: 1, name: 'Key flows' })).toBeInTheDocument();
        expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(KEY_FLOWS.length);
        for (const flow of KEY_FLOWS) {
            expect(screen.getByText(flow.doneWhen)).toBeInTheDocument();
        }
        expect(document.body.textContent).not.toMatch(BOARD_WORDS);
    });

    it('points every walk at a Home story and every Part at its Part page', () => {
        for (const flow of KEY_FLOWS) {
            expect(HOME_STORY_IDS.has(flow.storyId), `${flow.storyId} is not a Home story`).toBe(true);
            for (const part of flow.steps.flatMap((step) => step.parts)) {
                expect(PART_LINKS[part], `${part} has no Part link`).toBeTruthy();
            }
        }
        for (const id of Object.values(PART_LINKS)) {
            expect(PART_STORY_IDS.has(id), `${id} is not a Part page story`).toBe(true);
        }
    });
});
