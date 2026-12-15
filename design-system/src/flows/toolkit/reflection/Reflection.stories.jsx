import { expect, userEvent, waitFor, within } from 'storybook/test';

import ReflectionFlow from './ReflectionFlow.jsx';
import { renderReflection } from './renderReflection.jsx';
import { answerSessionInformation } from './SessionInformationStep.play.js';
import { answerStudents } from './StudentsStep.play.js';
import { answerWrapUp } from './WrapUpStep.play.js';

/**
 * Toolkit › Reflection: the tutor's three-step Reflect form for one past
 * session (Session information, Students, Wrap-up), then the submitted
 * confirmation. The whole flow clicks through from the first screen to the
 * last; each screen also opens on its own, in its own stories file under this
 * title. Answers live in memory and reset on reload.
 *
 * Run: npx vitest run --project=storybook design-system/src/flows/toolkit/reflection/Reflection.stories.jsx
 */
export default {
    title: 'Flows/Toolkit/Reflection',
    component: ReflectionFlow,
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
};

const pageTitle = (canvas, name) => canvas.findByRole('heading', { level: 1, name });

/**
 * The whole flow, from Session information to the submitted confirmation and
 * back to the form with Edit reflection. Next moves on, Back returns, the
 * ProgressTracker under the page title follows the step, and Submit on
 * Wrap-up opens the confirmation over a form that cannot be reached.
 */
export const WholeFlow = {
    name: 'Whole flow',
    render: renderReflection,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const stepper = () => canvas.getByRole('navigation', { name: 'Reflection steps' });
        const current = () => within(stepper()).getByText((_, el) => el?.getAttribute('aria-current') === 'step');

        await pageTitle(canvas, 'Session information');
        await expect(current()).toHaveTextContent('Session information');
        await expect(canvas.queryByRole('button', { name: 'Back' }), 'nothing comes before the first step').toBeNull();
        await answerSessionInformation(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));

        await pageTitle(canvas, 'How did each student do?');
        await expect(current()).toHaveTextContent('Students');
        // Once the step has slid in, only the step in view is left on the stage.
        await waitFor(() => expect(canvasElement.querySelector('[data-step-stage]')).toHaveAttribute('data-step-phase', 'settled'));
        await expect(canvasElement.querySelector('[data-step-role="previous"]'), 'the step left behind is gone').toBeNull();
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
        await waitFor(() => expect(within(confirmation).getByRole('button', { name: 'Back to sessions' })).toHaveFocus());
        await expect(canvas.queryByRole('button', { name: 'Sessions' }), 'the Sidebar is out of reach behind the confirmation').toBeNull();
        await expect(canvas.queryByRole('navigation', { name: 'Reflection steps' }), 'the form is out of reach behind the confirmation').toBeNull();

        await userEvent.click(within(confirmation).getByRole('button', { name: 'Edit reflection' }));
        await pageTitle(canvas, 'Wrap-up');
        await waitFor(() => expect(canvas.queryByRole('dialog', { name: 'Reflection submitted' })).toBeNull());
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Submit' })).toHaveFocus());
        await expect(canvas.getByRole('button', { name: 'Sessions' })).toBeEnabled();
    },
};
