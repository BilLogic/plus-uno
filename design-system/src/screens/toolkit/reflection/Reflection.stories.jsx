import React from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { createAgent } from "@ui-sdk/react/agent";

import { expectRingDrawn } from "@/storybook-docs/lib/button-states.js";
import { isCut } from "@/storybook-docs/lib/cut-text.js";
import { withTestViewport } from "@/storybook-docs/lib/test-viewport.js";
import { pickOption } from "@/flows/toolkit/choices.play.js";
import { REFLECTION_SESSION, WORKING_RECORDED } from "@/flows/toolkit/fixtures.js";
import ReflectionFlow from "@/flows/toolkit/reflection/ReflectionFlow.jsx";
import { SUBMITTED_REFLECTION_ANSWERS } from "@/flows/toolkit/reflection/ReflectionFlow.fixtures.js";
import { renderReflection } from "@/flows/toolkit/reflection/renderReflection.jsx";
import { SESSION_INFORMATION_FIXTURES } from "@/flows/toolkit/reflection/SessionInformationStep.fixtures.js";
import SessionInformationStep from "@/flows/toolkit/reflection/SessionInformationStep.jsx";
import { answerSessionInformation, pickRecording, recordingField } from "@/flows/toolkit/reflection/SessionInformationStep.play.js";
import { followUpFor } from "@/flows/toolkit/reflection/StudentsStep.fixtures.js";
import { answerSection, answerStudents, openSection } from "@/flows/toolkit/reflection/StudentsStep.play.js";
import { ROSTER_CHANGES } from "@/flows/toolkit/reflection/WrapUpStep.fixtures.js";
import { answerWrapUp, seeSharedNotes } from "@/flows/toolkit/reflection/WrapUpStep.play.js";

/**
 * Toolkit › Reflection states: the tutor's post-session reflection form across
 * Session information, Students, Wrap-up, and Submitted.
 */
export default {
    title: "Screens/Toolkit/Reflections/Detail",
    component: ReflectionFlow,
    tags: ["!dev", "!autodocs"],
    parameters: { layout: "fullscreen", fullPage: true },
    render: renderReflection,
    args: {
        onLeave: fn(),
    },
};

const TEST = ["!dev"];

const pageTitle = (canvas, name) => canvas.findByRole("heading", { level: 1, name });

/* ==========================================================================
 * Whole Flow
 * ========================================================================== */

export const WholeFlow = {
    name: 'Whole flow',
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
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Save changes' })).toHaveFocus());
        await expect(canvas.getByRole('button', { name: 'Sessions' })).toBeEnabled();
    },
};

/* ==========================================================================
 * Step 1: Session Information
 * ========================================================================== */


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
 * Run: npx vitest run --project=storybook design-system/src/screens/toolkit/reflection/Reflection.stories.jsx
 */


/** The one-line error a section shows under its fields. */
const fieldError = (canvas, text) => canvas.queryByText(text, { selector: '.plus-fieldset-error' });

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

/** The Recording section sits below the fold; the screen scrolls to it. */
const showRecording = (canvas) => recordingField(canvas).scrollIntoView({ block: 'start' });

/* ---------- the boards: each story rests on its state ---------- */

/** 2.1 — Step 1: verify attendance and engagement, add the recording. Nothing added yet. */
export const SessionInformation = {
    args: { initialScreen: "session-information" },
     name: 'Add recording' 
};

/** Step 1 as Work with students hands it over: what was marked is filled in, and Wren, not marked, is blank. */
export const SessionInformationCarried = {
    name: 'Add recording, attendance carried over',
    args: {
        initialScreen: 'session-information',
        initialAnswers: startFrom((seeded) => ({
            ...seeded,
            attendance: Object.fromEntries(REFLECTION_SESSION.students.map(({ id }) => [
                id,
                WORKING_RECORDED[id] ?? { attendance: null, engagement: null },
            ])),
        })),
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Session information');
        await expect(canvas.getByText('2 present · 1 late · 1 absent')).toBeInTheDocument();
        await expect(canvas.getByRole('combobox', { name: 'Attendance for Wren Haddad' })).not.toHaveTextContent(/Present|Late|Absent/);
    },
};

/** On a phone, every step's name shows whole; from 768 up the steps share one row. */
export const TestStepsFitPhone = {
    name: 'Test: the step names show whole on a phone',
    tags: TEST,
    args: SessionInformation.args,
    play: async ({ canvasElement }) => {
        if (!window.__vitest_browser__) return;
        const steps = () => within(within(canvasElement).getByRole('navigation', { name: 'Reflection steps' }));
        const names = () => ['Session information', 'Students', 'Wrap-up'].map((name) => steps().getByText(name));
        for (const width of [375, 320]) {
            await withTestViewport(width, 812, async () => {
                await waitFor(() => {
                    for (const name of names()) {
                        expect(isCut(name), `"${name.textContent}" shows whole at ${width}`).toBe(false);
                        expect(name.getBoundingClientRect().right, `"${name.textContent}" is on screen at ${width}`).toBeLessThanOrEqual(width);
                    }
                });
            });
        }
        await withTestViewport(768, 812, async () => {
            await waitFor(() => expect(new Set(names().map((name) => Math.round(name.getBoundingClientRect().top))).size, 'one row at 768').toBe(1));
        });
    },
};

/** 2.2 — Uploading: each file has its own ring and percent; Next already goes on. The upload is held here. */
export const SessionInformationUploading = {
    name: 'Session information: uploading',
    args: { initialScreen: "session-information",  initialAnswers: withRecording({ state: 'uploading', percent: 46 }) },
    beforeEach: holdUpload,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Session information');
        await expect(canvas.getByText('Uploading · 69%')).toBeInTheDocument();
        await expect(canvas.getByText('Uploading · 44%')).toBeInTheDocument();
        showRecording(canvas);
        await new Promise((resolve) => { setTimeout(resolve, SESSION_INFORMATION_FIXTURES.upload.tickMs + 300); });
        await expect(canvas.getByText('Uploading · 69%'), 'the upload holds past a tick').toBeInTheDocument();
        await expect(canvas.queryByRole('img', { name: 'Uploaded' })).toBeNull();
    },
};

/** 2.3 — One file failed: it says so and offers Retry; the others keep their percent. */
export const SessionInformationUploadFailed = {
    name: 'Session information: upload failed',
    name: 'Upload failed',
    args: { initialScreen: "session-information",  initialAnswers: withRecording({ state: 'failed', percent: 46 }) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Session information');
        await expect(canvas.getByText('Upload failed')).toBeInTheDocument();
        await expect(canvas.getByText('Uploading · 69%')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
        canvas.getByRole('button', { name: 'Retry' }).scrollIntoView({ block: 'center' });
    },
};

/** 2.4 — Uploaded: four files with their sizes and a check on the section. */
export const SessionInformationUploaded = {
    name: 'Session information: uploaded',
    args: { initialScreen: "session-information",  initialAnswers: withRecording({ state: 'uploaded', percent: 100 }) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Session information');
        showRecording(canvas);
    },
};

/** "I did not record this session" is on: the file field is off and no files are listed. */
export const SessionInformationDidNotRecord = {
    name: 'Did not record',
    args: { initialScreen: "session-information",  initialAnswers: withRecording({ state: 'not-recorded', percent: 0 }) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Session information');
        canvas.getByRole('switch', { name: /I did not record this session/ }).scrollIntoView({ block: 'center' });
    },
};

/** 2.5 — Next with no recording and no "did not record": the error under the Switch marks the gap in place with no summary, and the tutor stays. */
export const SessionInformationNextWithoutRecording = {
    args: { initialScreen: "session-information" },
    name: 'Next without recording',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Session information');
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));

        const message = fieldError(canvas, 'Add the Zoom folder, or say you did not record.');
        await expect(message).toBeInTheDocument();
        await expect(canvas.queryByText(/^Fix \d+ things? to continue$/)).toBeNull();
        const control = canvas.getByRole('switch', { name: 'I did not record this session' });
        await expect(follows(recordingField(canvas), control), 'the Switch comes after the file field').toBe(true);
        await expect(follows(control, message), 'the error comes after the Switch').toBe(true);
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
export const SessionInformationMissingValues = {
    name: 'Missing values',
    args: missingWren,
    play: async ({ canvasElement }) => {
        await pressNextOnMissingWren(within(canvasElement));
    },
};

