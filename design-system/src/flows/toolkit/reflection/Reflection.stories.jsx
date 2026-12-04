import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import ReflectionFlow from './ReflectionFlow.jsx';
import { answerSessionInformation } from './SessionInformationStep.play.js';
import { answerStudents } from './StudentsStep.play.js';
import { answerWrapUp } from './WrapUpStep.play.js';

/**
 * Toolkit › Reflection: the tutor's three-step Reflect form for one past
 * session (Session information, Students, Wrap-up), then the submitted
 * confirmation. The whole flow clicks through from the first screen to the
 * last; each screen also opens on its own. Answers live in memory and reset on
 * reload.
 *
 * Run: npx vitest run --project=storybook design-system/src/flows/toolkit/reflection/Reflection.stories.jsx
 */
export default {
    title: 'Flows/Toolkit/Reflection',
    component: ReflectionFlow,
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
};

/** The flow fills the story's window, as a page fills the app. */
const screen = (args) => (
    <div style={{ blockSize: '100vh' }}>
        <ReflectionFlow {...args} />
    </div>
);

const pageTitle = (canvas, name) => canvas.findByRole('heading', { level: 1, name });

/**
 * The whole flow, from Session information to the submitted confirmation.
 * Next moves on, Back returns, the stepper in the page header tracks the step,
 * and Submit on Wrap-up opens the confirmation.
 */
export const WholeFlow = {
    name: 'Whole flow',
    render: screen,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const stepper = () => canvas.getByRole('navigation', { name: 'Reflection steps' });
        const current = () => within(stepper()).getByText((_, el) => el?.getAttribute('aria-current') === 'step');

        await pageTitle(canvas, 'Session information');
        await expect(current()).toHaveTextContent('Session information');
        await expect(canvas.getByRole('button', { name: 'Back' }), 'nothing comes before the first step').toBeDisabled();
        await answerSessionInformation(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));

        await pageTitle(canvas, 'How did each student do?');
        await expect(current()).toHaveTextContent('Students');
        await answerStudents(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Wrap-up' }));

        await pageTitle(canvas, 'Wrap-up');
        await expect(current()).toHaveTextContent('Wrap-up');
        await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
        await pageTitle(canvas, 'How did each student do?');
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Wrap-up' }));
        await pageTitle(canvas, 'Wrap-up');

        await answerWrapUp(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));

        const confirmation = await canvas.findByRole('dialog', { name: 'Reflection submitted' });
        await expect(confirmation).toHaveTextContent('You can still change any answer from Reflections.');
        await expect(within(confirmation).getByRole('button', { name: 'Edit reflection' })).toBeEnabled();
        await waitFor(() => expect(within(confirmation).getByRole('button', { name: 'Back to sessions' })).toHaveFocus());
        await expect(within(stepper()).queryByText((_, el) => el?.getAttribute('aria-current') === 'step'), 'every step is done').toBeNull();
    },
};

/** Step 1: verify attendance and engagement, add the recording. */
export const SessionInformation = {
    name: 'Session information',
    render: screen,
    args: { initialScreen: 'session-information' },
};

/** Step 2: one section per present or late student. */
export const Students = {
    name: 'Students',
    render: screen,
    args: { initialScreen: 'students' },
};

/** Step 3: the whole-session questions, then Submit. */
export const WrapUp = {
    name: 'Wrap-up',
    render: screen,
    args: { initialScreen: 'wrap-up' },
};

/** The confirmation over the submitted form, with Edit reflection and the way back. */
export const Submitted = {
    name: 'Submitted',
    render: screen,
    args: { initialScreen: 'submitted' },
};
