import { expect, userEvent, waitFor, within } from 'storybook/test';

import { REFLECTION_SESSION } from '../fixtures.js';
import ReflectionFlow from './ReflectionFlow.jsx';
import { renderReflection } from './renderReflection.jsx';
import SessionInformationStep from './SessionInformationStep.jsx';
import { followUpFor } from './StudentsStep.fixtures.js';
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

/** A test story: runs in the test suites, hidden from the sidebar. */
const TEST = ['!dev'];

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

const pageTitle = (canvas, name) => canvas.findByRole('heading', { level: 1, name });

/** The gap summary's title, and its links to each student with questions left. */
const gapLinks = async (canvas, title) => {
    await canvas.findByRole('heading', { name: title });
    return canvas.getAllByRole('link', { name: /questions? left$/ }).map((link) => link.textContent);
};

/** A student's section header. */
const trigger = (canvas, name) => canvas.getByRole('button', { name: new RegExp(`^${name}`) });

/** 3.1 Students: one section per present or late student, the first open. */
export const Default = {};

/** 3.2 Students, middle: Iris answered and closed, Mateo open. */
export const Middle = {
    args: { initialAnswers: { students: answered(IRIS_DONE) } },
};

/**
 * 3.3 Students, errors: Next pressed with questions left. The summary names
 * each student with questions left and the open section marks each one in
 * place. `Students.test.jsx` follows a summary link from here.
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
        await expect(await gapLinks(canvas, 'Fix 1 thing to continue')).toEqual(['Iris: 1 question left']);
        const iris = within(await canvas.findByRole('region', { name: /^Iris Calloway/ }));
        const note = iris.getByRole('textbox', { name: 'Other, please specify' });
        await expect(note).toBeInvalid();
        await expect(iris.getByText('Add a short note')).toBeInTheDocument();
    },
};

/** Errors: a concern raised with nothing said about it, what happened asked for in place. `Students.test.jsx` says it and goes on. */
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
        await expect(await gapLinks(canvas, 'Fix 1 thing to continue')).toEqual(['Iris: 1 question left']);
        const iris = within(await canvas.findByRole('region', { name: /^Iris Calloway/ }));
        const what = iris.getByRole('textbox', { name: 'What happened?' });
        await expect(what).toBeInvalid();
        await expect(iris.getByText('Say what happened so Sam R. can follow up.')).toBeInTheDocument();
    },
};

/** 3.4 Students, opened from Reflections: the same step, with the Sidebar's way back to Reflections. */
export const FromReflection = {
    name: 'From reflection',
    args: { from: 'reflections' },
};

/**
 * A submitted reflection's answers, all three steps complete as board 3.6
 * holds them: the recording uploaded, every student answered, and Wrap-up
 * rated 2 with Tech friction and nothing for the supervisor.
 */
const SUBMITTED_ANSWERS = {
    [SessionInformationStep.id]: {
        ...SessionInformationStep.initialAnswers(REFLECTION_SESSION),
        recording: { state: 'uploaded', percent: 100 },
    },
    students: answered({ ...IRIS_DONE, ...OTHERS_DONE }),
    'wrap-up': { rating: 2, better: ['Tech friction'], concern: { choices: ['No'], description: '' } },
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
export const View = {
    name: 'View a submitted reflection',
    args: {
        from: 'reflections',
        readOnly: true,
        initialAnswers: SUBMITTED_ANSWERS,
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
            ['Goal progress this week', 'Needs support'],
            ['Effort', 'Gave up quickly'],
            ['Anything your supervisor should know about Iris?', 'No'],
        ]) {
            await expect(factValue(iris, label), label).toHaveTextContent(value);
        }
        await expect(factValue(iris, 'Engagement')).toHaveTextContent('Partially engaged');
        await expect(factValue(iris, 'Session note')).toHaveTextContent('3:52 PM');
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
        await expect(trackerNav.querySelectorAll('.plus-progress-tracker__icon--visited'), 'all three steps are done').toHaveLength(3);
        const footer = within(canvas.getByRole('group', { name: 'Reflection actions' }));
        await expect(footer.getAllByRole('button').map((button) => button.textContent)).toEqual(['Edit reflection']);
        await expect(footer.queryByRole('link', { name: 'Save and exit' })).toBeNull();
        await expect(footer.getByRole('status')).toHaveTextContent('Saved');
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
const TIDY_ARGS = { initialAnswers: { students: { progress: { [IRIS]: { choice: 'Needs support' } } } } };

/**
 * 3.5 Students, Tidy up: the wording fixes marked in Iris's note, each to Keep
 * or Undo. The board groups "hermione, wrd probs." as one change, 3 in all;
 * the note cleanup counts each change on its own, 4.
 */
export const Tidy = {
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
export const TidyKeepAndUndo = {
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
export const TidyUndoAll = {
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
export const AiThinking = {
    name: 'AI follow-up: thinking',
    args: {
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
export const AiQuestion = {
    name: 'AI follow-up: question',
    args: {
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
 * header, then Next: Wrap-up. Moving through Effort with the arrow keys
 * chooses without moving on.
 */
export const EveryStudentAnswered = {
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
export const OptionTipFollowsFocus = {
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