/* ---------- Test: walks through and past a state, out of the sidebar ---------- */

/** The happy path: attendance carries over, a picked recording starts uploading, and Next goes on while it runs. */
export const SessionInformationHappyPath = {
    args: { initialScreen: "session-information" },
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
export const SessionInformationUploadFailedThenRetry = {
    name: 'Test: upload failed, then retry',
    tags: TEST,
    args: { initialScreen: "session-information",  initialAnswers: withRecording({ state: 'failed', percent: 46 }) },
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
export const SessionInformationNextWithoutRecordingThenDidNotRecord = {
    args: { initialScreen: "session-information" },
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
export const SessionInformationMissingValuesThenMarked = {
    name: 'Test: missing values, then marked',
    tags: TEST,
    args: missingWren,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pressNextOnMissingWren(canvas);

        await choose(canvasElement, 'Attendance for Wren Haddad', 'Present');
        await canvas.findByText('Mark engagement for Wren.', { selector: '.plus-fieldset-error' });
        await expect(canvas.getByText('3 present · 1 late · 1 absent')).toBeInTheDocument();

        await choose(canvasElement, 'Engagement for Wren Haddad', 'Fully engaged');
        await expect(fieldError(canvas, 'Mark engagement for Wren.')).toBeNull();
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
        await pageTitle(canvas, 'How did each student do?');
    },
};

/** Absent turns engagement off; marked back, the student has the tutor's own pick again. */
export const SessionInformationKeepsEngagement = {
    name: 'Test: engagement comes back after Absent',
    tags: ['!dev'],
    args: { initialScreen: 'session-information' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const engagement = () => canvas.getByRole('combobox', { name: 'Engagement for Iris Calloway' });
        await choose(canvasElement, 'Engagement for Iris Calloway', 'Not engaged');
        await choose(canvasElement, 'Attendance for Iris Calloway', 'Absent');
        await expect(engagement()).toHaveAttribute('aria-disabled', 'true');
        await choose(canvasElement, 'Attendance for Iris Calloway', 'Present');
        await expect(engagement()).toHaveTextContent('Not engaged');
    },
};

/** 2.6 reached in the flow: the tutor takes Wren's attendance back to "Select", adds the recording, and Next marks the gap. */
export const SessionInformationMissingValuesInFlow = {
    args: { initialScreen: "session-information" },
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
export const SessionInformationRemoveRecording = {
    name: 'Test: remove recording',
    tags: TEST,
    args: { initialScreen: "session-information",  initialAnswers: withRecording({ state: 'uploaded', percent: 100 }) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Session information');
        const files = () => within(canvas.getByRole('group', { name: 'Files in this folder' })).getAllByRole('button', { name: /^Remove / });
        const before = files().length;
        const gone = 'Remove Lincoln_tutoring_zoom_audio_11-18.m4a';
        await userEvent.click(canvas.getByRole('button', { name: gone }));
        await expect(canvas.queryByRole('button', { name: gone }), 'that file is out').toBeNull();
        await expect(files(), 'and only that one').toHaveLength(before - 1);
        await waitFor(() => expect(canvas.getByRole('group', { name: 'Files in this folder' }).contains(document.activeElement), 'focus stays in the list').toBe(true));
        while (canvas.queryByRole('group', { name: 'Files in this folder' })) await userEvent.click(files()[0]);
        await expect(canvas.queryByRole('img', { name: 'Uploaded' })).toBeNull();
        await expect(recordingField(canvas)).toBeEnabled();
    },
};

/** An upload left mid-way picks up again when the tutor comes back to the step, and finishes. */
export const SessionInformationUploadResumes = {
    args: { initialScreen: "session-information" },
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
export const SessionInformationFailedSubmitReturnsWithSummary = {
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

/* ==========================================================================
 * Step 2: Students
 * ========================================================================== */


/**
 * Toolkit › Reflection › Students: this screen on its own, one story per state
 * the boards draw. A story opens the flow on the screen with `initialScreen`,
 * and can start from answers (`initialAnswers`) or with the gaps already
 * marked (`initialTried`). A story with a play is a test: `Students.test.jsx`
 * runs each one on jsdom, and the Storybook run in the browser.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/toolkit/reflection/Reflection.stories.jsx
 */

/** A test story: runs in the test suites, hidden from the sidebar. */

const IRIS = 'iris-calloway';
const MATEO = 'mateo-brandt';
const WREN = 'wren-haddad';
const TOBIAS = 'tobias-kerr';

/** Iris's follow-up, written once and kept. */
const IRIS_ASKED = { asked: true, question: followUpFor({ id: IRIS, firstName: 'Iris' }).question };

/** Students answers from each student's `[progress, effort, concern]`, Iris's follow-up already written. */
const answered = (picks) => {
    const each = (at) => Object.fromEntries(
        Object.entries(picks).filter(([, answers]) => answers[at]).map(([id, answers]) => [id, answers[at]]),
    );
    return {
        progress: each(0),
        effort: each(1),
        concerns: each(2),
        followUps: picks[IRIS] ? { [IRIS]: IRIS_ASKED } : {},
    };
};

/** Iris answered as the boards answer her. */
const IRIS_DONE = { [IRIS]: [{ choice: 'Needs support' }, { choice: 'Gave up quickly' }, { choices: ['No'] }] };

/** Mateo, Wren and Tobias answered plainly. */
const OTHERS_DONE = {
    [MATEO]: [{ choice: 'Ahead of goal' }, { choice: 'Went above and beyond' }, { choices: ['No'] }],
    [WREN]: [{ choice: 'On track' }, { choice: 'Consistent' }, { choices: ['No'] }],
    [TOBIAS]: [{ choice: 'On track' }, { choice: 'Consistent' }, { choices: ['No'] }],
};


/** The gap summary's title, and its links to each student with questions left. */
const gapLinks = async (canvas, title) => {
    await canvas.findByRole('heading', { name: title });
    return canvas.getAllByRole('link', { name: /questions? left$/ }).map((link) => link.textContent);
};

/** A student's section header. */
const trigger = (canvas, name) => canvas.getByRole('button', { name: new RegExp(`^${name}`) });

/** 3.1 Students: one section per present or late student, the first open. */
export const Students = {
    name: "Students",
    args: { initialScreen: "students" },
    
};

/** 3.2 Students, middle: Iris answered and closed, Mateo open. */
export const StudentsMiddle = {
    args: { initialScreen: "students",  initialAnswers: { students: answered(IRIS_DONE) } },
};

/**
 * 3.3 Students, errors: Next pressed with questions left. The summary names
 * each student with questions left and the open section marks each one in
 * place. `Students.test.jsx` follows a summary link from here.
 */
export const StudentsErrors = {
    args: { initialScreen: "students", 
        initialAnswers: {
            students: { ...answered(IRIS_DONE), progress: { [IRIS]: { choice: 'Needs support' }, [MATEO]: { choice: 'Ahead of goal' } } },
        },
        initialTried: ['students'],
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await gapLinks(canvas, 'Fix 3 things to continue')).toEqual([
            'Mateo: 2 questions left', 'Wren: 3 questions left', 'Tobias: 3 questions left',
        ]);
        const mateo = within(await canvas.findByRole('region', { name: /^Mateo Brandt/ }));
        await expect(mateo.getAllByText('Choose one')).toHaveLength(1);
        await expect(mateo.getAllByText('Select at least one option.')).toHaveLength(1);
        await expect(trigger(canvas, 'Wren Haddad')).toHaveAccessibleName(/3 left/);
    },
};

/** Errors: Other picked with no note, asked for in place. `Students.test.jsx` writes it and goes on. */
export const StudentsErrorsOtherNote = {
    name: 'Errors: Other needs a note',
    args: { initialScreen: "students", 
        initialAnswers: {
            students: answered({ [IRIS]: [{ choice: 'Other', other: '' }, { choice: 'Gave up quickly' }, { choices: ['No'] }], ...OTHERS_DONE }),
        },
        initialTried: ['students'],
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await gapLinks(canvas, 'Fix 1 thing to continue')).toEqual(['Iris: 1 question left']);
        const iris = within(await canvas.findByRole('region', { name: /^Iris Calloway/ }));
        const note = iris.getByRole('textbox', { name: 'Other, please specify' });
        await expect(note).toBeInvalid();
        await expect(iris.getByText('Add a short note')).toBeInTheDocument();
    },
};

/** Errors: a concern raised with nothing said about it, what happened asked for in place. `Students.test.jsx` says it and goes on. */
export const StudentsErrorsConcernDescription = {
    name: 'Errors: a concern needs what happened',
    args: { initialScreen: "students", 
        initialAnswers: {
            students: answered({
                [IRIS]: [{ choice: 'Needs support' }, { choice: 'Gave up quickly' }, { choices: ['Well-being concern'], description: '' }],
                ...OTHERS_DONE,
            }),
        },
        initialTried: ['students'],
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await gapLinks(canvas, 'Fix 1 thing to continue')).toEqual(['Iris: 1 question left']);
        const iris = within(await canvas.findByRole('region', { name: /^Iris Calloway/ }));
        const what = iris.getByRole('textbox', { name: 'What happened?' });
        await expect(what).toBeInvalid();
        await expect(iris.getByText('Say what happened so Sam R. can follow up.')).toBeInTheDocument();
        // The field is below the fold; the screen scrolls to it.
        what.scrollIntoView({ block: 'center' });
    },
};

/** 3.4 Students, opened from Reflections: the same step, with the Sidebar's way back to Reflections. */
export const StudentsFromReflection = {
    name: 'From reflection',
    args: { initialScreen: "students",  from: 'reflections' },
};

/** A Facts row's value, found by its label: the term, then the definition in its row. */
const factValue = (scope, label) => {
    const term = scope.getAllByRole('term').find((node) => node.textContent === label);
    if (!term) throw new Error(`No fact labeled "${label}".`);
    return within(term.parentElement).getByRole('definition');
};

/**
 * 3.6 Students, view a submitted reflection: opened from View in Reflections,
 * the step read-only. Every section is open with the session record and each
 * answer as text; the footer holds the Saved status and Edit reflection alone.
 * `Students.test.jsx` presses Edit reflection from here.
 */
export const StudentsView = {
    name: 'View a submitted reflection',
    args: { initialScreen: "students", 
        from: 'reflections',
        readOnly: true,
        initialAnswers: SUBMITTED_REFLECTION_ANSWERS,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'How did each student do?');
        await expect(canvas.getByRole('button', { name: 'Reflections' })).toBeInTheDocument();
        for (const name of ['Iris Calloway', 'Mateo Brandt', 'Wren Haddad', 'Tobias Kerr']) {
            await expect(trigger(canvas, name), `${name}'s section is open`).toHaveAttribute('aria-expanded', 'true');
        }
        const iris = within(await canvas.findByRole('region', { name: /^Iris Calloway/ }));
        for (const [label, value] of [
            ['Attendance', 'Present'],
            ['Goal progress', 'Needs support'],
            ['Effort', 'Gave up quickly'],
            ['Concern', 'No'],
        ]) {
            await expect(factValue(iris, label), label).toHaveTextContent(value);
        }
        await expect(factValue(iris, 'Engagement')).toHaveTextContent('Partially engaged');
        await expect(factValue(iris, 'Session note')).toHaveTextContent('iris quiet in wrd probs. paper?? got all 3 rt i think. needs more w/ 2 step · 3:52 PM', { exact: true });
        for (const role of ['radio', 'checkbox', 'textbox']) {
            await expect(canvas.queryAllByRole(role), `no ${role} in the view`).toHaveLength(0);
        }
        const trackerNav = canvas.getByRole('navigation', { name: 'Reflection steps' });
        const tracker = within(trackerNav);
        await expect(tracker.queryAllByRole('button'), 'the steps do not navigate').toHaveLength(0);
        await expect(tracker.queryAllByRole('link'), 'nor link anywhere').toHaveLength(0);
        const students = tracker.getByText('Students').closest('[aria-current]');
        await expect(students, 'Students is the current step').toHaveAttribute('aria-current', 'step');
        await waitFor(() => expect(within(students).getByRole('img', { name: 'Completed' }), 'and announced completed').toBeVisible());
        await expect(trackerNav.querySelectorAll('[aria-current]'), 'no other step is current').toHaveLength(1);
        await expect(tracker.getAllByRole('img', { name: 'Completed' }), 'all three steps are done').toHaveLength(3);
        const footer = within(canvas.getByRole('group', { name: 'Reflection actions' }));
        await expect(footer.getAllByRole('button').map((button) => button.textContent)).toEqual(['Edit reflection']);
        await expect(footer.queryByRole('button', { name: 'Save and exit' })).toBeNull();
        await expect(footer.getByRole('status')).toHaveTextContent('Saved');
    },
};

/** When everyone was absent, Students shows an EmptyState and Next leads to Wrap-up. */
export const StudentsEditing = {
    name: 'Edit a submitted reflection',
    args: { ...StudentsView.args, initialEditing: true },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'How did each student do?');
        const iris = within(await canvas.findByRole('region', { name: /^Iris Calloway/ }));
        await userEvent.click(iris.getByRole('radio', { name: 'On track' }));
        await expect(iris.getByRole('radio', { name: 'On track' })).toBeChecked();
        await expect(canvas.getByRole('button', { name: 'Save changes' })).toBeInTheDocument();
    },
};

