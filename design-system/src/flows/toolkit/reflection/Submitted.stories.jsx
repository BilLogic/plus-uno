import { expect, within } from 'storybook/test';

import ReflectionFlow from './ReflectionFlow.jsx';
import { renderReflection } from './renderReflection.jsx';

/**
 * Toolkit › Reflection › Submitted: this screen on its own, one story per state
 * the boards draw. A story opens the flow on the screen with `initialScreen`,
 * and can start from answers (`initialAnswers`) or with the gaps already
 * marked (`initialTried`). A story with a play is a test: `Submitted.test.jsx`
 * runs each one on jsdom, and the Storybook run in the browser.
 *
 * The escalation stories start from the concerns the Students step writes
 * (`students.concerns`), so the confirmation shows what `escalationsOf` makes
 * of them.
 *
 * Run: npx vitest run --project=storybook design-system/src/flows/toolkit/reflection/Submitted.stories.jsx
 */
export default {
    title: 'Flows/Toolkit/Reflection/Submitted',
    component: ReflectionFlow,
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    render: renderReflection,
    args: { initialScreen: 'submitted' },
};

const REMINDER = 'You can still change any answer from Reflections.';
const confirmation = (canvasElement) => within(canvasElement).findByRole('dialog', { name: 'Reflection submitted' });

/** Board 6.1 from Sessions, no escalation: the reminder alone, and the way back to Sessions. */
export const Default = {
    play: async ({ canvasElement }) => {
        const dialog = await confirmation(canvasElement);
        await expect(within(dialog).getByText(REMINDER)).toBeInTheDocument();
        await expect(dialog).not.toHaveTextContent('escalation');
        await expect(within(dialog).getByRole('button', { name: 'Back to sessions' })).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Edit reflection' })).toBeInTheDocument();
    },
};

/** From Reflections: the primary button names where the tutor came from. */
export const FromReflections = {
    name: 'From reflections',
    args: { from: 'reflections' },
    play: async ({ canvasElement }) => {
        const dialog = await confirmation(canvasElement);
        await expect(within(dialog).getByRole('button', { name: 'Back to reflections' })).toBeInTheDocument();
    },
};

/** A concern raised about a student on Students, with what happened: the answer the Students step writes. */
const CONCERN = { choices: ['School staff behavior'], description: 'Was sent out of the room twice by a substitute.' };

/** Board 6.1 with an escalation: who it was about and who received it, before the reminder. */
export const WithEscalation = {
    name: 'With an escalation',
    args: { initialAnswers: { students: { concerns: { 'iris-calloway': CONCERN } } } },
    play: async ({ canvasElement }) => {
        const dialog = await confirmation(canvasElement);
        await expect(dialog).toHaveTextContent(`Your escalation about Iris went to Sam R. ${REMINDER}`);
    },
};

/** Concerns about two students name both in one sentence, in roster order. */
export const WithTwoEscalations = {
    name: 'With two escalations',
    args: { initialAnswers: { students: { concerns: { 'tobias-kerr': CONCERN, 'iris-calloway': CONCERN } } } },
    play: async ({ canvasElement }) => {
        const dialog = await confirmation(canvasElement);
        await expect(dialog).toHaveTextContent(`Your escalation about Iris and Tobias went to Sam R. ${REMINDER}`);
    },
};

/** A support request the tutor escalated under You is confirmed first. */
export const WithSupportRequest = {
    name: 'With an escalated support request',
    args: {
        initialAnswers: {
            'wrap-up': { support: 'Tips for pacing warm-up problems when students arrive late.', escalateSupport: true },
        },
    },
    play: async ({ canvasElement }) => {
        const dialog = await confirmation(canvasElement);
        await expect(dialog).toHaveTextContent(`Your support request went to Sam R. ${REMINDER}`);
    },
};
