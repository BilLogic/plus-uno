import { expect, userEvent, waitFor, within } from 'storybook/test';

import ReflectionFlow from './ReflectionFlow.jsx';
import { renderReflection } from './renderReflection.jsx';
import { answerSection, answerStudents, openSection } from './StudentsStep.play.js';

/**
 * Toolkit › Reflection › Students: this screen on its own, one story per state
 * the boards draw. A story opens the flow on the screen with `initialScreen`,
 * and can start from answers (`initialAnswers`) or with the gaps already
 * marked (`initialTried`). A story with a play is a test: `Students.test.jsx`
 * runs each one on jsdom, and the Storybook run in the browser.
 *
 * Run: npx vitest run --project=storybook design-system/src/flows/toolkit/reflection/Students.stories.jsx
 */
export default {
    title: 'Flows/Toolkit/Reflection/Students',
    component: ReflectionFlow,
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    render: renderReflection,
    args: { initialScreen: 'students' },
};

const IRIS = 'iris-calloway';
const MATEO = 'mateo-brandt';
const WREN = 'wren-haddad';
const TOBIAS = 'tobias-kerr';

/** Students answers from each student's `[progress, effort, concern]`, every follow-up already asked. */
const answered = (picks) => {
    const each = (at) => Object.fromEntries(
        Object.entries(picks).filter(([, answers]) => answers[at]).map(([id, answers]) => [id, answers[at]]),
    );
    return {
        progress: each(0),
        effort: each(1),
        concerns: each(2),
        followUps: Object.fromEntries(Object.keys(picks).map((id) => [id, { asked: true }])),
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

const pageTitle = (canvas, name) => canvas.findByRole('heading', { level: 1, name });

/** The gap summary over the step, found by its title. */
const gapSummary = async (canvas, title) => (await canvas.findByText(title)).closest('[role="alert"]');

/** 3.1 Students: one section per present or late student, the first open. */
export const Default = {};

/** 3.2 Students, middle: Iris answered and closed, Mateo open. */
export const Middle = {
    args: { initialAnswers: { students: answered(IRIS_DONE) } },
};

/**
 * 3.3 Students, errors: Next pressed with questions left. The summary names
 * each student with questions left, the open section marks each one in
 * place, and a summary link opens that student's section.
 */
export const Errors = {
    args: {
        initialAnswers: {
            students: { ...answered(IRIS_DONE), progress: { [IRIS]: { choice: 'Needs support' }, [MATEO]: { choice: 'Ahead of goal' } } },
        },
        initialTried: ['students'],
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const summary = await gapSummary(canvas, 'Fix 3 things to continue');
        await expect(within(summary).getAllByRole('link').map((link) => link.textContent)).toEqual([
            'Mateo: 2 questions left', 'Wren: 3 questions left', 'Tobias: 3 questions left',
        ]);
        const mateo = within(await canvas.findByRole('region', { name: /^Mateo Brandt/ }));
        await expect(mateo.getAllByText('Choose one')).toHaveLength(2);
        await expect(canvas.getByRole('button', { name: /^Wren Haddad/ })).toHaveAccessibleName(/3 left/);

        await userEvent.click(within(summary).getByRole('link', { name: 'Wren: 3 questions left' }));
        await waitFor(() => expect(canvas.getByRole('button', { name: /^Wren Haddad/ })).toHaveAttribute('aria-expanded', 'true'));
        await expect(within(await canvas.findByRole('region', { name: /^Wren Haddad/ })).getAllByText('Choose one')).toHaveLength(3);
    },
};

/** Errors: Other picked with no note. The note is asked for in place; once written, Next goes on. */
export const ErrorsOtherNote = {
    name: 'Errors: Other needs a note',
    args: {
        initialAnswers: {
            students: answered({ [IRIS]: [{ choice: 'Other', other: '' }, { choice: 'Gave up quickly' }, { choices: ['No'] }], ...OTHERS_DONE }),
        },
        initialTried: ['students'],
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await gapSummary(canvas, 'Fix 1 thing to continue')).toHaveTextContent('Iris: 1 question left');
        const iris = within(await canvas.findByRole('region', { name: /^Iris Calloway/ }));
        const note = iris.getByRole('textbox', { name: 'Other, please specify' });
        await expect(note).toBeInvalid();
        await expect(iris.getByText('Add a short note')).toBeInTheDocument();
        await userEvent.type(note, 'Switched to fractions halfway through.');
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Wrap-up' }));
        await pageTitle(canvas, 'Wrap-up');
    },
};

/** Errors: a concern raised with nothing said about it. What happened is asked for in place; once said, Next goes on. */
export const ErrorsConcernDescription = {
    name: 'Errors: a concern needs what happened',
    args: {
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
        await expect(await gapSummary(canvas, 'Fix 1 thing to continue')).toHaveTextContent('Iris: 1 question left');
        const iris = within(await canvas.findByRole('region', { name: /^Iris Calloway/ }));
        const what = iris.getByRole('textbox', { name: 'What happened?' });
        await expect(what).toBeInvalid();
        await expect(iris.getByText('Say what happened so Sam R. can follow up.')).toBeInTheDocument();
        await userEvent.type(what, "Said it's loud at home and she isn't sleeping.");
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Wrap-up' }));
        await pageTitle(canvas, 'Wrap-up');
    },
};

/** 3.4 Students, opened from Reflections: the same step, with the Sidebar's way back to Reflections. */
export const FromReflection = {
    name: 'From reflection',
    args: { from: 'reflections' },
};

/** Asks Tidy up to fix Iris's note, through its two named steps to the review. */
const tidyIrisNote = async (canvas) => {
    const iris = within(await canvas.findByRole('region', { name: /^Iris Calloway/ }));
    await userEvent.click(iris.getByRole('button', { name: 'Tidy up' }));
    await expect(iris.getByText('Reading your note', { selector: 'li' })).toBeInTheDocument();
    await iris.findByRole('group', { name: 'Session note, suggested changes' }, { timeout: 5000 });
    return iris;
};

/** 3.5 Students, Tidy up: the wording fixes marked in Iris's note, each to Keep or Undo. */
export const Tidy = {
    name: 'Tidy up',
    play: async ({ canvasElement }) => {
        const iris = await tidyIrisNote(within(canvasElement));
        await expect(iris.getByText('4 changes')).toBeInTheDocument();
        for (const change of ['Iris', 'word problems.', 'Got all 3 right, I think.', 'Needs more with 2-step.']) {
            await expect(iris.getByRole('button', { name: change })).toBeInTheDocument();
        }
    },
};

/** Tidy up, decided: one change kept, one undone, the rest kept together; the note reads as decided. */
export const TidyKeepAndUndo = {
    name: 'Tidy up: Keep and Undo',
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
export const TidyUndoAll = {
    name: 'Tidy up: Undo all',
    play: async ({ canvasElement }) => {
        const iris = await tidyIrisNote(within(canvasElement));
        await userEvent.click(iris.getByRole('button', { name: 'Undo all' }));
        await expect(await iris.findByRole('textbox', { name: /Session note/ }))
            .toHaveValue('iris quiet in wrd probs. paper?? got all 3 rt i think. needs more w/ 2 step');
    },
};

/**
 * 4.1 AI follow-up, thinking: Goal progress and Effort answered, so the AI
 * reads Iris's notes, reflections, a past transcript and a past recording in
 * turn; then its question (4.2) takes their place.
 */
export const AiThinking = {
    name: 'AI follow-up: thinking',
    args: {
        initialAnswers: { students: { progress: { [IRIS]: { choice: 'Needs support' } }, effort: { [IRIS]: { choice: 'Consistent' } } } },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const block = within(await canvas.findByRole('group', { name: 'AI question about Iris' }));
        await expect(block.getByText('Follow-up question')).toBeInTheDocument();
        await expect(block.getByText('Written for Iris')).toBeInTheDocument();
        await expect(block.getByText('Your notes on Iris')).toBeInTheDocument();
        await expect(block.queryByRole('textbox')).toBeNull();
        await block.findByText(
            'Iris has struggled with word problems for 3 sessions. What do you think is getting in her way?',
            {},
            { timeout: 15000 },
        );
    },
};

/** 4.2 AI follow-up, question: what it thought through behind a toggle, the question, and an optional answer. */
export const AiQuestion = {
    name: 'AI follow-up: question',
    args: {
        initialAnswers: { students: answered({ [IRIS]: [{ choice: 'Needs support' }, { choice: 'Consistent' }] }) },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const block = within(await canvas.findByRole('group', { name: 'AI question about Iris' }));
        await expect(block.getByRole('button', { name: 'Thought through 4 sources' })).toBeInTheDocument();
        const answer = block.getByRole('textbox', { name: /What do you think is getting in her way\? \(optional\)/ });
        await userEvent.type(answer, 'She writes it all out first, then runs out of time.');
        await expect(answer).toHaveValue('She writes it all out first, then runs out of time.');
    },
};

/**
 * The happy path: each section's Goal progress, Effort and supervisor question
 * answered in turn, each finished section opening the next, then Next: Wrap-up.
 */
export const EveryStudentAnswered = {
    name: 'Every student answered',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'How did each student do?');
        await expect(canvas.getByRole('button', { name: /^Iris Calloway/ })).toHaveAttribute('aria-expanded', 'true');
        await expect(canvas.queryByRole('button', { name: /^Lena Duarte/ }), 'an absent student has no section').toBeNull();

        await answerSection(await openSection(canvas, 'Iris Calloway'), { progress: 'Needs support', effort: 'Gave up quickly' });
        await expect(canvas.getByRole('button', { name: /^Mateo Brandt/ }), 'finishing a section opens the next').toHaveAttribute('aria-expanded', 'true');
        await expect(canvas.getByRole('button', { name: /^Iris Calloway/ })).toHaveAccessibleName(/Needs support · Gave up quickly · Partially engaged/);
        await answerSection(within(await canvas.findByRole('region', { name: /^Mateo Brandt/ })));
        await expect(canvas.getByRole('button', { name: /^Wren Haddad/ })).toHaveAttribute('aria-expanded', 'true');

        await answerStudents(canvas, ['Wren Haddad', 'Tobias Kerr']);
        // The follow-up questions are still being written, and unanswered: they never hold Next.
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Wrap-up' }));
        await pageTitle(canvas, 'Wrap-up');
    },
};