export const StudentsAllAbsent = {
    name: 'Test: everyone absent shows an empty state',
    tags: TEST,
    args: {
        initialScreen: 'students',
        initialAnswers: {
            'session-information': {
                attendance: Object.fromEntries(
                    REFLECTION_SESSION.students.map((student) => [student.id, { attendance: 'Absent', engagement: null }]),
                ),
            },
        },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'How did each student do?');

        // Shows the EmptyState saying everyone was absent
        await expect(await canvas.findByRole('heading', { level: 2, name: 'Everyone was absent' })).toBeInTheDocument();
        await expect(canvas.getByText('No students attended this session.')).toBeInTheDocument();

        // Next goes on to Wrap-up by mouse click
        const next = canvas.getByRole('button', { name: 'Next: Wrap-up' });
        await expect(next).toBeEnabled();
        await userEvent.click(next);
        await pageTitle(canvas, 'Wrap-up');

        // Can go back to Students and go on by keyboard
        await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
        await pageTitle(canvas, 'How did each student do?');
        const nextKey = canvas.getByRole('button', { name: 'Next: Wrap-up' });
        nextKey.focus();
        await userEvent.keyboard(' ');
        await pageTitle(canvas, 'Wrap-up');

        // Can go back to Students and go on by touch
        await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
        await pageTitle(canvas, 'How did each student do?');
        const nextTouch = canvas.getByRole('button', { name: 'Next: Wrap-up' });
        await userEvent.pointer([{ keys: '[TouchA]', target: nextTouch }]);
        await pageTitle(canvas, 'Wrap-up');
    },
};

