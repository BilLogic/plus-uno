import { expect, userEvent, within } from 'storybook/test';

import { REFLECTION_SESSION } from '../fixtures.js';
import ReflectionFlow from './ReflectionFlow.jsx';
import { renderReflection } from './renderReflection.jsx';
import { SESSION_INFORMATION_FIXTURES } from './SessionInformationStep.fixtures.js';
import SessionInformationStep from './SessionInformationStep.jsx';
import { answerSessionInformation, pickRecording, recordingField } from './SessionInformationStep.play.js';

/**
 * Toolkit › Reflection › Session information: this screen on its own, one story per state
 * the boards draw. A story opens the flow on the screen with `initialScreen`,
 * and can start from answers (`initialAnswers`) or with the gaps already
 * marked (`initialTried`). A story named for a board ends on that board: its
 * play may drive there and check it, nothing after. Walks through and past a
 * state are the `Test:` stories at the end, kept out of the sidebar (`!dev`).
 * A story with a play is a test: `SessionInformation.test.jsx` runs each one
 * on jsdom, and the Storybook run in the browser.
 *
 * Run: npx vitest run --project=storybook design-system/src/flows/toolkit/reflection/SessionInformation.stories.jsx
 */
export default {
    title: 'Flows/Toolkit/Reflection/Session information',
    component: ReflectionFlow,
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    render: renderReflection,
    args: { initialScreen: 'session-information' },
};

const pageTitle = (canvas, name) => canvas.findByRole('heading', { level: 1, name });

/** The one-line error a section shows under its fields. */
const fieldError = (canvas, text) => canvas.queryByText(text, { selector: '[role="alert"]' });

/** True when `later` comes after `earlier` in the page. */
const follows = (earlier, later) => Boolean(earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING);

/** Picks `option` in the Select named `field`; the list renders outside the canvas. */
const choose = async (canvasElement, field, option) => {
    await userEvent.click(within(canvasElement).getByRole('combobox', { name: field }));
    await userEvent.click(await within(canvasElement.ownerDocument.body).findByRole('option', { name: option }));
};

/** This step's answers as the session seeds them, with `change` applied: a story's starting point. */
const startFrom = (change) => ({
    [SessionInformationStep.id]: change(SessionInformationStep.initialAnswers(REFLECTION_SESSION)),
});

const withRecording = (recording) => startFrom((seeded) => ({ ...seeded, recording }));

/** Holds the simulated upload where the story starts, while the story shows. */
const holdUpload = () => {
    SESSION_INFORMATION_FIXTURES.upload.paused = true;
    return () => {
        SESSION_INFORMATION_FIXTURES.upload.paused = false;
    };
};

/** Test stories run in the suite but stay out of the sidebar. */
const TEST = ['!dev'];

/* ---------- the boards: each story rests on its state ---------- */

/** 2.1 — Step 1: verify attendance and engagement, add the recording. Nothing added yet. */
export const Default = { name: 'Add recording' };

/** 2.2 — Uploading: each file has its own ring and percent; Next already goes on. The upload is held here. */
export const Uploading = {
    args: { initialAnswers: withRecording({ state: 'uploading', percent: 46 }) },
    beforeEach: holdUpload,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Session information');
        await expect(canvas.getByText('Uploading · 69%')).toBeInTheDocument();
        await expect(canvas.getByText('Uploading · 44%')).toBeInTheDocument();
        await new Promise((resolve) => { setTimeout(resolve, SESSION_INFORMATION_FIXTURES.upload.tickMs + 300); });
        await expect(canvas.getByText('Uploading · 69%'), 'the upload holds past a tick').toBeInTheDocument();
        await expect(canvas.queryByRole('img', { name: 'Uploaded' })).toBeNull();
    },
};

