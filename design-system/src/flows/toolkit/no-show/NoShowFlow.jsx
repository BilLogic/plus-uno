import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, Heading, LinkButton, PageHeader, Select, Sidebar, TextArea } from '@/components';

import { MISSED_SESSION, SESSION_STAGES, TUTOR_SESSIONS } from '../fixtures.js';
import FlowShell from '../../shared/FlowShell.jsx';
import { NO_SHOW_REASONS } from './NoShowFlow.fixtures.js';
import SentConfirmation from './SentConfirmation.jsx';

/** The screens: the form, then the sent confirmation over it. */
export const NO_SHOW_SCREENS = ['form', 'sent'];
/** The patterns every Screen of this flow follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Forms', 'Errors', 'Common actions', 'Navigation'];

/** The reason that asks what happened. */
const OTHER = 'Other';

/** Field ids: the labels point at them, and Submit with gaps moves focus to the first one. */
const REASON_ID = 'no-show-reason';
const WHAT_HAPPENED_ID = 'no-show-what-happened';
const NOTES_ID = 'no-show-notes';

const REASON_OPTIONS = NO_SHOW_REASONS.map((reason) => ({ value: reason, label: reason }));

const EMPTY = { reason: '', other: '', notes: '' };

/** The fields Submit finds blank, first to last, by the id of their control. */
const gapsOf = ({ reason, other }) => [
    !reason ? REASON_ID : null,
    reason === OTHER && !other.trim() ? WHAT_HAPPENED_ID : null,
].filter(Boolean);

/** Save and exit at the footer's leading edge. FooterActions styles it through `appearance` and `spacing`, which pass on here. */
const SaveAndExit = ({ onExit, ...linkProps }) => (
    <LinkButton
        {...linkProps}
        text="Save and exit"
        href="#save-and-exit"
        onClick={(event) => { event.preventDefault(); onExit(); }}
    />
);

SaveAndExit.propTypes = {
    onExit: PropTypes.func.isRequired,
};

/**
 * The body of the No-show flow (everything inside the Frame):
 * the reason select, what happened text area, notes and footer actions.
 */
export const NoShowFlowBody = ({
    session = MISSED_SESSION,
    initialScreen = NO_SHOW_SCREENS[0],
    initialAnswers,
    initialTried = false,
    onLeave,
    onSidebarChange,
    hasOwnFrame = false,
}) => {
    const [answers, setAnswers] = useState(() => ({ ...EMPTY, ...initialAnswers }));
    // After the first Submit with gaps, every blank required field stays marked as it is now:
    // a mark clears once its field is filled, and Other opened blank is marked at once.
    const [tried, setTried] = useState(initialTried);
    const [sent, setSent] = useState(initialScreen === 'sent');
    const [focusId, setFocusId] = useState(null);
    const root = useRef(null);

    const supervisor = session.supervisor?.name ?? 'your supervisor';
    const leave = useCallback(() => onLeave?.(), [onLeave]);
    const set = (change) => setAnswers((all) => ({ ...all, ...change }));

    const gaps = tried ? gapsOf(answers) : [];
    const isOther = answers.reason === OTHER;

    // Focus follows Submit to the first blank field, once it is marked.
    useEffect(() => {
        if (!focusId) return;
        root.current?.ownerDocument.getElementById(focusId)?.focus();
        setFocusId(null);
    }, [focusId]);

    const submit = () => {
        const blank = gapsOf(answers);
        if (blank.length) {
            setTried(true);
            setFocusId(blank[0]);
            return;
        }
        setSent(true);
    };

    const pageHeader = (
        <PageHeader
            disableTitleStyles
            title={(
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                    <Heading size="xxl">Missed session</Heading>
                    <span className="body-default" style={{ color: 'var(--ds-text-subtle)' }}>
                        {`${session.school} · ${session.teacher} · ${session.date}, ${session.time}`}
                    </span>
                </div>
            )}
        />
    );

    const sessions = useMemo(
        () => (TUTOR_SESSIONS.some((s) => s.id === session.id) ? TUTOR_SESSIONS : [...TUTOR_SESSIONS, session]),
        [session]
    );

    const sidebarInner = useMemo(() => ({
        areaLabel: 'Reflections',
        label: 'Session stages',
        rows: SESSION_STAGES,
        switcher: {
            label: 'Switch session',
            value: session.id,
            options: sessions.map((s) => ({ id: s.id, text: `${s.school} · ${s.teacher} · ${s.startLabel}` })),
        },
    }), [session.id, sessions]);

    useEffect(() => {
        onSidebarChange?.(sidebarInner);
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
            actionsLabel="Missed session actions"
            leadingAction={<SaveAndExit appearance="link" spacing="default" onExit={leave} />}
            actions={<Button text="Submit" appearance="primary" spacing="default" onClick={submit} />}
            overlay={sent ? <SentConfirmation supervisor={supervisor} onLeave={leave} /> : null}
        >
            <p className="body-default" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>
                {`You weren't marked present. Tell ${supervisor} what happened.`}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
                <Select
                    id={REASON_ID}
                    label="Reason"
                    options={REASON_OPTIONS}
                    value={answers.reason || null}
                    placeholder="Choose a reason"
                    isRequired
                    isSearchable={false}
                    clearable={false}
                    isInvalid={gaps.includes(REASON_ID)}
                    errorMessage="Choose one"
                    onChange={(reason) => set({ reason: reason ?? '' })}
                />
                {isOther ? (
                    <TextArea
                        id={WHAT_HAPPENED_ID}
                        label="What happened?"
                        isRequired
                        rows={2}
                        value={answers.other}
                        isInvalid={gaps.includes(WHAT_HAPPENED_ID)}
                        errorMessage="Say what happened"
                        onChange={(event) => set({ other: event.target.value })}
                    />
                ) : null}
                <TextArea
                    id={NOTES_ID}
                    label="Anything to add?"
                    labelMarker="optional"
                    rows={3}
                    value={answers.notes}
                    onChange={(event) => set({ notes: event.target.value })}
                />
            </div>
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
    /** Called by every way out: the Sidebar's Back, Save and exit, and the confirmation's Back to reflections. */
    onLeave: PropTypes.func,
    /** Optional: called with the flow's inner Sidebar config when hosted in an outer Frame. */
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
 * absence is excused and goes back to Reflections.
 *
 * Everything is in memory: nothing changes the URL and nothing is kept, so a
 * reload starts over.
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
};

export default NoShowFlow;
