import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { focusStepTitle } from '@/flows/shared/focusStepTitle';
import { isFocusNowhere } from '@/lib/focusable';
import { DOUBLE_PRESS_MS } from '@/lib/onePress';
import PropTypes from 'prop-types';

import {
    Button,
    Link,
    ProgressTracker,
    SectionMessage,
    Sidebar,
    StepStage,
    useBlockedSubmit,
} from '@/components';
import { useWindowNarrow } from '@/lib/pageWidth';

import { isTypedIn } from '@/lib/personBusy.js';

import { REFLECTION_SESSION, SESSION_STAGES, TUTOR_SESSIONS } from '../fixtures.js';
import { switcherOptions, switcherSessions, useSwitchSession } from '../sessionSwitcher.js';
import FlowShell from '../../shared/FlowShell.jsx';
import SaveAndExit, { SavedStatus } from '../../shared/SaveAndExit.jsx';
import SubmittedModal from './SubmittedModal.jsx';
import FormTitle from '../FormTitle.jsx';
import SubmitFailedMessage from '../SubmitFailedMessage.jsx';
import useSubmit from '../useSubmit.js';
import { ReportFlowBody } from '../report/ReportFlow.jsx';
import DidNotHappenTick, { DID_NOT_HAPPEN_ID } from '../../shared/DidNotHappenTick.jsx';
import { REFLECTION_SCREENS, REFLECTION_STEPS, SUBMITTED } from './steps.js';
import { asAlreadyShared, sharedNotesOf, sharingChanged, withSharedNotes } from './sharedNotes.js';
import { SHARED_NOTES_ID, markNotesSeen } from './SharedNotesSection.jsx';

/** Where the tutor opened Reflect from: the area the Sidebar's Back returns to, and the confirmation's way back. */
const ENTRIES = {
    sessions: { backLabel: 'Sessions', leaveLabel: 'Back to sessions' },
    reflections: { backLabel: 'Reflections', leaveLabel: 'Back to reflections' },
    home: { backLabel: 'Home', leaveLabel: 'Back to Home' },
};

/** The patterns every Screen of this flow follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Forms', 'Errors', 'Notifications', 'Common actions', 'Navigation'];

const startAnswers = (session, given = {}) => Object.fromEntries(
    REFLECTION_STEPS.map((step) => [step.id, given[step.id] ?? step.initialAnswers?.(session) ?? {}]),
);

const indexOfStep = (id) => REFLECTION_STEPS.findIndex((step) => step.id === id);

/** What Submit sends: every step's answers without the ones that no longer show. */
const sentAnswers = (answers, session) => Object.fromEntries(REFLECTION_STEPS.map((step) => [
    step.id,
    step.sent?.(answers[step.id], { session, flowAnswers: answers }) ?? answers[step.id],
]));

