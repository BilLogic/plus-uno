import { expect, userEvent, waitFor, within } from 'storybook/test';

import { REFLECTION_SESSION } from '../fixtures.js';
import ReflectionFlow from './ReflectionFlow.jsx';
import { renderReflection } from './renderReflection.jsx';
import { answerSessionInformation } from './SessionInformationStep.play.js';
import { answerStudents } from './StudentsStep.play.js';
import { ROSTER_CHANGES } from './WrapUpStep.fixtures.js';
import { answerWrapUp } from './WrapUpStep.play.js';

/**
 * Toolkit › Reflection › Wrap-up: this screen on its own, one story per state
 * the boards draw. A story opens the flow on the screen with `initialScreen`,
 * and can start from answers (`initialAnswers`) or with the gaps already
 * marked (`initialTried`). A story with a play is a test: `WrapUp.test.jsx`
 * runs each one on jsdom, and the Storybook run in the browser.
 *
 * Run: npx vitest run --project=storybook design-system/src/flows/toolkit/reflection/WrapUp.stories.jsx
 */
export default {
    title: 'Flows/Toolkit/Reflection/Wrap-up',
    component: ReflectionFlow,
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    render: renderReflection,
    args: { initialScreen: 'wrap-up' },
};

/** Board 5.1: every student done, Whole session open, nothing answered. */
export const Default = {};

/** The whole-session answers boards 5.2 and 5.3 start from: rated 2, Tech friction, nothing for the supervisor. */
const RATED_TWO = { rating: 2, better: ['Tech friction'], concern: { choices: ['No'], description: '' } };
/** A finished Whole session, for the states past it. */
const SESSION_DONE = { rating: 4, worked: ['Clear structure'], concern: { choices: ['No'], description: '' } };

/** Board 5.2: rated 2 with Tech friction, so the AI follow-up question is asked. */
export const AnsweredWithAiQuestion = {
    name: 'Answered, with AI question',
    args: { initialAnswers: { 'wrap-up': RATED_TWO } },
};

/** Board 5.3: the same answers, with the periodic Form feedback under You. */
export const WithFormFeedback = {
    name: 'With form feedback',
    args: { session: { ...REFLECTION_SESSION, formFeedbackDue: true }, initialAnswers: { 'wrap-up': RATED_TWO } },
};

const pageTitle = (canvas, name) => canvas.findByRole('heading', { level: 1, name });
const group = (canvas, name) => canvas.findByRole('group', { name });

/** Board 5.4: the roster changes sent during the session, Pending and Saved, between Whole session and You. */
export const RosterChangesYouSent = {
    name: 'Roster changes you sent',
    args: { session: { ...REFLECTION_SESSION, rosterChanges: ROSTER_CHANGES } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const header = await canvas.findByRole('button', { name: /Roster changes you sent/ });
        await expect(header).toHaveTextContent('Optional · 2 today');
        await userEvent.click(header);
        const list = await canvas.findByRole('list', { name: 'Roster changes' });
        const [move, name] = within(list).getAllByRole('listitem');
        await expect(move).toHaveTextContent("Lena Duarte");
        await expect(move).toHaveTextContent('Pending');
        await expect(within(move).getByRole('button', { name: 'Withdraw' })).toBeInTheDocument();
        await expect(name).toHaveTextContent('Saved');
        await expect(within(name).getByRole('button', { name: 'Undo' })).toBeInTheDocument();
        await expect(canvas.getByText('Sam R. decides on each one. Nothing here changes when you submit or exit.')).toBeInTheDocument();
    },
};

/** Rated 2 with Tech friction picked: the AI follow-up question joins Whole session. Rests on the question. */
export const AiFollowUpOnTechFriction = {
    name: 'AI follow-up on Tech friction',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('radio', { name: 'Rate 2' }));
        await expect(canvas.queryByRole('group', { name: 'AI question about this session' }), 'no question before Tech friction').toBeNull();
        const better = await group(canvas, /^What could be better\?/);
        await userEvent.click(within(better).getByRole('checkbox', { name: 'Tech friction' }));
        const ai = await group(canvas, 'AI question about this session');
        await expect(ai).toHaveTextContent('Tech friction has come up in your last 2 sessions. What do you think keeps getting in the way?');
        await expect(ai).toHaveTextContent('Written for this session');
    },
};

/** A walk past the AI question: re-rating above 3 takes it away again. */
export const AiFollowUpLeavesAboveThree = {
    name: 'AI follow-up leaves above 3',
    args: { initialAnswers: { 'wrap-up': { rating: 2, better: ['Tech friction'] } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await group(canvas, 'AI question about this session');
        await userEvent.click(canvas.getByRole('radio', { name: 'Rate 4' }));
        await waitFor(() => expect(canvas.queryByRole('group', { name: 'AI question about this session' }), 'a rating of 4 asks no AI question').toBeNull());
    },
};

/** A changed rating folds to the picks it asks for: what could be better at 2 leaves the summary at 4. */
export const SummaryFollowsTheRating = {
    name: 'Summary follows the rating',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('radio', { name: 'Rate 2' }));
        await userEvent.click(within(await group(canvas, /^What could be better\?/)).getByRole('checkbox', { name: 'Tech friction' }));
        await userEvent.click(canvas.getByRole('radio', { name: 'Rate 4' }));
        await userEvent.click(within(await group(canvas, /^What worked\?/)).getByRole('checkbox', { name: 'Clear structure' }));
        await userEvent.click(within(await group(canvas, /^Anything your supervisor should know about this session\?/)).getByRole('checkbox', { name: 'No' }));
        const header = canvas.getByRole('button', { name: /Whole session/ });
        await waitFor(() => expect(header).toHaveTextContent('4 of 5 · Clear structure'));
        await expect(header, 'a pick under a question the rating no longer asks is not shown').not.toHaveTextContent('Tech friction');
    },
};

