import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import ReportFlow from '@/flows/toolkit/report/ReportFlow.jsx';
import { renderReport } from '@/flows/toolkit/report/renderReport.jsx';
import { answerReport, pickRecording } from '@/flows/toolkit/report/ReportFlow.play.js';

/**
 * Toolkit › Report what happened: the form a tutor sends instead of a
 * reflection when the session did not happen and no attendance was
 * recorded. It opens from Reflections, has its own page title and no step
 * tracker, and Submit opens the Report sent Modal. The whole flow clicks
 * through from the empty form to the Modal; each board also opens on its
 * own. Answers live in memory and reset on reload.
 *
 * A story named for a board ends on that board: its play may drive there and
 * check it, nothing after. Walks through and past a state are the `Test:`
 * stories at the end, kept out of the sidebar (`!dev`).
 *
 * A story with a play is a test: `Report.test.jsx` runs each one on jsdom,
 * and the Storybook run in the browser.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/toolkit/report-what-happened/Report.stories.jsx
 */
export default {
    title: 'Screens/Toolkit/Reflections/Report what happened',
    component: ReportFlow,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    render: renderReport,
    args: { onLeave: fn() },
};

const WHAT_HAPPENED = 'Zoom failed to connect; could not start the session.';

const sent = (canvas) => canvas.findByRole('dialog', { name: 'Report sent' });

/** Test stories run in the suite but stay out of the sidebar. */
const TEST = ['!dev'];

const SUMMARY = (count) => `Answer ${count} question${count === 1 ? '' : 's'} to submit`;

/** Submits the empty form: the summary and every question's mark show. */
const submitEmpty = async (canvas) => {
    await canvas.findByRole('heading', { level: 1, name: 'Report what happened' });
    await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));
    await canvas.findByText(SUMMARY(3));
};

/**
 * The whole flow: from the empty form, pick a reason, say what happened,
 * answer Yes to the recording and add the Zoom folder, then Submit. The
 * Report sent Modal names the supervisor and offers one way back, which
 * takes focus and returns to Reflections.
 */
export const WholeFlow = {
    name: 'Whole flow',
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Report what happened' });
        await expect(canvas.queryByRole('navigation', { name: 'Reflection steps' }), 'the report has no step tracker').toBeNull();
        await expect(canvas.getByRole('button', { name: 'Reflections' })).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: 'Zoom recording Choose files' }), 'the upload waits for Yes').toBeNull();

        await answerReport(canvas, { reason: 'Technical difficulties', whatHappened: WHAT_HAPPENED, recording: 'Yes' });
        await pickRecording(canvas);
        await canvas.findByText('Uploading · 18%');
        await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));

        const dialog = await sent(canvas);
        await expect(dialog).toHaveTextContent('Your report went to Sam R.');
        await expect(within(dialog).getAllByRole('button')).toHaveLength(1);
        await expect(within(dialog).queryByRole('button', { name: /Edit/ })).toBeNull();
        const back = within(dialog).getByRole('button', { name: 'Back to reflections' });
        await waitFor(() => expect(back).toHaveFocus());
        await expect(canvas.queryByRole('button', { name: 'Submit' }), 'the form is out of reach behind the Modal').toBeNull();

        await userEvent.click(back);
        await expect(args.onLeave).toHaveBeenCalledTimes(1);
    },
};

/** Board 7.1: the form as it opens, one reason picked, so the footer reads Saved. */
export const ReportWhatHappened = {
    name: 'Report what happened',
    args: { initialAnswers: { reasons: ['Technical difficulties'] } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('status')).toHaveTextContent('Saved');
    },
};

/** Board 7.2: Yes to "Is there a recording?" opens the Zoom folder upload under it. */
export const RecordingYes = {
    name: 'Recording yes',
    args: { initialAnswers: { reasons: ['Technical difficulties'], whatHappened: WHAT_HAPPENED, hasRecording: 'yes' } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('button', { name: 'Zoom recording Choose files' })).toBeInTheDocument();
        await expect(canvas.getByText('Upload the whole Zoom folder so video, audio and chat come in together.')).toBeInTheDocument();
        await expect(canvas.getByRole('status')).toHaveTextContent('Saved');
    },
};

/**
 * Board 7.3: Submit with nothing answered. The summary counts the questions
 * left and each one is marked in place; the Modal does not open.
 */
