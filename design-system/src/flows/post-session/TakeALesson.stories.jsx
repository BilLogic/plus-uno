import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import LessonView from '@/flows/training/lessons/LessonView.jsx';
import * as lessonStates from '@/screens/training/lesson/Lesson.stories.jsx';
import * as lessonsStates from '@/screens/training/lessons/Lessons.stories.jsx';
import {
    LESSON_STATES_PREFIX,
    LESSONS_STATES_PREFIX,
    TAKE_A_LESSON,
} from './postSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={TAKE_A_LESSON}
        screenStories={{ Lessons: lessonsStates, Lesson: lessonStates }}
        partLinks={{}}
        screenLinks={{
            Lessons: 'screens-training-lessons-overview--docs',
            Lesson: 'screens-training-lessons-detail--docs',
        }}
        statesPrefixes={{
            Lessons: LESSONS_STATES_PREFIX,
            Lesson: LESSON_STATES_PREFIX,
        }}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Continued learning/Take a lesson',
    component: LessonView,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story walking through taking a lesson from start to finish. */
export const TakeALesson = {
    name: 'Take a lesson',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Take a lesson' })).toBeInTheDocument();

        const rows = [1, 2, 3, 4, 5, 6].map((n) => canvas.getByTestId(`step-row-${n}`));
        const shown = rows.map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-training-lessons-overview--lessons',
            'screens-training-lessons-detail--lesson',
            'screens-training-lessons-detail--reading-the-answer',
            'screens-training-lessons-detail--feedback-to-rate',
            'screens-training-lessons-detail--rating-submitted',
            'screens-training-lessons-overview--lesson-complete',
        ]);

        await expect(canvas.getByText(doneWhenLine(TAKE_A_LESSON.doneWhen))).toBeInTheDocument();

        const walkSection = canvas.getByRole('heading', { level: 2, name: 'Play the walk' }).closest('section');
        await expect(walkSection.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id')).toBe(
            'screens-training-lessons-overview--whole-flow',
        );

        await expect(canvas.getByRole('link', { name: 'Lessons' })).toHaveAttribute('href', './?path=/docs/screens-training-lessons-overview--docs');
        await expect(within(canvas.getByTestId('step-row-2')).getByRole('link', { name: 'Open the Lesson screen' })).toHaveAttribute('href', './?path=/docs/screens-training-lessons-detail--docs');
    },
};
