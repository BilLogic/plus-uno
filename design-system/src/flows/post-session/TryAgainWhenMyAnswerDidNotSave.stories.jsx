import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import LessonView from '@/flows/training/lessons/LessonView.jsx';
import * as lessonStates from '@/screens/training/lesson/Lesson.stories.jsx';
import {
    LESSON_STATES_PREFIX,
    TRY_AGAIN_WHEN_MY_ANSWER_DID_NOT_SAVE,
} from './postSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={TRY_AGAIN_WHEN_MY_ANSWER_DID_NOT_SAVE}
        screenStories={{ Lesson: lessonStates }}
        partLinks={{}}
        screenLinks={{ Lesson: 'screens-training-lessons-detail--docs' }}
        statesPrefixes={{ Lesson: LESSON_STATES_PREFIX }}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Continued learning/Try again when my answer did not save',
    component: LessonView,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story walking through retrying when saving a lesson answer fails. */
export const TryAgainWhenMyAnswerDidNotSave = {
    name: 'Try again when my answer did not save',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Try again when my answer did not save' })).toBeInTheDocument();

        const rows = [1, 2].map((n) => canvas.getByTestId(`step-row-${n}`));
        const shown = rows.map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-training-lessons-detail--lesson',
            'screens-training-lessons-detail--save-and-exit-didnt-save',
        ]);

        await expect(canvas.getByText(doneWhenLine(TRY_AGAIN_WHEN_MY_ANSWER_DID_NOT_SAVE.doneWhen))).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Lesson' })).toHaveAttribute('href', './?path=/docs/screens-training-lessons-detail--docs');
    },
};
