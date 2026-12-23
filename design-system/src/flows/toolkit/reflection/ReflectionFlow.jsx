import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    Heading,
    Link,
    PageHeader,
    ProgressTracker,
    SectionMessage,
    Sidebar,
    StepStage,
} from '@/components';

import { REFLECTION_SESSION, SESSION_STAGES, TUTOR_SESSIONS } from '../fixtures.js';
import { switcherOptions, switcherSessions } from '../sessionSwitcher.js';
import FlowShell from '../../shared/FlowShell.jsx';
import SaveAndExit, { SavedStatus } from '../../shared/SaveAndExit.jsx';
import SubmittedModal from './SubmittedModal.jsx';
import { REFLECTION_SCREENS, REFLECTION_STEPS, SUBMITTED } from './steps.js';

/** Where the tutor opened Reflect from: the area the Sidebar's Back returns to, and the confirmation's way back. */
const ENTRIES = {
    sessions: { backLabel: 'Sessions', leaveLabel: 'Back to sessions' },
    reflections: { backLabel: 'Reflections', leaveLabel: 'Back to reflections' },
    home: { backLabel: 'Home', leaveLabel: 'Back to Home' },
};

/** The gap summary's id, for focus. */
const GAPS_ID = 'reflection-gaps';

/** The patterns every Screen of this flow follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Forms', 'Errors', 'Notifications', 'Common actions', 'Navigation'];

const startAnswers = (session, given = {}) => Object.fromEntries(
    REFLECTION_STEPS.map((step) => [step.id, given[step.id] ?? step.initialAnswers?.(session) ?? {}]),
);

const indexOfStep = (id) => REFLECTION_STEPS.findIndex((step) => step.id === id);

/**
 * The body of the Reflection flow (everything inside the Frame):
 * session information, students, wrap-up and escalations steps, with the
 * step tracker in the band and Save and exit in the footer.
 */
