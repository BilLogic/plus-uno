import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import TutorsPage from '@/flows/admin/tutors/TutorsPage.jsx';
import TutorRecordPage from '@/flows/admin/tutors/TutorRecordPage.jsx';
import { BEN_CARTER_RECORD } from '@/flows/admin/tutors/fixtures.js';
import LessonsPage from '@/flows/training/lessons/LessonsPage.jsx';
import LessonView from '@/flows/training/lessons/LessonView.jsx';
import { DRAWN_ANSWER, DRAWN_FEEDBACK_1, DRAWN_LESSON, DRAWN_QUESTION } from '@/flows/training/lessons/lessonFixtures.js';
import ReflectionFlow from '@/flows/toolkit/reflection/ReflectionFlow.jsx';
import RecordingUpload from '@/flows/toolkit/reflection/RecordingUploadSection.jsx';
import { SUBMITTED_REFLECTION_ANSWERS } from '@/flows/toolkit/reflection/ReflectionFlow.fixtures.js';
import { RECORDING_FILES } from '@/flows/toolkit/fixtures.js';
import { inTestRunner, pressAt, pressKey, tapAt } from '@/storybook-docs/lib/test-viewport.js';

/** When a step or a state changes under a person, focus goes to what took its place, never to nothing. */
export default {
    title: 'Components/Containers/Keeping focus through a step',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen' },
};

const onTitle = (canvas, name) => waitFor(() => expect(canvas.getByRole('heading', { level: 1, name })).toHaveFocus(), { timeout: 4000 });
/** Focus is on something drawn, inside the story. */
const somewhere = (canvasElement) => expect(canvasElement.contains(document.activeElement) && document.activeElement !== canvasElement).toBe(true);
const settled = () => new Promise((done) => setTimeout(done, 300));
const enter = async (button) => {
    button.focus();
    await userEvent.keyboard('{Enter}');
};

const Retrying = () => {
    const [status, setStatus] = useState('error');
    return <LessonsPage status={status} onRetry={() => { setStatus('loading'); setTimeout(() => setStatus('ready'), 400); }} />;
};

/** A real press by mouse, finger or Enter. */
const press = async (how, el) => {
    el.scrollIntoView({ block: 'nearest' });
    if (how === 'key') {
        el.focus();
        await pressKey('Enter');
        return;
    }
    const { left, top, width, height } = el.getBoundingClientRect();
    await (how === 'tap' ? tapAt : pressAt)(left + width / 2, top + height / 2);
};

const tryAgain = (how) => ({
    render: () => <div style={{ blockSize: '100vh' }}><Retrying /></div>,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        const canvas = within(canvasElement);
        await press(how, await canvas.findByRole('button', { name: 'Try again' }));
        await new Promise((done) => setTimeout(done, 600));
        await somewhere(canvasElement);
    },
});
export const TryAgainByMouse = tryAgain('mouse');
export const TryAgainByTouch = tryAgain('tap');
export const TryAgainByEnter = tryAgain('key');

export const ResetFilters = {
    render: () => <TutorsPage />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.type(await canvas.findByRole('searchbox'), 'nobody by this name');
        await userEvent.click((await canvas.findAllByRole('button', { name: 'Reset filters' })).at(-1));
        await settled();
        await somewhere(canvasElement);
    },
};

export const EditAndCancelARecord = {
    render: () => <TutorRecordPage tutor={BEN_CARTER_RECORD} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await enter(await canvas.findByRole('button', { name: 'Edit' }));
        await settled();
        await somewhere(canvasElement);
        await enter(await canvas.findByRole('button', { name: 'Cancel' }));
        await settled();
        await somewhere(canvasElement);
    },
};

const Failing = () => {
    const [status, setStatus] = useState('idle');
    return (
        <LessonView
            lesson={DRAWN_LESSON}
            question={DRAWN_QUESTION}
            defaultAnswer={DRAWN_ANSWER}
            feedbackStatus={status}
            onGetFeedback={() => { setStatus('reading'); setTimeout(() => setStatus('failed'), 300); }}
        />
    );
};

export const FeedbackFails = {
    render: () => <Failing />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await enter(await canvas.findByRole('button', { name: 'Get feedback' }));
        await waitFor(() => expect(canvas.getByRole('textbox')).toHaveFocus());
    },
};

const TwoQuestions = () => {
    const [section, setSection] = useState(DRAWN_LESSON.sections[0].id);
    const first = section === DRAWN_LESSON.sections[0].id;
    return (
        <LessonView
            lesson={{ ...DRAWN_LESSON, currentSectionId: section }}
            question={DRAWN_QUESTION}
            defaultAnswer={DRAWN_ANSWER}
            feedbackStatus={first ? 'rated' : 'idle'}
            feedback={first ? DRAWN_FEEDBACK_1 : null}
            rating={first ? 'helpful' : null}
            onNext={() => setSection(DRAWN_LESSON.sections[1].id)}
        />
    );
};

export const NextAfterRating = {
    render: () => <TwoQuestions />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await enter(await canvas.findByRole('button', { name: 'Next' }));
        await onTitle(canvas, DRAWN_LESSON.title);
        await settled();
        await onTitle(canvas, DRAWN_LESSON.title);
    },
};

/** Next, Back and a finished step in the tracker all land on the new step's title. */
export const ReflectionSteps = {
    render: () => <ReflectionFlow initialAnswers={SUBMITTED_REFLECTION_ANSWERS} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await enter(await canvas.findByRole('button', { name: 'Next: Students' }));
        await onTitle(canvas, 'How did each student do?');
        await enter(await canvas.findByRole('button', { name: 'Back' }));
        await onTitle(canvas, 'Session information');
        await userEvent.click(await canvas.findByRole('button', { name: /Students/ , current: false }));
        await onTitle(canvas, 'How did each student do?');
    },
};


const Upload = ({ state }) => {
    const [recording, setRecording] = useState({ state, percent: 100 });
    return <RecordingUpload files={RECORDING_FILES} recording={recording} onChange={setRecording} />;
};

export const RetryAFile = {
    render: () => <Upload state="failed" />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await enter(await canvas.findByRole('button', { name: /Retry/ }));
        await settled();
        await somewhere(canvasElement);
    },
};

export const RemoveAFile = {
    render: () => <Upload state="uploaded" />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await enter((await canvas.findAllByRole('button', { name: /Remove/ }))[0]);
        await settled();
        await somewhere(canvasElement);
    },
};

/** An agent's press is a click that moves no focus: someone typing elsewhere stays where they are. */
export const PressedForSomeoneElsewhere = {
    render: () => (
        <>
            <input aria-label="Elsewhere" />
            <ReflectionFlow initialAnswers={SUBMITTED_REFLECTION_ANSWERS} />
        </>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const elsewhere = canvas.getByRole('textbox', { name: 'Elsewhere' });
        const title = (name) => canvas.findByRole('heading', { level: 1, name });
        for (const [button, step] of [['Next: Students', 'How did each student do?'], ['Back', 'Session information']]) {
            const press = await canvas.findByRole('button', { name: button });
            elsewhere.focus();
            press.click();
            await title(step);
            await settled();
            await expect(elsewhere).toHaveFocus();
        }
    },
};
