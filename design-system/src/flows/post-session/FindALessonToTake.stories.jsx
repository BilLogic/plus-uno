import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import LessonsPage from '@/flows/training/lessons/LessonsPage.jsx';
import * as lessonsStates from '@/screens/training/lessons/Lessons.stories.jsx';
import { FIND_A_LESSON_TO_TAKE, LESSONS_STATES_PREFIX } from './postSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={FIND_A_LESSON_TO_TAKE}
        screenStories={{ Lessons: lessonsStates }}
        partLinks={{}}
        screenLinks={{ Lessons: 'screens-training-lessons-overview--docs' }}
        statesPrefixes={{ Lessons: LESSONS_STATES_PREFIX }}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Continued learning/Find a lesson to take',
    component: LessonsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story walking through finding a lesson to take. */
export const FindALessonToTake = {
    name: 'Find a lesson to take',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Find a lesson to take' })).toBeInTheDocument();

        const rows = [1, 2, 3].map((n) => canvas.getByTestId(`step-row-${n}`));
        const shown = rows.map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-training-lessons-overview--lessons',
            'screens-training-lessons-overview--many-lessons-assigned',
            'screens-training-lessons-overview--nothing-assigned',
        ]);

        await expect(canvas.getByText(doneWhenLine(FIND_A_LESSON_TO_TAKE.doneWhen))).toBeInTheDocument();
        const screenLink = canvas.getByRole('link', { name: 'Lessons' });
        await expect(screenLink).toHaveAttribute('href', './?path=/docs/screens-training-lessons-overview--docs');
    },
};
