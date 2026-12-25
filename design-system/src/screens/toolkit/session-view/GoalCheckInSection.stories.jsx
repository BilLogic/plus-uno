import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { expect, fn, waitFor, within } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import GoalCheckInSection, { IF_OPTIONS, OTHER, STRATEGY_CAPTION } from '@/flows/toolkit/session/GoalCheckInSection.jsx';
import StudentModal from '@/flows/toolkit/session/StudentModal.jsx';
import { PRE_SESSION_ROSTER, SESSIONS_LEFT, STUDENT_GOALS } from '@/flows/toolkit/fixtures.js';
import * as stories from './GoalCheckInSection.stories.jsx';

const studentOf = (id) => {
    const { name, firstName, goalStatus } = PRE_SESSION_ROSTER.find((s) => s.id === id);
    return { id, name, firstName, goalStatus };
};
const IRIS = studentOf('iris-calloway');
const WREN = studentOf('wren-haddad');
const TOBIAS = studentOf('tobias-kerr');
const forStudent = (student) => ({ student, goals: STUDENT_GOALS[student.id], sessionsLeft: SESSIONS_LEFT[student.id] });

const DIALOG = '[role="dialog"]';
const CHECKIN = `${DIALOG} [data-goal-checkin]`;

/** In the anatomy, a part that shows in some steps only; the default state has no such element, so its number has no marker there. */
const SOME_STEPS = 'Appears in some steps: ';

export const ANATOMY = [
    { label: 'Short name', selector: `${DIALOG} h1`, component: 'Heading', description: 'The student’s first name and last initial, naming the Modal; no status tags while the student can see it', side: 'top', at: 'start' },
    { label: 'Close check-in', selector: `${DIALOG} .plus-close-btn`, component: 'CloseButton', description: 'Leaves the check-in and returns to the Goals tab, as Escape does; the pop-up stays open', side: 'top', at: 'end' },
    { label: 'Share message', selector: `${CHECKIN} .plus-section-message`, component: 'SectionMessage, info', description: '"Share your screen now. {first} can safely see this view."', side: 'top', at: 'middle' },
    { label: 'Don’t show again', selector: `${CHECKIN} .plus-section-message-action`, component: 'SectionMessage action', description: 'Hides the message for the rest of the session view', side: 'end', at: 'start' },
    { label: 'Current step', selector: `${CHECKIN} nav[aria-label="Goal check-in steps"] [aria-current="step"]`, component: 'ProgressTracker item', description: 'Where the student is in the cycle; every step reached opens again', side: 'start', at: 'start' },
    { label: 'Question', selector: `${CHECKIN} h2`, component: 'Heading, large', description: 'Asked to the student; focus lands here on each step', side: 'start', at: 'middle' },
    { label: 'Goal value', selector: `${CHECKIN} .plus-text-field__control`, component: 'TextField, label hidden', description: 'The goal as a number; emptied, it keeps the last goal and puts it back on leaving', side: 'start', at: 'middle' },
    { label: 'Unit', selector: `${CHECKIN} .plus-field-affix`, component: 'TextField affix', description: '"skills a week" or "min a week"', side: 'top', at: 'middle' },
    { label: 'Steppers', selector: `${CHECKIN} .plus-field-stepper`, component: 'TextField number steppers', description: 'Lower and raise by one, stopping at the limits', side: 'end', at: 'middle' },
    { label: 'Slider', selector: `${CHECKIN} .plus-form-range-wrapper`, component: 'Range', description: 'The same value; the field and the slider move together', side: 'start', at: 'middle' },
    { label: 'Limits', selector: `${CHECKIN} [data-limits]`, component: 'Text, small, subtle', description: 'The lowest and highest goal, "1 skill" and "5 skills"', side: 'end', at: 'middle' },
    { label: 'Last week', selector: `${CHECKIN} [data-last-week]`, component: 'Text, subtle', description: '"Last week: {achieved} of {target} {unit}"; left out when setting first goals', side: 'end', at: 'end' },
    { label: 'Back', selector: `${DIALOG} .plus-dialog-footer button:first-child`, component: 'Button, default', description: 'The step before; on the first step, back to the pop-up', side: 'start', at: 'end' },
    { label: 'Next', selector: `${DIALOG} .plus-dialog-footer button:last-child`, component: 'Button, primary', description: 'The next step; on the last, "Finish goal check-in"', side: 'end', at: 'end' },
    { label: 'Goal, read only', selector: `${CHECKIN} [role="progressbar"]`, component: 'Heading, ProgressBar and text', description: `${SOME_STEPS}in a check cycle, "Your progress goal", what it means this week, and last week’s bar`, side: 'end', at: 'end' },
    { label: 'If I… and Then I will…', selector: `${CHECKIN} [data-step="strategy"] .plus-select-field`, component: 'Select, two, labeled', description: `${SOME_STEPS}the Strategy step; the student picks an obstacle and a response, and Other opens Write your own`, side: 'end', at: 'end' },
    { label: 'Plan sentence', selector: `${CHECKIN} [data-plan]`, component: 'Text', description: `${SOME_STEPS}once both are chosen, the plan reads back as one sentence in the student’s words`, side: 'end', at: 'end' },
    { label: 'Strategy caption', selector: `${CHECKIN} [data-step="strategy"] .plus-field-caption`, component: 'Select caption', description: `${SOME_STEPS}"Pick one for each to finish"; Finish with a choice missing marks each empty field and turns it into the error`, side: 'end', at: 'end' },
];

