import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

import { Button, Sidebar } from '@/components';
import { Frame } from '@/templates';

import {
    GET_READY_TIPS,
    GOAL_STATUSES,
    JOIN_AND_RECORD_STEPS,
    LEAD_REQUEST_TIME,
    REFLECTION_SESSION,
    rosterOf,
    SESSION_STAGES,
    SESSIONS_LEFT,
    STUDENT_GOALS,
    STUDENT_NOTES,
    STUDENT_TIPS,
    TODAYS_SESSIONS,
} from '../fixtures.js';
import FlowShell from '../../shared/FlowShell.jsx';
import SaveAndExit from '../../shared/SaveAndExit.jsx';
import { switcherOptions, switcherSessions } from '../sessionSwitcher.js';
import { ReflectionFlowBody } from '../reflection/ReflectionFlow.jsx';
import { SessionsOverlay } from '../sessions/SessionsPage.jsx';
import GetReady from './GetReady.jsx';
import SessionHeader from './SessionHeader.jsx';
import StudentPopup from './StudentPopup.jsx';
import StudentRows, { recordedShape } from './StudentRows.jsx';
import useSessionView, { isChecklistDone, isStageDone } from './useSessionView.js';

/** The patterns every Screen of this flow follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Navigation', 'Common actions'];

const GET_READY = SESSION_STAGES[0].id;
const WORK = SESSION_STAGES[1].id;
const REFLECT = 'reflect';

/** How long the checked list stays on screen before the view moves on to Work with students, as the board times it. */
export const GET_READY_ADVANCE_MS = 520;

/** A story's or host's starting state for the opened session, leaving out what it does not set. */
const seedOf = (id, stage, leadRequestedAt, checkedIds, recorded) => {
    const checked = checkedIds ? Object.fromEntries(checkedIds.map((stepId) => [stepId, true])) : undefined;
    const given = Object.fromEntries(Object.entries({ stage, leadRequestedAt, checked, recorded }).filter(([, value]) => value != null));
    return Object.keys(given).length ? { [id]: given } : undefined;
};

/**
 * The session as Reflect opens it: each student with what Work with students
 * recorded, and a student not marked there left unset. Each student's
 * Session note is the Today's note the view keeps, handed over as an answer,
 * so the session carries none of its own.
 */
const reflectedSession = (session, roster, recorded) => ({
    ...session,
    students: roster.map(({ goalStatus: _goal, color: _color, ...student }) => ({
        attendanceReason: '',
        ...session.students.find((s) => s.id === student.id),
        ...student,
        note: null,
        attendance: recorded[student.id]?.attendance ?? null,
        engagement: recorded[student.id]?.engagement ?? null,
    })),
});

const SESSION_INFORMATION = 'session-information';
const STUDENTS_STEP = 'students';

/** The notes the view keeps, as the Students step's notes answer: only what was written. */
const notesAnswer = (notes = {}) => Object.fromEntries(Object.entries(notes).filter(([, text]) => text));

/** Work with students' record as Session information's attendance answer, one row per student. */
const attendanceAnswer = (roster, recorded) => Object.fromEntries(roster.map((student) => [
    student.id,
    { attendance: recorded[student.id]?.attendance ?? null, engagement: recorded[student.id]?.engagement ?? null },
]));

/**
 * The answers Reflect opens with: the draft as Reflect last reported it,
 * with Session information's attendance always read from what the view has
 * recorded, and the Students step's notes from each student's Today's note:
 * one record each, which both stages show.
 */
const reflectAnswers = (draftAnswers, roster, recorded, notes) => {
    let answers = draftAnswers;
    const info = answers?.[SESSION_INFORMATION];
    if (info) answers = { ...answers, [SESSION_INFORMATION]: { ...info, attendance: attendanceAnswer(roster, recorded) } };
    const written = notesAnswer(notes);
    if (Object.keys(written).length || answers?.[STUDENTS_STEP]?.notes) {
        answers = { ...answers, [STUDENTS_STEP]: { ...answers?.[STUDENTS_STEP], notes: written } };
    }
    return answers;
};

/**
 * The body of the session view (everything inside the Frame): the stage the
 * tutor is on, with Save and exit, Back and Next along the foot. Get ready
 * and Work with students draw their title row; Reflect is the Reflection
 * flow's body at Session information, with its own footer. Attendance and
 * engagement are one record per session, which both Work with students and
 * Session information show and change; so is each student's Today's note,
 * written in the student pop-up and shown as Reflect's Session note. It
 * reports its inner Sidebar (`onSidebarChange`) to a host that owns the
 * Frame, and draws the pop-up on the host's layer (`SessionsOverlay`) when
 * there is one.
 */