/** 2.3 — One file failed: it says so and offers Retry; the others keep their percent. */
export const UploadFailed = {
    name: 'Upload failed',
    args: { initialAnswers: withRecording({ state: 'failed', percent: 46 }) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Session information');
        await expect(canvas.getByText('Upload failed')).toBeInTheDocument();
        await expect(canvas.getByText('Uploading · 69%')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    },
};

/** 2.4 — Uploaded: four files with their sizes and a check on the section. */
export const Uploaded = {
    args: { initialAnswers: withRecording({ state: 'uploaded', percent: 100 }) },
};

/** "I did not record this session" is on: the file field is off and no files are listed. */
export const DidNotRecord = {
    name: 'Did not record',
    args: { initialAnswers: withRecording({ state: 'not-recorded', percent: 0 }) },
};

/** 2.5 — Next with no recording and no "did not record": the error under the toggle marks the gap in place with no summary, and the tutor stays. */
export const NextWithoutRecording = {
    name: 'Next without recording',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Session information');
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));

        const message = fieldError(canvas, 'Add the Zoom folder, or say you did not record.');
        await expect(message).toBeInTheDocument();
        await expect(canvas.queryByText(/^Fix \d+ things? to continue$/)).toBeNull();
        const toggle = canvas.getByRole('switch', { name: 'I did not record this session' });
        await expect(follows(recordingField(canvas), toggle), 'the toggle comes after the file field').toBe(true);
        await expect(follows(toggle, message), 'the error comes after the toggle').toBe(true);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Session information' })).toBeInTheDocument();
    },
};

/** Wren's attendance is blank and the recording is in: 2.6 before Next. */
const missingWren = {
    initialAnswers: startFrom((seeded) => ({
        ...seeded,
        attendance: { ...seeded.attendance, 'wren-haddad': { attendance: null, engagement: null } },
        recording: { state: 'uploaded', percent: 100 },
    })),
};

/** Next on Wren's blank attendance: it is marked, engagement waits for it, she is named, and the tutor stays. */
const pressNextOnMissingWren = async (canvas) => {
    await pageTitle(canvas, 'Session information');
    await expect(canvas.getByText('2 present · 1 late · 1 absent')).toBeInTheDocument();
    await expect(fieldError(canvas, 'Mark attendance for Wren.')).toBeNull();

    await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
    await expect(fieldError(canvas, 'Mark attendance for Wren.')).toBeInTheDocument();
    await expect(canvas.queryByText(/^Fix \d+ things? to continue$/)).toBeNull();
    await expect(canvas.getByRole('combobox', { name: 'Attendance for Wren Haddad' })).toHaveAttribute('aria-invalid', 'true');
    await expect(canvas.getByRole('combobox', { name: 'Engagement for Wren Haddad' })).toHaveAttribute('aria-disabled', 'true');
};

/** 2.6 — Missing values: Next marks the blank fields in place and names the student under the rows. */
export const MissingValues = {
    name: 'Missing values',
    args: missingWren,
    play: async ({ canvasElement }) => {
        await pressNextOnMissingWren(within(canvasElement));
    },
};

/* ---------- Test: walks through and past a state, out of the sidebar ---------- */

/** The happy path: attendance carries over, a picked recording starts uploading, and Next goes on while it runs. */
export const HappyPath = {
    name: 'Test: walks on to Students',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Session information');
        await answerSessionInformation(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
        await pageTitle(canvas, 'How did each student do?');
    },
};

/** From 2.3: Next holds the tutor with the error after the file list; Retry finishes the upload and Next goes on. */
export const UploadFailedThenRetry = {
    name: 'Test: upload failed, then retry',
    tags: TEST,
    args: { initialAnswers: withRecording({ state: 'failed', percent: 46 }) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Session information');
        await expect(canvas.getByText('Upload failed')).toBeInTheDocument();

        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
        const message = fieldError(canvas, "The recording didn't upload. Retry it to continue.");
        await expect(message).toBeInTheDocument();
        await expect(canvas.queryByText(/^Fix \d+ things? to continue$/)).toBeNull();
        await expect(follows(canvas.getByRole('group', { name: 'Files in this folder' }), message), 'the error comes after the file list').toBe(true);

        await userEvent.click(canvas.getByRole('button', { name: 'Retry' }));
        await expect(canvas.queryByText('Upload failed')).toBeNull();
        await expect(canvas.getByText('512 MB')).toBeInTheDocument();
        await expect(canvas.getByText('84 KB')).toBeInTheDocument();
        await expect(canvas.getByRole('img', { name: 'Uploaded' })).toBeInTheDocument();
        await expect(fieldError(canvas, "The recording didn't upload. Retry it to continue.")).toBeNull();
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
        await pageTitle(canvas, 'How did each student do?');
    },
};

