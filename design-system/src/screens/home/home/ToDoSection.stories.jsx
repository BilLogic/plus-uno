import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ToDoSection from '@/flows/home/ToDoSection.jsx';
import * as stories from './ToDoSection.stories.jsx';
import { BUSIEST_TODO_ITEMS, CAUGHT_UP_TODO_ITEMS, CERTIFICATE_EARNED_TODO_ITEMS, DEFAULT_TODO_ITEMS } from '@/flows/home/fixtures.js';

export const ANATOMY = [
    { label: 'Section', selector: '.plus-template-section', component: 'Section', description: 'A span of the page under one heading', side: 'top', at: 'start', holds: true },
    { label: 'Heading', selector: '.plus-template-section-title', component: 'Heading', description: '"To do"', side: 'start', at: 'middle' },
    { label: 'Views', selector: '.plus-tabs-list', component: 'Tabs', description: '"All", "To do" and "Done" with item counts', side: 'top', at: 'end' },
    { label: 'List', selector: '[data-testid="home-todo-list"]', component: 'Page-specific', description: 'Open items first, then items done this week', side: 'bottom', at: 'middle' },
    { label: 'Kind icon', selector: '[data-testid="home-todo-list"] .plus-tile', component: 'Tile', description: 'Marks the kind: reflection, lesson', side: 'start', at: 'top' },
    { label: 'Title and detail', selector: '[data-testid="home-todo-list"] [role="listitem"] span', component: 'Page-specific', description: 'Title, then small subtle text: where it comes from and how long it takes, or when it was due', side: 'start', at: 'middle' },
    { label: 'Action', selector: '[data-testid="home-todo-list"] .plus-btn', component: 'Button, default', description: 'Write reflection or Start lesson', side: 'end', at: 'middle' },
    { label: 'Certified Tutor row', selector: '[data-testid="home-todo-list"] .plus-progress-ring', component: 'ProgressRing', description: 'Lessons done toward certification, with the next lesson', side: 'start', at: 'bottom' },
    { label: 'Done row', selector: '[data-testid="home-todo-list"] [role="listitem"]:last-child .plus-icon', component: 'Icon', description: 'No action; done this week', side: 'end', at: 'bottom' },
];

export const RULES = [
    'Open items come first; items done this week follow, each with a check and no action.',
    'Views switch All, To do and Done; each pill counts its items.',
];

const renderPage = () => (
    <PartPage
        figmaNode="16393:25954"
        part="ToDoSection"
        statePicker
        flow="Home"
        component={ToDoSection}
        stories={stories}
        defaultProps={{
            items: DEFAULT_TODO_ITEMS,
            onFilterChange: fn(),
            onAction: fn(),
            onWriteReflection: fn(),
            onStartLesson: fn(),
            onSeeAllSessions: fn(),
        }}
        partWidth="fill"
        anatomy={ANATOMY}
        anatomyWidth={960}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Home/To do section',
    component: ToDoSection,
    excludeStories: ['ANATOMY', 'RULES'],
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    args: {
        items: DEFAULT_TODO_ITEMS,
        onFilterChange: fn(),
        onAction: fn(),
        onWriteReflection: fn(),
        onStartLesson: fn(),
        onSeeAllSessions: fn(),
    },
};

export const PartPageStory = {
    parameters: { redline: { gallery: true } },
    name: 'To do section',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [data-testid="home-todo-list"]');
        expect(livePart).not.toBeNull();
    },
};

export const Default = {
    tags: ['!dev'],
    name: 'Default',
    args: {
        items: DEFAULT_TODO_ITEMS,
        activeFilter: 'all',
    },
    render: (args) => <ToDoSection {...args} />,
};

export const ToDoView = {
    tags: ['!dev'],
    name: 'To do view',
    args: {
        items: DEFAULT_TODO_ITEMS,
        activeFilter: 'todo',
    },
    render: (args) => <ToDoSection {...args} />,
};

export const DoneView = {
    tags: ['!dev'],
    name: 'Done view',
    args: {
        items: DEFAULT_TODO_ITEMS,
        activeFilter: 'done',
    },
    render: (args) => <ToDoSection {...args} />,
};

export const ReflectionsOwed = {
    tags: ['!dev'],
    name: 'Reflections owed',
    args: {
        items: DEFAULT_TODO_ITEMS,
        activeFilter: 'all',
        isReflectionsOwed: true,
    },
    render: (args) => <ToDoSection {...args} />,
};

export const Busiest = {
    tags: ['!dev'],
    name: 'Busiest',
    args: {
        items: BUSIEST_TODO_ITEMS,
        activeFilter: 'all',
        moreCount: 17,
    },
    render: (args) => <ToDoSection {...args} />,
};

export const AllCaughtUp = {
    tags: ['!dev'],
    name: 'All caught up',
    args: {
        items: CAUGHT_UP_TODO_ITEMS,
        activeFilter: 'all',
    },
    render: (args) => <ToDoSection {...args} />,
};

export const CertificateEarned = {
    tags: ['!dev'],
    name: 'Certificate earned',
    args: {
        items: CERTIFICATE_EARNED_TODO_ITEMS,
        activeFilter: 'all',
        onClaimCertificate: fn(),
    },
    render: (args) => <ToDoSection {...args} />,
};