export const SessionFlowBody = ({
    session = REFLECTION_SESSION,
    sessions = TODAYS_SESSIONS,
    view,
    initialStage,
    initialLeadRequestedAt,
    initialChecked,
    initialRecorded,
    roster,
    rosterStatus = 'ready',
    tip = GET_READY_TIPS.lastFeedback,
    leadRequestTime = LEAD_REQUEST_TIME,
    onLeave,
    onRequestLead,
    onLearnMore,
    onOpenStudent,
    onSaveNote,
    onRetryRoster,
    onSidebarChange,
    hasOwnFrame = false,
}) => {
    const own = useSessionView(seedOf(session.id, initialStage, initialLeadRequestedAt, initialChecked, initialRecorded));
    const store = view ?? own;
    const [shownId, setShownId] = useState(session.id);
    // The student whose pop-up is open, or closing: `{ student, open, key }`.
    const [popup, setPopup] = useState(null);
    const overlay = useContext(SessionsOverlay);
    const root = useRef(null);
    const focusAfterRender = useRef(null);
    // Set by a move the tutor makes, so the stage's title takes focus once it is drawn; never on first open.
    const moved = useRef(false);
    // Set when the tutor checks a step, so only their own last check moves the view on, never a list that opens complete.
    const armed = useRef(false);

    // The switcher lists today's sessions, and this session where it falls if it is not among them.
    const list = useMemo(() => switcherSessions(sessions, session), [session, sessions]);
    const shown = list.find((s) => s.id === shownId) ?? session;
    // Read once per change, so the Sidebar the view reports to its host only changes when the session does.
    const state = useMemo(() => store.stateOf(shown.id), [store, shown.id]);
    const at = SESSION_STAGES.findIndex((s) => s.id === state.stage);
    const stage = SESSION_STAGES[at];
    const isReflect = stage.id === REFLECT;
    // A given roster and its loading state belong to the opened session; another session lists its own students.
    const isOpened = shown.id === session.id;
    // A student whose goal check-in is finished in this session shows Checked, on the row and in the pop-up.
    const checkedGoals = state.goals;
    const students = useMemo(() => (isOpened && roster ? roster : rosterOf(shown)).map((student) => (
        checkedGoals[student.id] ? { ...student, goalStatus: 'Checked' } : student
    )), [checkedGoals, isOpened, roster, shown]);
    const studentsStatus = isOpened ? rosterStatus : 'ready';
    const leave = useCallback(() => onLeave?.(), [onLeave]);

    const go = useCallback((stageId) => {
        moved.current = true;
        armed.current = false;
        store.goTo(shown.id, stageId);
    }, [store, shown.id]);

    const choose = useCallback((id) => {
        moved.current = true;
        armed.current = false;
        setShownId(id);
    }, []);

    const checkStep = (stepId, value) => {
        armed.current = value;
        store.check(shown.id, stepId, value);
    };

    // Every step checked by the tutor's own hand: a beat later the view moves on to Work with students.
    // Unchecking a step, or leaving, within the beat stops it.
    // The wait keys on readiness and the session alone; `go` is read through a ref, since it changes with every store change.
    const readyToMove = stage.id === GET_READY && isChecklistDone(state.checked);
    const goRef = useRef(go);
    useEffect(() => { goRef.current = go; }, [go]);
    useEffect(() => {
        if (!readyToMove || !armed.current) return undefined;
        const timer = setTimeout(() => goRef.current(SESSION_STAGES[1].id), GET_READY_ADVANCE_MS);
        return () => clearTimeout(timer);
    }, [readyToMove, shown.id]);

    useEffect(() => {
        const focus = focusAfterRender.current;
        focusAfterRender.current = null;
        focus?.();
    });

    useEffect(() => {
        if (!moved.current) return;
        moved.current = false;
        const title = root.current?.querySelector('h1');
        if (!title) return;
        title.tabIndex = -1;
        title.focus({ preventScroll: true });
    }, [shown.id, state.stage]);

    // Keyed on what the ticks read, so a draft typed in Reflect leaves the Sidebar as it is.
    const { furthest, reflected, checked } = state;
    const rows = useMemo(
        () => SESSION_STAGES.map((s) => ({ ...s, done: isStageDone({ furthest, reflected, checked }, s.id) })),
        [checked, furthest, reflected]
    );

    const inner = useMemo(() => ({
        areaLabel: 'Sessions',
        label: 'Session stages',
        rows,
        switcher: {
            label: 'Switch session',
            value: shown.id,
            options: switcherOptions(list),
            onChange: choose,
        },
    }), [choose, list, rows, shown.id]);

    const report = useMemo(
        () => ({ inner, activeId: stage.id, onSelect: go, toggleInPage: isReflect }),
        [go, inner, isReflect, stage.id]
    );

    useEffect(() => {
        onSidebarChange?.(report);
        return () => onSidebarChange?.(null);
    }, [onSidebarChange, report]);

    const sidebar = (
        <Sidebar
            user="tutor"
            storageKey={null}
            activeId={stage.id}
            inner={inner}
            onBack={leave}
            onSelect={go}
        />
    );

    const requestLead = () => {
        store.requestLead(shown.id, leadRequestTime);
        onRequestLead?.(shown);
    };

    const prev = SESSION_STAGES[at - 1];
    const next = SESSION_STAGES[at + 1];

    const reflectSession = useMemo(
        () => (isReflect ? reflectedSession(shown, students, state.recorded) : null),
        [isReflect, shown, state.recorded, students]
    );

    // Reflect's draft is kept as it reports it; a change to a student's attendance or engagement there goes to the record.
    const saveReflectDraft = (draft) => {
        store.saveDraft(shown.id, draft);
        const marked = draft.answers?.[SESSION_INFORMATION]?.attendance ?? {};
        Object.entries(marked).forEach(([studentId, row]) => {
            const was = state.recorded[studentId] ?? {};
            const next = { attendance: row.attendance ?? null, engagement: row.engagement ?? null };
            if ((was.attendance ?? null) !== next.attendance || (was.engagement ?? null) !== next.engagement) {
                store.record(shown.id, studentId, next);
            }
        });
        syncReflectNotes(draft);
    };

    // A change to a student's Session note there goes to their Today's note.
    const syncReflectNotes = (draft) => {
        const written = draft.answers?.[STUDENTS_STEP]?.notes ?? {};
        Object.entries(written).forEach(([studentId, text]) => {
            if ((state.notes[studentId] ?? '') !== (text ?? '')) store.saveNote(shown.id, studentId, text ?? '');
        });
    };

    // The pop-up covers the page while it is open: everything behind it is inert, the host's whole Frame when it has one.
    const showPopup = (next) => {
        setPopup(next);
        overlay?.setCovered(Boolean(next.open));
    };
    useEffect(() => () => overlay?.setCovered(false), [overlay]);

    // The pop-up keeps the control that opened it, to hand focus back to on close.
    const openStudent = (student) => {
        showPopup({ student, open: true, key: (popup?.key ?? 0) + 1, opener: document.activeElement });
        onOpenStudent?.(student);
    };

    // Close or Escape: focus goes back to the control that opened the pop-up once the page is live
    // again, or, when that is gone, to the row's Notes and goals.
    const closePopup = () => {
        if (!popup?.open) return;
        const { opener, student } = popup;
        const label = `Notes and goals, ${student.name}`;
        focusAfterRender.current = () => {
            const row = [...(root.current?.querySelectorAll('button[aria-label]') ?? [])]
                .find((button) => button.getAttribute('aria-label') === label);
            (opener?.isConnected && opener !== opener.ownerDocument.body ? opener : row)?.focus();
        };
        showPopup({ ...popup, open: false });
    };

    const covered = Boolean(popup?.open);
    // The pop-up shows the student as the rows do now, so a finished check-in shows Checked at once.
    const popupStudent = popup && (students.find((s) => s.id === popup.student.id) ?? popup.student);
    const fixtureGoals = popupStudent ? STUDENT_GOALS[popupStudent.id] : undefined;
    const finished = popupStudent ? state.goals[popupStudent.id] : undefined;
    const studentPopup = popupStudent ? (
        <StudentPopup
            key={popup.key}
            student={popupStudent}
            show={popup.open}
            sessionsLeft={SESSIONS_LEFT[popupStudent.id]}
            tips={STUDENT_TIPS[popupStudent.id]}
            notes={STUDENT_NOTES[popupStudent.id]}
            goals={fixtureGoals && finished ? { ...fixtureGoals, ...finished } : fixtureGoals}
            shareHidden={state.shareHidden}
            onHideShare={() => store.hideShare(shown.id)}
            onFinishCheckin={(studentId, result) => store.finishCheckin(shown.id, studentId, result)}
            note={state.notes[popupStudent.id] ?? ''}
            onNoteChange={(text) => store.saveNote(shown.id, popupStudent.id, text)}
            onSaveNote={onSaveNote}
            onClose={closePopup}
        />
    ) : null;

    const content = isReflect ? (
        <ReflectionFlowBody
            key={shown.id}
            session={reflectSession}
            initialScreen={state.draft?.screen}
            initialAnswers={reflectAnswers(state.draft?.answers, students, state.recorded, state.notes)}
            onLeave={leave}
            onSubmit={() => store.markReflected(shown.id)}
            onDraftChange={saveReflectDraft}
        />
    ) : (
        <FlowShell
            hasOwnFrame={false}
            sidebar={sidebar}
            header={(
                <SessionHeader
                    title={stage.text}
                    requestedAt={state.leadRequestedAt}
                    onRequestLead={requestLead}
                />
            )}
            actionsLabel="Session stages"
            leadingAction={<SaveAndExit appearance="link" spacing="default" onExit={leave} />}
            actions={[
                <Button
                    key="back"
                    text={prev ? `Back: ${prev.text}` : 'Back'}
                    spacing="default"
                    isDisabled={!prev}
                    onClick={() => go(prev.id)}
                />,
                <Button
                    key="next"
                    text={`Next: ${next.text}`}
                    appearance="primary"
                    spacing="default"
                    onClick={() => go(next.id)}
                />,
            ]}
        >
            {stage.id === GET_READY ? (
                <GetReady tip={tip} checked={state.checked} onCheck={checkStep} onLearnMore={onLearnMore} />
            ) : null}
            {stage.id === WORK ? (
                <StudentRows
                    students={students}
                    recorded={state.recorded}
                    status={studentsStatus}
                    onRecord={(studentId, row) => store.record(shown.id, studentId, row)}
                    onOpenStudent={openStudent}
                    onRetry={onRetryRoster}
                />
            ) : null}
        </FlowShell>
    );

    // Drawn in place, the pop-up covers the view's own positioned box; on a host's layer, the host's.
    const inPlace = !overlay?.host;
    const page = (
        <div ref={root} data-session-view style={{ display: 'contents' }}>
            <div inert={(inPlace && !hasOwnFrame && covered) || undefined} aria-hidden={(inPlace && !hasOwnFrame && covered) || undefined} style={{ display: 'contents' }}>
                {content}
            </div>
            {inPlace && !hasOwnFrame ? studentPopup : null}
        </div>
    );
    const hostPopup = overlay?.host && studentPopup ? createPortal(studentPopup, overlay.host) : null;

    if (!hasOwnFrame) return <>{page}{hostPopup}</>;

    return (
        <div style={{ blockSize: '100%', position: 'relative' }}>
            {/* The student pop-up covers the whole Frame: the Sidebar and page behind it are inert and hidden from assistive tech. */}
            <div inert={(inPlace && covered) || undefined} aria-hidden={(inPlace && covered) || undefined} style={{ blockSize: '100%' }}>
                <Frame surfaceDirect toggleInPage={isReflect} sidebarDocked sidebar={sidebar}>
                    {page}
                </Frame>
            </div>
            {inPlace ? studentPopup : hostPopup}
        </div>
    );
};