/** From 2.5: "I did not record this session" clears the error and Next goes on. */
export const NextWithoutRecordingThenDidNotRecord = {
    name: 'Test: next without recording, then did not record',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Session information');
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
        await expect(fieldError(canvas, 'Add the Zoom folder, or say you did not record.')).toBeInTheDocument();
        await expect(canvas.queryByText(/^Fix \d+ things? to continue$/)).toBeNull();

        await userEvent.click(canvas.getByRole('switch', { name: 'I did not record this session' }));
        await expect(fieldError(canvas, 'Add the Zoom folder, or say you did not record.')).toBeNull();
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
        await pageTitle(canvas, 'How did each student do?');
    },
};

/** From 2.6: marking Wren present asks for her engagement next; marking it lets Next go on. */
export const MissingValuesThenMarked = {
    name: 'Test: missing values, then marked',
    tags: TEST,
    args: missingWren,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pressNextOnMissingWren(canvas);

        await choose(canvasElement, 'Attendance for Wren Haddad', 'Present');
        await canvas.findByText('Mark engagement for Wren.', { selector: '[role="alert"]' });
        await expect(canvas.getByText('3 present · 1 late · 1 absent')).toBeInTheDocument();

        await choose(canvasElement, 'Engagement for Wren Haddad', 'Fully engaged');
        await expect(fieldError(canvas, 'Mark engagement for Wren.')).toBeNull();
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
        await pageTitle(canvas, 'How did each student do?');
    },
};

/** 2.6 reached in the flow: the tutor takes Wren's attendance back to "Select", adds the recording, and Next marks the gap. */
export const MissingValuesInFlow = {
    name: 'Test: missing values, reached in the flow',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Session information');
        await choose(canvasElement, 'Attendance for Wren Haddad', 'Select');
        await expect(canvas.getByText('2 present · 1 late · 1 absent')).toBeInTheDocument();
        await expect(canvas.getByRole('combobox', { name: 'Engagement for Wren Haddad' })).toHaveAttribute('aria-disabled', 'true');
        await answerSessionInformation(canvas);

        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
        await expect(fieldError(canvas, 'Mark attendance for Wren.')).toBeInTheDocument();
        await expect(canvas.queryByText(/^Fix \d+ things? to continue$/)).toBeNull();
        await expect(canvas.getByRole('heading', { level: 1, name: 'Session information' })).toBeInTheDocument();
    },
};

/** Remove on any file takes the whole recording out, as the boards do, and the field is empty again. */
export const RemoveRecording = {
    name: 'Test: remove recording',
    tags: TEST,
    args: { initialAnswers: withRecording({ state: 'uploaded', percent: 100 }) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Session information');
        await userEvent.click(canvas.getByRole('button', { name: 'Remove Lincoln_tutoring_zoom_audio_11-18.m4a' }));
        await expect(canvas.queryByRole('group', { name: 'Files in this folder' })).toBeNull();
        await expect(canvas.queryByRole('img', { name: 'Uploaded' })).toBeNull();
        await expect(recordingField(canvas)).toBeEnabled();
    },
};

/** An upload left mid-way picks up again when the tutor comes back to the step, and finishes. */
export const UploadResumes = {
    name: 'Test: upload resumes on return',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Session information');
        await pickRecording(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
        await pageTitle(canvas, 'How did each student do?');
        await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
        await pageTitle(canvas, 'Session information');
        await canvas.findByText('Uploading · 18%');
        await canvas.findByText('512 MB', {}, { timeout: 5000 });
        await expect(canvas.getByRole('img', { name: 'Uploaded' })).toBeInTheDocument();
    },
};

const SESSION_DONE = { rating: 4, worked: ['Clear structure'], concern: { choices: ['No'], description: '' } };

/** After Submit was tried on Wrap-up with the recording unresolved, the flow returns to Session information and shows the summary. */
export const FailedSubmitReturnsWithSummary = {
    name: 'Test: failed submit returns to Session information with summary',
    tags: TEST,
    args: {
        initialScreen: 'wrap-up',
        initialAnswers: {
            'wrap-up': SESSION_DONE,
            'session-information': SessionInformationStep.initialAnswers(REFLECTION_SESSION),
        },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Submit' }));
        await pageTitle(canvas, 'Session information');
        await canvas.findByText('Fix 1 thing to continue');
        await expect(canvas.getByRole('link', { name: 'Recording: attach the Zoom recording' })).toBeInTheDocument();
    },
};
