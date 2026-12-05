import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, Link, PageHeader, SectionMessage, Sidebar } from '@/components';

import { REPORT_SESSION, SESSION_STAGES, TUTOR_SESSIONS } from '../fixtures.js';
import FlowShell from '../../shared/FlowShell.jsx';
import SaveAndExit from '../../shared/SaveAndExit.jsx';
import ReportForm, { EMPTY_ANSWERS, FIELD_IDS, questionsLeft, recordingMissing } from './ReportForm.jsx';
import ReportSent from './ReportSent.jsx';

/** The screens: the form, then the Report sent Modal over it. */
export const REPORT_SCREENS = ['report', 'sent'];
/** The patterns every Screen of this flow follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Forms', 'Errors', 'Notifications', 'Common actions', 'Navigation'];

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

    // The switcher lists today's sessions, as the board does, and this session if it is not among them; this session is selected.
    const sessions = TUTOR_SESSIONS.some((s) => s.id === session.id) ? TUTOR_SESSIONS : [...TUTOR_SESSIONS, session];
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
                    value: session.id,
                    options: sessions.map((s) => ({ id: s.id, text: `${s.school} · ${s.teacher} · ${s.startLabel}` })),
                },
            }}
            onBack={leave}
        />
    );

    return (
        <FlowShell
            ref={root}
            data-report-flow
            sidebar={sidebar}
            context={`Reflect${sent ? '' : ` · due ${session.due}`}`}
            header={<PageHeader title="Report what happened" />}
            actionsLabel="Report actions"
            leadingAction={<SaveAndExit appearance="link" spacing="default" saved={saved} onExit={leave} />}
            actions={<Button text="Submit" appearance="primary" spacing="default" onClick={submit} />}
            overlay={sent ? <ReportSent session={session} onLeave={leave} /> : null}
        >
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
        </FlowShell>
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
