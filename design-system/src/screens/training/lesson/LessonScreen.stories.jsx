import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import LessonView from '@/flows/training/lessons/LessonView.jsx';
import * as lessonStates from './Lesson.stories.jsx';
import {
    LESSON_FLOWS,
    LESSON_PARTS,
    LESSON_PURPOSE,
    LESSON_STATES_PREFIX,
} from './lessonScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16219:7894"
        name="Lesson"
        area="Training"
        purpose={LESSON_PURPOSE}
        stories={lessonStates}
        defaultState="Lesson"
        parts={LESSON_PARTS}
        flows={LESSON_FLOWS}
        statesStoryPrefix={LESSON_STATES_PREFIX}
    />
);

/**
 * Training › Lesson: the single-lesson view for tutors working through an
 * assigned training lesson. Shows the lesson's sections in the inner Sidebar,
 * the ones past the tutor's answers off; the section's reading and scenario, a
 * free-text answer with AI feedback to rate, and footer actions. A lesson left
 * partway opens where the tutor left it, with their answers; one they finished
 * opens read-only with their own words. Answers live in memory.
 */
export default {
    title: 'Screens/Training/Lessons/Detail',
    component: LessonView,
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

        await expect(canvas.getByRole('heading', { level: 1, name: 'Lesson' })).toBeInTheDocument();
        await expect(canvas.getByText(/^Training › Lesson:/)).toBeInTheDocument();

        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-training-lessons-detail--lesson');

        await userEvent.click(combobox);
        const nextOption = await within(document.body).findByRole('option', { name: /^Feedback to rate$/ });
        await userEvent.click(nextOption);
        await expect(frame.getAttribute('data-story-id')).toBe('screens-training-lessons-detail--feedback-to-rate');

        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Flows' })).toBeInTheDocument();
        for (const flow of LESSON_FLOWS) {
            await expect(canvas.getByRole('link', { name: flow.name })).toBeInTheDocument();
        }
    },
};
