import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import LessonView from '@/flows/training/lessons/LessonView.jsx';
import * as lessonStates from '@/screens/training/lesson/Lesson.stories.jsx';
import * as lessonsStates from '@/screens/training/lessons/Lessons.stories.jsx';
import {
    LESSON_STATES_PREFIX,
    LESSONS_STATES_PREFIX,
    REVIEW_A_LESSON_I_FINISHED,
} from './postSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={REVIEW_A_LESSON_I_FINISHED}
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
    title: 'Flows/Post-session/Continued learning/Review a lesson I finished',
    component: LessonView,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story walking through reviewing a completed lesson in read-only mode. */
export const ReviewALessonIFinished = {
    name: 'Review a lesson I finished',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Review a lesson I finished' })).toBeInTheDocument();

        const rows = [1, 2].map((n) => canvas.getByTestId(`step-row-${n}`));
        const shown = rows.map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-training-lessons-overview--every-lesson-done',
            'screens-training-lessons-detail--done-lesson-reopened',
        ]);

        await expect(canvas.getByText(doneWhenLine(REVIEW_A_LESSON_I_FINISHED.doneWhen))).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Lessons' })).toHaveAttribute('href', './?path=/docs/screens-training-lessons-overview--docs');
        await expect(within(rows[1]).getByRole('link', { name: 'Open the Lesson screen' })).toHaveAttribute('href', './?path=/docs/screens-training-lessons-detail--docs');
    },
};
