import React, { useEffect, useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Heading,
    ProgressBar,
    ProgressTracker,
    Range,
    SectionMessage,
    Select,
    TextField,
    useBlockedSubmit,
} from '@/components';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Forms', 'Errors'];

/** The goal check-in's cycles: set first goals, update them, or read them back. */
export const GOAL_CYCLES = ['set', 'update', 'check'];

/** The cycle each due goal status runs: To set sets first goals, Update due updates them, Check due reads them back. */
export const GOAL_CYCLE_OF = { 'To set': 'set', 'Update due': 'update', 'Check due': 'check' };

/** The cycle a goal check-in runs for a goal status; Edit goals, once Checked, updates them. */
export const cycleOf = (goalStatus) => GOAL_CYCLE_OF[goalStatus] ?? 'update';

/** The lowest and highest goal each number step takes: minutes a week for effort, skills a week for progress. */
export const GOAL_RANGES = { effort: { min: 10, max: 60 }, progress: { min: 1, max: 5 } };

/** Where a set cycle's number steps start, before the student has goals. */
export const SET_START = { effort: 30, progress: 2 };

/** The choice that opens Write your own. */
export const OTHER = 'Other';

/** The obstacles "If I…" offers, Other last. */
export const IF_OPTIONS = [
    'get distracted by people or noise around me',
    'get distracted by videos, games, or other apps',
    "don't feel like doing math",
    'feel tired or low on energy',
    'start late or run low on time',
    'get stuck or the math feels too hard',
    OTHER,
];

/** The responses "Then I will…" offers, Other last. */
export const THEN_OPTIONS = [
    'move to a quieter spot or put on headphones',
    'close everything except my math',
    'remind myself why my goal matters',
    'set a short timer and just start for 10 minutes',
    'set a reminder and start math first thing',
    'ask my tutor or the system for help',
    'take a short break, then come back to it',
    OTHER,
];

/** The caption under the Strategy step's choices; it turns into the error when Finish finds one missing. */
export const STRATEGY_CAPTION = 'Pick one for each to finish';

const STEP_LABEL = { progress: 'Progress', effort: 'Effort', strategy: 'Strategy' };
const UNIT = { effort: ['min', 'min'], progress: ['skill', 'skills'] };
const AFFIX = { effort: 'min a week', progress: 'skills a week' };
const QUESTION = {
    effort: 'How many minutes will you work each week?',
    progress: 'How many skills will you finish each week?',
};
const VERB = { effort: 'put in', progress: 'finish' };

/** An amount with its unit: "1 skill", "3 skills", "40 min". */
export const amountOf = (key, n) => `${n} ${UNIT[key][n === 1 ? 0 : 1]}`;

/**
 * The check-in's steps for the student's goals and cycle: Progress and
 * Effort, then Strategy when the student is prompted for one, never in a
 * check cycle.
 */
export const checkinSteps = (goals, cycle) => (
    goals.strategyPrompted && cycle !== 'check' ? ['progress', 'effort', 'strategy'] : ['progress', 'effort']
);

/** Last week's `[achieved, target]` for a goal, or null when there is no week before this one. */
export const lastWeekOf = (goals, key) => goals.past?.[key]?.at(-1) ?? null;

/** "Last week: 20 of 40 min". */
const lastWeekText = (key, [achieved, target]) => `Last week: ${achieved} of ${amountOf(key, target)}`;

/** A typed goal as a number inside its range, or null when the field holds no number. */
const numberOf = (key, text) => {
    const n = parseInt(String(text), 10);
    if (Number.isNaN(n)) return null;
    const { min, max } = GOAL_RANGES[key];
    return Math.min(max, Math.max(min, n));
};

/** A strategy text as a choice: one of the list, or Other with the text as the student's own. */
const choiceOf = (text, options) => {
    if (!text) return ['', ''];
    return options.includes(text) && text !== OTHER ? [text, ''] : [OTHER, text];
};

/** What the check-in starts from: the student's goals and strategy, or the set cycle's starting values. */
const draftOf = (goals) => {
    const start = goals.effort == null ? SET_START : goals;
    const [ifChoice, ifOwn] = choiceOf(goals.strategy?.if, IF_OPTIONS);
    const [thenChoice, thenOwn] = choiceOf(goals.strategy?.then, THEN_OPTIONS);
    return { effort: String(start.effort), progress: String(start.progress), if: ifChoice, ifOwn, then: thenChoice, thenOwn };
};

