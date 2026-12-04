import SessionInformationStep from './SessionInformationStep.jsx';
import StudentsStep from './StudentsStep.jsx';
import WrapUpStep from './WrapUpStep.jsx';

/**
 * The Reflection flow's three steps, in order. The shell (`ReflectionFlow.jsx`)
 * reads only this list; each step lives in its own file and owns everything
 * inside its page body, so a step changes without touching the shell.
 *
 * A step is a plain object:
 *
 * - `id` — the step's key: its slot in the flow's answers, and its screen id.
 * - `label` — its name in the stepper ("Students"); the button that leads to
 *   it reads "Next: <label>".
 * - `title` — the page's one h1 while the step shows.
 * - `help` — the line under the title, or an empty string for none.
 * - `initialAnswers(session)` — optional: the step's answers before the tutor
 *   touches anything, such as attendance carried over from the session.
 *   Without it the step starts from `{}`.
 * - `Screen` — the step's page body. It receives:
 *     - `session`: the session fixture (`../fixtures.js`), read-only;
 *     - `answers`: this step's answers;
 *     - `onAnswersChange(next)`: replaces this step's answers with `next`;
 *     - `flowAnswers`: every step's answers by step id, read-only, for a step
 *       that depends on an earlier one (Students reads who attended);
 *     - `showErrors`: true once Next or Submit was pressed with gaps, so the
 *       Screen marks each gap in place.
 * - `validate(answers, { session, flowAnswers })` — the gaps that keep the
 *   tutor on this step, as a list of keys the Screen understands; an empty
 *   list lets Next (or Submit, on the last step) go on.
 *
 * The whole-flow test (`Reflection.stories.jsx`, Whole flow) answers each step
 * through its `<Step>.play.js` helper, so a step that adds required answers
 * fills them there, by acting on its own visible controls.
 */
export const REFLECTION_STEPS = [SessionInformationStep, StudentsStep, WrapUpStep];

/** The confirmation's screen id, after the last step. */
export const SUBMITTED = 'submitted';

/** Every screen of the flow, in order: the three steps, then the confirmation. */
export const REFLECTION_SCREENS = [...REFLECTION_STEPS.map((step) => step.id), SUBMITTED];
