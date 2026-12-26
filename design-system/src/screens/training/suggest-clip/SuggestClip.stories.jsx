import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import ClipsFlow from '@/flows/training/clips/ClipsFlow.jsx';
import SuggestClipFlow from '@/flows/training/clips/SuggestClipFlow.jsx';
import { DRAWN_SUGGESTION, RECORDINGS } from '@/flows/training/clips/clipFixtures.js';
import { newPress } from '@/storybook-docs/lib/new-press.js';

import { expectFillsWindow } from '../expectFillsWindow.js';
import { expectFitsPhone } from '../../expectFitsPhone.js';

const TEST = ['!dev'];

/**
 * Training › Clips › Suggest a clip: two steps and what happens next.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/training/suggest-clip/SuggestClip.stories.jsx
 */
export default {
    title: 'Screens/Training/Clips/Suggest a clip',
    component: SuggestClipFlow,
    tags: ['!dev', '!autodocs'],
    parameters: {
        layout: 'fullscreen',
        fullPage: true,
        redline: { phone: true },
    },
    args: {
        initialDraft: DRAWN_SUGGESTION,
        onSubmit: fn(),
        onSaveDraft: fn(),
        onLeave: fn(),
        onRetry: fn(),
    },
};

/** The first step: the tutor's recording with its transcript, and the clip's start and end. */
export const Pick = {
    name: 'Pick the moment',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 2, name: 'Pick the moment' })).toBeInTheDocument();
        await expect(canvas.getByRole('slider', { name: 'Clip start' })).toHaveAttribute('aria-valuetext', expect.stringContaining('0:07'));
        await expect(canvas.getByRole('textbox', { name: 'End' })).toHaveValue('2:37');
        await userEvent.click(canvas.getByRole('button', { name: 'Later in the recording' }));
        await expect(canvas.getByRole('textbox', { name: 'Start' })).toHaveValue('2:07');
    },
};

/** A typed time that cannot be read says how to write one, and holds Next. */
export const TimeNotRead = {
    name: 'A time it cannot read',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const end = await canvas.findByRole('textbox', { name: 'End' });
        await userEvent.clear(end);
        await userEvent.type(end, 'soon{Enter}');
        await expect(canvas.getByText('Write minutes and seconds, such as 2:05.')).toBeInTheDocument();
        await newPress();
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await expect(canvas.getByRole('heading', { level: 2, name: 'Pick the moment' })).toBeInTheDocument();
        await waitFor(() => expect(end).toHaveFocus());
    },
};

/** The second step: why it helps, and the competency it shows. */
export const Describe = {
    name: 'Describe the moment',
    args: { initialScreen: 'describe' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 2, name: 'Describe the moment' })).toBeInTheDocument();
        await expect(canvas.getByRole('textbox', { name: /Why this moment/ })).toHaveValue(DRAWN_SUGGESTION.why);
        await expect(args.onSubmit).not.toHaveBeenCalled();
    },
};

/** Submit with both answers missing: each says what it needs, and focus goes to the first. */
export const AnswersMissing = {
    name: 'Answers missing',
    args: { initialScreen: 'describe', initialDraft: { ...DRAWN_SUGGESTION, why: '', competency: null } },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Submit suggestion' }));
        await expect(await canvas.findByText('Say what other tutors can learn from it.')).toBeInTheDocument();
        await expect(canvas.getByText('Pick the competency it shows best.')).toBeInTheDocument();
        await waitFor(() => expect(canvas.getByRole('textbox', { name: /Why this moment/ })).toHaveFocus());
        await expect(args.onSubmit).not.toHaveBeenCalled();
    },
};

/** The send failed: every answer stays, and Submit turns into Try again. */
export const NotSent = {
    name: 'Did not send',
    args: { initialScreen: 'describe', onSubmit: fn(() => Promise.reject(new Error('offline'))) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Submit suggestion' }));
        await expect(await canvas.findByText('Your suggestion didn’t send')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
        await expect(canvas.getByRole('textbox', { name: /Why this moment/ })).toHaveValue(DRAWN_SUGGESTION.why);
    },
};

/** Sent: what was sent, and the three stages before other tutors can watch it. */
export const Sent = {
    name: 'Sent for review',
    args: { initialScreen: 'sent' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 2, name: 'Sent for review' })).toBeInTheDocument();
        await expect(canvas.getByText('In review by a supervisor')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Back to Clips' })).toBeInTheDocument();
    },
};

/** A tutor who has not uploaded a recording yet. */
export const NoRecordings = {
    name: 'No recordings yet',
    args: { recordings: [], initialDraft: undefined },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('No recordings yet')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Back to Clips' }));
        await expect(args.onLeave).toHaveBeenCalled();
    },
};

/** A recording whose words are not there yet: the moment can still be picked. */
export const NoTranscript = {
    name: 'No transcript',
    args: { initialDraft: { recordingId: RECORDINGS.find((r) => r.transcript.length === 0).id } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('No transcript')).toBeInTheDocument();
        await expect(canvas.getByRole('slider', { name: 'Clip start' })).toBeInTheDocument();
    },
};

/** The recordings are on their way. */
export const Loading = {
    name: 'Loading',
    args: { status: 'loading', recordings: [] },
    play: async ({ canvasElement }) => {
        await expect(await within(canvasElement).findByText('Loading your recordings…')).toBeInTheDocument();
    },
};

/** The recordings could not load. */
export const LoadError = {
    name: 'Could not load',
    args: { status: 'error', recordings: [] },
    play: async ({ canvasElement, args }) => {
        const alert = await within(canvasElement).findByRole('alert');
        await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
        await expect(args.onRetry).toHaveBeenCalled();
    },
};

/** The view that opens fades in; the accessibility check that follows a story reads it at rest. */
const settled = (canvasElement) => waitFor(() => {
    expect(canvasElement.querySelector('[data-drill-phase]')).toHaveAttribute('data-drill-phase', 'settled');
    expect(document.getAnimations().filter((motion) => motion.playState === 'running')).toHaveLength(0);
}, { timeout: 5000 });

/** Suggesting, from the library to Sent and back. */
export const WholeFlow = {
    name: 'Whole flow',
    tags: TEST,
    render: () => <ClipsFlow />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Suggest a clip' }));
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Suggest a clip' })).toBeInTheDocument();
        await settled(canvasElement);
    },
};

/** Test: the arrow keys move a handle, and the typed times follow. */
export const TestHandlesByKeyboard = {
    name: 'Test: handles by keyboard',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        (await canvas.findByRole('slider', { name: 'Clip start' })).focus();
        await userEvent.keyboard('{ArrowRight}{ArrowRight}');
        await expect(canvas.getByRole('textbox', { name: 'Start' })).toHaveValue('0:09');
        await userEvent.keyboard('{PageUp}');
        await expect(canvas.getByRole('textbox', { name: 'Start' })).toHaveValue('0:19');
        await expect(canvas.getByText('2:18 long')).toBeInTheDocument();
    },
};

/** Test: on a phone nothing scrolls sideways and each action can be pressed. */
export const TestFitsPhone = {
    name: 'Test: fits a phone',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 2, name: 'Pick the moment' });
        await expectFillsWindow(canvasElement);
        await expectFitsPhone(canvasElement, () => [
            canvas.getByRole('button', { name: 'Preview clip' }),
            canvas.getByRole('button', { name: 'Later in the recording' }),
            canvas.getByRole('button', { name: 'Next' }),
        ]);
    },
};