export const RULES = [
    'Start goal check-in switches the open student pop-up to the check-in; it never opens a second Modal. Back on the first step returns to the pop-up, and Finish returns to its Goals tab with the student Checked on the row and in the header.',
    'The student can see this view: the header shows the short name only, and the message asks the tutor to share their screen. Don’t show again hides it for the rest of the session view.',
    'The page behind is covered at every step, so no classmate’s name shows beside the Modal or through it. Leaving with Back, Close, Escape or Finish brings the usual Blanket back.',
    'The cycle follows the goal status: To set sets first goals, Update due updates them, Check due reads them back, and Edit goals updates them. Strategy comes last for a student prompted for one, never in a check cycle.',
    'Set and update ask "How many skills will you finish each week?" (1 to 5 skills) and "How many minutes will you work each week?" (10 to 60 min); the number and the slider move together. Update shows last week under them; set has none.',
    'Check reads back "This week, you’ll finish…" and "…put in…" with last week’s bar, and changes nothing.',
    'Strategy asks "How will you reach your goals?" with "If I…" and "Then I will…". Other opens Write your own. Once both are chosen the plan reads back as one sentence.',
    '"Pick one for each to finish" sits under the choices; Finish with one missing marks each empty field and turns the caption into the error.',
    'Going back keeps every step reached: the tracker opens them again. An emptied number keeps the last goal, and leaving the field puts it back.',
    'A double press moves one step: on Next it never finishes the check-in, and on Back it never leaves it.',
    'Edit goals, once the student is Checked, runs an update for every student, a check cycle’s included.',
];

/**
 * The check-in as the pop-up draws it, over a stand-in screen: the student
 * pop-up opened on the check-in, holding its own Don't show again. Still
 * (inert), as the docs draw each state.
 */
const Framed = ({ student, goals, sessionsLeft, initialCheckin, initialShareHidden = false, onFinishCheckin, onHideShare }) => {
    const [shareHidden, setShareHidden] = useState(initialShareHidden);
    return (
        <div inert style={{ position: 'relative', blockSize: 'calc(var(--height-2000) * 2.7)', width: '100%' }}>
            <StudentModal
                show
                student={student}
                goals={goals}
                sessionsLeft={sessionsLeft}
                initialView="checkin"
                initialCheckin={initialCheckin}
                shareHidden={shareHidden}
                onHideShare={() => { setShareHidden(true); onHideShare?.(); }}
                onFinishCheckin={onFinishCheckin}
                onClose={() => {}}
            />
        </div>
    );
};
Framed.propTypes = {
    /** The student the check-in is for: id, name, first name and goal status. */
    student: StudentModal.propTypes.student,
    /** The student's goals (`STUDENT_GOALS`). */
    goals: StudentModal.propTypes.goals,
    /** Sessions left, for the pop-up behind the check-in. */
    sessionsLeft: PropTypes.number,
    /** Where it opens: `{ step, draft, tried }`. */
    initialCheckin: StudentModal.propTypes.initialCheckin,
    /** Opens with the share message already hidden, as after Don't show again. */
    initialShareHidden: PropTypes.bool,
    /** Finish goal check-in. */
    onFinishCheckin: PropTypes.func,
    /** Don't show again. */
    onHideShare: PropTypes.func,
};

