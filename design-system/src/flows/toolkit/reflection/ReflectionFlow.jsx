import React, { useState } from 'react';
import PropTypes from 'prop-types';

import { Button, FooterActions, LinkButton, PageHeader, ProgressTracker, Sidebar } from '@/components';
import { Frame, Page, StepStage } from '@/templates';

import { REFLECTION_SESSION, SESSION_STAGES, TUTOR_SESSIONS } from '../fixtures.js';
import SubmittedConfirmation from './SubmittedConfirmation.jsx';
import { REFLECTION_SCREENS, REFLECTION_STEPS, SUBMITTED } from './steps.js';

/** Where the tutor opened Reflect from: it names the Sidebar's Back and the confirmation's way back. */
const ENTRIES = {
    sessions: { backLabel: 'Sessions', leaveLabel: 'Back to sessions' },
    reflections: { backLabel: 'Reflection', leaveLabel: 'Back to reflections' },
};

const startAnswers = (session, given = {}) => Object.fromEntries(
    REFLECTION_STEPS.map((step) => [step.id, given[step.id] ?? step.initialAnswers?.(session) ?? {}]),
);

/**
 * The Reflection flow's shell: one session's Reflect form in the Frame, with
 * the session's stages in the Sidebar's inner mode, the three steps in the
 * page header's stepper, the step's page in the middle and Save and exit, Back
 * and Next along the foot. Submit on the last step opens the confirmation.
 *
 * It owns where the tutor is and every answer, in memory; each step's page
 * body is the step's own (`steps.js` holds the contract). Nothing changes the
 * URL and nothing is kept, so a reload starts over.
 */
const ReflectionFlow = ({
    session = REFLECTION_SESSION,
    initialScreen = REFLECTION_SCREENS[0],
    initialAnswers,
    from = 'sessions',
    onLeave,
}) => {
    const lastStep = REFLECTION_STEPS.length - 1;
    const [at, setAt] = useState(() => Math.min(REFLECTION_SCREENS.indexOf(initialScreen), lastStep));
    const [submitted, setSubmitted] = useState(initialScreen === SUBMITTED);
    const [answers, setAnswers] = useState(() => startAnswers(session, initialAnswers));
    const [tried, setTried] = useState({});

    const entry = ENTRIES[from] ?? ENTRIES.sessions;
    const step = REFLECTION_STEPS[at];
    const isLast = at === lastStep;
    const leave = () => onLeave?.();

    const goTo = (index) => {
        setAt(index);
    };

    const goOn = () => {
        const gaps = step.validate(answers[step.id], { session, flowAnswers: answers });
        if (gaps.length) {
            setTried((t) => ({ ...t, [step.id]: true }));
            return;
        }
        if (isLast) setSubmitted(true);
        else goTo(at + 1);
    };

    const stepItems = REFLECTION_STEPS.map((s, i) => {
        const done = submitted || i < at;
        return {
            id: s.id,
            label: s.label,
            status: done ? 'visited' : i === at ? 'current' : 'unvisited',
            ...(done && !submitted ? { onClick: () => goTo(i) } : {}),
        };
    });

    const header = (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-lg)', inlineSize: '100%', minInlineSize: 0 }}>
            <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                Reflect
                {submitted ? null : ` · due ${session.due}`}
            </span>
            <ProgressTracker items={stepItems} spacing="compact" label="Reflection steps" />
        </div>
    );

    const sidebar = (
        <Sidebar
            user="tutor"
            storageKey={null}
            activeId="reflect"
            inner={{
                areaLabel: entry.backLabel,
                label: 'Session stages',
                rows: SESSION_STAGES.map((stage) => ({ ...stage, done: stage.id !== 'reflect' || submitted })),
                switcher: {
                    label: 'Switch session',
                    value: session.id,
                    options: TUTOR_SESSIONS.map((s) => ({ id: s.id, text: `${s.school} · ${s.startLabel}` })),
                },
            }}
            onBack={leave}
        />
    );

    const { Screen } = step;

    return (
        <div style={{ position: 'relative', blockSize: '100%' }}>
            <div inert={submitted ? true : undefined} style={{ blockSize: '100%' }}>
                <Frame surfaceDirect sidebarDocked header={header} sidebar={sidebar}>
                    {/* The footer runs to the Frame's foot and edges, under one hairline. */}
                    <div
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            flex: '1 1 auto',
                            minBlockSize: 0,
                            marginInline: 'calc(-1 * var(--page-pad))',
                            marginBlockEnd: 'calc(-1 * var(--page-pad))',
                        }}
                    >
                        <div
                            style={{
                                flex: '1 1 auto',
                                minBlockSize: 0,
                                overflowY: 'auto',
                                paddingInline: 'var(--page-pad)',
                                paddingBlockEnd: 'var(--page-pad)',
                                borderBlockEnd: 'var(--border-width-default) solid var(--ds-border)',
                                boxSizing: 'border-box',
                            }}
                        >
                            <div style={{ maxInlineSize: 'var(--content-max-width-reading)', marginInline: 'auto' }}>
                                <StepStage step={at} axis="across" maxSteps={REFLECTION_STEPS.length} labels={REFLECTION_STEPS.map((s) => s.label)}>
                                    <Page header={<PageHeader title={step.title} />}>
                                        {step.help && !submitted ? (
                                            <p className="body-md" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>{step.help}</p>
                                        ) : null}
                                        <Screen
                                            session={session}
                                            answers={answers[step.id]}
                                            onAnswersChange={(next) => setAnswers((all) => ({ ...all, [step.id]: next }))}
                                            flowAnswers={answers}
                                            showErrors={Boolean(tried[step.id])}
                                        />
                                    </Page>
                                </StepStage>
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
                            <FooterActions
                                style={{ inlineSize: '100%', maxInlineSize: 'var(--content-max-width-reading)', marginInline: 'auto' }}
                                leadingAction={(
                                    <LinkButton
                                        text="Save and exit"
                                        href="#save-and-exit"
                                        appearance="link"
                                        spacing="default"
                                        onClick={(event) => { event.preventDefault(); leave(); }}
                                    />
                                )}
                            >
                                <Button text="Back" spacing="default" isDisabled={at === 0 || submitted} onClick={() => goTo(at - 1)} />
                                <Button
                                    text={isLast ? 'Submit' : `Next: ${REFLECTION_STEPS[at + 1].label}`}
                                    appearance="primary"
                                    spacing="default"
                                    onClick={goOn}
                                />
                            </FooterActions>
                        </div>
                    </div>
                </Frame>
            </div>
            {submitted ? (
                <SubmittedConfirmation
                    session={session}
                    flowAnswers={answers}
                    leaveLabel={entry.leaveLabel}
                    onEdit={() => setSubmitted(false)}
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
    /** Where Reflect was opened from: it names the Sidebar's Back and the confirmation's way back. */
    from: PropTypes.oneOf(Object.keys(ENTRIES)),
    /** Called by every way out: the Sidebar's Back, Save and exit, and the confirmation's way back. */
    onLeave: PropTypes.func,
};

export default ReflectionFlow;
