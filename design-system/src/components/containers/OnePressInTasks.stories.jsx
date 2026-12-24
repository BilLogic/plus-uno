import React from 'react';
import { expect, fn, waitFor, within } from 'storybook/test';

import FeedbackPage from '@/flows/toolkit/feedback/FeedbackPage.jsx';
import { ROSTER_OUTCOMES } from '@/flows/toolkit/fixtures.js';
import NoShowFlow from '@/flows/toolkit/no-show/NoShowFlow.jsx';
import ReflectionFlow from '@/flows/toolkit/reflection/ReflectionFlow.jsx';
import { SUBMITTED_REFLECTION_ANSWERS } from '@/flows/toolkit/reflection/ReflectionFlow.fixtures.js';
import ReportFlow from '@/flows/toolkit/report/ReportFlow.jsx';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { JOURNEY_LESSONS, SKILL_GROUPS } from '@/flows/training/lessons/fixtures.js';
import LessonsFlow from '@/flows/training/lessons/LessonsFlow.jsx';
import { DRAWN_ANSWER, JOURNEY_LESSON_CONTENT } from '@/flows/training/lessons/lessonFixtures.js';
import { HELPING_STUDENTS, PROFILE_LIVE } from '@/flows/training/onboarding/moduleFixtures.js';
import { stepsOf } from '@/flows/training/onboarding/moduleSteps.js';
import OnboardingModuleView from '@/flows/training/onboarding/OnboardingModuleView.jsx';
import { newPress } from '@/storybook-docs/lib/new-press.js';
import { inTestRunner, pressAt, pressKey, pressTwice, tapAt } from '@/storybook-docs/lib/test-viewport.js';

/**
 * One press does one thing where a press moves a task on: a step, a stage or a
 * form's confirmation. The button for the next step comes to the same place, or
 * takes focus, and the rest of a double press never lands on it. The presses are
 * real ones. `Components/Containers/One press` has the rule on each component.
 */
export default {
    title: 'Components/Containers/One press in a task',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
};

const page = () => within(document.body);
const center = (el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return [left + width / 2, top + height / 2];
};
const button = (name) => page().findByRole('button', { name });
const title = (name) => page().findByRole('heading', { level: 1, name });
const step = (name) => page().findByRole('heading', { level: 2, name });

/** One press, on its own. */
const press = async (how, el) => {
    el.scrollIntoView({ block: 'nearest' });
    await newPress();
    if (how === 'key') {
        el.focus();
        await pressKey('Enter');
    } else await (how === 'tap' ? tapAt : pressAt)(...center(el));
};
/** Two presses 150 ms apart where `el` is, then time for anything they started. */
const twice = async (how, el) => {
    el.scrollIntoView({ block: 'nearest' });
    await newPress();
    if (how === 'key') el.focus();
    await pressTwice(how, 150, ...center(el));
    await newPress();
};

/** One story for each hand. */
const story = (how, screen, act) => ({
    render: () => <div style={{ blockSize: '100vh' }}>{screen}</div>,
    play: async () => {
        if (!inTestRunner()) return;
        await act(how);
    },
});

// --- The live session ---

const session = (props) => <SessionFlow initialStage="work-with-students" {...props} />;

const stageNext = (how) => story(how, session({ initialStage: 'get-ready' }), async () => {
    await twice(how, await button('Next: Work with students'));
    await expect(await title('Work with students'), 'one stage on').toBeVisible();
});
export const NextStageByMouse = stageNext('mouse');
export const NextStageByTouch = stageNext('tap');
export const NextStageByEnter = stageNext('key');

/** Mr. Okafor's session is on Work with students, and the menu draws it over the Get ready row. */
const pickSession = (how) => story(how, session({ initialStage: 'get-ready' }), async () => {
    const pick = async (name) => {
        await press(how, await button(/^Switch session: /));
        return page().findByRole('menuitem', { name });
    };
    await press(how, await pick(/^Mr\. Okafor/));
    await press(how, await button('Next: Work with students'));
    await press(how, await pick(/^Ms\. Whitaker/));
    await expect(await title('Get ready')).toBeVisible();
    await twice(how, await pick(/^Mr\. Okafor/));
    await expect(await button(/^Switch session: Mr\. Okafor/)).toBeVisible();
    await expect(await title('Work with students'), 'it opens where it was left').toBeVisible();
});
export const SwitchSessionByMouse = pickSession('mouse');
export const SwitchSessionByTouch = pickSession('tap');
export const SwitchSessionByEnter = pickSession('key');

