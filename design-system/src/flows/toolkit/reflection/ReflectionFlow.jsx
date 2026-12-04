import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, FooterActions, Heading, Link, LinkButton, PageHeader, ProgressTracker, SectionMessage, Sidebar } from '@/components';
import { Frame, Page, StepStage } from '@/templates';

import { REFLECTION_SESSION, SESSION_STAGES, TUTOR_SESSIONS } from '../fixtures.js';
import SubmittedConfirmation from './SubmittedConfirmation.jsx';
import { REFLECTION_SCREENS, REFLECTION_STEPS, SUBMITTED } from './steps.js';

/** Where the tutor opened Reflect from: the area the Sidebar's Back returns to, and the confirmation's way back. */
const ENTRIES = {
    sessions: { backLabel: 'Sessions', leaveLabel: 'Back to sessions' },
    reflections: { backLabel: 'Reflections', leaveLabel: 'Back to reflections' },
};

/** The gap summary's id, for focus. */
const GAPS_ID = 'reflection-gaps';

const startAnswers = (session, given = {}) => Object.fromEntries(
    REFLECTION_STEPS.map((step) => [step.id, given[step.id] ?? step.initialAnswers?.(session) ?? {}]),
);

const indexOfStep = (id) => REFLECTION_STEPS.findIndex((step) => step.id === id);

/**
 * Save and exit at the footer's leading edge, with the Saved status beside it
 * once the tutor has answered something. FooterActions styles its leading
 * action through `appearance`, `spacing` and `className`, which pass on here.
 */
const SaveAndExit = ({ saved, onExit, className, ...linkProps }) => (
    <span className={className} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
        <LinkButton
            {...linkProps}
            text="Save and exit"
            href="#save-and-exit"
            onClick={(event) => { event.preventDefault(); onExit(); }}
        />
        {saved ? <span role="status" className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>Saved</span> : null}
    </span>
);

SaveAndExit.propTypes = {
    saved: PropTypes.bool,
    onExit: PropTypes.func.isRequired,
    className: PropTypes.string,
};

/**
 * A submitted reflection's footer lead: the Saved status alone. FooterActions
 * hands its lead button props too; only the placement class is drawn.
 */
const SavedStatus = ({ className }) => (
    <span role="status" className={['body-sm', className].filter(Boolean).join(' ')} style={{ color: 'var(--ds-text-subtle)' }}>Saved</span>
);