const DEFAULT_PROPS = {
    ...forStudent(IRIS),
    onFinishCheckin: fn(),
    onHideShare: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16377:16876"
        part="GoalCheckInSection"
        flow="Toolkit"
        component={Framed}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

const checkinOf = (canvasElement) => within(canvasElement.querySelector(DIALOG));
const CHOSEN = { if: 'get distracted by people or noise around me', then: 'move to a quieter spot or put on headphones' };

/**
 * Toolkit › Parts › Goal check-in: the view the student pop-up switches to
 * for a goal check-in, safe to share with the student.
 */
export default {
    title: 'Screens/Toolkit/Sessions/Goal check-in section',
    component: GoalCheckInSection,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderPage },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
    render: (args) => <Framed {...args} />,
};

/** The full Part page. */
export const PartPageStory = {
    tags: ['!dev'],
    parameters: { redline: { gallery: true } },
    name: 'Goal check-in section',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const live = canvasElement.querySelector(`section[aria-labelledby="heading-the-part"] ${DIALOG}`);
        await expect(live).not.toBeNull();
        await expect(live).toHaveTextContent('Iris C.');
        for (const { label, selector } of ANATOMY.filter((a) => !a.description.startsWith(SOME_STEPS))) {
            await expect(live.ownerDocument.querySelector(`section[aria-labelledby="heading-the-part"] ${selector}`), `anatomy "${label}" resolves`).not.toBeNull();
        }
        await anatomyPartsAreWhole(canvasElement, ANATOMY.filter((a) => !a.description.startsWith(SOME_STEPS)));
    },
};

/* ---------- Declared state stories for the Part ---------- */

/** Progress, update: Iris's progress goal with last week under it, and the share message. */
export const ProgressUpdate = {
    tags: ['!dev'],
    name: 'Progress, update',
    play: async ({ canvasElement }) => {
        const checkin = checkinOf(canvasElement);
        await expect(checkin.getByText('Share your screen now. Iris can safely see this view.')).toBeInTheDocument();
        await expect(checkin.getByRole('heading', { level: 2, name: 'How many skills will you finish each week?' })).toBeInTheDocument();
        await expect(checkin.getByRole('textbox', { name: 'Progress goal, skills a week' })).toHaveValue('2');
        await expect(checkin.getByText('Last week: 2 of 3 skills')).toBeInTheDocument();
    },
};

/** Effort, update: Iris's minutes a week, the Progress step done. */
export const EffortUpdate = {
    tags: ['!dev'],
    name: 'Effort, update',
    args: { initialCheckin: { step: 'effort' } },
    play: async ({ canvasElement }) => {
        const checkin = checkinOf(canvasElement);
        await expect(checkin.getByRole('heading', { level: 2, name: 'How many minutes will you work each week?' })).toBeInTheDocument();
        await expect(checkin.getByRole('textbox', { name: 'Effort goal, min a week' })).toHaveValue('25');
        await expect(checkin.getByText('Last week: 20 of 40 min')).toBeInTheDocument();
    },
};

/** Progress, set: Wren's first goals, from the starting value, with no last week. */
export const ProgressSet = {
    tags: ['!dev'],
    name: 'Progress, set',
    args: forStudent(WREN),
    play: async ({ canvasElement }) => {
        const checkin = checkinOf(canvasElement);
        await expect(checkin.getByRole('textbox', { name: 'Progress goal, skills a week' })).toHaveValue('2');
        await expect(checkin.queryByText(/Last week/)).toBeNull();
    },
};

/** Strategy: both choices waiting, the caption under them. */
export const Strategy = {
    tags: ['!dev'],
    name: 'Strategy',
    args: { initialCheckin: { step: 'strategy' } },
    play: async ({ canvasElement }) => {
        const checkin = checkinOf(canvasElement);
        await expect(checkin.getByRole('heading', { level: 2, name: 'How will you reach your goals?' })).toBeInTheDocument();
        await expect(checkin.getByText('Pick one for each to finish')).toBeInTheDocument();
        await expect(checkin.getByRole('combobox', { name: 'Then I will…' })).not.toHaveAttribute('aria-invalid', 'true');
    },
};

