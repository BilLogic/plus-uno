import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import LessonsPage from '@/flows/training/lessons/LessonsPage.jsx';
import * as lessonsStates from './Lessons.stories.jsx';
import {
    LESSONS_FLOWS,
    LESSONS_PARTS,
    LESSONS_PURPOSE,
    LESSONS_STATES_PREFIX,
} from './lessonsScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16212:29620"
        name="Lessons"
        area="Training"
        purpose={LESSONS_PURPOSE}
        stories={lessonsStates}
        defaultState="Lessons"
        parts={LESSONS_PARTS}
        flows={LESSONS_FLOWS}
        statesStoryPrefix={LESSONS_STATES_PREFIX}
    />
);

/**
 * Training › Lessons: the tutor's training catalog on one page. Continue
 * resumes the unfinished lesson, Also assigned to you lists the lessons a
 * supervisor assigned, and All lessons groups every lesson by skill, with tabs
 * for the ones to do and the ones done. Loading and load failure announce their status.
 */
export default {
    title: 'Screens/Training/Lessons/Overview',
    component: LessonsPage,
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

        await expect(canvas.getByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();
        await expect(canvas.getByText(/^Training › Lessons:/)).toBeInTheDocument();

        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-training-lessons-overview--lessons');

        await userEvent.click(combobox);
        const nextOption = await within(document.body).findByRole('option', { name: /^Many lessons assigned$/ });
        await userEvent.click(nextOption);
        await expect(frame.getAttribute('data-story-id')).toBe('screens-training-lessons-overview--many-lessons-assigned');

        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Flows' })).toBeInTheDocument();
        for (const flow of LESSONS_FLOWS) {
            await expect(canvas.getByRole('link', { name: flow.name })).toBeInTheDocument();
        }
    },
};