const sessionShape = PropTypes.shape({
    id: PropTypes.string.isRequired,
    school: PropTypes.string.isRequired,
    teacher: PropTypes.string.isRequired,
    startLabel: PropTypes.string.isRequired,
});

const bodyPropTypes = {
    /** The session opened; defaults to today's Lincoln Middle session. */
    session: sessionShape,
    /** Today's sessions the switcher lists, in time order; the opened session joins them if it is not among them. */
    sessions: PropTypes.arrayOf(sessionShape),
    /**
     * Optional: the host's `useSessionView()`, which keeps each session's
     * stage, checklist, recorded attendance and engagement, Today's notes, goal check-ins and request while
     * the view is closed. Without it the view keeps its own, from
     * `initialStage`, `initialChecked`, `initialRecorded` and
     * `initialLeadRequestedAt`.
     */
    view: PropTypes.shape({
        stateOf: PropTypes.func.isRequired,
        goTo: PropTypes.func.isRequired,
        check: PropTypes.func.isRequired,
        record: PropTypes.func.isRequired,
        saveNote: PropTypes.func.isRequired,
        finishCheckin: PropTypes.func.isRequired,
        hideShare: PropTypes.func.isRequired,
        requestLead: PropTypes.func.isRequired,
        markReflected: PropTypes.func.isRequired,
        saveDraft: PropTypes.func.isRequired,
    }),
    /** The stage the opened session starts on, when the view keeps its own state: a drawn board's story. */
    initialStage: PropTypes.oneOf(SESSION_STAGES.map((s) => s.id)),
    /** When a lead tutor was already requested in the opened session, such as "3:58": a drawn board's story. */
    initialLeadRequestedAt: PropTypes.string,
    /** The Get ready steps already checked when the opened session first shows (`JOIN_AND_RECORD_STEPS` ids), such as the room range step once the lead has finished assignments. */
    initialChecked: PropTypes.arrayOf(PropTypes.oneOf(JOIN_AND_RECORD_STEPS.map((step) => step.id))),
    /** What Work with students has recorded in the opened session when it first shows, by student id (`{ attendance, engagement }`): a drawn board's story. */
    initialRecorded: PropTypes.objectOf(recordedShape),
    /** The opened session's students as Work with students lists them (`rosterOf`); defaults to the session's own. */
    roster: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        initials: PropTypes.string.isRequired,
        goalStatus: PropTypes.oneOf(GOAL_STATUSES),
    })),
    /** Whether the opened session's students are `ready`, still `loading`, or failed to load (`error`). */
    rosterStatus: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** The tip Get ready opens with (`GET_READY_TIPS`): from the last feedback by default. */
    tip: PropTypes.shape({
        id: PropTypes.string.isRequired,
        text: PropTypes.string.isRequired,
        source: PropTypes.string,
        learnMore: PropTypes.shape({ holds: PropTypes.string }),
    }),
    /** The time a new lead tutor request is posted at. */
    leadRequestTime: PropTypes.string,
    /** Called by every way out: the Sidebar's Back, Save and exit, and Reflect's own ways back. */
    onLeave: PropTypes.func,
    /** Called with the session when the tutor sends Request lead tutor. */
    onRequestLead: PropTypes.func,
    /** Called with the tip when the tutor presses its Learn more. */
    onLearnMore: PropTypes.func,
    /** Called with the student when the tutor presses a row's Notes and goals, which opens the student pop-up. */
    onOpenStudent: PropTypes.func,
    /** Saves a student's Today's note: called with the student's id and the text; reject to show the failure. Resolves by default. */
    onSaveNote: PropTypes.func,
    /** Try again, when the opened session's students did not load. */
    onRetryRoster: PropTypes.func,
    /**
     * Optional: called with `{ inner, activeId, onSelect, toggleInPage }` when hosted in an outer Frame,
     * the hosted flows' `{ inner }` with what a stage list adds; null on leaving.
     */
    onSidebarChange: PropTypes.func,
    /** Whether the view renders its own Frame (default false for body). */
    hasOwnFrame: PropTypes.bool,
};

SessionFlowBody.propTypes = bodyPropTypes;

/**
 * The tutor's session view: one session from Get ready to Reflect in the
 * Frame. The Sidebar's inner mode has Back to Sessions, the switcher listing
 * today's sessions, and the stages Get ready, Work with students and Reflect,
 * each always pressable, with a tick on each the tutor has moved past. Each
 * stage's title row carries the More menu with Request lead tutor; the foot
 * carries Save and exit, then Back and Next named after the neighboring
 * stage. Work with students lists the session's students, to mark attendance
 * and engagement; Reflect opens the Reflection flow at Session information,
 * with what was marked there.
 *
 * It keeps where the tutor is in each session in memory (`useSessionView`),
 * so switching sessions, or leaving and coming back in the app, finds each
 * as it was. Nothing changes the URL, so a reload starts over.
 */
const SessionFlow = (props) => (
    <SessionFlowBody {...props} hasOwnFrame />
);

const { onSidebarChange: _hostOnly, hasOwnFrame: _frameOnly, ...flowPropTypes } = bodyPropTypes;
SessionFlow.propTypes = flowPropTypes;

export default SessionFlow;
