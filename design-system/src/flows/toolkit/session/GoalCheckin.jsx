import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Heading,
    ProgressBar,
    ProgressTracker,
    Range,
    SectionMessage,
    Select,
    TextField,
} from '@/components';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Forms', 'Errors'];

/** The goal check-in's cycles: set first goals, update them, or read them back. */
export const GOAL_CYCLES = ['set', 'update', 'check'];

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

/** The check-in's steps for the student's goals: Progress and Effort, then Strategy when the student is prompted for one. */
export const checkinSteps = (goals) => (goals.strategyPrompted ? ['progress', 'effort', 'strategy'] : ['progress', 'effort']);

/** Last week's `[achieved, target]` for a goal, or null when there is no week before this one. */
export const lastWeekOf = (goals, key) => goals.past?.[key]?.at(-1) ?? null;

/** "Last week: 20 of 40 min". */
const lastWeekText = (key, [achieved, target]) => `Last week: ${achieved} of ${amountOf(key, target)}`;

/** A typed goal as a number inside its range, or `fallback` when the field is empty. */
const numberOf = (key, text, fallback) => {
    const n = parseInt(String(text), 10);
    if (Number.isNaN(n)) return fallback;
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
 * quieter spot or put on headphones."
 */
export const strategySentence = (firstName, strategy) => {
    const obstacle = aboutThem(strategy.if).replace(/^(get|feel|start)\b/, '$1s').replace(/^don't\b/, "doesn't");
    return `If ${firstName} ${obstacle}, then ${firstName} will ${aboutThem(strategy.then)}.`;
};

/**
 * The goal check-in's state: the step it is on, what has been chosen, and
 * whether Finish was pressed with the strategy missing. It returns the
 * props for `GoalCheckin` and the Modal footer's two buttons: Back (on the
 * first step, `onBack`) and Next, then "Finish goal check-in", which calls
 * `onFinish` with `{ effort, progress, strategy }`. A check cycle reads its
 * goals back unchanged. `start` begins again from the student's goals.
 * `initial` (`{ step, draft, tried }`) is where it first opens, as a drawn
 * state's story shows it.
 */
export const useGoalCheckin = ({ goals, firstName, initial = {}, onBack, onFinish }) => {
    const [at, setAt] = useState(() => Math.max(0, checkinSteps(goals).indexOf(initial.step)));
    const [draft, setDraft] = useState(() => ({ ...draftOf(goals), ...initial.draft }));
    const [tried, setTried] = useState(Boolean(initial.tried));
    const steps = checkinSteps(goals);
    const step = steps[Math.min(at, steps.length - 1)];
    const isLast = at >= steps.length - 1;

    const start = () => {
        setAt(0);
        setDraft(draftOf(goals));
        setTried(false);
    };

    const back = () => {
        setTried(false);
        if (at === 0) onBack?.();
        else setAt(at - 1);
    };

    const finish = () => {
        const strategy = goals.strategyPrompted ? strategyOf(draft) : goals.strategy;
        if (goals.strategyPrompted && !isComplete(strategy)) {
            setTried(true);
            return;
        }
        const startAt = goals.effort == null ? SET_START : goals;
        const edits = goals.cycle !== 'check';
        onFinish?.({
            effort: edits ? numberOf('effort', draft.effort, startAt.effort) : goals.effort,
            progress: edits ? numberOf('progress', draft.progress, startAt.progress) : goals.progress,
            strategy,
        });
    };

    return {
        start,
        props: {
            firstName,
            goals,
            step,
            draft,
            tried,
            onStepChange: (key) => setAt(steps.indexOf(key)),
            onDraftChange: (patch) => setDraft((was) => ({ ...was, ...patch })),
        },
        secondaryButton: { text: 'Back', onClick: back },
        primaryButton: isLast
            ? { text: 'Finish goal check-in', onClick: finish }
            : { text: 'Next', onClick: () => setAt(at + 1) },
    };
};

const COLUMN = { display: 'flex', flexDirection: 'column', gap: 'var(--modal-stack-md)' };
const STEP = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' };
const LIMITS = { display: 'flex', justifyContent: 'space-between', color: 'var(--ds-text-subtle)' };
const TEXT = { margin: 0 };
const SUBTLE = { margin: 0, color: 'var(--ds-text-subtle)' };

/** A number step: the question, the goal as a number with its unit and steppers, a slider moving with it, its limits and last week. */
const NumberStep = ({ goalKey, value, lastWeek, headingRef, onChange }) => {
    const { min, max } = GOAL_RANGES[goalKey];
    const label = `${STEP_LABEL[goalKey]} goal`;
    return (
        <div style={STEP} data-step={goalKey}>
            <Heading ref={headingRef} as="h2" size="lg">{QUESTION[goalKey]}</Heading>
            <TextField
                type="number"
                label={label}
                isLabelHidden
                value={value}
                min={min}
                max={max}
                elemAfterInput={AFFIX[goalKey]}
                onChange={(event) => onChange(event.target.value)}
            />
            <div>
                <Range
                    label={label}
                    showLabel={false}
                    min={min}
                    max={max}
                    value={numberOf(goalKey, value, min)}
                    onChange={(next) => onChange(String(next))}
                />
                <div className="body-sm" style={LIMITS} aria-hidden="true">
                    <span>{amountOf(goalKey, min)}</span>
                    <span>{amountOf(goalKey, max)}</span>
                </div>
            </div>
            {lastWeek ? <p className="body-default" style={SUBTLE}>{lastWeekText(goalKey, lastWeek)}</p> : null}
        </div>
    );
};

NumberStep.propTypes = {
    goalKey: PropTypes.oneOf(['effort', 'progress']).isRequired,
    value: PropTypes.string.isRequired,
    lastWeek: PropTypes.arrayOf(PropTypes.number),
    headingRef: PropTypes.object,
    onChange: PropTypes.func.isRequired,
};

/** A check step: the goal read back, last week's bar, and last week in words. */
const CheckStep = ({ goalKey, goal, lastWeek, headingRef }) => (
    <div style={STEP} data-step={goalKey}>
        <Heading ref={headingRef} as="h2" size="lg">{`Your ${goalKey} goal`}</Heading>
        <p className="body-default" style={TEXT}>{`This week, you'll ${VERB[goalKey]} ${amountOf(goalKey, goal)}`}</p>
        {lastWeek ? (
            <>
                <ProgressBar
                    value={Math.min(100, Math.round((lastWeek[0] / lastWeek[1]) * 100))}
                    ariaLabel={`${STEP_LABEL[goalKey]} goal, last week`}
                />
                <p className="body-default" style={SUBTLE}>{lastWeekText(goalKey, lastWeek)}</p>
            </>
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

/** The Strategy step: "If I…" and "Then I will…", Other opening Write your own, and the plan read back once both are chosen. */
const StrategyStep = ({ draft, tried, headingRef, onChange }) => {
    const strategy = strategyOf(draft);
    const complete = isComplete(strategy);
    const missing = tried && !complete;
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
                isInvalid={tried && !draft.if}
                onChange={(value) => onChange({ if: value ?? '' })}
            />
            {draft.if === OTHER ? (
                <TextField
                    label="If I, your own"
                    isLabelHidden
                    placeholder="Write your own"
                    value={draft.ifOwn}
                    isInvalid={tried && !strategy.if}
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
                caption={complete ? undefined : STRATEGY_CAPTION}
                isInvalid={missing}
                errorMessage={missing ? STRATEGY_CAPTION : undefined}
                onChange={(value) => onChange({ then: value ?? '' })}
            />
            {draft.then === OTHER ? (
                <TextField
                    label="Then I will, your own"
                    isLabelHidden
                    placeholder="Write your own"
                    value={draft.thenOwn}
                    isInvalid={tried && !strategy.then}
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
const GoalCheckin = ({
    firstName,
    goals,
    step,
    draft,
    tried = false,
    showShare = true,
    onStepChange,
    onDraftChange,
    onHideShare,
}) => {
    const heading = useRef(null);
    const drawn = useRef(false);
    const steps = checkinSteps(goals);
    const at = steps.indexOf(step);

    const focusHeading = () => {
        const el = heading.current;
        if (!el) return;
        el.tabIndex = -1;
        el.focus({ preventScroll: true });
    };

    // A move to another step, never the first draw, puts focus on the step's question.
    useEffect(() => {
        if (!drawn.current) {
            drawn.current = true;
            return;
        }
        focusHeading();
    }, [step]);

    // Hiding the message takes its button away: focus goes to the question.
    const hidden = useRef(false);
    useEffect(() => {
        if (showShare || !hidden.current) return;
        hidden.current = false;
        focusHeading();
    }, [showShare]);

    const items = steps.map((key, index) => {
        let status = 'unvisited';
        if (index < at) status = 'visited';
        else if (index === at) status = 'current';
        return {
            id: key,
            label: STEP_LABEL[key],
            status,
            onClick: index < at ? () => onStepChange?.(key) : undefined,
        };
    });

    let body;
    if (step === 'strategy') {
        body = <StrategyStep draft={draft} tried={tried} headingRef={heading} onChange={(patch) => onDraftChange?.(patch)} />;
    } else if (goals.cycle === 'check') {
        body = <CheckStep goalKey={step} goal={goals[step]} lastWeek={lastWeekOf(goals, step)} headingRef={heading} />;
    } else {
        body = (
            <NumberStep
                goalKey={step}
                value={draft[step]}
                lastWeek={goals.cycle === 'set' ? null : lastWeekOf(goals, step)}
                headingRef={heading}
                onChange={(value) => onDraftChange?.({ [step]: value })}
            />
        );
    }

    return (
        <div style={COLUMN} data-goal-checkin>
            {showShare ? (
                <SectionMessage
                    appearance="info"
                    dismissible={false}
                    actions={[{
                        text: "Don't show again",
                        onClick: () => {
                            hidden.current = true;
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
    cycle: PropTypes.oneOf(GOAL_CYCLES).isRequired,
    strategyPrompted: PropTypes.bool,
    effort: PropTypes.number,
    progress: PropTypes.number,
    past: PropTypes.shape({ effort: PropTypes.arrayOf(pairShape), progress: PropTypes.arrayOf(pairShape) }),
    soFar: PropTypes.shape({ effort: PropTypes.number, progress: PropTypes.number }),
    strategy: PropTypes.shape({ if: PropTypes.string, then: PropTypes.string }),
});

GoalCheckin.propTypes = {
    /** The student's first name, as the share message says it. */
    firstName: PropTypes.string.isRequired,
    /** The student's goals: their cycle, whether Strategy is asked, this week's goals and the weeks before. */
    goals: goalsShape.isRequired,
    /** The step shown: `progress`, `effort` or `strategy`. */
    step: PropTypes.oneOf(['progress', 'effort', 'strategy']).isRequired,
    /** What has been chosen: `{ effort, progress }` as typed, `{ if, ifOwn, then, thenOwn }` for Strategy. */
    draft: PropTypes.shape({
        effort: PropTypes.string,
        progress: PropTypes.string,
        if: PropTypes.string,
        ifOwn: PropTypes.string,
        then: PropTypes.string,
        thenOwn: PropTypes.string,
    }).isRequired,
    /** Finish was pressed with the strategy missing: the caption turns into the error and each missing choice is marked. */
    tried: PropTypes.bool,
    /** Whether the share-your-screen message shows. */
    showShare: PropTypes.bool,
    /** Called with a finished step's key when it is pressed in the tracker. */
    onStepChange: PropTypes.func,
    /** Called with what changed in the draft. */
    onDraftChange: PropTypes.func,
    /** Don't show again, on the share message. */
    onHideShare: PropTypes.func,
};

export { GoalCheckin };
export default GoalCheckin;