/** Submit with nothing answered: the rating and the supervisor question are marked in place. */
export const UnansweredOnSubmit = {
    name: 'Unanswered on submit',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Submit' }));
        await expect(await canvas.findByRole('link', { name: 'Whole session: 3 questions left' })).toBeInTheDocument();
        await expect(await group(canvas, 'How did it go?')).toHaveTextContent('Choose one');
        await expect(await group(canvas, /^Anything your supervisor should know about this session\?/)).toHaveTextContent('Select at least one option.');
        await expect(canvas.queryByRole('dialog', { name: 'Reflection submitted' })).toBeNull();
    },
};

/** Rated 4 with no follow-up picked: What worked and the supervisor question are marked. */
export const FollowUpUnansweredOnSubmit = {
    name: 'Rated, follow-up unanswered on submit',
    args: { initialAnswers: { 'wrap-up': { rating: 4 } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Submit' }));
        await expect(await canvas.findByRole('link', { name: 'Whole session: 2 questions left' })).toBeInTheDocument();
        await expect(await group(canvas, /^What worked\?/)).toHaveTextContent('Select at least one option.');
        await expect(await group(canvas, 'How did it go?')).not.toHaveTextContent('Choose one');
    },
};

/** A concern for the supervisor needs "What happened?" before Submit goes on. */
export const ConcernNeedsWhatHappened = {
    name: 'Concern needs what happened',
    args: { initialAnswers: { 'wrap-up': { ...SESSION_DONE, concern: { choices: ['Lead tutor joined late'], description: '' } } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Submit' }));
        await expect(await canvas.findByRole('link', { name: 'Whole session: 1 question left' })).toBeInTheDocument();
        await expect(await canvas.findByText('Say what happened so Sam R. can follow up.')).toBeInTheDocument();
        await expect(canvas.getByRole('textbox', { name: 'What happened?' })).toHaveAttribute('aria-invalid', 'true');
    },
};

/** Other picked under You with no note: Submit opens You with the note marked. Rests on the marked note. */
export const OtherNeedsANote = {
    name: 'Other needs a note',
    args: { initialAnswers: { 'wrap-up': { ...SESSION_DONE, improve: ['Other'] } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Submit' }));
        await expect(await canvas.findByRole('link', { name: 'You: add a short note for Other' })).toBeInTheDocument();
        await expect(await canvas.findByText('Add a short note')).toBeInTheDocument();
        await expect(canvas.getByRole('textbox', { name: 'Other, please specify' })).toHaveAttribute('aria-invalid', 'true');
    },
};

/** A walk past the gap: with its section closed, the gap summary's link opens it again. */
export const GapLinkOpensItsSection = {
    name: 'Gap link opens its section',
    args: { initialAnswers: { 'wrap-up': { ...SESSION_DONE, improve: ['Other'] } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Submit' }));
        const link = await canvas.findByRole('link', { name: 'You: add a short note for Other' });
        await userEvent.click(canvas.getByRole('button', { name: /^You/ }));
        await waitFor(() => expect(canvas.queryByRole('textbox', { name: 'Other, please specify' })).toBeNull());
        await userEvent.click(link);
        await expect(await canvas.findByRole('textbox', { name: 'Other, please specify' }), 'the summary link opens the section with the gap').toBeInTheDocument();
    },
};

/** Form feedback asked and its 1 to 5 scale left blank: the scale is marked "Choose one". */
export const FormFeedbackUnansweredOnSubmit = {
    name: 'Form feedback unanswered on submit',
    args: { session: { ...REFLECTION_SESSION, formFeedbackDue: true }, initialAnswers: { 'wrap-up': SESSION_DONE } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Submit' }));
        await expect(await canvas.findByRole('link', { name: 'Form feedback: 1 question left' })).toBeInTheDocument();
        await expect(await group(canvas, 'On a scale from 1–5, how intuitive did you find the reflection form?')).toHaveTextContent('Choose one');
        await expect(canvas.queryByRole('dialog', { name: 'Reflection submitted' })).toBeNull();
    },
};

/**
 * The step's happy path: the earlier steps answered through their own
 * helpers, then the whole-session questions, then Submit opens the
 * confirmation. Edit reflection returns to the form with the answers kept.
 */
export const SubmitReachesConfirmation = {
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
        await userEvent.click(within(confirmation).getByRole('button', { name: 'Edit reflection' }));

        await waitFor(() => expect(canvas.queryByRole('dialog', { name: 'Reflection submitted' })).toBeNull());
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Submit' }), 'focus returns to Submit').toHaveFocus());
        await pageTitle(canvas, 'Wrap-up');
        await userEvent.click(canvas.getByRole('button', { name: /Whole session/ }));
        await expect(await canvas.findByRole('radio', { name: 'Rate 4' }), 'the answers are kept').toBeChecked();
    },
};
