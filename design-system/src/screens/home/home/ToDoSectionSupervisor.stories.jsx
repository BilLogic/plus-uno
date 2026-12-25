import React from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ToDoSectionSupervisor from '@/flows/home/ToDoSectionSupervisor.jsx';
import * as stories from './ToDoSectionSupervisor.stories.jsx';
import {
    DEFAULT_SUPERVISOR_TODO_ITEMS,
    SUPERVISOR_TODO_BUSIEST_ITEMS,
    SUPERVISOR_TODO_QUIET_ITEMS,
} from '@/flows/home/fixtures.js';

export const ANATOMY = [
    { label: 'Section', selector: '.plus-container-section', component: 'Section', description: 'A span of the page under one heading', side: 'top', at: 'start', holds: true },
    { label: 'Heading', selector: '.plus-container-section-title', component: 'Heading', description: '"To do"', side: 'start', at: 'middle' },
    { label: 'Kind', selector: '.plus-filter-btn', component: 'FilterButton', description: '"Kind: All"; filters by kind and counts each kind in its menu', side: 'top', at: 'end' },
    { label: 'List', selector: '[data-testid="supervisor-todo-list"]', component: 'Page-specific', description: 'One row per decision or job', side: 'bottom', at: 'middle' },
    { label: 'Person', selector: '[data-testid="supervisor-todo-list"] .plus-avatar', component: 'Avatar', description: 'Leads a row about one tutor', side: 'start', at: 'top' },
    { label: 'Kind icon', selector: '[data-testid="supervisor-todo-list"] .plus-tile', component: 'Tile', description: 'Leads a row that is about a job, not a person', side: 'start', at: 'middle' },
    { label: 'What happened', selector: '.plus-todo-row__title .plus-row-link', component: 'RowLink', description: 'The row opens where the job is done; a call-off opens the decision Panel', side: 'start', at: 'middle' },
    { label: 'Fact', selector: '.plus-todo-row__fact', component: 'Page-specific', description: 'The one fact that matters, in subtle text', side: 'start', at: 'bottom' },
    { label: 'When', selector: '.plus-todo-row__due', component: 'Page-specific', description: 'Plain text; only what is due within the hour takes a warning StatusTag', side: 'end', at: 'top' },
    { label: 'Word', selector: '.plus-row-action__word', component: 'RowAction', description: 'One word: Decide, Prep, See, Remind or Review', side: 'end', at: 'middle' },
];

export const RULES = [
    'One line each: what happened, the one fact that matters, when, and one word. Under 560 of width, when and the fact take a second line.',
    'Only what is due within the hour, or overdue, takes a color.',
    'Decide opens the same decision Panel as in Sessions, with the same Flag and Undo. Nothing is answered on the list.',
    'Remind sends at once; pressing its row only opens the tutors who owe.',
    'One press acts once: the second half of a double press does nothing, and while an action’s promise is running another press on it does nothing.',
];

const renderPage = () => (
    <PartPage
        figmaNode="16393:26389"
        part="ToDoSectionSupervisor"
        statePicker
        flow="Home"
        component={ToDoSectionSupervisor}
        stories={stories}
        defaultProps={{
            items: DEFAULT_SUPERVISOR_TODO_ITEMS,
            onKindChange: fn(),
            onAction: fn(),
            onRetry: fn(),
        }}
        partWidth="fill"
        anatomy={ANATOMY}
        anatomyWidth={960}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Home/To do section (Supervisor)',
    component: ToDoSectionSupervisor,
    excludeStories: ['ANATOMY', 'RULES'],
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    args: {
        items: DEFAULT_SUPERVISOR_TODO_ITEMS,
        onKindChange: fn(),
        onAction: fn(),
        onRetry: fn(),
    },
};

export const PartPageStory = {
    parameters: { redline: { gallery: true } },
    name: 'To do section (Supervisor)',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderPage,
};

export const Default = {
    tags: ['!dev'],
    name: 'Default',
    render: (args) => <ToDoSectionSupervisor {...args} />,
};

export const KindCoaching = {
    tags: ['!dev'],
    name: 'Kind: Coaching',
    render: (args) => <ToDoSectionSupervisor {...args} activeKind="coaching" />,
};

export const CallOffsFailed = {
    tags: ['!dev'],
    name: 'Call-offs failed to load',
    render: (args) => <ToDoSectionSupervisor {...args} callOffsStatus="failed" />,
};

export const KindMenuOpen = {
    tags: ['!dev'],
    name: 'Kind menu open',
    args: {
        defaultFilterOpen: false,
    },
    render: (args) => <ToDoSectionSupervisor {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const filterBtn = canvas.getByRole('button', { name: /Kind/i });
        await userEvent.click(filterBtn);

        const body = within(document.body);
        const items = await body.findAllByRole('menuitem');
        expect(items).toHaveLength(5);
        expect(items[0]).toHaveTextContent(/All.*8/);
        expect(items[1]).toHaveTextContent(/Coaching.*2/);
        expect(items[2]).toHaveTextContent(/Training.*1/);
        expect(items[3]).toHaveTextContent(/Session management.*4/);
        expect(items[4]).toHaveTextContent(/Tutors.*1/);
    },
};

export const QuietDay = {
    tags: ['!dev'],
    name: 'Quiet day',
    args: {
        items: SUPERVISOR_TODO_QUIET_ITEMS,
    },
    render: (args) => <ToDoSectionSupervisor {...args} />,
};

export const Busiest = {
    tags: ['!dev'],
    name: 'Busiest',
    args: {
        items: SUPERVISOR_TODO_BUSIEST_ITEMS,
        moreNotice: '2 more, each before its session',
        seeAllLabel: 'See all 9',
        onSeeAll: fn(),
    },
    render: (args) => <ToDoSectionSupervisor {...args} />,
};