export const SubmitWithGaps = {
    name: 'Submit with gaps',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await submitEmpty(canvas);
        await expect(canvas.getAllByRole('link', { name: /^(Why didn|What happened|Is there a recording)/ })).toHaveLength(3);
        await expect(canvas.getByText('Select at least one option.')).toBeInTheDocument();
        await expect(canvas.getByText('Say what happened', { selector: ':not(textarea)' })).toBeInTheDocument();
        await expect(canvas.getByLabelText('What happened?')).toHaveAttribute('aria-invalid', 'true');
        await expect(canvas.getByText('Choose one')).toBeInTheDocument();
        await expect(canvas.queryByRole('dialog', { name: 'Report sent' })).toBeNull();
    },
};

/** Yes to the recording with no folder added: Submit holds at the upload and says so. */
export const RecordingMissingOnSubmit = {
    name: 'Recording missing on submit',
    args: { initialAnswers: { reasons: ['Technical difficulties'], whatHappened: WHAT_HAPPENED, hasRecording: 'yes' } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Submit' }));
        await expect(await canvas.findByText('Attach the Zoom recording to submit.')).toBeInTheDocument();
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Zoom recording Choose files' })).toHaveFocus());
        await expect(canvas.queryByRole('dialog', { name: 'Report sent' })).toBeNull();
    },
};

/** Board 7.4: after Submit, the Report sent Modal over the form, with one way back. */
export const ReportSent = {
    name: 'Report sent',
    args: {
        initialScreen: 'sent',
        initialAnswers: { reasons: ['Technical difficulties'], whatHappened: WHAT_HAPPENED, hasRecording: 'no' },
    },
    play: async ({ canvasElement }) => {
        const dialog = await sent(within(canvasElement));
        await expect(dialog).toHaveTextContent('Your report went to Sam R.');
        await expect(within(dialog).getByRole('button', { name: 'Back to reflections' })).toBeInTheDocument();
    },
};

/* ---------- Test: walks through and past a state, out of the sidebar ---------- */

/** From 7.3: each summary link moves focus to its question, and each answer clears its own mark and the count. */
export const GapsLinkThenAnswer = {
    name: 'Test: follow the summary link, then answer',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await submitEmpty(canvas);

        await userEvent.click(canvas.getByRole('link', { name: 'Why didn’t it happen?' }));
        await waitFor(() => expect(canvas.getByRole('checkbox', { name: 'Unforeseen circumstances' })).toHaveFocus());

        await userEvent.click(canvas.getByRole('checkbox', { name: 'Technical difficulties' }));
        await expect(canvas.queryByText('Select at least one option.')).toBeNull();
        await canvas.findByText(SUMMARY(2));
        await userEvent.click(canvas.getByRole('link', { name: 'Is there a recording?' }));
        await waitFor(() => expect(canvas.getByRole('radio', { name: 'Yes' })).toHaveFocus());
    },
};

/** A reason's example shows on keyboard focus, as it does on hover: Shift+Tab from "What happened?" reaches Other. */
export const ReasonTipOnFocus = {
    name: 'Test: a reason shows its example on keyboard focus',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByLabelText('What happened?'));
        await userEvent.tab({ shift: true });
        await expect(canvas.getByRole('checkbox', { name: 'Other' })).toHaveFocus();
        // The tooltip fades in, so it is in the page a moment before it is visible.
        const tip = await within(canvasElement.ownerDocument.body).findByText('Anything not listed. Add a short note.');
        await waitFor(() => expect(tip).toBeVisible());
    },
};

/** A send that fails the first time and lands the second. */
const failsOnce = () => {
    let sends = 0;
    return fn(() => {
        sends += 1;
        return sends === 1
            ? new Promise((resolve, reject) => setTimeout(() => reject(new Error('offline')), 300))
            : Promise.resolve();
    });
};

/** Test: a Submit that fails keeps the form and says so; Try again sends it. */
export const TestSubmitFails = {
    name: 'Test: a failed Submit is told',
    tags: TEST,
    args: { onSubmit: failsOnce() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const submit = await canvas.findByRole('button', { name: 'Submit' });
        await answerReport(canvas, { reason: 'Schedule conflict', whatHappened: 'The room was taken.', recording: 'No' });
        await userEvent.click(submit);
        await waitFor(() => expect(submit).toHaveAttribute('aria-busy', 'true'));
        await canvas.findByText('Your report didn’t submit');
        await expect(within(canvasElement.ownerDocument.body).queryByRole('dialog')).toBeNull();
        await userEvent.click(await canvas.findByRole('button', { name: 'Try again' }));
        await within(canvasElement.ownerDocument.body).findByRole('dialog', { name: /sent/i });
        await expect(args.onSubmit).toHaveBeenCalledTimes(2);
    },
};
