import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ToDoSection from '@/flows/home/ToDoSection.jsx';
import * as stories from './ToDoSection.stories.jsx';
import { BUSIEST_TODO_ITEMS, CAUGHT_UP_TODO_ITEMS, CERTIFICATE_EARNED_TODO_ITEMS, DEFAULT_TODO_ITEMS } from '@/flows/home/fixtures.js';

export const ANATOMY = [
    { label: 'Section', selector: '.plus-container-section', component: 'Section', description: 'A span of the page under one heading', side: 'top', at: 'start', holds: true },
    { label: 'Heading', selector: '.plus-container-section-title', component: 'Heading', description: '"To do"', side: 'start', at: 'middle' },
    { label: 'Views', selector: '.plus-tabs-list', component: 'Tabs', description: '"All", "To do" and "Done" with item counts', side: 'top', at: 'end' },
    { label: 'List', selector: '[data-testid="home-todo-list"]', component: 'Page-specific', description: 'Open items first, then items done this week', side: 'bottom', at: 'middle' },
    { label: 'Kind icon', selector: '[data-testid="home-todo-list"] .plus-tile', component: 'Tile', description: 'Marks the kind: reflection, lesson', side: 'start', at: 'top' },
    { label: 'Title', selector: '[data-testid="home-todo-list"] .plus-row-link', component: 'RowLink', description: 'The row opens the same thing its word does', side: 'start', at: 'middle' },
    { label: 'Fact', selector: '[data-testid="home-todo-list"] .plus-todo-row__fact', component: 'Page-specific', description: 'Where it comes from', side: 'start', at: 'bottom' },
    { label: 'When', selector: '[data-testid="home-todo-list"] .plus-todo-row__due', component: 'Page-specific', description: 'How long it takes, when it was done, or a danger StatusTag for Overdue', side: 'end', at: 'top' },
    { label: 'Word', selector: '[data-testid="home-todo-list"] .plus-row-action__word', component: 'RowAction', description: 'Write, Start or Claim', side: 'end', at: 'middle' },
    { label: 'Certified Tutor row', selector: '[data-testid="home-todo-list"] .plus-progress-ring', component: 'ProgressRing', description: 'Lessons done toward certification, with the next lesson', side: 'start', at: 'bottom' },
    { label: 'Done row', selector: '[data-testid="home-todo-list"] [role="listitem"]:last-child .plus-icon', component: 'Icon', description: 'No action; done this week', side: 'end', at: 'bottom' },
];

export const RULES = [
    'One line each: what it is, the one fact that matters, when, and one word. Under 560 of width, when and the fact take a second line.',
    'Open items come first; items done this week follow, each quiet, with a check and no word.',
    'Views switch All, To do and Done; each pill counts its items.',
];

/**
 * Every marked To do row shares one leading-mark center, one title start, and one title weight.
 * The Certified Tutor row, when present, is a ring alone in that same 24 box.
 * @param {HTMLElement} root
 */
const centerOfFirst = ([{ row, mark }]) => mark.getBoundingClientRect().left + (mark.getBoundingClientRect().width / 2) - row.getBoundingClientRect().left;

const expectTodoRowsShareOneAxis = (root) => {
    const list = root.querySelector('[data-testid="home-todo-list"]');
    expect(list).not.toBeNull();
    const marked = [...list.querySelectorAll('[role="listitem"]')]
        .map((row) => ({ row, mark: row.querySelector('.plus-tile, .plus-progress-ring, .plus-icon') }))
        .filter((entry) => entry.mark);
    expect(marked.length).toBeGreaterThan(0);

    const weights = new Set();
    const starts = new Set();
    for (const { row, mark } of marked) {
        const rowRect = row.getBoundingClientRect();
        const markRect = mark.getBoundingClientRect();
        const center = markRect.left + (markRect.width / 2) - rowRect.left;
        expect(center, 'leading mark center').toBeCloseTo(centerOfFirst(marked), 0);
        // The title is the text column's first line. A ring or tile is also a span, earlier in the row.
        const title = row.querySelector('.plus-todo-row__title');
        expect(title, 'row title').not.toBeNull();
        const titleStart = title.getBoundingClientRect().left - rowRect.left;
        starts.add(Math.round(titleStart));
        // A done row is quiet: its title is regular.
        if (mark.getAttribute('aria-label') !== 'Done' && !mark.querySelector('[aria-label="Done"]')) weights.add(getComputedStyle(title).fontWeight);
    }
    expect(starts.size, 'one title start').toBeLessThanOrEqual(1);
    expect([...weights].every((weight) => weight === '500' || weight === 'var(--type-weight-medium)' || weight === '')).toBe(true);

    const certified = list.querySelector('[data-drill-row="certified-tutor-progress"]');
    if (!certified) return;
    expect(certified.querySelector('.plus-icon')).toBeNull();
    const ring = certified.querySelector('.plus-progress-ring');
    expect(ring).not.toBeNull();
    expect(ring.getAttribute('aria-label')).toMatch(/\d+ of \d+ lessons$/);
    const box = ring.parentElement.getBoundingClientRect();
    expect(box.width, 'ring box width').toBeCloseTo(24, 0);
    expect(box.height, 'ring box height').toBeCloseTo(24, 0);
    const ringRect = ring.getBoundingClientRect();
    expect(ringRect.width, 'ring width').toBeCloseTo(24, 0);
    expect(ringRect.height, 'ring height').toBeCloseTo(24, 0);
};

/** Play for a To do list story: the rows share one axis. */
const playAlignedRows = ({ canvasElement }) => {
    expectTodoRowsShareOneAxis(canvasElement);
};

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
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(livePart?.querySelector('[data-testid="home-todo-list"]')).not.toBeNull();
        expectTodoRowsShareOneAxis(livePart);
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
    play: playAlignedRows,
};

export const ToDoView = {
    tags: ['!dev'],
    name: 'To do view',
    args: {
        items: DEFAULT_TODO_ITEMS,
        activeFilter: 'todo',
    },
    render: (args) => <ToDoSection {...args} />,
    play: playAlignedRows,
};

export const DoneView = {
    tags: ['!dev'],
    name: 'Done view',
    args: {
        items: DEFAULT_TODO_ITEMS,
        activeFilter: 'done',
    },
    render: (args) => <ToDoSection {...args} />,
    play: playAlignedRows,
};

export const ReflectionsOwed = {
    tags: ['!dev'],
    name: 'Reflections owed',
    args: {
        items: DEFAULT_TODO_ITEMS,
        activeFilter: 'all',
    },
    render: (args) => <ToDoSection {...args} />,
    play: playAlignedRows,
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
    play: playAlignedRows,
};

export const AllCaughtUp = {
    tags: ['!dev'],
    name: 'All caught up',
    args: {
        items: CAUGHT_UP_TODO_ITEMS,
        activeFilter: 'all',
    },
    render: (args) => <ToDoSection {...args} />,
    play: playAlignedRows,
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
    play: playAlignedRows,
};
