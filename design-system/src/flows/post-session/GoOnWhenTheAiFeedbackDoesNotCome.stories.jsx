import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import LessonView from '@/flows/training/lessons/LessonView.jsx';
import * as lessonStates from '@/screens/training/lesson/Lesson.stories.jsx';
import {
    GO_ON_WHEN_THE_AI_FEEDBACK_DOES_NOT_COME,
    LESSON_STATES_PREFIX,
} from './postSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={GO_ON_WHEN_THE_AI_FEEDBACK_DOES_NOT_COME}
        screenStories={{ Lesson: lessonStates }}
        partLinks={{}}
        screenLinks={{ Lesson: 'screens-training-lessons-detail--docs' }}
        statesPrefixes={{ Lesson: LESSON_STATES_PREFIX }}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Continued learning/Go on when the AI feedback does not come',
    component: LessonView,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story walking through continuing when AI feedback fails to arrive. */
export const GoOnWhenTheAiFeedbackDoesNotCome = {
    name: 'Go on when the AI feedback does not come',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Go on when the AI feedback does not come' })).toBeInTheDocument();

        const rows = [1, 2].map((n) => canvas.getByTestId(`step-row-${n}`));
        const shown = rows.map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-training-lessons-detail--reading-the-answer',
            'screens-training-lessons-detail--feedback-didnt-come',
        ]);

        await expect(canvas.getByText(doneWhenLine(GO_ON_WHEN_THE_AI_FEEDBACK_DOES_NOT_COME.doneWhen))).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Lesson' })).toHaveAttribute('href', './?path=/docs/screens-training-lessons-detail--docs');
    },
};
