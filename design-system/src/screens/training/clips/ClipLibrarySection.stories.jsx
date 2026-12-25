import React from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ClipLibrarySection from '@/flows/training/clips/ClipLibrarySection.jsx';
import { CLIPS, COMPETENCIES, SAVED_CLIP_IDS } from '@/flows/training/clips/fixtures.js';
import * as stories from './ClipLibrarySection.stories.jsx';

const GROUP = '#clips-motivation-to-learn';
const FIRST_CARD = `${GROUP} [data-clip]`;

export const ANATOMY = [
    { label: 'View', selector: '[role="tablist"]', component: 'Tabs, pill', description: '"All" and "Saved"', side: 'top', at: 'start' },
    { label: 'Search', selector: 'input[type="search"]', component: 'SearchField', description: '"Search clips"', side: 'top', at: 'start' },
    { label: 'Filter', selector: 'button[aria-haspopup]', component: 'FilterButton, PopupSelect', description: '"Competency: All" when off, "Competency: Understand Content" when active', side: 'top', at: 'middle' },
    // Drawn only once a filter is applied (the Filter on state), so it has no marker on the default library.
    { label: 'Count', selector: '.plus-section-row__count', component: 'Section count', description: '"4 of 12 clips" in subtle tabular text; shows only once a filter is applied', side: 'top', at: 'end' },
    { label: 'Group heading', selector: `${GROUP} h3`, component: 'Section, subsection', description: 'The competency, then its clip count in subtle tabular text', side: 'start', at: 'middle' },
    { label: 'Lessons link', selector: `${GROUP} .plus-container-section-actions button:first-child`, component: 'Button, link, with an icon', description: '"Lessons in this competency"', side: 'end', at: 'middle' },
    { label: 'See all', selector: `${GROUP} .plus-container-section-actions button:last-child`, component: 'Button, subtle', description: 'Opens the competency alone; only when a group has more than four: "See all 5"', side: 'end', at: 'middle' },
    { label: 'Thumbnail', selector: `${FIRST_CARD} .plus-container-card-image`, component: 'Card image, Tile', description: 'A placeholder still in the competency’s accent, a play mark and the length', side: 'start', at: 'end' },
    { label: 'Title and byline', selector: `${FIRST_CARD} .plus-container-card-content`, component: 'Card', description: 'The title in medium weight, then who and the level in subtle text', side: 'bottom', at: 'start' },
    { label: 'Clip card', selector: FIRST_CARD, component: 'Card', description: 'As many across as keep the card at its minimum width; a fifth clip goes behind See all', side: 'bottom', at: 'middle' },
];

export const RULES = [
    'Clips group by competency, each with a link to that competency’s lessons.',
    'Search and the Competency filter sit on one bar, and the count follows them once a competency is picked.',
    'Filtering, searching or the Saved view drops the groups for one grid, and each card then carries its competency tag.',
    'An empty result says why and offers the way out: Reset filters or Browse all clips.',
];

const DEFAULT_PROPS = {
    clips: CLIPS,
    competencies: COMPETENCIES,
    savedIds: SAVED_CLIP_IDS,
    status: 'ready',
    onViewChange: fn(),
    onCompetencyChange: fn(),
    onSearchChange: fn(),
    onOpenClip: fn(),
    onOpenLessons: fn(),
    onRetry: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16393:56781"
        statePicker
        part="ClipLibrarySection"
        flow="Training"
        component={ClipLibrarySection}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

/**
 * The library of clips on the Clips page: view tabs, Search and the Competency
 * filter, then one group of clips for each competency.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/training/clips/ClipLibrarySection.stories.jsx
 */
export default {
    title: 'Screens/Training/Clips/Clip library section',
    component: ClipLibrarySection,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
};

const TEST = ['!dev'];

/** The full Part page with the six blocks. */
export const PartPageStory = {
    name: 'Clip library section',
    tags: TEST,
    parameters: {
        redline: { gallery: true },
        a11y: {
            config: {
                // The Part page draws the library several times (the part, anatomy, states), so their search fields and groups repeat.
                rules: [
                    { id: 'landmark-unique', enabled: false },
                    { id: 'duplicate-id', enabled: false },
                    { id: 'duplicate-id-aria', enabled: false },
                ],
            },
        },
    },
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [data-clip]');
        expect(livePart).not.toBeNull();
        expect(livePart.getBoundingClientRect().width).toBeGreaterThanOrEqual(100);

        const propsBlock = canvasElement.querySelector('[data-testid="part-properties"]');
        expect(propsBlock).not.toBeNull();

        // Every part resolves on the default library, except the Count, which the Filter on state draws.
        const anatomy = canvasElement.querySelector('section[aria-labelledby="heading-anatomy"]');
        ANATOMY.filter((p) => p.label !== 'Count').forEach((p) => {
            expect(anatomy.querySelector(p.selector), `${p.label}: its element exists`).not.toBeNull();
        });
        expect(anatomy.querySelector('.plus-section-row__count')).toBeNull();
        const states = canvasElement.querySelector('section[aria-labelledby="heading-states"]');
        const statesCanvas = within(states);
        const combobox = statesCanvas.getByRole('combobox');
        await userEvent.click(combobox);
        const filterOnOption = await within(document.body).findByRole('option', { name: /^Filter on$/ });
        await userEvent.click(filterOnOption);
        expect(states.querySelector('.plus-section-row__count')).not.toBeNull();
    },
};