/** Asks Tidy up to fix Iris's note, through its two named steps to the review. */
const tidyIrisNote = async (canvas) => {
    const iris = within(await canvas.findByRole('region', { name: /^Iris Calloway/ }));
    await userEvent.click(iris.getByRole('button', { name: 'Tidy up' }));
    await iris.findByRole('group', { name: 'Session note, suggested changes' }, { timeout: 5000 });
    return iris;
};

/** As board 3.5 starts: Iris's Goal progress answered. */
const TIDY_ARGS = { initialScreen: 'students', initialAnswers: { students: { progress: { [IRIS]: { choice: 'Needs support' } } } } };

/**
 * 3.5 Students, Tidy up: the wording fixes marked in Iris's note, each to Keep
 * or Undo. The board groups "hermione, wrd probs." as one change, 3 in all;
 * the note cleanup counts each change on its own, 4.
 */
export const StudentsTidy = {
    name: 'Tidy up',
    args: TIDY_ARGS,
    play: async ({ canvasElement }) => {
        const iris = await tidyIrisNote(within(canvasElement));
        await expect(iris.getByText('4 changes')).toBeInTheDocument();
        for (const change of ['Iris', 'word problems.', 'Got all 3 right, I think.', 'Needs more with 2-step.']) {
            await expect(iris.getByRole('button', { name: change })).toBeInTheDocument();
        }
    },
};

/** Tidy up, decided: one change kept, one undone, the rest kept together; the note reads as decided. */
export const StudentsTidyKeepAndUndo = {
    name: 'Tidy up: Keep and Undo',
    args: TIDY_ARGS,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const iris = await tidyIrisNote(canvas);
        const decide = async (change, choice) => {
            await userEvent.click(iris.getByRole('button', { name: change }));
            await userEvent.click(await within(canvasElement.ownerDocument.body).findByRole('button', { name: choice }));
        };
        await decide('Iris', 'Keep');
        await expect(iris.getByText('3 changes')).toBeInTheDocument();
        await decide('word problems.', 'Undo');
        await userEvent.click(iris.getByRole('button', { name: 'Keep all' }));
        await expect(await iris.findByRole('textbox', { name: /Session note/ }))
            .toHaveValue('Iris quiet in wrd probs. paper?? Got all 3 right, I think. Needs more with 2-step.');
    },
};

/** Tidy up, undone: Undo all leaves the note as it was written. */
export const StudentsTidyUndoAll = {
    name: 'Tidy up: Undo all',
    args: TIDY_ARGS,
    play: async ({ canvasElement }) => {
        const iris = await tidyIrisNote(within(canvasElement));
        await userEvent.click(iris.getByRole('button', { name: 'Undo all' }));
        await expect(await iris.findByRole('textbox', { name: /Session note/ }))
            .toHaveValue('iris quiet in wrd probs. paper?? got all 3 rt i think. needs more w/ 2 step');
    },
};

/**
 * 4.1 AI follow-up, thinking: Goal progress and Effort answered, so the AI
 * starts reading Iris's notes, reflections, a past transcript and a past
 * recording. The story holds it there; in the flow its question (4.2) takes
 * their place.
 */
export const StudentsAiThinking = {
    name: 'AI follow-up: thinking',
    args: { initialScreen: "students", 
        initialAnswers: {
            students: {
                progress: { [IRIS]: { choice: 'Needs support' } },
                effort: { [IRIS]: { choice: 'Gave up quickly' } },
                followUps: { [IRIS]: { held: true } },
            },
        },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const block = within(await canvas.findByRole('group', { name: 'AI question about Iris' }));
        await expect(block.getByText('Follow-up question')).toBeInTheDocument();
        await expect(block.getByText('Written for Iris')).toBeInTheDocument();
        await expect(block.getByText('Your notes on Iris')).toBeInTheDocument();
        await expect(block.queryByRole('textbox')).toBeNull();
    },
};

/** 4.2 AI follow-up, question: what it thought through behind a toggle, the question, and an optional answer, still empty. */
export const StudentsAiQuestion = {
    name: 'AI follow-up: question',
    args: { initialScreen: "students", 
        initialAnswers: { students: answered({ [IRIS]: [{ choice: 'Needs support' }, { choice: 'Gave up quickly' }] }) },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const block = within(await canvas.findByRole('group', { name: 'AI question about Iris' }));
        await expect(block.getByRole('button', { name: 'Thought through 4 sources' })).toBeInTheDocument();
        await expect(block.getByRole('textbox', { name: /What do you think is getting in her way\? \(optional\)/ })).toHaveValue('');
    },
};

/**
 * The happy path: each section's Goal progress, Effort and supervisor question
 * answered in turn, each finished section opening the next with focus on its
 * header. Moving through Effort with the arrow keys chooses without moving on.
 */
export const StudentsEveryStudentAnswered = {
    args: { initialScreen: "students" },
    name: 'Every student answered',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const focused = () => canvasElement.ownerDocument.activeElement;
        await pageTitle(canvas, 'How did each student do?');
        await expect(trigger(canvas, 'Iris Calloway')).toHaveAttribute('aria-expanded', 'true');
        await expect(canvas.queryByRole('button', { name: /^Lena Duarte/ }), 'an absent student has no section').toBeNull();

        await answerSection(await openSection(canvas, 'Iris Calloway'), { progress: 'Needs support', effort: 'Gave up quickly' });
        await expect(trigger(canvas, 'Mateo Brandt'), 'finishing a section opens the next').toHaveAttribute('aria-expanded', 'true');
        await waitFor(() => expect(focused(), 'focus moves to the next header').toBe(trigger(canvas, 'Mateo Brandt')));
        await expect(trigger(canvas, 'Iris Calloway')).toHaveAccessibleName(/Needs support · Gave up quickly · Partially engaged/);

        // Mateo: the supervisor question, then Goal progress, then Effort by arrow keys, which finishes the section in place.
        const mateo = within(await canvas.findByRole('region', { name: /^Mateo Brandt/ }));
        await userEvent.click(mateo.getByRole('checkbox', { name: 'No' }));
        await userEvent.click(mateo.getByRole('radio', { name: 'Ahead of goal' }));
        await userEvent.tab();
        await expect(focused()).toBe(mateo.getByRole('radio', { name: 'Went above and beyond' }));
        await userEvent.keyboard('{ArrowRight}');
        await expect(mateo.getByRole('radio', { name: 'Consistent' })).toBeChecked();
        await expect(focused(), 'arrow keys keep focus in the group').toBe(mateo.getByRole('radio', { name: 'Consistent' }));
        await expect(trigger(canvas, 'Mateo Brandt'), 'arrow keys do not move on').toHaveAttribute('aria-expanded', 'true');
        await expect(trigger(canvas, 'Mateo Brandt')).toHaveAccessibleName(/Done/);
        // Every follow-up after the first student's arrives written.
        await expect(within(mateo.getByRole('group', { name: 'AI question about Mateo' })).getByRole('textbox')).toBeInTheDocument();

        await answerStudents(canvas, ['Wren Haddad', 'Tobias Kerr']);
        await waitFor(() => expect(focused(), 'the last section closes with focus on its header').toBe(trigger(canvas, 'Tobias Kerr')));
        await expect(trigger(canvas, 'Tobias Kerr')).toHaveAttribute('aria-expanded', 'false');
        const stage = canvasElement.querySelector('[data-step-stage]');
        await waitFor(() => expect(stage).toHaveAttribute('data-step-phase', 'settled'));
        await expect(getComputedStyle(stage).overflow, 'settled step stage does not clip focus rings').not.toBe('hidden');
    },
};