/** Strategy, list open: "If I…" opens its choices, Other last. */
export const StrategyListOpen = {
    tags: ['!dev'],
    name: 'Strategy, list open',
    args: { initialCheckin: { step: 'strategy', listOpen: 'if' } },
    play: async ({ canvasElement }) => {
        const options = await within(canvasElement).findAllByRole('option');
        await expect(options).toHaveLength(IF_OPTIONS.length);
        await expect(options.at(-1)).toHaveTextContent(OTHER);
        // The open list covers the caption under it: nothing in the step paints through. Hit testing skips the inert frame, so lift it to look.
        const caption = within(canvasElement).getByText(STRATEGY_CAPTION);
        const frame = caption.closest('[inert]');
        // Once the dialog settles from its entrance it stops grouping its own layers.
        await waitFor(() => expect(getComputedStyle(caption.closest('[role="dialog"]')).transform).toBe('none'), { timeout: 3000 });
        frame.inert = false;
        const box = caption.getBoundingClientRect();
        const top = canvasElement.ownerDocument.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
        frame.inert = true;
        await expect(top?.closest('[role="listbox"]'), 'the list paints over the caption').toBeTruthy();
    },
};

/** Strategy, missing: Finish pressed with both empty; both choices marked, the caption the error under the last. */
export const StrategyMissing = {
    tags: ['!dev'],
    name: 'Strategy, missing',
    args: { initialCheckin: { step: 'strategy', tried: true } },
    play: async ({ canvasElement }) => {
        const checkin = checkinOf(canvasElement);
        await expect(checkin.getByRole('combobox', { name: 'If I…' })).toHaveAttribute('aria-invalid', 'true');
        await expect(checkin.getByRole('combobox', { name: 'Then I will…' })).toHaveAttribute('aria-invalid', 'true');
        await expect(checkin.getAllByText('Pick one for each to finish').some((el) => el.closest('[role="alert"]'))).toBe(true);
    },
};

/** Strategy, chosen: both picked, the plan read back as one sentence; ready to finish. */
export const StrategyChosen = {
    tags: ['!dev'],
    name: 'Strategy, chosen',
    args: { initialCheckin: { step: 'strategy', draft: CHOSEN } },
    play: async ({ canvasElement }) => {
        const checkin = checkinOf(canvasElement);
        await expect(checkin.getByText('If I get distracted by people or noise around me, then I will move to a quieter spot or put on headphones.')).toBeInTheDocument();
        await expect(checkin.queryByText('Pick one for each to finish')).toBeNull();
    },
};

/** Progress, check: Tobias's goal read back with last week's bar. */
export const ProgressCheck = {
    tags: ['!dev'],
    name: 'Progress, check',
    args: forStudent(TOBIAS),
    play: async ({ canvasElement }) => {
        const checkin = checkinOf(canvasElement);
        await expect(checkin.getByRole('heading', { level: 2, name: 'Your progress goal' })).toBeInTheDocument();
        await expect(checkin.getByText("This week, you'll finish 3 skills")).toBeInTheDocument();
        await expect(checkin.getByRole('progressbar', { name: 'Progress goal, last week' })).toBeInTheDocument();
    },
};

/** Effort, check: Tobias's minutes read back, and Finish goal check-in. */
export const EffortCheck = {
    tags: ['!dev'],
    name: 'Effort, check',
    args: { ...forStudent(TOBIAS), initialCheckin: { step: 'effort' } },
    play: async ({ canvasElement }) => {
        const checkin = checkinOf(canvasElement);
        await expect(checkin.getByText("This week, you'll put in 40 min")).toBeInTheDocument();
        await expect(checkin.getByRole('button', { name: 'Finish goal check-in' })).toBeInTheDocument();
    },
};

/** Banner hidden: after Don't show again, the step with no share message. */
export const BannerHidden = {
    tags: ['!dev'],
    name: 'Banner hidden',
    args: { initialShareHidden: true },
    play: async ({ canvasElement }) => {
        const checkin = checkinOf(canvasElement);
        await expect(checkin.queryByText(/Share your screen now/)).toBeNull();
        await expect(checkin.getByRole('heading', { level: 2, name: 'How many skills will you finish each week?' })).toBeInTheDocument();
    },
};

/** Write your own: Other chosen for "If I…", its own words written. */
export const WriteYourOwn = {
    tags: ['!dev'],
    name: 'Write your own',
    args: { initialCheckin: { step: 'strategy', draft: { if: 'Other', ifOwn: 'lose my worksheet', then: 'close everything except my math' } } },
    play: async ({ canvasElement }) => {
        const checkin = checkinOf(canvasElement);
        await expect(checkin.getByRole('textbox', { name: 'If I, your own' })).toHaveValue('lose my worksheet');
        await expect(checkin.getByText('If I lose my worksheet, then I will close everything except my math.')).toBeInTheDocument();
    },
};
