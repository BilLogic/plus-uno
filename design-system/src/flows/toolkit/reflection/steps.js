import SessionInformationStep from './SessionInformationStep.jsx';
import StudentsStep from './StudentsStep.jsx';
import WrapUpStep from './WrapUpStep.jsx';

/**
 * The Reflection flow's three steps, in order. The shell (`ReflectionFlow.jsx`,
 * drawn in the shared `../../shared/FlowShell.jsx`) reads only this list; each step lives in its own files and owns everything
 * inside its page body, so the steps change in parallel without touching the
 * shell or each other.
 *
 * Files a step's work may touch (and no others):
 *
 * - Session information: `SessionInformationStep.jsx`, `.play.js`,
 *   `.fixtures.js`; `SessionInformation.stories.jsx`, `.test.jsx`;
 *   `RecordingUpload.jsx`, which Report what happened (`../report/`) also
 *   draws.
 * - Students: `StudentsStep.jsx`, `.play.js`, `.fixtures.js`;
 *   `Students.stories.jsx`, `.test.jsx`; `escalations.js`.
 * - Wrap-up and the confirmation: `WrapUpStep.jsx`, `.play.js`,
 *   `.fixtures.js`; `WrapUp.stories.jsx`, `.test.jsx`;
 *   `SubmittedConfirmation.jsx`; `Submitted.stories.jsx`, `.test.jsx`.
 *
 * The shell, this file, `Reflection.stories.jsx` (the whole flow),
 * `renderReflection.jsx`, `ReflectionFlow.fixtures.js` (answers that span the
 * steps, such as a submitted reflection's) and `../fixtures.js` (session data
 * the area shares) belong to the flow; a step that needs one changed asks for it. So do the
 * files the flow shares with Report what happened (`../report/`) and No-show
 * (`../no-show/`): `../../shared/FlowShell.jsx` (the band, the scrolling page and the
 * footer group all three draw), `../../shared/SaveAndExit.jsx` (the footer's Save and
 * exit, with its Saved status) and `../choices.play.js` (`pickOption`, which
 * the Wrap-up tests and the report's play helpers pick soft options with).
 *
 * A step is a plain object:
 *
 * - `id` — the step's key: its slot in the flow's answers, and its screen id.
 * - `label` — its name in the ProgressTracker ("Students"); the button that
 *   leads to it reads "Next: <label>".
 * - `title` — the page's one h1 while the step shows.
 * - `titleAside` — optional: a node the shell draws right after the title,
 *   such as a tooltip trigger.
 * - `help` — the line under the title, or an empty string for none.
 * - `initialAnswers(session)` — optional: the step's answers before the tutor
 *   touches anything. Without it the step starts from `{}`.
 * - `Screen` — the step's page body, under the title, help and gap summary. It
 *   receives:
 *     - `session`: the session fixture (`../fixtures.js`), read-only;
 *     - `answers`: this step's answers;
 *     - `onAnswersChange(next)`: replaces this step's answers with `next`;
 *     - `flowAnswers`: every step's answers by step id, read-only;
 *     - `showErrors`: true once Next or Submit found gaps on this step, so
 *       the Screen marks each one in place;
 *     - `blocked`: how many times Next or Submit has found gaps. The shell
 *       then focuses the first field marked on the page, so a Screen that
 *       keeps its fields in sections opens the first one with a gap as this
 *       changes, in the same render.
 * - `View` — optional: the step's page body for a submitted reflection,
 *   read-only, with the same props but `onAnswersChange` and `showErrors`
 *   unused. It shows each answer as text and takes none. Only a step with a
 *   `View` opens read-only: the flow's `readOnly` does nothing on any other,
 *   so no step shows its form under Edit reflection. Students alone draws one.
 * - `validate(answers, { session, flowAnswers, submitTried })` — the gaps
 *   that hold the tutor here, as `{ id, label?, step?, summary? }[]`; an
 *   empty list lets Next (or Submit, on the last step) go on. `id` is the
 *   DOM id of the control or section to fix, which the summary's link moves
 *   focus to; `label` is the summary's line ("Recording: attach the Zoom
 *   recording"). A gap may carry `summary: false`: it still blocks, the step
 *   still marks it in place (`showErrors`), but the shell leaves it out of
 *   the summary, and `label` is optional on such a gap. `submitTried` is
 *   true once Submit on the last step found any gap, and stays true. A gap on another
 *   step names it in `step`: Submit then goes to that step and shows its
 *   gaps there, as the boards return to Session information while the
 *   recording is unresolved. The shell draws the summary ("Fix N things to
 *   continue") from the shown step's own gaps that do not carry
 *   `summary: false`.
 *
 * - `sent(answers, { session, flowAnswers })` — optional: this step's answers
 *   as Submit sends them. An answer that a later one hides, such as the files
 *   behind "I did not record this session", stays in `answers` so it can come
 *   back, and is left out here. Without it the step sends its answers as they are.
 *
 * Answers other steps may read (keep these shapes):
 *
 * - `session-information`.`attendance`: `{ [studentId]: { attendance, engagement } }`,
 *   seeded from the session; Students shows the present and late students.
 * - `session-information`.`recording`: `{ state }`, starting at the session's
 *   `recording.state`. While it is `not-recorded`, `kept` holds the upload it hides.
 * - `students`.`concerns`: `{ [studentId]: … }`, the supervisor concern answer
 *   per student, which `escalationsOf` reads.
 * - `wrap-up`.`concern`: the whole-session supervisor answer, which
 *   `escalationsOf` reads.
 *
 * The whole-flow test (`Reflection.stories.jsx`, Whole flow) answers each step
 * through its `<Step>.play.js` helper, so a step that adds required answers
 * fills them there, by acting on its own visible controls. A step's error and
 * validation states are stories with a play in its own stories file;
 * `<Screen>.test.jsx` runs each one on jsdom.
 */
export const REFLECTION_STEPS = [SessionInformationStep, StudentsStep, WrapUpStep];

/** The confirmation's screen id, after the last step. */
export const SUBMITTED = 'submitted';

/** Every screen of the flow, in order: the three steps, then the confirmation. */
export const REFLECTION_SCREENS = [...REFLECTION_STEPS.map((step) => step.id), SUBMITTED];