const dismiss = (how) => story(how, session({ outcomes: ROSTER_OUTCOMES }), async () => {
    const [first] = await page().findAllByRole('button', { name: 'Dismiss' });
    // The messages are still moving into place when the button appears: press once nothing is moving.
    await waitFor(() => expect(document.getAnimations().filter((a) => a.playState === 'running'), 'the messages have arrived').toHaveLength(0), { timeout: 5000 });
    // On a busy runner the browser can drop a press sent before the page has drawn: nothing at all reaches it.
    // Only then is the press sent again, and a failure says what did arrive.
    const seen = [];
    const note = (event) => seen.push(`${event.type}:${event.target.closest?.('button')?.textContent.trim() || event.target.tagName}`);
    const types = ['pointerdown', 'click'];
    types.forEach((type) => window.addEventListener(type, note, true));
    await twice(how, first);
    if (seen.length === 0) await twice(how, first);
    types.forEach((type) => window.removeEventListener(type, note, true));
    expect(page().getAllByRole('button', { name: 'Dismiss' }), `the other decision is still there to read (the page got: ${seen.join(', ') || 'nothing'})`).toHaveLength(ROSTER_OUTCOMES.length - 1);
});
export const DismissByMouse = dismiss('mouse');
export const DismissByTouch = dismiss('tap');
export const DismissByEnter = dismiss('key');

const onFinishGoalCheckin = fn(() => Promise.resolve());
const PROGRESS = 'How many skills will you finish each week?';
/** Opens a student's goal check-in, ready for its first question's buttons. */
const checkin = (how, name, act) => story(how, session({ onFinishGoalCheckin }), async () => {
    onFinishGoalCheckin.mockClear();
    await press(how, await button(`Notes and goals, ${name}`));
    await act(await button('Start goal check-in'));
});

const startCheckin = (how) => checkin(how, 'Iris Calloway', async (start) => {
    await twice(how, start);
    await expect(await step(PROGRESS), 'the first question is there to answer').toBeVisible();
});
export const StartCheckInByMouse = startCheckin('mouse');
export const StartCheckInByTouch = startCheckin('tap');
export const StartCheckInByEnter = startCheckin('key');

/** Tobias has two questions, so Finish goal check-in takes Next's place. */
const nextQuestion = (how) => checkin(how, 'Tobias Kerr', async (start) => {
    await press(how, start);
    await twice(how, await button('Next'));
    expect(onFinishGoalCheckin, 'nothing is saved').not.toHaveBeenCalled();
    const finish = await button('Finish goal check-in');
    await press(how, finish);
    await waitFor(() => expect(onFinishGoalCheckin, 'a press after that saves').toHaveBeenCalledOnce());
});
export const NextQuestionByMouse = nextQuestion('mouse');
export const NextQuestionByTouch = nextQuestion('tap');
export const NextQuestionByEnter = nextQuestion('key');

const backAQuestion = (how) => checkin(how, 'Iris Calloway', async (start) => {
    await press(how, start);
    await press(how, await button('Next'));
    await twice(how, await button('Back'));
    await expect(await step(PROGRESS), 'one question back, still in the check-in').toBeVisible();
});
export const BackAQuestionByMouse = backAQuestion('mouse');
export const BackAQuestionByTouch = backAQuestion('tap');
export const BackAQuestionByEnter = backAQuestion('key');

