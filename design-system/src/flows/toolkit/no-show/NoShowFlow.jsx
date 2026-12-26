import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, Select, Sidebar, TextArea, useBlockedSubmit } from '@/components';

import { MISSED_SESSION, SENT_TODAY, SESSION_STAGES, TUTOR_SESSIONS } from '../fixtures.js';
import { switcherOptions, switcherSessions, useSwitchSession } from '../sessionSwitcher.js';
import FlowShell from '../../shared/FlowShell.jsx';
import SaveAndExit from '../../shared/SaveAndExit.jsx';
import MissedFacts from '../../shared/MissedFacts.jsx';
import { NO_SHOW_REASONS } from './NoShowFlow.fixtures.js';
import SentConfirmation from './SentConfirmation.jsx';
import FormTitle from '../FormTitle.jsx';
import SubmitFailedMessage from '../SubmitFailedMessage.jsx';
import useSubmit from '../useSubmit.js';
import NoShowModal, {
    EMPTY_NO_SHOW_ANSWERS as EMPTY,
    NOTES_ID,
    OTHER,
    REASON_ID,
    WHAT_HAPPENED_ID,
    sentAnswers,
} from './NoShowModal.jsx';

/** The screens: the form, then the sent confirmation over it. */
export const NO_SHOW_SCREENS = ['form', 'sent'];
/** The patterns every Screen of this flow follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Forms', 'Errors', 'Common actions', 'Navigation'];

/** Whether the tutor has given any answer: a reason or some text. */
const anyAnswer = (a) => Boolean(a.reason || a.other?.trim() || a.notes?.trim());

/** The fields Submit finds blank, first to last, by the id of their control. */
const gapsOf = ({ reason, other }) => [
    !reason ? REASON_ID : null,
    reason === OTHER && !other.trim() ? WHAT_HAPPENED_ID : null,
].filter(Boolean);

/**
 * The body of the No-show flow (everything inside the Frame):
 * the reason select, what happened text area, notes and footer actions.
 */
export const NoShowFlowBody = ({
    session = MISSED_SESSION,
    initialScreen = NO_SHOW_SCREENS[0],
    initialAnswers,
    initialTried = false,
    readOnly = false,
    initialEditing = false,
    decision = 'pending',
    onLeave,
    onSwitchSession,
    onSubmit,
    onDraftChange,
    submitStatus,
    onShownChange,
    onSidebarChange,
    hasOwnFrame = false,
}) => {
    const [answers, setAnswers] = useState(() => ({ ...EMPTY, ...initialAnswers }));
    // After the first Submit with gaps, every blank required field stays marked as it is now:
    // a mark clears once its field is filled, and Other opened blank is marked at once.
    const [tried, setTried] = useState(initialTried);
    const [sent, setSent] = useState(initialScreen === 'sent');
    // An explanation already sent: it shows as text until Edit explanation, and Save changes brings that back.
    const [viewing, setViewing] = useState(readOnly && !initialEditing);
    const editing = readOnly && !viewing;
    const root = useRef(null);
    const { showFirstField } = useBlockedSubmit(root);

    const supervisor = session.supervisor?.name ?? 'your supervisor';
    // Saved shows whenever any answer exists, as Report what happened does, including answers the screen opened with.
    const saved = !sent && (readOnly || anyAnswer(answers));
    const leave = useCallback(() => onLeave?.(), [onLeave]);
    const set = (change) => {
        const next = { ...answers, ...change };
        setAnswers(next);
        onDraftChange?.({ screen: 'form', answers: next });
    };

    const gaps = tried ? gapsOf(answers) : [];
    const isOther = answers.reason === OTHER;

    const showSent = useCallback(() => {
        if (readOnly) {
            setTried(false);
            setViewing(true);
        } else setSent(true);
    }, [readOnly]);
    const { isSending, hasFailed, submit: send } = useSubmit({ onSubmit, onSent: showSent, submitStatus, onShownChange });

    const submit = () => {
        if (gapsOf(answers).length) {
            setTried(true);
            showFirstField();
            return;
        }
        // Dated once: Save changes keeps the day it was first sent.
        const explanation = { ...sentAnswers(answers), sentOn: answers.sentOn ?? SENT_TODAY };
        setAnswers((now) => ({ ...now, sentOn: explanation.sentOn }));
        return send(explanation);
    };

    const pageHeader = <FormTitle title="Missed session" session={session} />;

    const sessions = useMemo(
        () => switcherSessions(TUTOR_SESSIONS, session),
        [session]
    );

    const switchSession = useSwitchSession(onSwitchSession);

    const sidebarInner = useMemo(() => ({
        areaLabel: 'Reflections',
        label: 'Session stages',
        rows: SESSION_STAGES,
        switcher: {
            label: 'Switch session',
            value: session.id,
            options: switcherOptions(sessions),
            onChange: switchSession,
        },
    }), [session.id, sessions]);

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
            hasOwnFrame={hasOwnFrame}
            sidebar={sidebar}
            context="Reflect"
            header={pageHeader}
            actionsLabel={viewing && decision !== 'pending' ? undefined : 'Missed session actions'}
            leadingAction={viewing ? (decision === 'pending' ? <span /> : null) : <SaveAndExit appearance="link" spacing="default" saved={saved} onExit={leave} />}
            // A decided explanation has nothing left to change, so it draws no action.
            actions={viewing
                ? (decision === 'pending' ? <Button key="edit" text="Edit explanation" appearance="primary" spacing="default" onClick={() => setViewing(false)} /> : null)
                : <Button key="send" text={hasFailed ? 'Try again' : editing ? 'Save changes' : 'Submit'} isLoading={isSending} appearance="primary" spacing="default" onClick={submit} data-agent-confirm={editing ? `Sends your changes to ${supervisor}` : `Sends your explanation to ${supervisor}\nAsks for a decision on whether it is excused`} />}
            overlay={sent ? <SentConfirmation supervisor={supervisor} onLeave={leave} /> : null}
        >
            {hasFailed ? <SubmitFailedMessage title={editing ? 'Your changes didn’t save' : 'Your explanation didn’t submit'} /> : null}
            {viewing ? (
                <>
                    <p className="body-default" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>
                        {answers.sentOn ? `Sent to ${supervisor} on ${answers.sentOn}` : `Sent to ${supervisor}`}
                    </p>
                    <MissedFacts explanation={answers} decision={decision} />
                </>
            ) : (
                <div inert={isSending} style={{ display: 'contents' }}>
                    <NoShowModal
                        session={session}
                        supervisor={supervisor}
                        answers={answers}
                        onAnswersChange={set}
                        gaps={gaps}
                        showHeader={false}
                    />
                </div>
            )}
        </FlowShell>
    );
};