export const ReflectionFlowBody = ({
    session = REFLECTION_SESSION,
    initialScreen = REFLECTION_SCREENS[0],
    initialAnswers,
    initialTried = [],
    from = 'sessions',
    readOnly = false,
    onLeave,
    onSubmit,
    onDraftChange,
    onSidebarChange,
    hasOwnFrame = false,
}) => {
    const lastStep = REFLECTION_STEPS.length - 1;
    const startAt = Math.min(REFLECTION_SCREENS.indexOf(initialScreen), lastStep);
    const [at, setAt] = useState(startAt);
    const [submitted, setSubmitted] = useState(initialScreen === SUBMITTED);
    const [start] = useState(() => startAnswers(session, initialAnswers));
    const [answers, setAnswers] = useState(start);
    const [tried, setTried] = useState(() => Object.fromEntries(initialTried.map((id) => [id, true])));
    const [focusTarget, setFocusTarget] = useState(null);
    const [submitTried, setSubmitTried] = useState(false);
    // A submitted reflection opened again, on a step that draws a View. It stays a submitted one after Edit reflection.
    const [reopened] = useState(() => readOnly && initialScreen !== SUBMITTED && Boolean(REFLECTION_STEPS[startAt].View));
    // Its step shows read-only until Edit reflection makes the same step editable.
    const [inView, setInView] = useState(reopened);
    const root = useRef(null);
    const submitButton = useRef(null);

    const entry = ENTRIES[from] ?? ENTRIES.sessions;
    const step = REFLECTION_STEPS[at];
    const viewing = inView && Boolean(step.View);
    const isLast = at === lastStep;
    const saved = !submitted && (reopened || JSON.stringify(answers) !== JSON.stringify(start));
    const leave = useCallback(() => onLeave?.(), [onLeave]);

    // A host that keeps the draft while the flow is closed hears each change: the screen the tutor is on and every answer.
    const draftChange = useRef(onDraftChange);
    draftChange.current = onDraftChange;
    const screen = submitted ? SUBMITTED : REFLECTION_SCREENS[at];
    useEffect(() => {
        if (answers === start && screen === initialScreen) return;
        draftChange.current?.({ screen, answers });
    }, [answers, initialScreen, screen, start]);

    const gapsOf = (s) => s.validate(answers[s.id], { session, flowAnswers: answers, submitTried });
    const ownGaps = (s) => gapsOf(s).filter((gap) => (gap.step ?? s.id) === s.id);
    const shownGaps = tried[step.id] ? ownGaps(step) : [];
    const summaryGaps = shownGaps.filter((gap) => gap.summary !== false);

    // Focus follows the move that asked for it, once the screen it names has rendered.
    useEffect(() => {
        if (!focusTarget) return;
        const doc = root.current?.ownerDocument;
        if (focusTarget.kind === 'submit') submitButton.current?.focus();
        else doc?.getElementById(focusTarget.id)?.focus();
        setFocusTarget(null);
    }, [focusTarget]);

    const goOn = () => {
        const gaps = gapsOf(step);
        if (!gaps.length) {
            if (isLast) {
                setSubmitted(true);
                onSubmit?.(answers);
            } else {
                // The next step's button is a new one, so it takes the focus this one holds.
                if (submitButton.current?.matches(':focus')) setFocusTarget({ kind: 'submit' });
                setAt(at + 1);
            }
            return;
        }
        // Submit found a gap: from here on, steps may list their gaps in the summary.
        const nextSubmitTried = submitTried || isLast;
        if (isLast) setSubmitTried(true);
        // Gaps here come first; otherwise go to the step the first gap names.
        const target = gaps.some((gap) => (gap.step ?? step.id) === step.id) ? step.id : gaps[0].step;
        const targetStep = REFLECTION_STEPS[indexOfStep(target)];
        const targetGaps = targetStep.validate(answers[target], {
            session,
            flowAnswers: answers,
            submitTried: nextSubmitTried,
        }).filter((gap) => (gap.step ?? target) === target);
        const targetSummaryGaps = targetGaps.filter((gap) => gap.summary !== false);

        setTried((t) => ({ ...t, [target]: true }));
        if (target !== step.id) setAt(indexOfStep(target));
        if (targetSummaryGaps.length > 0) {
            setFocusTarget({ kind: 'id', id: GAPS_ID });
        } else if (targetGaps.length > 0) {
            setFocusTarget({ kind: 'id', id: targetGaps[0].id });
        }
    };

    const editSubmitted = () => {
        setInView(false);
        setFocusTarget({ kind: 'submit' });
    };

    const editReflection = () => {
        setSubmitted(false);
        setFocusTarget({ kind: 'submit' });
    };

    const stepItems = REFLECTION_STEPS.map((s, i) => {
        const done = submitted || viewing || i < at;
        // A submitted reflection in view: its step is done and the one being read.
        const doneHere = viewing && i === at;
        return {
            id: s.id,
            label: s.label,
            status: doneHere ? 'visited-current' : done ? 'visited' : i === at ? 'current' : 'unvisited',
            ...(done && !submitted && !viewing ? { onClick: () => setAt(i) } : {}),
        };
    });

    const pageHeader = step.titleAside ? (
        <PageHeader
            disableTitleStyles
            title={(
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                    <Heading size="xxl">{step.title}</Heading>
                    {step.titleAside}
                </span>
            )}
        />
    ) : (
        <PageHeader title={step.title} />
    );

    // The switcher lists today's sessions, and this session where it falls if it is not among them.
    const sessions = useMemo(
        () => switcherSessions(TUTOR_SESSIONS, session),
        [session]
    );

    const sidebarInner = useMemo(() => ({
        areaLabel: entry.backLabel,
        label: 'Session stages',
        rows: SESSION_STAGES.map((stage) => ({ ...stage, done: stage.id !== 'reflect' || submitted || reopened })),
        switcher: {
            label: 'Switch session',
            value: session.id,
            options: switcherOptions(sessions),
        },
    }), [entry.backLabel, reopened, session.id, sessions, submitted]);

    useEffect(() => {
        onSidebarChange?.({ inner: sidebarInner });
        return () => onSidebarChange?.(null);
    }, [onSidebarChange, sidebarInner]);

    const sidebar = (
        <Sidebar
            user="tutor"
            storageKey={null}
            activeId="reflect"
            inner={sidebarInner}
            onBack={leave}
        />
    );

    const Body = viewing ? step.View : step.Screen;

    return (
        <FlowShell
            ref={root}
            data-reflection-flow
            hasOwnFrame={hasOwnFrame}
            sidebar={sidebar}
            context={`Reflect${submitted || reopened ? '' : ` · due ${session.due}`}`}
            trailing={<ProgressTracker items={stepItems} spacing="compact" label="Reflection steps" />}
            header={pageHeader}
            actionsLabel="Reflection actions"
            leadingAction={viewing
                ? <SavedStatus />
                : <SaveAndExit appearance="link" spacing="default" saved={saved} onExit={leave} />}
            actions={viewing ? (
                <Button text="Edit reflection" appearance="primary" spacing="default" onClick={editSubmitted} />
            ) : [
                at > 0 ? (
                    <Button key="back" text="Back" spacing="default" disabled={submitted} onClick={() => setAt(at - 1)} />
                ) : null,
                // A key for each step's action, so the rest of a double press on Next never submits (`@/lib/onePress`).
                <Button
                    key={`next-${step.id}`}
                    ref={submitButton}
                    text={isLast ? 'Submit' : `Next: ${REFLECTION_STEPS[at + 1].label}`}
                    appearance="primary"
                    spacing="default"
                    onClick={goOn}
                    data-agent-confirm={isLast ? 'Submits the reflection to your supervisor\nYou can still edit your answers' : undefined}
                />,
            ]}
            overlay={submitted ? (
                <SubmittedModal
                    session={session}
                    flowAnswers={answers}
                    leaveLabel={entry.leaveLabel}
                    onEdit={editReflection}
                    onLeave={leave}
                />
            ) : null}
        >
            {step.help && !submitted ? (
                <p className="body-default" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>{step.help}</p>
            ) : null}
            {summaryGaps.length ? (
                <SectionMessage
                    id={GAPS_ID}
                    tabIndex={-1}
                    appearance="danger"
                    dismissible={false}
                    title={`Fix ${summaryGaps.length} thing${summaryGaps.length === 1 ? '' : 's'} to continue`}
                >
                    {/* Each link moves focus to its gap's control, so the click is caught on the list. */}
                    <ul
                        style={{ margin: 0, paddingInlineStart: 'var(--pad-x-md)' }}
                        onClick={(event) => {
                            const link = event.target.closest?.('a[href^="#"]');
                            if (!link) return;
                            event.preventDefault();
                            setFocusTarget({ kind: 'id', id: link.getAttribute('href').slice(1) });
                        }}
                    >
                        {summaryGaps.map((gap) => (
                            <li key={gap.id}>
                                <Link href={`#${gap.id}`}>{gap.label}</Link>
                            </li>
                        ))}
                    </ul>
                </SectionMessage>
            ) : null}
            <StepStage step={at} axis="across" maxSteps={REFLECTION_STEPS.length} labels={REFLECTION_STEPS.map((s) => s.label)}>
                <Body
                    session={session}
                    answers={answers[step.id]}
                    onAnswersChange={(next) => setAnswers((all) => ({ ...all, [step.id]: next }))}
                    flowAnswers={answers}
                    showErrors={Boolean(tried[step.id])}
                />
            </StepStage>
        </FlowShell>
    );
};

