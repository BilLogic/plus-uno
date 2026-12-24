import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import ClipsPage from '@/flows/training/clips/ClipsPage.jsx';
import * as clipsStates from './Clips.stories.jsx';
import {
    CLIPS_FLOWS,
    CLIPS_PARTS,
    CLIPS_PURPOSE,
    CLIPS_STATES_PREFIX,
} from './clipsScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16227:11784"
        name="Clips"
        area="Training"
        purpose={CLIPS_PURPOSE}
        stories={clipsStates}
        defaultState="Library"
        parts={CLIPS_PARTS}
        flows={CLIPS_FLOWS}
        statesStoryPrefix={CLIPS_STATES_PREFIX}
    />
);

/**
 * Training › Clips: the view-only library of session clips, grouped by the
 * eight tutoring competencies. A tutor browses by competency, opens one
 * competency with See all, searches and filters into one grid, and keeps the
 * clips they saved under Saved. Searching clips announces the result count once settled.
 */
export default {
    title: 'Screens/Training/Clips/Overview',
    component: ClipsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderScreenDocs,
        },
    },
};

/** The full Screen page showing purpose, one-canvas state picker, owned parts, and passing flows. */
export const ScreenPageStory = {
    name: 'Screen page',
    tags: ['!dev'],
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Clips' })).toBeInTheDocument();
        await expect(canvas.getByText(/^Training › Clips:/)).toBeInTheDocument();

        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-training-clips-overview--library');

        await userEvent.click(combobox);
        const savedOption = await within(document.body).findByRole('option', { name: /^Saved clips$/ });
        await userEvent.click(savedOption);
        await expect(frame.getAttribute('data-story-id')).toBe('screens-training-clips-overview--saved');

        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        const table = canvas.getByRole('table');
        await expect(table).toBeInTheDocument();
        for (const part of CLIPS_PARTS) {
            await expect(within(table).getByRole('link', { name: part.name })).toBeInTheDocument();
        }

        await expect(canvas.getByRole('heading', { level: 2, name: 'Flows' })).toBeInTheDocument();
        for (const flow of CLIPS_FLOWS) {
            await expect(canvas.getByRole('link', { name: flow.name })).toBeInTheDocument();
        }
    },
};