NoShowFlowBody.propTypes = {
    /** The missed session; defaults to the Toolkit fixture. Names the supervisor the form goes to. */
    session: PropTypes.object,
    /** The screen the flow opens on: `form`, or `sent` for the confirmation over the form. */
    initialScreen: PropTypes.oneOf(NO_SHOW_SCREENS),
    /** Answers to start from: `reason`, `other` (What happened?) and `notes` (Anything to add?). */
    initialAnswers: PropTypes.shape({
        reason: PropTypes.oneOf(['', ...NO_SHOW_REASONS]),
        other: PropTypes.string,
        notes: PropTypes.string,
    }),
    /** Opens as if Submit had been pressed with gaps: every blank required field is marked, and stays marked until filled. A drawn error state's story. */
    initialTried: PropTypes.bool,
    /** An explanation already sent: it shows as text, with Edit explanation while no decision is made. */
    readOnly: PropTypes.bool,
    /** With `readOnly`: opens as Edit explanation leaves it, for changes not sent yet. */
    initialEditing: PropTypes.bool,
    /** With `readOnly`: where the supervisor's decision stands. */
    decision: PropTypes.oneOf(['pending', 'excused', 'unexcused']),
    /** Called by every way out: the Sidebar's Back, Save and exit, and the confirmation's Back to reflections. */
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
 * The No-show flow: the short form a tutor who was not marked present for a
 * session sends their supervisor in place of a reflection. Reason is
 * required; Other adds the required "What happened?"; "Anything to add?" is
 * optional. Submit with a blank required field keeps the tutor on the form and
 * marks each blank field in place. A complete Submit opens the sent
 * confirmation, which names the supervisor as the one who decides whether the
 * absence is excused and goes back to Reflections. A send that takes time
 * shows on Submit; one that fails keeps the form and offers Try again.
 *
 * Everything is in memory, and a host that passes `onDraftChange` keeps the
 * answers while the form is closed. Nothing changes the URL, so a reload starts
 * over.
 */
const NoShowFlow = (props) => (
    <NoShowFlowBody {...props} hasOwnFrame={true} />
);

NoShowFlow.propTypes = {
    /** The missed session; defaults to the Toolkit fixture. Names the supervisor the form goes to. */
    session: PropTypes.object,
    /** The screen the flow opens on: `form`, or `sent` for the confirmation over the form. */
    initialScreen: PropTypes.oneOf(NO_SHOW_SCREENS),
    /** Answers to start from: `reason`, `other` (What happened?) and `notes` (Anything to add?). */
    initialAnswers: PropTypes.shape({
        reason: PropTypes.oneOf(['', ...NO_SHOW_REASONS]),
        other: PropTypes.string,
        notes: PropTypes.string,
    }),
    /** Opens as if Submit had been pressed with gaps: every blank required field is marked, and stays marked until filled. A drawn error state's story. */
    initialTried: PropTypes.bool,
    /** Called by every way out: the Sidebar's Back, Save and exit, and the confirmation's Back to reflections. */
    onLeave: PropTypes.func,
    /** Called with the answers when Submit sends them, as the confirmation opens. An answer that no longer shows is left out. */
    onSubmit: PropTypes.func,
    /** Called with `{ screen, answers }` each time the tutor changes an answer, so a host can keep the draft and hand it back through `initialAnswers`. */
    onDraftChange: PropTypes.func,
};

export default NoShowFlow;