/** Leaving puts focus on Start goal check-in. */
const leaveCheckin = (how, leave) => checkin(how, 'Iris Calloway', async (start) => {
    await press(how, start);
    await twice(how, await button(leave));
    expect(page().queryByRole('button', { name: 'Close check-in' }), 'the check-in is closed').toBeNull();
    await expect(await button('Start goal check-in'), 'and the student is still open').toHaveFocus();
});
export const BackOutByMouse = leaveCheckin('mouse', 'Back');
export const BackOutByTouch = leaveCheckin('tap', 'Back');
export const BackOutByEnter = leaveCheckin('key', 'Back');
export const CloseCheckInByMouse = leaveCheckin('mouse', 'Close check-in');
export const CloseCheckInByTouch = leaveCheckin('tap', 'Close check-in');
export const CloseCheckInByEnter = leaveCheckin('key', 'Close check-in');

// --- Reflections ---

const onLeave = fn();
/** Submit sends the form once, and its confirmation stays until it is answered. */
const submit = (how, screen, confirmation, wayBack) => story(how, screen, async () => {
    onLeave.mockClear();
    await twice(how, await button('Submit'));
    await expect(await page().findByRole('dialog', { name: confirmation }), 'the confirmation can be read').toBeVisible();
    expect(onLeave).not.toHaveBeenCalled();
    await press(how, await button(wayBack));
    expect(onLeave, 'a press after that leaves').toHaveBeenCalledOnce();
});

const missed = (how) => submit(how, <NoShowFlow initialAnswers={{ reason: 'Family emergency' }} onLeave={onLeave} />, 'Sent to Sam R.', 'Back to reflections');
export const MissedSessionByMouse = missed('mouse');
export const MissedSessionByTouch = missed('tap');
export const MissedSessionByEnter = missed('key');

const REPORT = { reasons: ['Technical difficulties'], whatHappened: 'Zoom would not open for anyone.', hasRecording: 'no' };
const report = (how) => submit(how, <ReportFlow initialAnswers={REPORT} onLeave={onLeave} />, 'Report sent', 'Back to reflections');
export const ReportByMouse = report('mouse');
export const ReportByTouch = report('tap');
export const ReportByEnter = report('key');

const answered = (props) => <ReflectionFlow initialAnswers={SUBMITTED_REFLECTION_ANSWERS} onLeave={onLeave} {...props} />;
const reflection = (how) => submit(how, answered({ initialScreen: 'wrap-up' }), 'Reflection submitted', 'Back to sessions');
export const ReflectionByMouse = reflection('mouse');
export const ReflectionByTouch = reflection('tap');
export const ReflectionByEnter = reflection('key');

/** Every answer is in, so the last step's Submit would send it. */
const lastStep = (how) => story(how, answered({ initialScreen: 'students' }), async () => {
    await twice(how, await button('Next: Wrap-up'));
    expect(page().queryByRole('dialog', { name: 'Reflection submitted' }), 'nothing is submitted').toBeNull();
    await expect(await title('Wrap-up'), 'the last step is there to read').toBeVisible();
    await expect(await button('Submit'), 'focus stays on the button at the foot').toHaveFocus();
});
export const LastStepByMouse = lastStep('mouse');
export const LastStepByTouch = lastStep('tap');
export const LastStepByEnter = lastStep('key');

/** Students has a Back too, so the second half would leave it for Session information. */
const backAStep = (how) => story(how, answered({ initialScreen: 'wrap-up' }), async () => {
    await twice(how, await button('Back'));
    await expect(await title('How did each student do?'), 'one step back').toBeVisible();
    await expect(await button('Back'), 'focus stays on Back').toHaveFocus();
});
export const BackAStepByMouse = backAStep('mouse');
export const BackAStepByTouch = backAStep('tap');
export const BackAStepByEnter = backAStep('key');

const editReflection = (how) => story(how, answered({ readOnly: true, initialScreen: 'students' }), async () => {
    await twice(how, await button('Edit reflection'));
    await expect(await button('Next: Wrap-up'), 'the same step, now editable').toBeVisible();
    await expect(await title('How did each student do?')).toBeVisible();
});
export const EditReflectionByMouse = editReflection('mouse');
export const EditReflectionByTouch = editReflection('tap');
export const EditReflectionByEnter = editReflection('key');