/** With every student answered, Next leads to Wrap-up. */
export const TestStudentsAnsweredLeadsToWrapUp = {
    name: 'Test: every student answered, then Wrap-up',
    tags: TEST,
    args: StudentsEveryStudentAnswered.args,
    play: async (context) => {
        await StudentsEveryStudentAnswered.play(context);
        const { canvasElement } = context;
        const canvas = within(canvasElement);
        // Iris's follow-up may still be written, and none is answered: they never hold Next.
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Wrap-up' }));
        await pageTitle(canvas, 'Wrap-up');
    },
};

/**
 * An option's example follows keyboard focus: tabbing from Goal progress to
 * Effort shows the Effort option's example and closes the Goal progress one,
 * so one example at most is open.
 */
export const StudentsOptionTipFollowsFocus = {
    args: { initialScreen: "students" },
    name: 'Test: an option example closes when focus moves on',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        const iris = within(await canvas.findByRole('region', { name: /^Iris Calloway/ }));
        const focused = () => canvasElement.ownerDocument.activeElement;
        const example = (name) => body.queryByRole('tooltip', { name });
        const AHEAD = 'Finished the weekly goal early or exceeded it.';
        const ABOVE = 'Worked hard and pushed through challenges.';

        // From the session note, Tab reaches Goal progress's first option by keyboard.
        await userEvent.click(iris.getByRole('textbox', { name: /^Session note/ }));
        const ahead = iris.getByRole('radio', { name: 'Ahead of goal' });
        for (let step = 0; step < 5 && focused() !== ahead; step += 1) await userEvent.tab();
        await expect(ahead).toHaveFocus();
        await waitFor(() => expect(example(AHEAD)).toBeVisible());

        await userEvent.tab();
        await expect(iris.getByRole('radio', { name: 'Went above and beyond' })).toHaveFocus();
        await waitFor(() => expect(example(ABOVE)).toBeVisible());
        await waitFor(() => expect(example(AHEAD), 'the first example closes').toBeNull());
    },
};

/* ==========================================================================
 * Step 3: Wrap-up
 * ========================================================================== */


/**
 * Toolkit › Reflection › Wrap-up: this screen on its own, one story per state
 * the boards draw. A story opens the flow on the screen with `initialScreen`,
 * and can start from answers (`initialAnswers`) or with the gaps already
 * marked (`initialTried`). A story with a play is a test: `WrapUp.test.jsx`
 * runs each one on jsdom, and the Storybook run in the browser.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/toolkit/reflection/Reflection.stories.jsx
 */

/** Board 5.1: every student done, Whole session open, nothing answered. */
export const WrapUp = {
    name: "Wrap-up",
    args: { initialScreen: "wrap-up" },
    // The title and "Whole session" say what the step is about, so no line sits between them.
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Wrap-up' })).toBeInTheDocument();
        await expect(canvas.queryByText('How the whole session went.')).toBeNull();
    },
};

/** The whole-session answers boards 5.2 and 5.3 start from: rated 2, Tech friction, nothing for the supervisor. */
const RATED_TWO = { rating: 2, better: ['Tech friction'], concern: { choices: ['No'], description: '' } };
/** A finished Whole session, for the states past it. */

/** Board 5.2: rated 2 with Tech friction, so the AI follow-up question is asked. */
export const WrapUpAnsweredWithAiQuestion = {
    name: 'Answered, with AI question',
    args: { initialScreen: "wrap-up",  initialAnswers: { 'wrap-up': RATED_TWO } },
};

/** Board 5.3: the same answers, with the periodic Form feedback under You. */
export const WrapUpWithFormFeedback = {
    name: 'With form feedback',
    args: { initialScreen: "wrap-up",  session: { ...REFLECTION_SESSION, formFeedbackDue: true }, initialAnswers: { 'wrap-up': RATED_TWO } },
};

const group = (canvas, name) => canvas.findByRole('group', { name });

/** Board 5.4: the roster changes sent during the session, Pending and Saved, between Whole session and You. */
export const WrapUpRosterChangesYouSent = {
    name: 'Roster changes you sent',
    args: { initialScreen: "wrap-up",  session: { ...REFLECTION_SESSION, rosterChanges: ROSTER_CHANGES } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const header = await canvas.findByRole('button', { name: /Roster changes you sent/ });
        await expect(header).toHaveTextContent('Optional · 2 today');
        await userEvent.click(header);
        const list = await canvas.findByRole('list', { name: 'Roster changes' });
        const [move, name] = within(list).getAllByRole('listitem');
        await expect(move).toHaveTextContent("Lena Duarte");
        await expect(move).toHaveTextContent('Pending');
        await expect(within(move).getByRole('button', { name: 'More for Lena Duarte' })).toBeInTheDocument();
        await expect(name).toHaveTextContent('Saved');
        await expect(within(name).getByRole('button', { name: /^Undo the name change/ })).toBeInTheDocument();
        await expect(canvas.getByText('Sam R. decides on moves. Name changes are already saved.')).toBeInTheDocument();
    },
};

/** Rated 2 with Tech friction picked: the AI follow-up question joins Whole session. Rests on the question. */
export const WrapUpAiFollowUpOnTechFriction = {
    args: { initialScreen: "wrap-up" },
    name: 'AI follow-up on Tech friction',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('radio', { name: 'Rate 2' }));
        await expect(canvas.queryByRole('group', { name: 'AI question about this session' }), 'no question before Tech friction').toBeNull();
        const better = await group(canvas, /^What could be better\?/);
        await pickOption(better, 'Tech friction');
        const ai = await group(canvas, 'AI question about this session');
        await expect(ai).toHaveTextContent('Tech friction has come up in your last 2 sessions. What do you think keeps getting in the way?');
        await expect(ai).toHaveTextContent('Written for this session');
    },
};