ReflectionFlowBody.propTypes = {
    /** The session the reflection is for; defaults to the Toolkit fixture. */
    session: PropTypes.object,
    /** The screen the flow opens on: a step's id, or `submitted` for the confirmation. */
    initialScreen: PropTypes.oneOf(REFLECTION_SCREENS),
    /** Answers to start from, by step id; a step left out starts from its own `initialAnswers`. */
    initialAnswers: PropTypes.object,
    /** Step ids that open with their gaps already marked, as if Next had been pressed: a drawn error state's story. */
    initialTried: PropTypes.arrayOf(PropTypes.oneOf(REFLECTION_STEPS.map((step) => step.id))),
    /** Where Reflect was opened from: the area the Sidebar's Back names, and the confirmation's way back. */
    from: PropTypes.oneOf(Object.keys(ENTRIES)),
    /**
     * Opens a submitted reflection read-only on `initialScreen`, with Edit
     * reflection to change it. Only a step with a read-only `View` (Students)
     * opens this way; on any other step it does nothing.
     */
    readOnly: PropTypes.bool,
    /** Called by every way out: the Sidebar's Back, Save and exit, and the confirmation's way back. */
    onLeave: PropTypes.func,
    /** Called with the answers when Submit sends the reflection, as the confirmation opens. */
    onSubmit: PropTypes.func,
    /**
     * Optional: called with `{ screen, answers }` each time the tutor moves or
     * changes an answer (not on opening), so a host can keep the draft and
     * hand it back through `initialScreen` and `initialAnswers`.
     */
    onDraftChange: PropTypes.func,
    /** Optional: called with `{ inner }`, the inner Sidebar config, when hosted in an outer Frame (null on leaving). */
    onSidebarChange: PropTypes.func,
    /** Whether the flow renders its own Frame (default false for body). */
    hasOwnFrame: PropTypes.bool,
};

/**
 * The Reflection flow's shell: one session's Reflect form in the Frame. The
 * Sidebar's inner mode lists the session's stages; the page header holds the
 * step's title with the due line and the ProgressTracker under it; the step's
 * page body follows, then Save and exit, Back and Next along the foot. Submit
 * on the last step opens the confirmation.
 *
 * It owns where the tutor is, every answer and which steps show their gaps,
 * all in memory; each step's page body is the step's own (`steps.js` holds
 * the contract). Nothing changes the URL and nothing is kept, so a reload
 * starts over.
 */
const ReflectionFlow = (props) => (
    <ReflectionFlowBody {...props} hasOwnFrame={true} />
);

ReflectionFlow.propTypes = {
    /** The session the reflection is for; defaults to the Toolkit fixture. */
    session: PropTypes.object,
    /** The screen the flow opens on: a step's id, or `submitted` for the confirmation. */
    initialScreen: PropTypes.oneOf(REFLECTION_SCREENS),
    /** Answers to start from, by step id; a step left out starts from its own `initialAnswers`. */
    initialAnswers: PropTypes.object,
    /** Step ids that open with their gaps already marked, as if Next had been pressed: a drawn error state's story. */
    initialTried: PropTypes.arrayOf(PropTypes.oneOf(REFLECTION_STEPS.map((step) => step.id))),
    /** Where Reflect was opened from: the area the Sidebar's Back names, and the confirmation's way back. */
    from: PropTypes.oneOf(Object.keys(ENTRIES)),
    /**
     * Opens a submitted reflection read-only on `initialScreen`, with Edit
     * reflection to change it. Only a step with a read-only `View` (Students)
     * opens this way; on any other step it does nothing.
     */
    readOnly: PropTypes.bool,
    /** Called by every way out: the Sidebar's Back, Save and exit, and the confirmation's way back. */
    onLeave: PropTypes.func,
};

export default ReflectionFlow;
