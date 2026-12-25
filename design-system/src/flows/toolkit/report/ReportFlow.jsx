import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, Link, SectionMessage, Sidebar, useBlockedSubmit } from '@/components';

import { REPORT_SENT_TODAY, REPORT_SESSION, SESSION_STAGES, TUTOR_SESSIONS } from '../fixtures.js';
import { switcherOptions, switcherSessions, useSwitchSession } from '../sessionSwitcher.js';
import FlowShell from '../../shared/FlowShell.jsx';
import SaveAndExit, { SavedStatus } from '../../shared/SaveAndExit.jsx';
import ReportCard, { EMPTY_ANSWERS, REPORT_ID, questionLabel, questionsLeft, recordingMissing, sentAnswers } from './ReportCard.jsx';
import ReportSent from './ReportSent.jsx';
import ReportFacts from '../../shared/ReportFacts.jsx';
import FormTitle from '../FormTitle.jsx';
import SubmitFailedMessage from '../SubmitFailedMessage.jsx';
import useSubmit from '../useSubmit.js';

/** The screens: the form, then the Report sent Modal over it. */
export const REPORT_SCREENS = ['report', 'sent'];
/** The patterns every Screen of this flow follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Forms', 'Errors', 'Notifications', 'Common actions', 'Navigation'];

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
 * The body of the Report flow (everything inside the Frame):
 * the report form with reason checkboxes, text areas, recording picker and footer actions.
 * A send that takes time shows on Submit; one that fails keeps the form and offers Try again.
 */