/** A walk past the AI question: re-rating above 3 takes it away again. */
export const WrapUpAiFollowUpLeavesAboveThree = {
    name: 'AI follow-up leaves above 3',
    args: { initialScreen: "wrap-up",  initialAnswers: { 'wrap-up': { rating: 2, better: ['Tech friction'] } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await group(canvas, 'AI question about this session');
        await userEvent.click(canvas.getByRole('radio', { name: 'Rate 4' }));
        await waitFor(() => expect(canvas.queryByRole('group', { name: 'AI question about this session' }), 'a rating of 4 asks no AI question').toBeNull());
    },
};

/** A changed rating folds to the picks it asks for: what could be better at 2 leaves the summary at 4. */
export const WrapUpSummaryFollowsTheRating = {
    args: { initialScreen: "wrap-up" },
    name: 'Summary follows the rating',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('radio', { name: 'Rate 2' }));
        await pickOption(await group(canvas, /^What could be better\?/), 'Tech friction');
        await userEvent.click(canvas.getByRole('radio', { name: 'Rate 4' }));
        await pickOption(await group(canvas, /^What worked\?/), 'Clear structure');
        await pickOption(await group(canvas, /^Anything your supervisor should know about this session\?/), 'No');
        const header = canvas.getByRole('button', { name: /Whole session/ });
        await waitFor(() => expect(header).toHaveTextContent('4 of 5 · Clear structure'));
        await expect(header, 'a pick under a question the rating no longer asks is not shown').not.toHaveTextContent('Tech friction');
    },
};

/** Submit with nothing answered: the rating and the supervisor question are marked in place. */
export const WrapUpUnansweredOnSubmit = {
    args: { initialScreen: "wrap-up" },
    name: 'Unanswered on submit',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Submit' }));
        await canvas.findByText('Answer 2 questions to submit');
        await expect(canvas.getByRole('link', { name: 'How did it go?' })).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Anything your supervisor should know about this session?' })).toBeInTheDocument();
        await expect(await group(canvas, 'How did it go?')).toHaveTextContent('Choose one');
        await expect(await group(canvas, /^Anything your supervisor should know about this session\?/)).toHaveTextContent('Select at least one option.');
        await expect(canvas.queryByRole('dialog', { name: 'Reflection submitted' })).toBeNull();
    },
};