/* ---------- Declared state stories for the Part ---------- */

/** Grouped by competency: four clips and See all 5, a short group of two, a group of one. */
export const Library = {
    name: 'Competency groups',
    tags: TEST,
    render: (args) => <ClipLibrarySection {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('button', { name: 'See all 5' })).toBeInTheDocument();
        const badge = canvasElement.querySelector('[data-clip] .plus-container-card-image span.body-sm');
        await expect(badge).not.toBeNull();
        await expect(badge.style.backgroundColor).toBe('var(--ds-background-accent-gray-bolder)');
        await userEvent.click(canvas.getByRole('button', { name: 'Lessons in this competency: Motivation to Learn' }));
        await expect(args.onOpenLessons).toHaveBeenCalledWith('motivation-to-learn');
    },
};

/** The filter shows its value; one competency in one grid, with its count and Reset filters. */
export const FilterOn = {
    name: 'Filter on',
    tags: TEST,
    args: { defaultCompetency: 'understand-content' },
    render: (args) => <ClipLibrarySection {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('button', { name: 'Competency: Understand Content' })).toBeInTheDocument();
        await expect(canvas.getByText('4 of 12 clips', { selector: '.plus-section-row__count' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Reset filters' })).toBeInTheDocument();
    },
};

/** The Saved view with one clip, tagged with its competency. */
export const Saved = {
    name: 'Saved',
    tags: TEST,
    args: { defaultView: 'saved' },
    render: (args) => <ClipLibrarySection {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('button', { name: '0:52, Turning “I can’t” into “I can’t yet”, A PLUS tutor, Middle school, Manage and Understand Feelings, video' })).toBeInTheDocument();
        await expect(canvas.getByText('Manage and Understand Feelings')).toBeInTheDocument();
    },
};

/** A search with no result. */
export const NoMatch = {
    name: 'No match',
    tags: TEST,
    args: { defaultCompetency: 'understand-content', defaultSearch: 'fractions' },
    render: (args) => <ClipLibrarySection {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { name: 'No clips match' })).toBeInTheDocument();
        await expect(canvas.getByText('0 of 12 clips', { selector: '.plus-section-row__count' })).toBeInTheDocument();
    },
};

/** The Saved view with nothing saved. */
export const NothingSaved = {
    name: 'Nothing saved',
    tags: TEST,
    args: { defaultView: 'saved', savedIds: [] },
    render: (args) => <ClipLibrarySection {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { name: 'Nothing saved yet' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Browse all clips' })).toBeInTheDocument();
    },
};

/** The bar stays live; the groups and clips draw as skeletons at real size. */
export const Loading = {
    name: 'Loading',
    tags: TEST,
    args: { status: 'loading' },
    render: (args) => <ClipLibrarySection {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvasElement.querySelector('[aria-busy="true"]')).not.toBeNull();
        await expect(await canvas.findByText('Loading clips…')).toHaveAttribute('role', 'status');
        await expect(canvas.getByRole('searchbox', { name: 'Search clips' })).toBeInTheDocument();
    },
};

/** The clips could not load. */
export const LoadError = {
    name: 'Could not load',
    tags: TEST,
    args: { status: 'error' },
    render: (args) => <ClipLibrarySection {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(within(canvas.getByRole('alert')).getByRole('heading', { name: 'Could not load clips' })).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
        await expect(args.onRetry).toHaveBeenCalled();
    },
};
