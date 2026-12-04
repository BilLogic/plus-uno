import { expect, userEvent, within } from 'storybook/test';

import ReflectionFlow from './ReflectionFlow.jsx';
import { renderReflection } from './renderReflection.jsx';
import { REFLECTION_SESSION } from '../fixtures.js';
import SessionInformationStep from './SessionInformationStep.jsx';
import { answerSessionInformation } from './SessionInformationStep.play.js';

/**
 * Toolkit › Reflection › Session information: this screen on its own, one story per state
 * the boards draw. A story opens the flow on the screen with `initialScreen`,
 * and can start from answers (`initialAnswers`) or with the gaps already
 * marked (`initialTried`). A story with a play is a test: `SessionInformation.test.jsx`
 * runs each one on jsdom, and the Storybook run in the browser.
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

const STEP_ID = SessionInformationStep.id;

/** This step's answers as the session seeds them, with `change` applied: a story's starting point. */
const startFrom = (change) => {
    const seeded = SessionInformationStep.initialAnswers(REFLECTION_SESSION);
    return { [STEP_ID]: change(seeded) };
};

const withRecording = (recording) => startFrom((seeded) => ({ ...seeded, recording }));

/** Step 1: verify attendance and engagement, add the recording. Nothing added yet. */
export const Default = { name: 'Add recording' };

/** The happy path: attendance carries over, a picked recording starts uploading, and Next goes on while it runs. */
export const HappyPath = {
    name: 'Walks on to Students',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Session information');
        await answerSessionInformation(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
        await pageTitle(canvas, 'How did each student do?');
    },
};

/** Next with no recording and no "did not record": the summary and the recording field name what is missing, and the tutor stays. */
export const NextWithoutRecording = {
    name: 'Next without recording',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Session information');
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));

        const summary = await canvas.findByText('Fix 1 thing to continue');
        await expect(summary).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Recording: attach the Zoom recording' })).toBeInTheDocument();
        await expect(canvas.getByText('Attach the Zoom recording to continue.')).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 1, name: 'Session information' })).toBeInTheDocument();

        await userEvent.click(canvas.getByRole('switch', { name: 'I did not record this session' }));
        await expect(canvas.queryByText('Attach the Zoom recording to continue.')).toBeNull();
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
        await pageTitle(canvas, 'How did each student do?');
    },
};

/** Uploading: each file has its own ring and percent; Next already goes on. */
export const Uploading = {
    args: { initialAnswers: withRecording({ state: 'uploading', percent: 46 }) },
};

/** One file failed: it says so and offers Retry. Next holds the tutor until it is retried; Retry finishes the upload. */
export const UploadFailed = {
    name: 'Upload failed',
    args: { initialAnswers: withRecording({ state: 'failed', percent: 46 }) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Session information');
        await expect(canvas.getByText('Upload failed')).toBeInTheDocument();
        await expect(canvas.getByText('Uploading · 69%')).toBeInTheDocument();

        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
        await expect(await canvas.findByText('Fix 1 thing to continue')).toBeInTheDocument();
        await expect(canvas.getByText("The recording didn't upload. Retry it to continue.")).toBeInTheDocument();

        await userEvent.click(canvas.getByRole('button', { name: 'Retry' }));
        await expect(canvas.queryByText('Upload failed')).toBeNull();
        await expect(canvas.getByText('512 MB')).toBeInTheDocument();
        await expect(canvas.getByText('84 KB')).toBeInTheDocument();
        await expect(canvas.queryByText("The recording didn't upload. Retry it to continue.")).toBeNull();
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
        await pageTitle(canvas, 'How did each student do?');
    },
};

/** Uploaded: four files with their sizes, each removable. */
export const Uploaded = {
    args: { initialAnswers: withRecording({ state: 'uploaded', percent: 100 }) },
};

/**
 * Missing values: Next marks the blank fields in place and names the student
 * under the rows. Wren's attendance was never marked, so engagement waits for
 * it; marking her present asks for her engagement next.
 */
export const MissingValues = {
    name: 'Missing values',
    args: {
        initialAnswers: startFrom((seeded) => ({
            ...seeded,
            attendance: { ...seeded.attendance, 'wren-haddad': { attendance: null, engagement: null } },
            recording: { state: 'uploaded', percent: 100 },
        })),
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        await pageTitle(canvas, 'Session information');
        await expect(canvas.getByText('2 present · 1 late · 1 absent')).toBeInTheDocument();
        await expect(canvas.queryByText('Mark attendance for Wren.')).toBeNull();

        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
        await expect(await canvas.findByText('Fix 1 thing to continue')).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Mark attendance for Wren.' })).toBeInTheDocument();
        await expect(canvas.getByText('Mark attendance for Wren.', { selector: '[role="alert"]' })).toBeInTheDocument();
        const wrenAttendance = canvas.getByRole('combobox', { name: 'Attendance for Wren Haddad' });
        await expect(wrenAttendance).toHaveAttribute('aria-invalid', 'true');
        await expect(canvas.getByRole('combobox', { name: 'Engagement for Wren Haddad' })).toHaveAttribute('aria-disabled', 'true');

        await userEvent.click(wrenAttendance);
        await userEvent.click(await body.findByRole('option', { name: 'Present' }));
        await expect(await canvas.findByText('Mark engagement for Wren.', { selector: '[role="alert"]' })).toBeInTheDocument();
        await expect(canvas.getByText('3 present · 1 late · 1 absent')).toBeInTheDocument();

        await userEvent.click(canvas.getByRole('combobox', { name: 'Engagement for Wren Haddad' }));
        await userEvent.click(await body.findByRole('option', { name: 'Fully engaged' }));
        await expect(canvas.queryByText('Mark engagement for Wren.', { selector: '[role="alert"]' })).toBeNull();
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
        await pageTitle(canvas, 'How did each student do?');
    },
};

/** "I did not record this session" is on: the file field is off and no files are listed. */
export const DidNotRecord = {
    name: 'Did not record',
    args: { initialAnswers: withRecording({ state: 'not-recorded', percent: 0 }) },
};