/** Rated 4 with no follow-up picked: What worked and the supervisor question are marked. */
export const WrapUpFollowUpUnansweredOnSubmit = {
    name: 'Rated, follow-up unanswered on submit',
    args: { initialScreen: "wrap-up",  initialAnswers: { 'wrap-up': { rating: 4 } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Submit' }));
        await canvas.findByText('Answer 2 questions to submit');
        await userEvent.click(canvas.getByRole('link', { name: 'Anything your supervisor should know about this session?' }));
        await waitFor(() => expect(within(canvas.getByRole('group', { name: /^Anything your supervisor/ })).getAllByRole('checkbox')[0]).toHaveFocus());
        await expect(canvas.getByRole('link', { name: 'What worked?' })).toBeInTheDocument();
        await expect(await group(canvas, /^What worked\?/)).toHaveTextContent('Select at least one option.');
        await expect(await group(canvas, 'How did it go?')).not.toHaveTextContent('Choose one');
    },
};

/** A concern for the supervisor needs "What happened?" before Submit goes on. */
export const WrapUpConcernNeedsWhatHappened = {
    name: 'Concern needs what happened',
    args: { initialScreen: "wrap-up",  initialAnswers: { 'wrap-up': { ...SESSION_DONE, concern: { choices: ['Lead tutor joined late'], description: '' } } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Submit' }));
        await canvas.findByText('Answer 1 question to submit');
        await userEvent.click(canvas.getByRole('link', { name: 'What happened?' }));
        await waitFor(() => expect(canvas.getByRole('textbox', { name: 'What happened?' })).toHaveFocus());
        await expect(await canvas.findByText('Say what happened so Sam R. can follow up.')).toBeInTheDocument();
        await expect(canvas.getByRole('textbox', { name: 'What happened?' })).toHaveAttribute('aria-invalid', 'true');
    },
};

/** Other picked under You with no note: Submit opens You with the note marked. Rests on the marked note. */
export const WrapUpOtherNeedsANote = {
    name: 'Other needs a note',
    args: { initialScreen: "wrap-up",  initialAnswers: { 'wrap-up': { ...SESSION_DONE, improve: ['Other'] } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Submit' }));
        await expect(await canvas.findByRole('link', { name: 'Add a short note for Other' })).toBeInTheDocument();
        await expect(await canvas.findByText('Add a short note')).toBeInTheDocument();
        await expect(canvas.getByRole('textbox', { name: 'Other, please specify' })).toHaveAttribute('aria-invalid', 'true');
    },
};

/** A walk past the gap: with its section closed, the gap summary's link opens it again. */
export const WrapUpGapLinkOpensItsSection = {
    name: 'Gap link opens its section',
    args: { initialScreen: "wrap-up",  initialAnswers: { 'wrap-up': { ...SESSION_DONE, improve: ['Other'] } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Submit' }));
        const link = await canvas.findByRole('link', { name: 'Add a short note for Other' });
        await userEvent.click(canvas.getByRole('button', { name: /^You/ }));
        await waitFor(() => expect(canvas.queryByRole('textbox', { name: 'Other, please specify' })).toBeNull());
        await userEvent.click(link);
        await expect(await canvas.findByRole('textbox', { name: 'Other, please specify' }), 'the summary link opens the section with the gap').toBeInTheDocument();
    },
};

/** Form feedback asked and its 1 to 5 scale left blank: the scale is marked "Choose one" with no summary line. */
export const WrapUpFormFeedbackUnansweredOnSubmit = {
    name: 'Form feedback unanswered on submit',
    args: { initialScreen: "wrap-up",  session: { ...REFLECTION_SESSION, formFeedbackDue: true }, initialAnswers: { 'wrap-up': SESSION_DONE } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Submit' }));
        const scale = await canvas.findByRole('radiogroup', { name: 'On a scale from 1–5, how intuitive did you find the reflection form?' });
        await waitFor(() => expect(scale).toContainElement(document.activeElement));
        await expect(document.activeElement, 'the focused choice reads the group error').toHaveAccessibleDescription('Choose one');
        await expect(canvas.queryByText(/^Fix \d+ things? to continue$/), 'no summary for a gap marked in place only').toBeNull();
        await expect(canvas.queryByRole('dialog', { name: 'Reflection submitted' })).toBeNull();
        // The card can take focus too, and the ring turns with its corner. The unit tests play this too, and draw nothing.
        if (!window.__vitest_browser__) return;
        const section = canvas.getByTestId('form-feedback-section');
        section.focus({ focusVisible: true });
        await expectRingDrawn(canvasElement, section, 'the form feedback card');
        await expect(getComputedStyle(section).borderTopLeftRadius).toBe(getComputedStyle(section.querySelector('.plus-container-card')).borderTopLeftRadius);
    },
};

/**
 * The step's happy path: the earlier steps answered through their own
 * helpers, then the whole-session questions, then Submit opens the
 * confirmation.
 */
export const WrapUpSubmitReachesConfirmation = {
    name: 'Submit reaches the confirmation',
    args: { initialScreen: 'session-information' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Session information');
        await answerSessionInformation(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
        await pageTitle(canvas, 'How did each student do?');
        await answerStudents(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Wrap-up' }));
        await pageTitle(canvas, 'Wrap-up');

        await answerWrapUp(canvas);
        await expect(canvas.getByRole('button', { name: /Whole session/ }), 'a finished section folds to its summary').toHaveTextContent('4 of 5 · Clear structure');
        const submit = canvas.getByRole('button', { name: 'Submit' });
        await userEvent.click(submit);

        const confirmation = await canvas.findByRole('dialog', { name: 'Reflection submitted' });
        await expect(confirmation).toHaveTextContent('You can still change any answer from Reflections.');
    },
};

/** Edit reflection goes back to Wrap-up with the answers kept. */
export const TestEditAfterSubmit = {
    name: 'Test: edit the reflection after it is submitted',
    tags: TEST,
    args: WrapUpSubmitReachesConfirmation.args,
    play: async (context) => {
        await WrapUpSubmitReachesConfirmation.play(context);
        const { canvasElement } = context;
        const canvas = within(canvasElement);
        const confirmation = await canvas.findByRole('dialog', { name: 'Reflection submitted' });
        await userEvent.click(within(confirmation).getByRole('button', { name: 'Edit reflection' }));

        await waitFor(() => expect(canvas.queryByRole('dialog', { name: 'Reflection submitted' })).toBeNull());
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Save changes' }), 'focus lands on Save changes').toHaveFocus());
        await pageTitle(canvas, 'Wrap-up');
        await userEvent.click(canvas.getByRole('button', { name: /Whole session/ }));
        await expect(await canvas.findByRole('radio', { name: 'Rate 4' }), 'the answers are kept').toBeChecked();

        await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
        await pageTitle(canvas, 'How did each student do?');
        await expect(await canvas.findByRole('button', { name: 'Edit reflection' })).toBeInTheDocument();
        await expect(canvas.queryByRole('dialog', { name: 'Reflection submitted' }), 'saved changes are not confirmed twice').toBeNull();
    },
};

/* ==========================================================================
 * Step 4: Submitted
 * ========================================================================== */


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
 * Run: npx vitest run --project=storybook design-system/src/screens/toolkit/reflection/Reflection.stories.jsx
 */

const REMINDER = 'You can still change any answer from Reflections.';
const confirmation = (canvasElement) => within(canvasElement).findByRole('dialog', { name: 'Reflection submitted' });

/** Board 6.1 from Sessions, no escalation: the reminder alone, and the way back to Sessions. */
export const Submitted = {
    args: { initialScreen: "submitted" },
    
    play: async ({ canvasElement }) => {
        const dialog = await confirmation(canvasElement);
        await expect(within(dialog).getByText(REMINDER)).toBeInTheDocument();
        await expect(dialog).not.toHaveTextContent('escalation');
        await expect(within(dialog).getByRole('button', { name: 'Back to sessions' })).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Edit reflection' })).toBeInTheDocument();
    },

};

/** From Reflections: the primary button names where the tutor came from. */
export const SubmittedFromReflections = {
    name: 'From reflections',
    args: { initialScreen: "submitted",  from: 'reflections' },
    play: async ({ canvasElement }) => {
        const dialog = await confirmation(canvasElement);
        await expect(within(dialog).getByRole('button', { name: 'Back to reflections' })).toBeInTheDocument();
    },
};

/** A concern raised about a student on Students, with what happened: the answer the Students step writes. */
const CONCERN = { choices: ['School staff behavior'], description: 'Was sent out of the room twice by a substitute.' };

/** Board 6.1 with an escalation: who it was about and who received it, before the reminder. */
export const SubmittedWithEscalation = {
    name: 'With an escalation',
    args: { initialScreen: "submitted",  initialAnswers: { students: { concerns: { 'iris-calloway': CONCERN } } } },
    play: async ({ canvasElement }) => {
        const dialog = await confirmation(canvasElement);
        await expect(dialog).toHaveTextContent(`Your escalation about Iris went to Sam R. ${REMINDER}`);
    },
};

/** Concerns about two students name both in one sentence, in roster order. */
export const SubmittedWithTwoEscalations = {
    name: 'With two escalations',
    args: { initialScreen: "submitted",  initialAnswers: { students: { concerns: { 'tobias-kerr': CONCERN, 'iris-calloway': CONCERN } } } },
    play: async ({ canvasElement }) => {
        const dialog = await confirmation(canvasElement);
        await expect(dialog).toHaveTextContent(`Your escalation about Iris and Tobias went to Sam R. ${REMINDER}`);
    },
};

/** A support request the tutor escalated under You is confirmed first. */
export const SubmittedWithSupportRequest = {
    name: 'With an escalated support request',
    args: { initialScreen: "submitted", 
        initialAnswers: {
            'wrap-up': { support: 'Tips for pacing warm-up problems when students arrive late.', escalateSupport: true },
        },
    },
    play: async ({ canvasElement }) => {
        const dialog = await confirmation(canvasElement);
        await expect(dialog).toHaveTextContent(`Your support request went to Sam R. ${REMINDER}`);
    },
};

/** At 768 the Submitted buttons read in full, not cut to "Edit refle…". */
export const TestSubmittedButtonsWhole = {
    name: 'Test: Submitted buttons read whole at 768',
    tags: TEST,
    args: Submitted.args,
    play: async ({ canvasElement }) => {
        if (navigator.userAgent.includes('jsdom')) return;
        await withTestViewport(768, 1024, async () => {
            const dialog = await confirmation(canvasElement);
            for (const name of ['Edit reflection', 'Back to sessions']) {
                await waitFor(() => expect(isCut(within(dialog).getByRole('button', { name })), `${name} is cut`).toBe(false));
            }
        });
    },
};

/** Every Engagement select shows its value in full, "Partially engaged" included. */
export const TestEngagementReadsWhole = {
    name: 'Test: Engagement reads whole',
    tags: TEST,
    args: SessionInformation.args,
    play: async ({ canvasElement }) => {
        if (navigator.userAgent.includes('jsdom')) return;
        await withTestViewport(768, 1024, async () => {
            const canvas = within(canvasElement);
            await pageTitle(canvas, 'Session information');
            const selects = canvas.getAllByRole('combobox', { name: /^Engagement for / });
            for (const select of selects) {
                await waitFor(() => expect(isCut(select.closest('[class*="select"]') ?? select), `${select.getAttribute('aria-label')} is cut`).toBe(false));
            }
        });
    },
};

/* ==========================================================================
 * What a tutor wrote stays
 * ========================================================================== */

/** The files come back when "I did not record this session" goes off again, and an upload under way goes on. */
export const SessionInformationKeepsTheFiles = {
    name: 'Test: the files come back when the switch goes off',
    tags: TEST,
    args: SessionInformationUploaded.args,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const files = () => canvas.queryByRole('group', { name: 'Files in this folder' });
        const noRecording = await canvas.findByRole('switch', { name: 'I did not record this session' });
        await expect(files()).toHaveTextContent('512 MB');
        await userEvent.click(noRecording);
        await expect(files()).toBeNull();
        await userEvent.click(noRecording);
        await expect(noRecording).not.toBeChecked();
        await expect(files()).toHaveTextContent('512 MB');
        await expect(within(files()).getAllByRole('button')).toHaveLength(4);
    },
};

/** A concern's description comes back when the tutor presses No and then the concern again, and the pick does not finish the section. */
export const StudentsKeepsAConcernsDescription = {
    name: "Test: a concern's description comes back",
    tags: TEST,
    args: { initialScreen: 'students' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const iris = within(await canvas.findByRole('region', { name: /^Iris Calloway/ }));
        const pick = (name) => userEvent.click(iris.getByRole('checkbox', { name }));
        const description = () => iris.queryByRole('textbox', { name: 'What happened?' });
        await userEvent.click(iris.getByRole('radio', { name: 'On track' }));
        await userEvent.click(iris.getByRole('radio', { name: 'Consistent' }));
        await pick('Well-being concern');
        await userEvent.type(description(), 'She was hungry.');
        await pick('Well-being concern');
        await expect(description()).toBeNull();
        await pick('Well-being concern');
        await expect(description(), 'back with the concern').toHaveValue('She was hungry.');
        await expect(canvas.getByRole('button', { name: /^Iris Calloway/ }), 'more than one concern can be picked').toHaveAttribute('aria-expanded', 'true');

        await pick('No');
        await expect(description()).toBeNull();
        await pick('Well-being concern');
        await expect(description(), 'back after No').toHaveValue('She was hungry.');
    },
};

/** "Select all that apply" stays open after a pick, whatever order the questions are answered in. No, which stands alone, still finishes the section. */
export const WrapUpSelectAllStaysOpen = {
    name: 'Test: "Select all that apply" stays open',
    tags: TEST,
    args: { initialScreen: 'wrap-up' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const header = await canvas.findByRole('button', { name: /^Whole session/ });
        const concern = () => canvas.getByRole('group', { name: /^Anything your supervisor should know about this session\?/ });
        await userEvent.click(canvas.getByRole('radio', { name: 'Rate 4' }));
        await pickOption(concern(), 'No');
        await pickOption(canvas.getByRole('group', { name: /^What worked\?/ }), 'Clear structure');
        await expect(header).toHaveAttribute('aria-expanded', 'true');
        await pickOption(canvas.getByRole('group', { name: /^What worked\?/ }), 'Good pacing');
        await expect(canvas.getByRole('checkbox', { name: 'Clear structure' })).toBeChecked();
        await expect(canvas.getByRole('checkbox', { name: 'Good pacing' })).toBeChecked();
        await expect(header).toHaveAttribute('aria-expanded', 'true');

        await pickOption(concern(), 'No');
        await expect(header, 'taking an answer away finishes nothing').toHaveAttribute('aria-expanded', 'true');
        await pickOption(concern(), 'No');
        await waitFor(() => expect(header).toHaveAttribute('aria-expanded', 'false'));
    },
};

/** Only what shows is sent: not the files behind "I did not record this session", nor what was written under an answer the tutor changed. */
export const HiddenAnswersAreNotSent = {
    name: 'Test: a hidden answer is not sent',
    tags: TEST,
    args: {
        initialAnswers: { ...SUBMITTED_REFLECTION_ANSWERS, 'wrap-up': { rating: 4, worked: ['Clear structure'], concern: { choices: ['No'], description: '' } } },
        onSubmit: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('switch', { name: 'I did not record this session' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
        await pageTitle(canvas, 'How did each student do?');
        const iris = await openSection(canvas, 'Iris Calloway');
        await userEvent.click(iris.getByRole('checkbox', { name: 'Well-being concern' }));
        await userEvent.type(iris.getByRole('textbox', { name: 'What happened?' }), 'She was hungry.');
        await userEvent.click(iris.getByRole('checkbox', { name: 'No' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Wrap-up' }));
        await pageTitle(canvas, 'Wrap-up');
        const concern = canvas.getByRole('group', { name: /^Anything your supervisor should know about this session\?/ });
        await pickOption(concern, 'School staff behavior');
        await userEvent.type(canvas.getByRole('textbox', { name: 'What happened?' }), 'The lead tutor joined late.');
        await pickOption(concern, 'No');
        await seeSharedNotes(canvas.getByRole('group', { name: 'Notes you’re sharing' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));
        await confirmation(canvasElement);

        await expect(args.onSubmit).toHaveBeenCalledTimes(1);
        const [sent] = args.onSubmit.mock.calls[0];
        await expect(sent['session-information'].recording).toEqual({ state: 'not-recorded', percent: 0 });
        await expect(sent.students.concerns['iris-calloway']).toEqual({ choices: ['No'], description: '' });
        await expect(sent['wrap-up'].concern).toEqual({ choices: ['No'], description: '' });
        await expect(sent['wrap-up']).toMatchObject({ rating: 4, worked: ['Clear structure'] });
        await expect(JSON.stringify(sent)).not.toMatch(/hungry|joined late|uploaded/);
    },
};

/** An agent sets the control named `label` to `value`, as an assistant working beside the tutor does. */
const agentSets = (label, value) => createAgent().act({ steps: [{ ref: label, action: 'setValue', args: [value] }] });

/** An agent that answers a student's last question, or changes step, leaves a tutor who is typing where they are. */
export const StudentsAgentLeavesATypingTutor = {
    name: 'Test: an agent leaves a typing tutor on Students',
    tags: TEST,
    args: { initialScreen: 'students' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const header = await canvas.findByRole('button', { name: /^Iris Calloway/ });
        const note = within(await canvas.findByRole('region', { name: /^Iris Calloway/ })).getByRole('textbox', { name: /^Session note/ });
        await userEvent.clear(note);
        await userEvent.type(note, 'Iris asked');
        await agentSets('Goal progress this week', 'On track');
        await agentSets('Effort', 'Consistent');
        await agentSets('Anything your supervisor should know about Iris?', ['No']);
        await expect(await canvas.findByRole('checkbox', { name: 'No' })).toBeChecked();
        await expect(header).toHaveAttribute('aria-expanded', 'true');
        await userEvent.keyboard(' for more time.');
        await expect(note).toHaveValue('Iris asked for more time.');
        await expect(note).toHaveFocus();

        const moved = await agentSets('Reflection steps', 'session-information');
        await expect(moved.ok).toBe(false);
        await expect(JSON.stringify(moved)).toContain('typing');
        await expect(note).toHaveFocus();
    },
};

/** The same on Wrap-up. With nobody typing, the agent's last answer opens the next section as a tutor's does. */
export const WrapUpAgentLeavesATypingTutor = {
    name: 'Test: an agent leaves a typing tutor on Wrap-up',
    tags: TEST,
    args: { initialScreen: 'wrap-up' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const header = await canvas.findByRole('button', { name: /^Whole session/ });
        const question = 'Anything your supervisor should know about this session?';
        await userEvent.click(canvas.getByRole('radio', { name: 'Rate 5' }));
        await pickOption(canvas.getByRole('group', { name: /^What worked\?/ }), 'Other');
        const other = await canvas.findByRole('textbox', { name: 'Other, please specify' });
        await userEvent.type(other, 'Good');
        await agentSets(question, ['No']);
        await waitFor(() => expect(canvas.getByRole('checkbox', { name: 'No' })).toBeChecked());
        await expect(header).toHaveAttribute('aria-expanded', 'true');
        await userEvent.keyboard(' pace');
        await expect(other).toHaveValue('Good pace');

        await agentSets(question, []);
        await waitFor(() => expect(canvas.getByRole('checkbox', { name: 'No' })).not.toBeChecked());
        other.blur();
        await agentSets(question, ['No']);
        await waitFor(() => expect(header).toHaveAttribute('aria-expanded', 'false'));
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
    args: { initialScreen: 'wrap-up', initialAnswers: SUBMITTED_REFLECTION_ANSWERS, onSubmit: failsOnce() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const submit = await canvas.findByRole('button', { name: 'Submit' });
        await seeSharedNotes(await canvas.findByRole('group', { name: 'Notes you’re sharing' }));
        await userEvent.click(submit);
        await waitFor(() => expect(submit).toHaveAttribute('aria-busy', 'true'));
        await canvas.findByText('Your reflection didn’t submit');
        await expect(within(canvasElement.ownerDocument.body).queryByRole('dialog')).toBeNull();
        await userEvent.click(await canvas.findByRole('button', { name: 'Try again' }));
        await within(canvasElement.ownerDocument.body).findByRole('dialog', { name: 'Reflection submitted' });
        await expect(args.onSubmit).toHaveBeenCalledTimes(2);
    },
};