/** The goals the draft's number fields last held, so an emptied field keeps its goal. */
const heldOf = (draft) => ({ effort: numberOf('effort', draft.effort), progress: numberOf('progress', draft.progress) });

/** The strategy the draft picks, Other read as what was written: `{ if, then }`, either empty when missing. */
const strategyOf = (draft) => ({
    if: draft.if === OTHER ? draft.ifOwn.trim() : draft.if,
    then: draft.then === OTHER ? draft.thenOwn.trim() : draft.then,
});

const isComplete = (strategy) => Boolean(strategy.if && strategy.then);

/** The student's plan in their own words, as the Strategy step reads it back: "If I …, then I will …." */
export const planSentence = (strategy) => `If I ${strategy.if}, then I will ${strategy.then}.`;

/** The words for "me" read about the student. */
const aboutThem = (text) => text.replace(/\bmyself\b/g, 'themselves').replace(/\bme\b/g, 'them').replace(/\bmy\b/g, 'their');

/**
 * The student's plan read about them, as the Goals tab shows it: "If Iris
 * gets distracted by people or noise around them, then Iris will move to a
 * quieter spot or put on headphones." A plan with either side in the
 * student's own words shows as they wrote it, in quotes.
 */
export const strategySentence = (firstName, strategy) => {
    const written = !IF_OPTIONS.includes(strategy.if) || !THEN_OPTIONS.includes(strategy.then);
    if (written) return `“${planSentence(strategy)}”`;
    const obstacle = aboutThem(strategy.if).replace(/^(get|feel|start)\b/, '$1s').replace(/^don't\b/, "doesn't");
    return `If ${firstName} ${obstacle}, then ${firstName} will ${aboutThem(strategy.then)}.`;
};

/**
 * The goal check-in's state: the step it is on and the furthest reached,
 * what has been chosen, and whether Finish was pressed with the strategy
 * missing. `cycle` (`cycleOf` the goal status) sets the steps: a check cycle
 * reads its goals back unchanged. It returns the props for `GoalCheckin` and
 * the Modal footer's two buttons: Back (on the first step, `onBack`) and
 * Next, then "Finish goal check-in", which calls `onFinish` with
 * `{ effort, progress, strategy }`. An emptied number field keeps its last
 * goal. `start` begins again from the student's goals. `initial`
 * (`{ step, draft, tried, listOpen }`) is where it first opens, as a drawn
 * state's story shows it.
 *
 * A check-in not finished is kept: `onKeep` is told what has been chosen
 * and the step reached on every change the tutor makes, and `start` picks up
 * `kept` again. `saving` and `saveFailedBefore` are a save the host knows of
 * from before this pop-up opened.
 */
export const useGoalCheckin = ({ goals, cycle, firstName, initial = {}, kept: resume, saving = false, saveFailedBefore = false, onKeep, onBack, onFinish }) => {
    const steps = checkinSteps(goals, cycle);
    const opening = Math.max(0, steps.indexOf(initial.step));
    const [at, setAt] = useState(opening);
    const [furthest, setFurthest] = useState(opening);
    const [draft, setDraft] = useState(() => ({ ...draftOf(goals), ...initial.draft }));
    const [held, setHeld] = useState(() => heldOf({ ...draftOf(goals), ...initial.draft }));
    const [tried, setTried] = useState(Boolean(initial.tried));
    const [saveFailedHere, setSaveFailed] = useState(false);
    const [isSavingHere, setIsSaving] = useState(false);
    const saveFailed = saveFailedHere || saveFailedBefore;
    const isSaving = isSavingHere || saving;
    // Set once the tutor changes or moves, so opening alone keeps nothing.
    const touched = useRef(false);
    const step = steps[Math.min(at, steps.length - 1)];
    const isLast = at >= steps.length - 1;
    const form = useRef(null);
    const { showFirstField, showMessage } = useBlockedSubmit(form);
    // A check keeps the student's goals; any other cycle saves the ones chosen here.
    const kept = cycle === 'check' ? goals : held;

    const keep = useRef(onKeep);
    keep.current = onKeep;
    useEffect(() => {
        if (!touched.current) return;
        const strategy = steps.includes('strategy') ? strategyOf(draft) : goals.strategy;
        // `result` is what Finish would save now, or null while the strategy is missing a side.
        const result = steps.includes('strategy') && !isComplete(strategy)
            ? null
            : { effort: (cycle === 'check' ? goals : held).effort, progress: (cycle === 'check' ? goals : held).progress, strategy };
        keep.current?.({ at, furthest, draft, held, result });
    }, [at, furthest, draft, held]);

    const start = () => {
        const fresh = resume?.draft ?? draftOf(goals);
        touched.current = false;
        setAt(resume?.at ?? 0);
        setFurthest(resume?.furthest ?? 0);
        setDraft(fresh);
        setHeld(resume?.held ?? heldOf(fresh));
        setTried(false);
        setSaveFailed(false);
    };

    const goTo = (index) => {
        touched.current = true;
        setAt(index);
        setFurthest((was) => Math.max(was, index));
    };

    const back = () => {
        setTried(false);
        if (at === 0) onBack?.();
        else {
            touched.current = true;
            setAt(at - 1);
        }
    };

    const finish = async () => {
        if (isSaving) return;
        const strategy = steps.includes('strategy') ? strategyOf(draft) : goals.strategy;
        if (steps.includes('strategy') && !isComplete(strategy)) {
            setTried(true);
            showFirstField();
            return;
        }
        setSaveFailed(false);
        setIsSaving(true);
        try {
            await onFinish?.({
                effort: kept.effort,
                progress: kept.progress,
                strategy,
            });
        } catch {
            setSaveFailed(true);
            showMessage();
        } finally {
            setIsSaving(false);
        }
    };

    const changeDraft = (patch) => {
        touched.current = true;
        setDraft((was) => ({ ...was, ...patch }));
        const typed = Object.fromEntries(['effort', 'progress']
            .filter((key) => key in patch && numberOf(key, patch[key]) != null)
            .map((key) => [key, numberOf(key, patch[key])]));
        if (Object.keys(typed).length) setHeld((was) => ({ ...was, ...typed }));
    };

    return {
        start,
        props: {
            formRef: form,
            firstName,
            goals,
            cycle,
            step,
            furthest: steps[furthest],
            draft,
            held,
            tried,
            failed: saveFailed && isLast,
            listOpen: initial.listOpen,
            onStepChange: (key) => goTo(steps.indexOf(key)),
            onDraftChange: changeDraft,
        },
        // A key for each step's action, so the rest of a double press never lands on the next step's.
        secondaryButton: { key: `back-${step}`, text: 'Back', onClick: back },
        primaryButton: isLast
            ? { key: 'finish', text: saveFailed ? 'Try again' : 'Finish goal check-in', onClick: finish, isLoading: isSaving, 'data-agent-confirm': `Saves goals for ${firstName}\nSets ${kept.progress} ${kept.progress === 1 ? 'skill' : 'skills'} and ${kept.effort} minutes a week` }
            : { key: `next-${step}`, text: 'Next', onClick: () => goTo(at + 1) },
    };
};

const COLUMN = { display: 'flex', flexDirection: 'column', gap: 'var(--modal-stack-md)' };
const STEP = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' };
const LIMITS = { display: 'flex', justifyContent: 'space-between', color: 'var(--ds-text-subtle)' };
const TEXT = { margin: 0 };
const LAST_WEEK = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', paddingBlockStart: 'var(--stack-md)' };
const SUBTLE = { margin: 0, color: 'var(--ds-text-subtle)' };

/** A number step: the question, the goal as a number with its unit and steppers, a slider moving with it, its limits and last week. */
const NumberStep = ({ goalKey, value, held, lastWeek, headingRef, onChange }) => {
    const { min, max } = GOAL_RANGES[goalKey];
    const label = `${STEP_LABEL[goalKey]} goal`;
    // An emptied field keeps its goal: the slider holds it, and leaving the field puts it back.
    const restore = () => {
        if (numberOf(goalKey, value) == null && held != null) onChange(String(held));
    };
    return (
        <div style={STEP} data-step={goalKey}>
            <Heading ref={headingRef} as="h2" size="lg">{QUESTION[goalKey]}</Heading>
            <TextField
                type="number"
                label={`${label}, ${AFFIX[goalKey]}`}
                isLabelHidden
                value={value}
                min={min}
                max={max}
                elemAfterInput={AFFIX[goalKey]}
                onChange={(event) => onChange(event.target.value)}
                onBlur={restore}
            />
            <div>
                <Range
                    label={label}
                    showLabel={false}
                    min={min}
                    max={max}
                    value={numberOf(goalKey, value) ?? held ?? min}
                    onValueChange={(next) => onChange(String(next))}
                />
                <div className="body-sm" style={LIMITS} aria-hidden="true" data-limits>
                    <span>{amountOf(goalKey, min)}</span>
                    <span>{amountOf(goalKey, max)}</span>
                </div>
            </div>
            {lastWeek ? <p className="body-default" style={SUBTLE} data-last-week>{lastWeekText(goalKey, lastWeek)}</p> : null}
        </div>
    );
};

NumberStep.propTypes = {
    goalKey: PropTypes.oneOf(['effort', 'progress']).isRequired,
    value: PropTypes.string.isRequired,
    held: PropTypes.number,
    lastWeek: PropTypes.arrayOf(PropTypes.number),
    headingRef: PropTypes.object,
    onChange: PropTypes.func.isRequired,
};

/** A check step: the goal read back, then last week in words over its bar. */
const CheckStep = ({ goalKey, goal, lastWeek, headingRef }) => (
    <div style={STEP} data-step={goalKey}>
        <Heading ref={headingRef} as="h2" size="lg">{`Your ${goalKey} goal`}</Heading>
        <p className="body-default" style={TEXT}>{`This week, you'll ${VERB[goalKey]} ${amountOf(goalKey, goal)}`}</p>
        {lastWeek ? (
            // Last week's words head its own bar, set apart from this week's sentence.
            <div style={LAST_WEEK}>
                <p className="body-default" style={SUBTLE}>{lastWeekText(goalKey, lastWeek)}</p>
                <ProgressBar
                    value={Math.min(100, Math.round((lastWeek[0] / lastWeek[1]) * 100))}
                    ariaLabel={`${STEP_LABEL[goalKey]} goal, last week`}
                />
            </div>
        ) : null}
    </div>
);

CheckStep.propTypes = {
    goalKey: PropTypes.oneOf(['effort', 'progress']).isRequired,
    goal: PropTypes.number.isRequired,
    lastWeek: PropTypes.arrayOf(PropTypes.number),
    headingRef: PropTypes.object,
};

const toOptions = (list) => list.map((text) => ({ value: text, label: text }));

/** What the Strategy step asks, in order. */
const ANSWERS = ['if', 'ifOwn', 'then', 'thenOwn'];

/** The Strategy step: "If I…" and "Then I will…", Other opening Write your own, and the plan read back once both are chosen. */
const StrategyStep = ({ draft, tried, listOpen, headingRef, onChange }) => {
    const strategy = strategyOf(draft);
    const complete = isComplete(strategy);
    // Finish with a choice missing marks each empty field; the caption, now the error, sits under the last of them.
    const missing = {
        if: tried && !draft.if,
        ifOwn: tried && draft.if === OTHER && !strategy.if,
        then: tried && !draft.then,
        thenOwn: tried && draft.then === OTHER && !strategy.then,
    };
    const firstMissing = ANSWERS.find((key) => missing[key]);
    const lastMissing = ANSWERS.findLast((key) => missing[key]);
    const errorOf = (key) => (key === lastMissing ? STRATEGY_CAPTION : undefined);
    // Finish focuses the first of them, which reads the one error even when it is drawn under the last.
    const ids = useId();
    const fieldId = (key) => `${ids}-${key}`;
    const errorFor = (key) => (key === firstMissing && key !== lastMissing ? `${fieldId(lastMissing)}-message` : undefined);
    return (
        <div style={STEP} data-step="strategy">
            <Heading ref={headingRef} as="h2" size="lg">How will you reach your goals?</Heading>
            <Select
                label="If I…"
                placeholder="Select one"
                options={toOptions(IF_OPTIONS)}
                value={draft.if || null}
                isSearchable={false}
                clearable={false}
                invalid={missing.if}
                errorMessage={errorOf('if')}
                id={fieldId('if')}
                aria-describedby={errorFor('if')}
                defaultOpen={listOpen === 'if'}
                onValueChange={(value) => onChange({ if: value ?? '' })}
            />
            {draft.if === OTHER ? (
                <TextField
                    label="If I, your own"
                    isLabelHidden
                    placeholder="Write your own"
                    value={draft.ifOwn}
                    invalid={missing.ifOwn}
                    errorMessage={errorOf('ifOwn')}
                    id={fieldId('ifOwn')}
                    aria-describedby={errorFor('ifOwn')}
                    onChange={(event) => onChange({ ifOwn: event.target.value })}
                />
            ) : null}
            <Select
                label="Then I will…"
                placeholder="Select one"
                options={toOptions(THEN_OPTIONS)}
                value={draft.then || null}
                isSearchable={false}
                clearable={false}
                caption={complete || lastMissing ? undefined : STRATEGY_CAPTION}
                invalid={missing.then}
                errorMessage={errorOf('then')}
                id={fieldId('then')}
                aria-describedby={errorFor('then')}
                defaultOpen={listOpen === 'then'}
                onValueChange={(value) => onChange({ then: value ?? '' })}
            />
            {draft.then === OTHER ? (
                <TextField
                    label="Then I will, your own"
                    isLabelHidden
                    placeholder="Write your own"
                    value={draft.thenOwn}
                    invalid={missing.thenOwn}
                    errorMessage={errorOf('thenOwn')}
                    id={fieldId('thenOwn')}
                    onChange={(event) => onChange({ thenOwn: event.target.value })}
                />
            ) : null}
            {complete ? <p className="body-default" style={TEXT} data-plan>{planSentence(strategy)}</p> : null}
        </div>
    );
};

StrategyStep.propTypes = {
    draft: PropTypes.object.isRequired,
    tried: PropTypes.bool,
    listOpen: PropTypes.oneOf(['if', 'then']),
    headingRef: PropTypes.object,
    onChange: PropTypes.func.isRequired,
};

/**
 * The goal check-in: the view the student pop-up switches to, safe to share
 * with the student. A message asks the tutor to share their screen, with
 * Don't show again; the steps tracker names where the check-in is (Progress,
 * Effort and, for a student prompted for one, Strategy), and a finished step
 * opens again. A set or update cycle asks for each goal as a number, with
 * its unit, steppers and a slider moving together, and last week under it
 * (none when setting first goals); a check cycle reads the goals back with
 * last week's bar. Strategy asks "If I…" and "Then I will…".
 *
 * It draws the body only: the Modal around it holds the student's short
 * name, Close and the footer `useGoalCheckin` returns. Moving to a step
 * puts focus on its question.
 */
const GoalCheckInSection = ({
    firstName,
    goals,
    cycle,
    step,
    furthest,
    draft,
    held = {},
    tried = false,
    failed = false,
    listOpen,
    showShare = true,
    autoFocus = false,
    onStepChange,
    onDraftChange,
    onHideShare,
    formRef,
}) => {
    const heading = useRef(null);
    const drawn = useRef(false);
    const [hiddenHere, setHiddenHere] = useState(false);
    const steps = checkinSteps(goals, cycle);
    const at = steps.indexOf(step);
    const reached = Math.max(at, steps.indexOf(furthest));
    const isLast = at >= steps.length - 1;
    const shareShown = showShare && !hiddenHere;

    const focusHeading = () => {
        const el = heading.current;
        if (!el) return;
        el.tabIndex = -1;
        el.focus({ preventScroll: true });
    };

    // A move to another step puts focus on the step's question; the first draw does only when `autoFocus`.
    useEffect(() => {
        if (!drawn.current) {
            drawn.current = true;
            if (autoFocus) focusHeading();
            return;
        }
        focusHeading();
    }, [step]);

    // Hiding the message takes its button away: focus goes to the question.
    const hidden = useRef(false);
    useEffect(() => {
        if (shareShown || !hidden.current) return;
        hidden.current = false;
        focusHeading();
    }, [shareShown]);

    // Every step reached, before or after this one, opens again.
    const items = steps.map((key, index) => {
        let status = 'unvisited';
        if (index === at) status = 'current';
        else if (index <= reached) status = 'visited';
        return {
            id: key,
            label: STEP_LABEL[key],
            status,
            onClick: index !== at && index <= reached ? () => onStepChange?.(key) : undefined,
        };
    });

    let body;
    if (step === 'strategy') {
        body = <StrategyStep draft={draft} tried={tried} listOpen={listOpen} headingRef={heading} onChange={(patch) => onDraftChange?.(patch)} />;
    } else if (cycle === 'check') {
        body = <CheckStep goalKey={step} goal={goals[step]} lastWeek={lastWeekOf(goals, step)} headingRef={heading} />;
    } else {
        body = (
            <NumberStep
                goalKey={step}
                value={draft[step]}
                held={held[step]}
                lastWeek={cycle === 'set' ? null : lastWeekOf(goals, step)}
                headingRef={heading}
                onChange={(value) => onDraftChange?.({ [step]: value })}
            />
        );
    }

    return (
        <div ref={formRef} style={COLUMN} data-goal-checkin>
            {failed && isLast ? (
                <SectionMessage
                    appearance="danger"
                    title="Goal check-in didn’t save"
                    dismissible={false}
                >
                    Your choices are kept. Check your connection, then Try again.
                </SectionMessage>
            ) : null}
            {shareShown ? (
                <SectionMessage
                    appearance="info"
                    dismissible={false}
                    actions={[{
                        text: "Don't show again",
                        onClick: () => {
                            hidden.current = true;
                            setHiddenHere(true);
                            onHideShare?.();
                        },
                    }]}
                >
                    {`Share your screen now. ${firstName} can safely see this view.`}
                </SectionMessage>
            ) : null}
            <ProgressTracker label="Goal check-in steps" items={items} />
            {body}
        </div>
    );
};

const pairShape = PropTypes.arrayOf(PropTypes.number);

/** A student's goals (`STUDENT_GOALS`). */
export const goalsShape = PropTypes.shape({
    strategyPrompted: PropTypes.bool,
    effort: PropTypes.number,
    progress: PropTypes.number,
    past: PropTypes.shape({ effort: PropTypes.arrayOf(pairShape), progress: PropTypes.arrayOf(pairShape) }),
    soFar: PropTypes.shape({ effort: PropTypes.number, progress: PropTypes.number }),
    strategy: PropTypes.shape({ if: PropTypes.string, then: PropTypes.string }),
});

GoalCheckInSection.propTypes = {
    /** The student's first name, as the share message says it. */
    firstName: PropTypes.string.isRequired,
    /** The student's goals: whether Strategy is asked, this week's goals and the weeks before. */
    goals: goalsShape.isRequired,
    /** The cycle run, `cycleOf` the goal status: `set`, `update` or `check`. */
    cycle: PropTypes.oneOf(GOAL_CYCLES).isRequired,
    /** The step shown: `progress`, `effort` or `strategy`. */
    step: PropTypes.oneOf(['progress', 'effort', 'strategy']).isRequired,
    /** The furthest step reached; every step up to it opens again from the tracker. */
    furthest: PropTypes.oneOf(['progress', 'effort', 'strategy']),
    /** What has been chosen: `{ effort, progress }` as typed, `{ if, ifOwn, then, thenOwn }` for Strategy. */
    draft: PropTypes.shape({
        effort: PropTypes.string,
        progress: PropTypes.string,
        if: PropTypes.string,
        ifOwn: PropTypes.string,
        then: PropTypes.string,
        thenOwn: PropTypes.string,
    }).isRequired,
    /** The goals the number fields last held, kept while a field is empty: `{ effort, progress }`. */
    held: PropTypes.shape({ effort: PropTypes.number, progress: PropTypes.number }),
    /** Finish was pressed with the strategy missing: the caption turns into the error and each missing choice is marked. */
    tried: PropTypes.bool,
    /** Whether Finish goal check-in failed to save. */
    failed: PropTypes.bool,
    /** The Strategy choice whose list opens drawn, `'if'` or `'then'`: a drawn state's story. */
    listOpen: PropTypes.oneOf(['if', 'then']),
    /** Whether the share-your-screen message shows. Don't show again hides it here even with no `onHideShare`. */
    showShare: PropTypes.bool,
    /** Put focus on the first step's question as it opens, as Start goal check-in does. */
    autoFocus: PropTypes.bool,
    /** Called with a finished step's key when it is pressed in the tracker. */
    onStepChange: PropTypes.func,
    /** Called with what changed in the draft. */
    onDraftChange: PropTypes.func,
    /** Don't show again, on the share message. */
    onHideShare: PropTypes.func,
    /** The ref `useGoalCheckin` returns, on the view: Finish brings a missing choice or a failed save into view inside it. */
    formRef: PropTypes.shape({ current: PropTypes.any }),
};

export { GoalCheckInSection, GoalCheckInSection as GoalCheckin };
export default GoalCheckInSection;