export const ReportFlowBody = ({
    session = REPORT_SESSION,
    initialScreen = 'report',
    initialAnswers,
    title = 'Report what happened',
    backLabel = 'Reflections',
    leaveLabel = 'Back to reflections',
    lead = null,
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
    const [answers, setAnswers] = useState(() => startAnswers(initialAnswers));
    const [sent, setSent] = useState(initialScreen === 'sent');
    const [tried, setTried] = useState(false);
    const [recordingTried, setRecordingTried] = useState(false);
    // A report already sent: it shows as text until Edit report, and Save changes brings that back.
    const [viewing, setViewing] = useState(readOnly && !initialEditing);
    const editing = readOnly && !viewing;
    const root = useRef(null);
    const { showFirstField, showField } = useBlockedSubmit(root);

    const supervisor = session.supervisor?.name ?? 'your supervisor';
    // "Sam R." ends its own sentence: no second period.
    const toSupervisor = supervisor.endsWith('.') ? supervisor : `${supervisor}.`;
    const leave = useCallback(() => onLeave?.(), [onLeave]);
    // Saved shows whenever any answer exists, as the board draws it, including answers the screen opened with.
    const saved = !sent && (readOnly || anyAnswer(answers));
    const left = questionsLeft(answers);
    const shownLeft = tried ? left : [];

    const showSent = useCallback(() => {
        if (readOnly) {
            setTried(false);
            setViewing(true);
        } else setSent(true);
    }, [readOnly]);
    const { isSending, hasFailed, submit: send } = useSubmit({ onSubmit, onSent: showSent, submitStatus, onShownChange });

    const submit = () => {
        if (left.length) {
            setTried(true);
            showFirstField();
            return;
        }
        if (recordingMissing(answers)) {
            setRecordingTried(true);
            showFirstField();
            return;
        }
        // Dated once: Save changes keeps the day the report was first sent.
        const report = { ...sentAnswers(answers), sentOn: answers.sentOn ?? REPORT_SENT_TODAY };
        setAnswers((now) => ({ ...now, sentOn: report.sentOn }));
        return send(report);
    };

    const change = (next) => {
        setAnswers(next);
        onDraftChange?.({ screen: 'report', answers: next });
    };

    // The switcher lists today's sessions, as the board does, and this session where it falls if it is not among them; this session is selected.
    const sessions = useMemo(
        () => switcherSessions(TUTOR_SESSIONS, session),
        [session]
    );

    const switchSession = useSwitchSession(onSwitchSession);

    const sidebarInner = useMemo(() => ({
        areaLabel: backLabel,
        label: 'Session stages',
        // Nothing was worked in a session that did not happen: only Get ready carries a check.
        rows: SESSION_STAGES.map((stage) => ({
            ...stage,
            done: stage.id === 'get-ready' || (stage.id === 'reflect' && (sent || readOnly)),
        })),
        switcher: {
            label: 'Switch session',
            value: session.id,
            options: switcherOptions(sessions),
            onChange: switchSession,
        },
    }), [backLabel, readOnly, sent, session.id, sessions]);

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

    return (
        <FlowShell
            ref={root}
            data-report-flow
            hasOwnFrame={hasOwnFrame}
            sidebar={sidebar}
            context={`Reflect${sent || readOnly ? '' : ` · due ${session.due}`}`}
            header={<FormTitle title={viewing ? 'Session didn\u2019t happen' : title} session={session} />}
            actionsLabel="Report actions"
            leadingAction={viewing ? <SavedStatus /> : <SaveAndExit appearance="link" spacing="default" saved={saved} onExit={leave} />}
            actions={viewing
                ? <Button key="edit" text="Edit report" appearance="primary" spacing="default" onClick={() => setViewing(false)} />
                : (
                    <Button
                        key="send"
                        text={hasFailed ? 'Try again' : editing ? 'Save changes' : 'Submit'}
                        isLoading={isSending}
                        appearance="primary"
                        spacing="default"
                        onClick={submit}
                        data-agent-confirm={editing ? 'Sends your changes to your supervisor' : 'Sends the report to your supervisor'}
                    />
                )}
            overlay={sent ? <ReportSent session={session} leaveLabel={leaveLabel} onLeave={leave} /> : null}
        >
            {!sent ? (
                <p className="body-default" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>
                    {viewing
                        ? (answers.sentOn ? `Sent to ${supervisor} on ${answers.sentOn}` : `Sent to ${toSupervisor}`)
                        : `This goes to ${toSupervisor}`}
                </p>
            ) : null}
            {viewing ? <ReportFacts report={answers} /> : null}
            {hasFailed ? <SubmitFailedMessage title={editing ? 'Your changes didn’t save' : 'Your report didn’t submit'} /> : null}
            {shownLeft.length ? (
                <SectionMessage
                    appearance="danger"
                    dismissible={false}
                    title={`Answer ${shownLeft.length} question${shownLeft.length === 1 ? '' : 's'} to submit`}
                >
                    {/* Each link moves focus to its question, so the click is caught on the list. */}
                    <ul
                        style={{ margin: 0, paddingInlineStart: 'var(--pad-x-md)' }}
                        onClick={(event) => {
                            const link = event.target.closest?.('a[href^="#"]');
                            if (!link) return;
                            event.preventDefault();
                            showField(root.current.ownerDocument.getElementById(link.getAttribute('href').slice(1)));
                        }}
                    >
                        {shownLeft.map((id) => (
                            <li key={id}>
                                <Link href={`#${id}`}>{questionLabel(id)}</Link>
                            </li>
                        ))}
                    </ul>
                </SectionMessage>
            ) : null}
            {viewing ? null : (
                <div inert={isSending} style={{ display: 'contents' }}>
                    {lead && !editing && !sent ? lead : null}
                    <ReportCard
                        id={REPORT_ID}
                        session={session}
                        answers={answers}
                        onAnswersChange={change}
                        showErrors={tried}
                        showRecordingError={recordingTried}
                    />
                </div>
            )}
        </FlowShell>
    );
};

ReportFlowBody.propTypes = {
    /** The session reported on; defaults to the Toolkit fixture. */
    session: PropTypes.object,
    /** The screen the flow opens on: the form, or `sent` for the Report sent Modal. */
    initialScreen: PropTypes.oneOf(REPORT_SCREENS),
    /** Answers to start from: `reasons`, `whatHappened`, `anythingToAdd`, `hasRecording`, `recording`. */
    initialAnswers: PropTypes.object,
    /** The page title over the form. */
    title: PropTypes.string,
    /** The area the Sidebar's Back names. */
    backLabel: PropTypes.string,
    /** The confirmation's way back. */
    leaveLabel: PropTypes.string,
    /** Drawn above the form until the report is sent: the tick that turns it back into a reflection. */
    lead: PropTypes.node,
    /** A report already sent: it shows as text, with Edit report to change it. */
    readOnly: PropTypes.bool,
    /** With `readOnly`: opens as Edit report leaves it, for changes not sent yet. */
    initialEditing: PropTypes.bool,
    /** Called by every way out: the Sidebar's Back to Reflections, Save and exit, and the Modal's Back to reflections. */
    onLeave: PropTypes.func,
    /** `(sessionId)`: the session picked in the Sidebar's switcher, for the page to open. The form's answers are the page's to keep. */
    onSwitchSession: PropTypes.func,
    /** Called with the answers when Submit sends them, as the confirmation opens. An answer that no longer shows is left out. */
    onSubmit: PropTypes.func,
    /** Called with `{ screen, answers }` each time the tutor changes an answer, so a host can keep the draft and hand it back through `initialAnswers`. */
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
 * Report what happened: the form a tutor sends, from Reflections, for a
 * session that did not happen and has no attendance recorded. It sits in the
 * Frame like Reflect, with its own page title and no step tracker; the
 * Sidebar's inner mode lists the session's stages and its Back returns to
 * Reflections. Submit with questions left marks each in place under a
 * summary; a complete Submit opens the Report sent Modal.
 *
 * Every answer lives in memory, and a host that passes `onDraftChange` keeps
 * them while the report is closed. Nothing changes the URL, so a reload starts
 * over.
 */
const ReportFlow = (props) => (
    <ReportFlowBody {...props} hasOwnFrame={true} />
);

ReportFlow.propTypes = {
    /** The session reported on; defaults to the Toolkit fixture. */
    session: PropTypes.object,
    /** The screen the flow opens on: the form, or `sent` for the Report sent Modal. */
    initialScreen: PropTypes.oneOf(REPORT_SCREENS),
    /** Answers to start from: `reasons`, `whatHappened`, `anythingToAdd`, `hasRecording`, `recording`. */
    initialAnswers: PropTypes.object,
    /** Called by every way out: the Sidebar's Back to Reflections, Save and exit, and the Modal's Back to reflections. */
    onLeave: PropTypes.func,
    /** Called with the answers when Submit sends them, as the confirmation opens. An answer that no longer shows is left out. */
    onSubmit: PropTypes.func,
    /** Called with `{ screen, answers }` each time the tutor changes an answer, so a host can keep the draft and hand it back through `initialAnswers`. */
    onDraftChange: PropTypes.func,
};

export default ReportFlow;
