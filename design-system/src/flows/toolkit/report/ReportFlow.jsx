import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, FooterActions, Link, PageHeader, SectionMessage, Sidebar } from '@/components';
import { Frame, FrameToggle, Page } from '@/templates';

import { REPORT_SESSION, SESSION_STAGES, TUTOR_SESSIONS } from '../fixtures.js';
import SaveAndExit from '../SaveAndExit.jsx';
import ReportForm, { EMPTY_ANSWERS, FIELD_IDS, questionsLeft, recordingMissing } from './ReportForm.jsx';
import ReportSent from './ReportSent.jsx';

/** The screens: the form, then the Report sent Modal over it. */
export const REPORT_SCREENS = ['report', 'sent'];

/** The gap summary's id, for focus. */
const GAPS_ID = 'report-gaps';

/** Whether the tutor has given any answer: a reason, some text, a recording answer or a file. */
const anyAnswer = (a) => a.reasons.length > 0
    || Boolean(a.whatHappened.trim() || a.anythingToAdd.trim())
    || a.hasRecording !== null
    || a.recording.state !== 'none';

const startAnswers = (given = {}) => ({
    ...EMPTY_ANSWERS,
    ...given,
    recording: { ...EMPTY_ANSWERS.recording, ...given.recording },
});

/**
 * Report what happened: the form a tutor sends, from Reflections, for a
 * session that did not happen and has no attendance recorded. It sits in the
 * Frame like Reflect, with its own page title and no step tracker; the
 * Sidebar's inner mode lists the session's stages and its Back returns to
 * Reflections. Submit with questions left marks each in place under a
 * summary; a complete Submit opens the Report sent Modal.
 *
 * Every answer lives in memory: nothing changes the URL and nothing is kept,
 * so a reload starts over.
 */
const ReportFlow = ({ session = REPORT_SESSION, initialScreen = 'report', initialAnswers, onLeave }) => {
    const [answers, setAnswers] = useState(() => startAnswers(initialAnswers));
    const [sent, setSent] = useState(initialScreen === 'sent');
    const [tried, setTried] = useState(false);
    const [recordingTried, setRecordingTried] = useState(false);
    const [focusId, setFocusId] = useState(null);
    const root = useRef(null);

    const leave = () => onLeave?.();
    // Saved shows whenever any answer exists, as the board draws it, including answers the screen opened with.
    const saved = !sent && anyAnswer(answers);
    const left = questionsLeft(answers);
    const shownLeft = tried ? left : [];

    // Focus follows the move that asked for it, once the screen has rendered.
    useEffect(() => {
        if (!focusId) return;
        root.current?.ownerDocument?.getElementById(focusId)?.focus();
        setFocusId(null);
    }, [focusId]);

    const submit = () => {
        if (left.length) {
            setTried(true);
            setFocusId(GAPS_ID);
            return;
        }
        if (recordingMissing(answers)) {
            setRecordingTried(true);
            setFocusId(FIELD_IDS.recording);
            return;
        }
        setSent(true);
    };

    // The band over the page: where the tutor is and when it is due, under one hairline. No step tracker.
    const band = (
        <div
            style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--inline-md)',
                flex: '0 0 auto',
                minBlockSize: 'var(--frame-head-band)',
                paddingInline: 'var(--page-pad)',
                paddingBlock: 'var(--pad-y-md)',
                borderBlockEnd: 'var(--border-width-default) solid var(--ds-border)',
                boxSizing: 'border-box',
                background: 'var(--ds-surface)',
            }}
        >
            {/* Under 1024 the Sidebar's toggle leads the band, on the line with its text. */}
            <FrameToggle />
            <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                Reflect
                {sent ? null : ` · due ${session.due}`}
            </span>
        </div>
    );

    // The switcher lists today's sessions, as the board does; the one at this session's school and class is selected.
    const current = TUTOR_SESSIONS.find((s) => s.id === session.id)
        ?? TUTOR_SESSIONS.find((s) => s.school === session.school && s.teacher === session.teacher);
    const sidebar = (
        <Sidebar
            user="tutor"
            storageKey={null}
            activeId="reflect"
            inner={{
                areaLabel: 'Reflections',
                label: 'Session stages',
                // Nothing was worked in a session that did not happen: only Get ready carries a check.
                rows: SESSION_STAGES.map((stage) => ({
                    ...stage,
                    done: stage.id === 'get-ready' || (stage.id === 'reflect' && sent),
                })),
                switcher: {
                    label: 'Switch session',
                    value: current?.id ?? null,
                    options: TUTOR_SESSIONS.map((s) => ({ id: s.id, text: `${s.school} · ${s.teacher} · ${s.startLabel}` })),
                },
            }}
            onBack={leave}
        />
    );

    return (
        <div ref={root} data-report-flow style={{ position: 'relative', blockSize: '100%' }}>
            <div inert={sent ? true : undefined} aria-hidden={sent ? true : undefined} style={{ blockSize: '100%' }}>
                <Frame surfaceDirect toggleInPage sidebarDocked sidebar={sidebar}>
                    {/* The band and the footer run to the Frame's edges; the page scrolls between them. */}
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
                        {band}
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
                                <Page header={<PageHeader title="Report what happened" />}>
                                    {shownLeft.length ? (
                                        <SectionMessage
                                            id={GAPS_ID}
                                            tabIndex={-1}
                                            appearance="danger"
                                            dismissible={false}
                                            title="Fix 1 thing to continue"
                                        >
                                            {/* The link moves focus to the first question left, so the click is caught on the list. */}
                                            <ul
                                                style={{ margin: 0, paddingInlineStart: 'var(--pad-x-md)' }}
                                                onClick={(event) => {
                                                    if (!event.target.closest?.('a[href^="#"]')) return;
                                                    event.preventDefault();
                                                    setFocusId(shownLeft[0]);
                                                }}
                                            >
                                                <li>
                                                    <Link href={`#${shownLeft[0]}`}>
                                                        {`Report what happened: ${shownLeft.length} question${shownLeft.length === 1 ? '' : 's'} left`}
                                                    </Link>
                                                </li>
                                            </ul>
                                        </SectionMessage>
                                    ) : null}
                                    <ReportForm
                                        session={session}
                                        answers={answers}
                                        onAnswersChange={setAnswers}
                                        showErrors={tried}
                                        showRecordingError={recordingTried}
                                    />
                                </Page>
                            </div>
                        </div>
                        <div
                            role="group"
                            aria-label="Report actions"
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
                                leadingAction={<SaveAndExit appearance="link" spacing="default" saved={saved} onExit={leave} />}
                            >
                                <Button text="Submit" appearance="primary" spacing="default" onClick={submit} />
                            </FooterActions>
                        </div>
                    </div>
                </Frame>
            </div>
            {sent ? <ReportSent session={session} onLeave={leave} /> : null}
        </div>
    );
};

ReportFlow.propTypes = {
    /** The session reported on; defaults to the Toolkit fixture. */
    session: PropTypes.object,
    /** The screen the flow opens on: the form, or `sent` for the Report sent Modal. */
    initialScreen: PropTypes.oneOf(REPORT_SCREENS),
    /** Answers to start from: `reasons`, `whatHappened`, `anythingToAdd`, `hasRecording`, `recording`. */
    initialAnswers: PropTypes.object,
    /** Called by every way out: the Sidebar's Back to Reflections, Save and exit, and the Modal's Back to reflections. */
    onLeave: PropTypes.func,
};

export default ReportFlow;