const onReply = fn();
const sendReply = (how) => story(how, <FeedbackPage state="current" onReply={onReply} />, async () => {
    onReply.mockClear();
    await press(how, await button(/Plan one step/));
    await press(how, await button('Reply'));
    (await page().findByRole('textbox', { name: 'Reply to Sam R.' })).focus();
    await pressKey('O');
    await pressKey('k');
    await twice(how, await button('Send reply'));
    expect(onReply, 'sent once').toHaveBeenCalledOnce();
    expect(page().queryByRole('textbox', { name: 'Reply to Sam R.' }), 'no second, empty reply').toBeNull();
    await expect(await button('Reply')).toHaveFocus();
});
export const SendReplyByMouse = sendReply('mouse');
export const SendReplyByTouch = sendReply('tap');
export const SendReplyByEnter = sendReply('key');

// --- Lessons and onboarding modules ---

const lesson = (how) => story(how, <LessonsFlow lessons={JOURNEY_LESSONS} groups={SKILL_GROUPS} lessonContent={JOURNEY_LESSON_CONTENT} defaultAnswer={DRAWN_ANSWER} />, async () => {
    await press(how, await button('Resume'));
    await press(how, await button(/^Why motivation dips/));
    await twice(how, await button('Next'));
    await expect(await step('Value and expectancy'), 'one section on').toBeVisible();
    await press(how, await button('Next'));
    await expect(await step(/^Try it: “Why/), 'a press after that goes on').toBeVisible();
});
export const NextSectionByMouse = lesson('mouse');
export const NextSectionByTouch = lesson('tap');
export const NextSectionByEnter = lesson('key');

/** The lesson opens on Try it, and the section before has a Back too. */
const backASection = (how) => story(how, <LessonsFlow lessons={JOURNEY_LESSONS} groups={SKILL_GROUPS} lessonContent={JOURNEY_LESSON_CONTENT} defaultAnswer={DRAWN_ANSWER} />, async () => {
    await press(how, await button('Resume'));
    await twice(how, await button('Back'));
    await expect(await step('Value and expectancy'), 'one section back').toBeVisible();
});
export const BackASectionByMouse = backASection('mouse');
export const BackASectionByTouch = backASection('tap');
export const BackASectionByEnter = backASection('key');

const moduleStep = (how) => story(how, <OnboardingModuleView module={HELPING_STUDENTS} profile={PROFILE_LIVE} />, async () => {
    await press(how, await button('Start module'));
    await twice(how, await button('Next'));
    await expect(await step('Getting started'), 'one section on').toBeVisible();
});
export const NextModuleStepByMouse = moduleStep('mouse');
export const NextModuleStepByTouch = moduleStep('tap');
export const NextModuleStepByEnter = moduleStep('key');

/** Getting started and the section before it both have Back. */
const backAModuleStep = (how) => story(how, <OnboardingModuleView module={HELPING_STUDENTS} profile={PROFILE_LIVE} />, async () => {
    await press(how, await button('Start module'));
    await press(how, await button('Next'));
    await twice(how, await button('Back'));
    await expect(await step('Before students join'), 'one section back').toBeVisible();
});
export const BackAModuleStepByMouse = backAModuleStep('mouse');
export const BackAModuleStepByTouch = backAModuleStep('tap');
export const BackAModuleStepByEnter = backAModuleStep('key');

const onStartNextModule = fn();
/** Every step was done before, so Reflect is open. */
const DONE = stepsOf(HELPING_STUDENTS).map(({ id }) => id);
const finishModule = (how) => story(how, <OnboardingModuleView module={HELPING_STUDENTS} profile={PROFILE_LIVE} doneIds={DONE} initialReflection="I will check on quiet students first." onStartNextModule={onStartNextModule} />, async () => {
    onStartNextModule.mockClear();
    await press(how, await button(/^Reflect/));
    await twice(how, await button('Finish module'));
    await expect(await step('Module done'), 'Module done can be read').toBeVisible();
    expect(onStartNextModule).not.toHaveBeenCalled();
});
export const FinishModuleByMouse = finishModule('mouse');
export const FinishModuleByTouch = finishModule('tap');
export const FinishModuleByEnter = finishModule('key');