/** Holds back an agent's change of step while the tutor is typing: the field would go, and their words with it. */
const refuseWhileTyping = () => {
    if (isTypedIn(document.activeElement)) throw new Error('The person is typing on this step. Change step once they have finished.');
};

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
    initialEditing = false,
    onLeave,
    onSwitchSession,
    onSubmit,
    onDraftChange,
    submitStatus,
    onShownChange,
    onSidebarChange,
    hasOwnFrame = false,
}) => {
    const lastStep = REFLECTION_STEPS.length - 1;
    const startAt = Math.min(REFLECTION_SCREENS.indexOf(initialScreen), lastStep);
    const [at, setAt] = useState(startAt);
    const [submitted, setSubmitted] = useState(initialScreen === SUBMITTED);
    const [start] = useState(() => {
        const given = startAnswers(session, initialAnswers);
        return readOnly || initialScreen === SUBMITTED ? asAlreadyShared(given, session) : given;
    });
    const [answers, setAnswers] = useState(start);
    const [tried, setTried] = useState(() => Object.fromEntries(initialTried.map((id) => [id, true])));
    const [focusTarget, setFocusTarget] = useState(null);
    const [submitTried, setSubmitTried] = useState(false);
    // A submitted reflection opened again, on a step that draws a View, or one just sent and then edited. It stays a submitted one.
    const [reopened, setReopened] = useState(() => readOnly && initialScreen !== SUBMITTED && (initialEditing || Boolean(REFLECTION_STEPS[startAt].View)));
    // Its step shows read-only until Edit reflection makes the same step editable.
    const [inView, setInView] = useState(reopened && !initialEditing);
    const root = useRef(null);
    const submitButton = useRef(null);
    /** When a press last showed the shared notes instead of sending. */
    const heldAt = useRef(null);
    const { showFirstField } = useBlockedSubmit(root);
    // Counts the presses the gaps held back, so a step can open the section that holds the first one, each time.
    const [blocked, setBlocked] = useState(0);

    // Ticked on Session information: the session is reported instead of reflected on, and the report's form takes the page.
    const information = answers['session-information'];
    const didNotHappen = Boolean(information?.didNotHappen);
    const setInformation = (patch) => setAnswers((all) => ({ ...all, 'session-information': { ...all['session-information'], ...patch } }));
    // Unticked, the reflection is back on Session information, with what was already there.
    const untick = () => {
        setInformation({ didNotHappen: false });
        setAt(0);
        setFocusTarget({ kind: 'id', id: DID_NOT_HAPPEN_ID });
    };
    const wasTicked = useRef(didNotHappen);
    useEffect(() => {
        if (didNotHappen === wasTicked.current) return;
        wasTicked.current = didNotHappen;
        // The page under the tick is swapped, so focus goes back to the tick.
        if (didNotHappen) document.getElementById(DID_NOT_HAPPEN_ID)?.focus();
    }, [didNotHappen]);

    const entry = ENTRIES[from] ?? ENTRIES.sessions;
    const step = REFLECTION_STEPS[at];
    const viewing = inView && Boolean(step.View);
    // Editing what was already sent: every step's main button saves, and every step is a press away.
    const editing = reopened && !viewing && !submitted;
    const viewAt = REFLECTION_STEPS.findIndex((s) => Boolean(s.View));
    const isLast = at === lastStep;
    const saved = !submitted && (reopened || JSON.stringify(answers) !== JSON.stringify(start));
    const leave = useCallback(() => onLeave?.(), [onLeave]);

    // A host that keeps the draft while the flow is closed hears each change: the screen the tutor is on and every answer.
    const draftChange = useRef(onDraftChange);
    draftChange.current = onDraftChange;
    const screen = submitted ? SUBMITTED : REFLECTION_SCREENS[at];
    useEffect(() => {
        // A submitted reflection in view has nothing unsent to keep.
        if (viewing || (answers === start && screen === initialScreen)) return;
        draftChange.current?.({ screen, answers });
    }, [answers, initialScreen, screen, start, viewing]);

    // Saved changes go back to the submitted view; a first Submit opens the confirmation.
    const reopenedNow = useRef(reopened);
    reopenedNow.current = reopened;
    const sent = useCallback(() => {
        // Sent, each session note reads as it was shared.
        setAnswers((all) => withSharedNotes(all, session));
        if (!reopenedNow.current || viewAt < 0) {
            setSubmitted(true);
            return;
        }
        setTried({});
        setAt(viewAt);
        setInView(true);
        setFocusTarget({ kind: 'title' });
    }, [session, viewAt]);
    const { isSending, hasFailed, submit } = useSubmit({ onSubmit, onSent: sent, submitStatus, onShownChange });

    const gapsOf = (s) => s.validate(answers[s.id], { session, flowAnswers: answers, submitTried });
    const ownGaps = (s) => gapsOf(s).filter((gap) => (gap.step ?? s.id) === s.id);
    const shownGaps = tried[step.id] ? ownGaps(step) : [];
    const summaryGaps = shownGaps.filter((gap) => gap.summary !== false);

    // Focus follows the move that asked for it, once the screen it names has rendered.
    useEffect(() => {
        if (!focusTarget) return;
        const doc = root.current?.ownerDocument;
        const focusTitle = () => focusStepTitle(root.current);
        if (focusTarget.kind === 'title') focusTitle();
        else if (focusTarget.kind === 'submit') submitButton.current?.focus();
        else if (focusTarget.kind === 'notes') {
            const list = doc?.getElementById(SHARED_NOTES_ID);
            list?.focus({ preventScroll: true });
            list?.scrollIntoView?.({ block: 'nearest' });
            markNotesSeen(list);
        }
        else if (focusTarget.kind === 'question') {
            // Its section has had a frame to open. The marked field first, else the question's first control.
            const question = doc?.getElementById(focusTarget.section)?.querySelector(`[data-question="${focusTarget.question}"]`);
            const frame = doc?.defaultView.requestAnimationFrame(() => {
                (question?.querySelector('[aria-invalid="true"]') ?? question?.querySelector('input, textarea, button, [tabindex="0"]'))?.focus();
                setFocusTarget(null);
            });
            return () => doc?.defaultView.cancelAnimationFrame(frame);
        } else {
            // A section opens as it takes focus; a gap that names a question in it goes on to that.
            const gap = focusTarget.gap;
            doc?.getElementById(gap?.section ?? focusTarget.id)?.focus();
            if (gap?.question) {
                setFocusTarget({ kind: 'question', section: gap.section, question: gap.question });
                return undefined;
            }
        }
        setFocusTarget(null);
        return undefined;
    }, [focusTarget]);

    // A step starts at its title for whoever pressed to get there. An agent's press is a real
    // click too, so it is where focus is that tells: a person elsewhere keeps their place.
    const titleFor = (event) => (
        isFocusNowhere() || event?.currentTarget?.contains(document.activeElement) ? { kind: 'title' } : null
    );

    const showNotes = (event) => {
        heldAt.current = event.timeStamp;
        setFocusTarget({ kind: 'notes' });
    };

    const goOn = (event) => {
        // The rest of a double press that showed the notes does not send them. The page's one-press
        // rule counts it, since it lands on the same button.
        if (heldAt.current !== null && (event.detail > 1 || event.timeStamp - heldAt.current < DOUBLE_PRESS_MS)) return undefined;
        let gaps = gapsOf(step);
        // Save changes sends the whole reflection, so a gap on any step holds it.
        if (editing && !gaps.length) {
            const other = REFLECTION_STEPS.find((s) => ownGaps(s).length);
            if (other) gaps = ownGaps(other).map((gap) => ({ ...gap, step: other.id }));
        }
        if (!gaps.length) {
            // Saving from an earlier step would share a note Wrap-up has not shown: go there first.
            if (editing && !isLast && sharingChanged(answers, session)) {
                setAt(lastStep);
                showNotes(event);
                return undefined;
            }
            // Submit never sends notes that have not been on screen: the first press shows them.
            const list = isLast ? root.current?.querySelector(`#${SHARED_NOTES_ID}`) : null;
            if (list && !list.dataset.seen) {
                showNotes(event);
                return undefined;
            }
            if (isLast || editing) return submit(sentAnswers(withSharedNotes(answers, session), session));
            else {
                setFocusTarget(titleFor(event));
                setAt(at + 1);
            }
            return undefined;
        }
        // Submit found a gap: from here on, steps may list their gaps in the summary.
        if (isLast || editing) setSubmitTried(true);
        // Gaps here come first; otherwise go to the step the first gap names.
        const target = gaps.some((gap) => (gap.step ?? step.id) === step.id) ? step.id : gaps[0].step;
        setTried((t) => ({ ...t, [target]: true }));
        if (target !== step.id) setAt(indexOfStep(target));
        setBlocked(blocked + 1);
        showFirstField();
        return undefined;
    };

    const goBack = (event) => {
        setFocusTarget(titleFor(event));
        setAt(at - 1);
    };

    const editSubmitted = () => {
        setInView(false);
        setFocusTarget({ kind: 'submit' });
    };

    const editReflection = () => {
        setReopened(true);
        setSubmitted(false);
        setFocusTarget({ kind: 'submit' });
    };

    const sharing = sharedNotesOf(answers, session).length ? '\nShares your student notes with fellow tutors, with your name' : '';
    let mainLabel = isLast ? 'Submit' : `Next: ${REFLECTION_STEPS[at + 1].label}`;
    let mainConfirm = isLast ? `Submits the reflection to your supervisor\nYou can still edit your answers${sharing}` : undefined;
    if (editing) {
        mainLabel = 'Save changes';
        mainConfirm = `Sends your changes to your supervisor\nYou can still edit your answers${sharing}`;
    }
    if (hasFailed && (isLast || editing)) mainLabel = 'Try again';

    const stepItems = REFLECTION_STEPS.map((s, i) => {
        const done = submitted || viewing || i < at || (editing && i !== at);
        // A submitted reflection in view: its step is done and the one being read.
        const doneHere = viewing && i === at;
        return {
            id: s.id,
            label: s.label,
            status: doneHere ? 'visited-current' : done ? 'visited' : i === at ? 'current' : 'unvisited',
            ...(done && !submitted && !viewing && !isSending ? {
                onClick: (event) => {
                    // An agent's change comes with no event.
                    // It also leaves the person's focus where it is.
                    if (!event) refuseWhileTyping();
                    else setFocusTarget(titleFor(event));
                    setAt(i);
                },
            } : {}),
        };
    });

    // A row of three steps cuts their names under 768, so they stack there and keep their width.
    const isNarrow = useWindowNarrow();
    const tracker = <ProgressTracker items={stepItems} spacing="compact" orientation={isNarrow ? 'vertical' : 'horizontal'} label="Reflection steps" />;

    const pageHeader = <FormTitle title={step.title} session={session} aside={step.titleAside} />;

    // The switcher lists today's sessions, and this session where it falls if it is not among them.
    const sessions = useMemo(
        () => switcherSessions(TUTOR_SESSIONS, session),
        [session]
    );

    const switchSession = useSwitchSession(onSwitchSession);

    const sidebarInner = useMemo(() => ({
        areaLabel: entry.backLabel,
        label: 'Session stages',
        rows: SESSION_STAGES.map((stage) => ({ ...stage, done: stage.id !== 'reflect' || submitted || reopened })),
        switcher: {
            label: 'Switch session',
            value: session.id,
            options: switcherOptions(sessions),
            onChange: switchSession,
        },
    }), [entry.backLabel, reopened, session.id, sessions, submitted]);

    useEffect(() => {
        // While the report has the page, it reports its own Sidebar.
        if (didNotHappen) return undefined;
        onSidebarChange?.({ inner: sidebarInner });
        return () => onSidebarChange?.(null);
    }, [didNotHappen, onSidebarChange, sidebarInner]);

    const sidebar = (
        <Sidebar
            user="tutor"
            storageKey={null}
            activeId="reflect"
            inner={sidebarInner}
            onBack={leave}
        />
    );

    if (didNotHappen) {
        return (
            <ReportFlowBody
                session={session}
                title={REFLECTION_STEPS[0].title}
                backLabel={entry.backLabel}
                leaveLabel={entry.leaveLabel}
                lead={<DidNotHappenTick checked onChange={untick} />}
                initialAnswers={information.report}
                readOnly={readOnly}
                initialEditing={initialEditing}
                onDraftChange={({ answers: report }) => setInformation({ report })}
                onSubmit={(report) => onSubmit?.({ 'session-information': { didNotHappen: true, report } })}
                submitStatus={submitStatus}
                onLeave={leave}
                onSwitchSession={onSwitchSession}
                onSidebarChange={onSidebarChange}
                hasOwnFrame={hasOwnFrame}
            />
        );
    }

    const Body = viewing ? step.View : step.Screen;

    return (
        <FlowShell
            ref={root}
            data-reflection-flow
            hasOwnFrame={hasOwnFrame}
            sidebar={sidebar}
            context={`Reflect${submitted || reopened ? '' : ` · due ${session.due}`}`}
            trailing={isNarrow ? <div style={{ flexShrink: 0 }}>{tracker}</div> : tracker}
            header={pageHeader}
            actionsLabel="Reflection actions"
            leadingAction={viewing
                ? <SavedStatus />
                : <SaveAndExit appearance="link" spacing="default" saved={saved} onExit={leave} />}
            // A key for each step's action, so the rest of a double press never lands on the next step's (`@/lib/onePress`).
            actions={viewing ? (
                <Button text="Edit reflection" appearance="primary" spacing="default" onClick={editSubmitted} />
            ) : [
                at > 0 ? (
                    <Button
                        key={`back-${step.id}`}
                        text="Back"
                        spacing="default"
                        disabled={submitted || isSending}
                        onClick={goBack}
                    />
                ) : null,
                <Button
                    key={`next-${step.id}`}
                    ref={submitButton}
                    text={mainLabel}
                    isLoading={(isLast || editing) && isSending}
                    appearance="primary"
                    spacing="default"
                    onClick={goOn}
                    data-agent-confirm={mainConfirm}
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
            {hasFailed && (isLast || editing) ? <SubmitFailedMessage title={editing ? 'Your changes didn’t save' : 'Your reflection didn’t submit'} /> : null}
            {summaryGaps.length ? (
                <SectionMessage
                    appearance="danger"
                    dismissible={false}
                    title={step.id === 'wrap-up'
                        ? `Answer ${summaryGaps.length} question${summaryGaps.length === 1 ? '' : 's'} to ${editing ? 'save' : 'submit'}`
                        : `Fix ${summaryGaps.length} thing${summaryGaps.length === 1 ? '' : 's'} to continue`}
                >
                    {/* Each link moves focus to its gap's control, so the click is caught on the list. */}
                    <ul
                        style={{ margin: 0, paddingInlineStart: 'var(--pad-x-md)' }}
                        onClick={(event) => {
                            const link = event.target.closest?.('a[href^="#"]');
                            if (!link) return;
                            event.preventDefault();
                            const id = link.getAttribute('href').slice(1);
                            setFocusTarget({ kind: 'id', id, gap: summaryGaps.find((gap) => gap.id === id) });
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
            {/* Answers on their way are not for changing: what lands is what shows. */}
            <div inert={isSending} style={{ display: 'contents' }}>
            <StepStage step={at} axis="across" maxSteps={REFLECTION_STEPS.length} labels={REFLECTION_STEPS.map((s) => s.label)}>
                <Body
                    session={session}
                    answers={answers[step.id]}
                    onAnswersChange={(next) => setAnswers((all) => ({ ...all, [step.id]: next }))}
                    flowAnswers={answers}
                    showErrors={Boolean(tried[step.id])}
                    blocked={blocked}
                />
            </StepStage>
            </div>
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
    /** With `readOnly`: opens on `initialScreen` as Edit reflection leaves it, for edits the tutor has not sent yet. */
    initialEditing: PropTypes.bool,
    /** Called by every way out: the Sidebar's Back, Save and exit, and the confirmation's way back. */
    onLeave: PropTypes.func,
    /** `(sessionId)`: the session picked in the Sidebar's switcher, for the page to open. The form's answers are the page's to keep. */
    onSwitchSession: PropTypes.func,
    /** Called with the answers when Submit sends the reflection, as the confirmation opens. An answer that no longer shows, such as a description under No, is left out. */
    onSubmit: PropTypes.func,
    /**
     * Optional: called with `{ screen, answers }` each time the tutor moves or
     * changes an answer (not on opening), so a host can keep the draft and
     * hand it back through `initialScreen` and `initialAnswers`.
     */
    onDraftChange: PropTypes.func,
    /** Where the send stands, from a host that keeps it (`useSessionForms`): `saving`, `failed` or null. */
    submitStatus: PropTypes.oneOf(['saving', 'failed']),
    /** Called with true as the form opens and false as it closes. */
    onShownChange: PropTypes.func,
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
 * on the last step opens the confirmation. When the send takes time, Submit
 * shows it and the answers hold still; one that fails keeps the step, says so
 * at the top and offers Try again.
 *
 * It owns where the tutor is, every answer and which steps show their gaps,
 * all in memory; each step's page body is the step's own (`steps.js` holds
 * the contract). A host that passes `onDraftChange` keeps them while the flow
 * is closed. Nothing changes the URL, so a reload starts over. Submit sends
 * only the answers that show.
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
    /** With `readOnly`: opens on `initialScreen` as Edit reflection leaves it, for edits the tutor has not sent yet. */
    initialEditing: PropTypes.bool,
    /** Called by every way out: the Sidebar's Back, Save and exit, and the confirmation's way back. */
    onLeave: PropTypes.func,
};

export default ReflectionFlow;