SavedStatus.propTypes = {
    className: PropTypes.string,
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
const ReflectionFlow = ({
    session = REFLECTION_SESSION,
    initialScreen = REFLECTION_SCREENS[0],
    initialAnswers,
    initialTried = [],
    from = 'sessions',
    readOnly = false,
    onLeave,
}) => {
    const lastStep = REFLECTION_STEPS.length - 1;
    const startAt = Math.min(REFLECTION_SCREENS.indexOf(initialScreen), lastStep);
    const [at, setAt] = useState(startAt);
    const [submitted, setSubmitted] = useState(initialScreen === SUBMITTED);
    const [start] = useState(() => startAnswers(session, initialAnswers));
    const [answers, setAnswers] = useState(start);
    const [tried, setTried] = useState(() => Object.fromEntries(initialTried.map((id) => [id, true])));
    const [focusTarget, setFocusTarget] = useState(null);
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
    const leave = () => onLeave?.();

    const gapsOf = (s) => s.validate(answers[s.id], { session, flowAnswers: answers });
    const ownGaps = (s) => gapsOf(s).filter((gap) => (gap.step ?? s.id) === s.id);
    const shownGaps = tried[step.id] ? ownGaps(step) : [];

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
            if (isLast) setSubmitted(true);
            else setAt(at + 1);
            return;
        }
        // Gaps here come first; otherwise go to the step the first gap names.
        const target = gaps.some((gap) => (gap.step ?? step.id) === step.id) ? step.id : gaps[0].step;
        setTried((t) => ({ ...t, [target]: true }));
        if (target !== step.id) setAt(indexOfStep(target));
        setFocusTarget({ kind: 'id', id: GAPS_ID });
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
        return {
            id: s.id,
            label: s.label,
            status: done ? 'visited' : i === at ? 'current' : 'unvisited',
            ...(done && !submitted && !viewing ? { onClick: () => setAt(i) } : {}),
        };
    });

    // The band over the page: the due line, then the ProgressTracker, under one hairline.
    // It runs to the Frame's edges and stays put while the page scrolls, like the footer.
    const stepBand = (
        <div
            style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 'var(--inline-lg)',
                flex: '0 0 auto',
                minInlineSize: 0,
                minBlockSize: 'var(--frame-head-band)',
                paddingInline: 'var(--page-pad)',
                paddingBlock: 'var(--pad-y-md)',
                borderBlockEnd: 'var(--border-width-default) solid var(--ds-border)',
                boxSizing: 'border-box',
                background: 'var(--ds-surface)',
            }}
        >
            <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                Reflect
                {submitted || reopened ? null : ` · due ${session.due}`}
            </span>
            <ProgressTracker items={stepItems} spacing="compact" label="Reflection steps" />
        </div>
    );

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

    const sidebar = (
        <Sidebar
            user="tutor"
            storageKey={null}
            activeId="reflect"
            inner={{
                areaLabel: entry.backLabel,
                label: 'Session stages',
                rows: SESSION_STAGES.map((stage) => ({ ...stage, done: stage.id !== 'reflect' || submitted || reopened })),
                switcher: {
                    label: 'Switch session',
                    value: session.id,
                    options: TUTOR_SESSIONS.map((s) => ({ id: s.id, text: `${s.school} · ${s.teacher} · ${s.startLabel}` })),
                },
            }}
            onBack={leave}
        />
    );

    const Body = viewing ? step.View : step.Screen;

    return (
        <div ref={root} data-reflection-flow style={{ position: 'relative', blockSize: '100%' }}>
            <div inert={submitted ? true : undefined} aria-hidden={submitted ? true : undefined} style={{ blockSize: '100%' }}>
                <Frame surfaceDirect sidebarDocked sidebar={sidebar}>
                    {/* The step band and the footer run to the Frame's edges; the page scrolls between them. */}
                    <div
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            flex: '1 1 auto',
                            minBlockSize: 0,
                            marginInline: 'calc(-1 * var(--page-pad))',
                            marginBlock: 'calc(-1 * var(--page-pad))',
                        }}
                    >
                        {stepBand}
                        <div
                            style={{
                                flex: '1 1 auto',
                                minBlockSize: 0,
                                overflowY: 'auto',
                                padding: 'var(--page-pad)',
                                borderBlockEnd: 'var(--border-width-default) solid var(--ds-border)',
                                boxSizing: 'border-box',
                            }}
                        >
                            <div style={{ maxInlineSize: 'var(--content-max-width-reading)', marginInline: 'auto' }}>
                                <Page header={pageHeader}>
                                    {step.help && !submitted ? (
                                        <p className="body-default" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>{step.help}</p>
                                    ) : null}
                                    {shownGaps.length ? (
                                        <SectionMessage
                                            id={GAPS_ID}
                                            tabIndex={-1}
                                            appearance="danger"
                                            dismissible={false}
                                            title={`Fix ${shownGaps.length} thing${shownGaps.length === 1 ? '' : 's'} to continue`}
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
                                                {shownGaps.map((gap) => (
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
                                </Page>
                            </div>
                        </div>
                        <div
                            role="group"
                            aria-label="Reflection actions"
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                flex: '0 0 auto',
                                blockSize: 'var(--frame-footer-height)',
                                paddingInline: 'var(--page-pad)',
                                boxSizing: 'border-box',
                                background: 'var(--ds-surface)',
                            }}
                        >
                            {viewing ? (
                                <FooterActions
                                    style={{ inlineSize: '100%', maxInlineSize: 'var(--content-max-width-reading)', marginInline: 'auto' }}
                                    leadingAction={<SavedStatus />}
                                >
                                    <Button text="Edit reflection" appearance="primary" spacing="default" onClick={editSubmitted} />
                                </FooterActions>
                            ) : (
                                <FooterActions
                                    style={{ inlineSize: '100%', maxInlineSize: 'var(--content-max-width-reading)', marginInline: 'auto' }}
                                    leadingAction={<SaveAndExit appearance="link" spacing="default" saved={saved} onExit={leave} />}
                                >
                                    {at > 0 ? (
                                        <Button text="Back" spacing="default" isDisabled={submitted} onClick={() => setAt(at - 1)} />
                                    ) : null}
                                    <Button
                                        ref={submitButton}
                                        text={isLast ? 'Submit' : `Next: ${REFLECTION_STEPS[at + 1].label}`}
                                        appearance="primary"
                                        spacing="default"
                                        onClick={goOn}
                                    />
                                </FooterActions>
                            )}
                        </div>
                    </div>
                </Frame>
            </div>
            {submitted ? (
                <SubmittedConfirmation
                    session={session}
                    flowAnswers={answers}
                    leaveLabel={entry.leaveLabel}
                    onEdit={editReflection}
                    onLeave={leave}
                />
            ) : null}
        </div>
    );
};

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
