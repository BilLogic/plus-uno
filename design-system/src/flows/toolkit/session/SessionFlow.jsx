import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, FlagGroup, Icon, SectionMessage, Sidebar, Frame } from '@/components';
import { isAnythingOpen } from '@/lib/overlay';
import { oncePersonIsFree } from '@/lib/personBusy';

import {
    GET_READY_TIPS,
    GOAL_REPORT_TIME,
    GOAL_STATUSES,
    JOIN_AND_RECORD_STEPS,
    LEAD_REQUEST_TIME,
    LEAD_SESSION_STAGES,
    LEAD_SETUP_STEPS,
    MATCH_RECORDS,
    NAME_SAVED_TIME,
    REFLECTION_SESSION,
    REPORT_SENT_TIME,
    rosterOf,
    SESSION_STAGES,
    SESSIONS_LEFT,
    STUDENT_GOALS,
    STUDENT_NOTES,
    STUDENT_TIPS,
    SUPERVISOR,
    TODAYS_SESSIONS,
    TUTOR,
    WALK_IN,
} from '../fixtures.js';
import FlowShell from '../../shared/FlowShell.jsx';
import SaveAndExit from '../../shared/SaveAndExit.jsx';
import { switcherOptions, switcherSessions } from '../sessionSwitcher.js';
import { ReflectionFlowBody } from '../reflection/ReflectionFlow.jsx';
import { OverFrame } from '../../shared/FrameOverlay.jsx';
import AddToRosterModal from './AddToRosterModal.jsx';
import GetReady from './GetReady.jsx';
import SessionHeader from './SessionHeader.jsx';
import { reportChangeText, reportErrors, reportToSend, RosterOutcomes, rosterTagOf, shownAs, WalkInPrompt } from './RosterChangesSection.jsx';
import { SCHOOL_STUDENTS } from './schoolStudents.js';
import StudentModal, { NOTE_MAX } from './StudentModal.jsx';
import StudentTable, { recordedShape } from './StudentTable.jsx';
import useSessionView, { isChecklistDone, isStageDone } from './useSessionView.js';
import { isRoomOpen, isUnderwayFor, roomOpensLater } from './joinWindow.js';
import useLeadStages, { leadShape } from './useLeadStages.jsx';

/** The patterns every Screen of this flow follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Navigation', 'Common actions'];

const GET_READY = SESSION_STAGES[0].id;
const NONE = [];

const initialsOf = (name) => name.split(' ').filter(Boolean).map((word) => word[0]).filter((_, i, all) => i === 0 || i === all.length - 1).join('').toUpperCase();

/** The "now" of the drawn session view, as its room opens to run. */
const DRAWN_NOW = '2026-11-19T15:30:00';

/** What the pop-up saves, each with its own place in `view.saves`, and how a failed one's Flag names it. */
const SAVE_TITLES = {
    note: 'note didn’t save',
    report: 'report wasn’t sent',
    goal: 'goal check-in didn’t save',
    preferredName: 'preferred name didn’t save',
    goalReport: 'goal data report wasn’t sent',
};

/** How long a lead waits for students before asking the supervisors what to do. */
export const FEW_STUDENTS_AFTER_MINUTES = 10;
const SAVE_KINDS = Object.keys(SAVE_TITLES);
const saveKey = (sessionId, studentId, kind) => `${sessionId}/${studentId}/${kind}`;

/** Work with students: the outcome messages, the Students list, any walk-in prompt, then Add student. */
const WORK_STACK = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' };
const WORK = SESSION_STAGES[1].id;

/** A lead's own Students list, when they took none. */
const NO_STUDENTS_OF_YOURS = {
    header: 'You have no students of your own',
    description: 'You’re free to move between rooms. To take a student, move them to yourself in Assignments.',
};
const REFLECT = 'reflect';

/** How long the checked list stays on screen before the view moves on to Work with students, as the board times it. */
export const GET_READY_ADVANCE_MS = 520;

/** The Students list, redrawn only when what it shows changes: a note is typed letter by letter beside it. */
const Students = React.memo(StudentTable);

/** Under 480 wide, where two named stage buttons no longer read whole. */
const PHONE = '(max-width: 479.98px)';

const useUnder = (query) => {
    const [matches, setMatches] = useState(() => Boolean(window.matchMedia?.(query).matches));
    useEffect(() => {
        const media = window.matchMedia?.(query);
        if (!media) return undefined;
        const read = () => setMatches(media.matches);
        read();
        media.addEventListener('change', read);
        return () => media.removeEventListener('change', read);
    }, [query]);
    return matches;
};

/** Scrolls the page around `title` back to its top: the next stage would open where the last one was left. */
const toTop = (title) => {
    for (let box = title.parentElement; box; box = box.parentElement) if (box.scrollTop) box.scrollTop = 0;
};

/** A function that stays the same from draw to draw and calls the latest `fn`. */
const useStable = (fn) => {
    const latest = useRef(fn);
    latest.current = fn;
    return useCallback((...args) => latest.current(...args), []);
};

/** A story's or host's starting state for the opened session, leaving out what it does not set. */
const seedOf = (id, stage, leadRequestedAt, checkedIds, recorded, names, reports, goalReports, lead) => {
    const checked = checkedIds ? Object.fromEntries(checkedIds.map((stepId) => [stepId, true])) : undefined;
    const given = Object.fromEntries(Object.entries({ stage, leadRequestedAt, checked, recorded, names, reports, goalReports, lead }).filter(([, value]) => value != null));
    return Object.keys(given).length ? { [id]: given } : undefined;
};

/**
 * The session as Reflect opens it: each student with what Work with students
 * recorded, and a student not marked there left unset. Each student's
 * Session note is the Today's note the view keeps, handed over as an answer,
 * so the session carries none of its own.
 */
const reflectedSession = (session, roster, recorded, rosterChanges) => ({
    ...session,
    rosterChanges,
    students: roster.map(({ goalStatus: _goal, tag: _tag, legalName: _legal, ...student }) => ({
        attendanceReason: '',
        ...session.students.find((s) => s.id === student.id),
        ...student,
        note: null,
        attendance: recorded[student.id]?.attendance ?? null,
        engagement: recorded[student.id]?.engagement ?? null,
    })),
});

/**
 * The session's roster changes as Reflect's wrap-up lists them: each roster
 * change sent, pending the supervisor, then each preferred name saved.
 */
const rosterChangesOf = (roster, { reports, names }) => [
    ...roster.filter((s) => reports[s.id]).map((s) => ({
        id: `${s.id}-report`,
        student: s.name,
        change: reportChangeText(reports[s.id], MATCH_RECORDS),
        status: 'pending',
    })),
    ...roster.filter((s) => names[s.id]).map((s) => ({
        id: `${s.id}-name`,
        student: s.name,
        change: `Preferred name changed · ${names[s.id].at}`,
        status: 'saved',
    })),
];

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
 * Frame, and draws the pop-up on the host's layer (`FrameOverlay`) when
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
    initialNames,
    initialReports,
    initialGoalReports,
    initialPopup,
    initialFlag,
    initialAdd,
    roster,
    rosterStatus = 'ready',
    lead: openedLead,
    leads,
    initialLead,
    walkIns = NONE,
    schoolStudents = SCHOOL_STUDENTS,
    outcomes = NONE,
    tip = GET_READY_TIPS.lastFeedback,
    now = DRAWN_NOW,
    onJoinZoom,
    isLead = false,
    leadRequestTime = LEAD_REQUEST_TIME,
    nameSavedTime = NAME_SAVED_TIME,
    reportSentTime = REPORT_SENT_TIME,
    addedTime = WALK_IN.at,
    goalReportTime = GOAL_REPORT_TIME,
    fails = NONE,
    onLeave,
    onRequestLead,
    onLearnMore,
    onOpenStudent,
    onSaveNote,
    onSavePreferredName,
    onSendReport,
    onAddStudent,
    onRemoveStudent,
    onSendGoalReport,
    onFinishGoalCheckin,
    onRetryRoster,
    onSidebarChange,
    hasOwnFrame = false,
}) => {
    const attemptsRef = useRef({ note: 0, preferredName: 0, report: 0, goal: 0, goalReport: 0 });
    const own = useSessionView(seedOf(session.id, initialStage, initialLeadRequestedAt, initialChecked, initialRecorded, initialNames, initialReports, initialGoalReports, initialLead));
    const store = view ?? own;
    const [shownId, setShownId] = useState(session.id);
    // The student whose pop-up is open, or closing: `{ student, open, key }`; a drawn board's story may open on one.
    const [popup, setPopup] = useState(() => (initialPopup
        ? { student: rosterOf(session).find((s) => s.id === initialPopup.studentId), open: true, key: 1, opener: null, preset: initialPopup }
        : null));
    const root = useRef(null);
    const focusAfterRender = useRef(null);
    const isPhone = useUnder(PHONE);
    // Set by a move the tutor makes, so the stage's title takes focus once it is drawn; never on first open.
    const moved = useRef(false);
    // Set when the tutor checks a step, so only their own last check moves the view on, never a list that opens complete.
    const armed = useRef(false);

    // The switcher lists today's sessions, and this session where it falls if it is not among them.
    const list = useMemo(() => switcherSessions(sessions, session), [session, sessions]);
    const shown = list.find((s) => s.id === shownId) ?? session;
    // Read once per change, so the Sidebar the view reports to its host only changes when the session does.
    const state = useMemo(() => store.stateOf(shown.id), [store, shown.id]);
    // The tutor who leads the opened session has Roster and Assignments before the students, and their own checklist.
    const lead = leads?.[shown.id] ?? (shown.id === session.id ? openedLead : undefined);
    const isLed = Boolean(lead);
    const stages = isLed ? LEAD_SESSION_STAGES : SESSION_STAGES;
    const setupSteps = isLed ? LEAD_SETUP_STEPS : JOIN_AND_RECORD_STEPS;
    const at = stages.findIndex((s) => s.id === state.stage);
    const stage = stages[at];
    const isReflect = stage.id === REFLECT;
    // A given roster and its loading state belong to the opened session; another session lists its own students.
    const isOpened = shown.id === session.id;
    // A student whose goal check-in is finished in this session shows Checked, on the row and in the pop-up,
    // unless their goals are being edited; one with a preferred name saved shows by it; a walk-in or a
    // student with a roster change sent carries its tag.
    const supervisor = (shown.supervisor ?? SUPERVISOR).name;
    const { goals: checkedGoals, names, reports, editingGoal, added } = state;
    const shownWalkIns = useMemo(
        () => [...(isOpened ? walkIns.filter((w) => !added.some((a) => a.student.id === w.student.id)) : NONE), ...added],
        [added, isOpened, walkIns]
    );
    const [flags, setFlags] = useState([]);
    const leading = useLeadStages({
        lead,
        session: shown,
        state,
        store,
        now,
        isPhone,
        stageId: stage.id,
        go: (stageId) => go(stageId),
        addFlag: (flag) => setFlags((all) => [...all.filter((f) => !f.id.startsWith(`${flag.key}-`)), leadFlag(flag)]),
        focusLater: (find) => { focusAfterRender.current = () => focusOn(find()); },
        root,
    });
    const students = useMemo(() => [
        ...(isLed ? leading.own : (isOpened && roster) || rosterOf(shown)),
        // A lead's own list already has whoever they added, until they move them to another tutor.
        ...shownWalkIns.filter((walkIn) => !isLed || !added.includes(walkIn)).map((walkIn) => walkIn.student),
    ].map((student) => {
        const walkIn = shownWalkIns.find((w) => w.student.id === student.id);
        const named = shownAs(checkedGoals[student.id] && editingGoal !== student.id ? { ...student, goalStatus: 'Checked' } : student, names[student.id]);
        const tag = rosterTagOf(named, { report: reports[student.id], walkIn, supervisor });
        return tag ? { ...named, tag } : named;
    }), [added, checkedGoals, editingGoal, isLed, isOpened, leading.own, names, reports, roster, shown, shownWalkIns, supervisor]);
    const [dismissedOutcomes, setDismissedOutcomes] = useState([]);
    // Read by focus moves that run after a change has drawn, when the students' names may have changed.
    const studentsNow = useRef(students);
    studentsNow.current = students;
    const shownOutcomes = isOpened ? outcomes.filter((o) => !dismissedOutcomes.includes(o.id)) : NONE;
    const openedStatus = isOpened ? rosterStatus : 'ready';
    const studentsStatus = isLed ? leading.ownStatus : openedStatus;
    // A tip belongs to the session opened, and one about a student only where that student is.
    const shownTip = isOpened && (!tip.studentId || students.some((s) => s.id === tip.studentId)) ? tip : null;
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
    const readyToMove = stage.id === GET_READY && isChecklistDone(state.checked, setupSteps);
    const goRef = useRef(go);
    const nextStageRef = useRef(null);
    nextStageRef.current = stages[1].id;
    useEffect(() => { goRef.current = go; }, [go]);
    // An edit never outlives the view it opened in: leaving the session ends it, and the student reads Checked again.
    const { clearGoalEdit } = store;
    useEffect(() => () => clearGoalEdit(shown.id), [clearGoalEdit, shown.id]);
    useEffect(() => {
        if (!readyToMove || !armed.current) return undefined;
        let stopWaiting;
        const moveOn = () => goRef.current(nextStageRef.current);
        const timer = setTimeout(() => {
            // Not from under an open menu or pop-up: once it has closed.
            if (isAnythingOpen()) stopWaiting = oncePersonIsFree(moveOn, isAnythingOpen);
            else moveOn();
        }, GET_READY_ADVANCE_MS);
        return () => {
            clearTimeout(timer);
            stopWaiting?.();
        };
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
        toTop(title);
        title.tabIndex = -1;
        title.focus({ preventScroll: true });
    }, [shown.id, state.stage]);

    // Keyed on what the ticks read, so a draft typed in Reflect leaves the Sidebar as it is.
    const { furthest, reflected, checked } = state;
    const rows = useMemo(
        () => stages.map((s) => ({ ...s, done: isStageDone({ furthest, reflected, checked }, s.id, setupSteps) })),
        [checked, furthest, reflected, setupSteps, stages]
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

    // A lead ten minutes in, with fewer than half the students marked here, is told once who to ask; asking ends it.
    // The tutor who leads the opened session counts its whole roster, not only their own students.
    const asksSupervisors = isLead || isLed;
    const here = isLed ? leading.here.students : students.filter((s) => ['Present', 'Late'].includes(state.recorded[s.id]?.attendance)).length;
    const expected = isLed ? leading.here.allStudents : students.length;
    const isShortOfStudents = asksSupervisors && isOpened && studentsStatus === 'ready' && expected > 0
        && here * 2 < expected && !state.leadRequestedAt && isUnderwayFor(shown, now, FEW_STUDENTS_AFTER_MINUTES);
    const askAboutFewStudents = () => {
        // The message goes with its button; the title says it was asked, and when.
        focusAfterRender.current = focusTitle;
        requestLead();
    };

    const prev = stages[at - 1];
    const next = stages[at + 1];

    const reflectSession = useMemo(
        () => (isReflect ? reflectedSession(shown, students, state.recorded, rosterChangesOf(students, state)) : null),
        [isReflect, shown, state, students]
    );

    // Reflect's draft is kept as it reports it; a change to a student's attendance or engagement there goes to the record.
    const saveReflectDraft = (draft) => {
        store.saveDraft(shown.id, draft);
        const marked = draft.answers?.[SESSION_INFORMATION]?.attendance ?? {};
        Object.entries(marked).forEach(([studentId, row]) => {
            const was = state.recorded[studentId] ?? {};
            // Reflect shows no Helped, so what Work with students marked stays.
            const next = { ...(was.helped ? { helped: true } : null), attendance: row.attendance ?? null, engagement: row.engagement ?? null };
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

    /** A student's row action, Notes and goals, by id: two students can share a name. */
    const rowAction = (studentId) => root.current?.querySelector(`[data-student-action="${CSS.escape(studentId)}"]`);

    const [addModal, setAddModal] = useState(() => (initialAdd ? { open: true, key: 0, preset: initialAdd } : { open: false, key: 0 }));
    const addButton = useRef(null);
    const atSchool = useMemo(() => schoolStudents.filter((s) => s.school === shown.school), [schoolStudents, shown.school]);
    const everyoneHere = isLed ? leading.everyone : students;
    const inSession = useMemo(() => everyoneHere.map((s) => {
        const record = atSchool.find((r) => r.id === s.id);
        // A preferred name saved today: the one before it still finds them, unshown.
        const was = names[s.id]?.was;
        return { id: s.id, name: isLed ? shownAs(s, names[s.id]).name : s.name, grade: record?.grade, teacher: record?.teacher, otherNames: [...(record?.otherNames ?? []), ...(was ? [was] : [])] };
    }), [atSchool, everyoneHere, isLed, names]);
    const openAdd = () => {
        setFlags([]);
        setAddModal((m) => ({ open: true, key: m.key + 1 }));
    };
    const closeAdd = () => setAddModal((m) => ({ ...m, open: false }));

    const focusTitle = () => {
        const heading = root.current?.querySelector('h1');
        if (!heading) return;
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
    };

    /** Focus on what a lead's action leaves behind; a title takes it like the page's own. */
    const focusOn = (element) => {
        if (!element) return;
        if (element.matches('h1')) element.tabIndex = -1;
        element.focus({ preventScroll: element.matches('h1') });
    };

    /** The Flag a lead's action raises, with Undo when it can be taken back. */
    const leadFlag = ({ key, title, children, undo, confirm, sound }) => {
        const id = `${key}-${Date.now()}`;
        const dismiss = () => setFlags((all) => all.filter((f) => f.id !== id));
        return {
            id,
            icon: <Icon name="circle-check" color="success" />,
            title,
            children,
            sound,
            ...(undo ? {
                actions: [{
                    text: 'Undo',
                    onClick: () => {
                        undo();
                        focusAfterRender.current = focusTitle;
                        dismiss();
                    },
                    'data-agent-confirm': confirm,
                }],
                timer: true,
                defaultExpanded: true,
            } : null),
            onDismiss: dismiss,
        };
    };

    /** Focus on the row's action once it is drawn. With another session shown there is none, and the Flag group places focus. */
    const focusRowAction = (studentId) => {
        focusAfterRender.current = () => rowAction(studentId)?.focus();
    };

    // The pop-up as it is now, for a save that lands long after it was sent.
    const popupNow = useRef(popup);
    popupNow.current = popup;

    // The pop-up keeps the control that opened it, to hand focus back to on close.
    // A Flag still showing goes as a pop-up opens over it: what it confirms holds, and it never covers the pop-up's controls.
    const openStudent = (student, preset) => {
        attemptsRef.current = { note: 0, preferredName: 0, report: 0, goal: 0, goalReport: 0 };
        setFlags([]);
        setPopup({ student, open: true, key: (popup?.key ?? 0) + 1, opener: document.activeElement, preset });
        onOpenStudent?.(student);
    };

    const recordStudent = useStable((studentId, row) => store.record(shown.id, studentId, row));
    const openFromRow = useStable((student) => openStudent(student));
    const retryRoster = useStable(() => onRetryRoster?.());

    // Close or Escape: focus goes back to the control that opened the pop-up once the page is live
    // again, or, when that is gone, to the row's Notes and goals.
    const closePopup = () => {
        if (!popup?.open) return;
        attemptsRef.current = { note: 0, preferredName: 0, report: 0, goal: 0, goalReport: 0 };
        store.clearGoalEdit(shown.id);
        const { opener, student } = popup;
        focusAfterRender.current = () => {
            (opener?.isConnected && opener !== opener.ownerDocument.body ? opener : rowAction(student.id))?.focus();
        };
        setPopup({ ...popup, open: false });
    };

    // The Flag a saved preferred name raises: Undo puts back the name it had before, and focus goes to the student's row.
    const nameFlag = (sessionId, studentId, legalFirst, name, before) => {
        const id = `name-${studentId}-${Date.now()}`;
        const dismiss = () => setFlags((all) => all.filter((f) => f.id !== id));
        // The name on screen until now, so a second change doesn't bring a legal name back.
        const shownBefore = before?.name ?? legalFirst;
        return {
            id,
            icon: <Icon name="circle-check" color="success" />,
            title: 'Preferred name saved',
            children: `${shownBefore} shows as ${name} everywhere tutors see them.`,
            actions: [{
                text: 'Undo',
                onClick: () => {
                    store.savePreferredName(sessionId, studentId, before ?? null);
                    // Everyone else gets the old name back too; a failure is told like any other save's.
                    store.saves.save(
                        saveKey(sessionId, studentId, 'preferredName'),
                        () => tellName(studentId, shownBefore),
                        { sessionId, studentId, kind: 'preferredName', first: shownBefore },
                    ).catch(() => {});
                    focusRowAction(studentId);
                    dismiss();
                },
                'data-agent-confirm': `Changes the name every tutor sees for ${name}\nGoes back to “${shownBefore}”`,
            }],
            // Undo with a timer: the countdown shows how long Undo stays, and the name holds when it ends.
            timer: true,
            onDismiss: dismiss,
        };
    };

    // The Flag a sent roster change raises.
    const sentFlag = (studentId, first) => {
        const id = `sent-${studentId}-${Date.now()}`;
        return {
            id,
            icon: <Icon name="circle-check" color="success" />,
            title: `Sent to ${supervisor}`,
            children: `${first} stays on this roster until it's approved.`,
            // A request sent to someone: the one confirm that plays a sound.
            sound: 'done.sent',
            onDismiss: () => setFlags((list) => list.filter((f) => f.id !== id)),
        };
    };

    // Undo on an added student: they leave this roster, and focus goes back to Add student.
    const undoAdd = async (sessionId, student) => {
        const id = `added-${student.id}`;
        setFlags((all) => all.filter((f) => f.id !== id));
        try {
            await onRemoveStudent?.(student.id);
            store.removeStudent(sessionId, student.id);
            focusAfterRender.current = () => addButton.current?.focus();
        } catch {
            const dismiss = () => setFlags((all) => all.filter((f) => f.id !== id));
            setFlags((all) => [...all.filter((f) => f.id !== id), {
                id,
                appearance: 'error',
                icon: <Icon name="triangle-exclamation" color="danger" />,
                defaultExpanded: true,
                title: `${student.firstName} is still on the roster`,
                children: 'Taking them off didn’t save. Check your connection, then try again.',
                actions: [{ text: 'Try again', onClick: () => undoAdd(sessionId, student) }],
                onDismiss: dismiss,
            }]);
        }
    };

    // Add on someone found, or on a new student: they join the end of the list once it is saved. A failure is said in the Modal.
    const addStudent = async ({ student: found, newStudent }) => {
        const sessionId = shown.id;
        const { name } = found ?? newStudent;
        const saved = await onAddStudent?.(sessionId, found ? { studentId: found.id } : { newStudent });
        const student = {
            id: found?.id ?? saved?.id ?? `new-${Date.now()}`,
            name,
            firstName: name.split(' ')[0],
            initials: initialsOf(name),
            goalStatus: 'To set',
            ...(found?.otherNames ? { hasOtherLegalName: true } : null),
        };
        store.addStudent(sessionId, { student, addedBy: TUTOR.name.split(' ')[0], at: addedTime, ...(newStudent?.isLastNameMissing ? { isLastNameMissing: true } : null) });
        closeAdd();
        focusRowAction(student.id);
        const id = `added-${student.id}`;
        const first = student.firstName;
        setFlags((all) => [...all.filter((f) => f.id !== id), {
            id,
            icon: <Icon name="circle-check" color="success" />,
            title: `${first} added`,
            children: `${first} is last in the list.`,
            actions: [{ text: 'Undo', onClick: () => undoAdd(sessionId, student), 'data-agent-confirm': `Takes ${name} off this roster\nWhat was recorded for them is kept` }],
            timer: true,
            onDismiss: () => setFlags((all) => all.filter((f) => f.id !== id)),
        }]);
    };

    // A story that opens on a Flag draws it as the action that raises it would.
    useEffect(() => {
        if (!initialFlag) return;
        const student = students.find((s) => s.id === initialFlag.studentId);
        const legalFirst = student.legalName.split(' ')[0];
        setFlags([initialFlag.kind === 'name'
            ? nameFlag(shown.id, student.id, legalFirst, student.firstName, null)
            : sentFlag(student.id, student.firstName ?? legalFirst)]);
        // Once, on first draw.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    /** The open pop-up's number when it is this student's, so a save closes only the pop-up that sent it. */
    const openKeyFor = (studentId) => (popupNow.current?.open && popupNow.current.student.id === studentId ? popupNow.current.key : null);

    // A save that lands late leaves alone whatever is open by then.
    const closeSent = (sentFrom) => {
        if (sentFrom != null && popupNow.current?.open && popupNow.current.key === sentFrom) closePopup();
    };

    /** A story's `fails` rejects that kind's first try; then the host is asked. */
    const tryHost = async (kind, send) => {
        const first = attemptsRef.current[kind] === 0;
        attemptsRef.current[kind] += 1;
        if (first && fails?.includes(kind)) throw new Error(`${kind} save failed`);
        await send?.();
    };

    const tellName = (studentId, name) => tryHost('preferredName', () => onSavePreferredName?.(studentId, name));

    /**
     * One save of a student's, kept with the session (`view.saves`) so it is
     * told about wherever the tutor is by the time it settles. `run` also does
     * what success does, so Try again on the Flag does it too.
     */
    const saveFor = (sessionId, studentId, kind, run) => {
        const student = students.find((s) => s.id === studentId);
        const known = store.saves.entries[saveKey(sessionId, studentId, kind)]?.first;
        return store.saves.save(
            saveKey(sessionId, studentId, kind),
            run,
            { sessionId, studentId, kind, first: known ?? student.firstName ?? student.name.split(' ')[0] },
        );
    };

    // Save on the preferred-name editor, with a name that is new: it shows everywhere at once, the pop-up closes, and a Flag offers Undo.
    const handleSavePreferredName = (studentId, name) => {
        const legalFirst = students.find((s) => s.id === studentId).legalName.split(' ')[0];
        const before = names[studentId];
        const sentFrom = openKeyFor(studentId);
        const sessionId = shown.id;
        return saveFor(sessionId, studentId, 'preferredName', async () => {
            await tellName(studentId, name);
            store.savePreferredName(sessionId, studentId, name === legalFirst ? null : { name, was: legalFirst, at: nameSavedTime });
            closeSent(sentFrom);
            setFlags((all) => [...all.filter((f) => !f.id.startsWith(`name-${studentId}-`)), nameFlag(sessionId, studentId, legalFirst, name, before)]);
        });
    };

    // Send on Report a roster change: the pop-up closes, the row is tagged Move pending, and a Flag confirms.
    const sendReportFor = (sessionId, studentId, report, sentFrom = null) => {
        const first = store.saves.entries[saveKey(sessionId, studentId, 'report')]?.first
            ?? students.find((s) => s.id === studentId).firstName
            ?? students.find((s) => s.id === studentId).name.split(' ')[0];
        return saveFor(sessionId, studentId, 'report', async () => {
            await tryHost('report', () => onSendReport?.(studentId, report));
            store.sendReport(sessionId, studentId, { ...report, at: reportSentTime });
            closeSent(sentFrom);
            setFlags((all) => [...all, sentFlag(studentId, first)]);
        });
    };
    const handleSendReport = (studentId, report) => sendReportFor(shown.id, studentId, report, openKeyFor(studentId));

    const saveNoteFor = (sessionId, studentId, text) => saveFor(sessionId, studentId, 'note', () => tryHost('note', () => onSaveNote?.(studentId, text)));
    const handleSaveNote = (studentId, text) => saveNoteFor(shown.id, studentId, text);

    // Sent, the pop-up stays open on Goals, which says when. The post links to the student and leaves out their name.
    const sendGoalReportFor = (sessionId, studentId, expected) => saveFor(sessionId, studentId, 'goalReport', async () => {
        await tryHost('goalReport', () => onSendGoalReport?.(studentId, expected));
        store.sendGoalReport(sessionId, studentId, { expected, at: goalReportTime });
    });
    const handleSendGoalReport = (studentId, expected) => sendGoalReportFor(shown.id, studentId, expected);

    const finishCheckinFor = (sessionId, studentId, result) => saveFor(sessionId, studentId, 'goal', async () => {
        await tryHost('goal', () => onFinishGoalCheckin?.(studentId, result));
        store.finishCheckin(sessionId, studentId, result);
    });
    const handleFinishGoalCheckin = (studentId, result) => finishCheckinFor(shown.id, studentId, result);

    /**
     * Try again sends what the tutor has now, not what failed: the report, check-in or note may have been
     * changed since. One no longer complete enough to send opens its student, to be finished there.
     * A preferred name has no draft, so the name that failed is sent.
     */
    const retrySave = (key) => {
        const entry = store.saves.entries[key];
        if (!entry) return;
        const { sessionId, studentId, kind } = entry;
        const now = store.stateOf(sessionId);
        const finish = (view) => {
            if (sessionId !== shown.id) {
                choose(sessionId);
                return;
            }
            const student = students.find((s) => s.id === studentId);
            if (student) openStudent(student, view ? { view } : undefined);
        };
        const report = kind === 'report' ? now.reportDrafts[studentId] : undefined;
        const checkin = kind === 'goal' ? now.checkinDrafts[studentId] : undefined;
        const note = kind === 'note' ? now.notes[studentId] : undefined;
        const goalReport = kind === 'goalReport' ? now.goalReportDrafts[studentId] : undefined;
        let sending;
        if (report) {
            if (Object.keys(reportErrors(report)).length) finish('report');
            else sending = sendReportFor(sessionId, studentId, reportToSend(report));
        } else if (checkin) {
            if (checkin.result) sending = finishCheckinFor(sessionId, studentId, checkin.result);
            else finish();
        } else if (goalReport !== undefined) {
            if (goalReport.trim()) sending = sendGoalReportFor(sessionId, studentId, goalReport.trim());
            else finish('goal-report');
        } else if (note !== undefined) {
            if (note.length > NOTE_MAX) finish();
            else sending = saveNoteFor(sessionId, studentId, note);
        } else {
            store.saves.retry(key);
        }
        sending?.catch(() => {});
    };

    // Dismiss on an outcome message: focus goes to the next message still showing, or else to the page's title.
    const dismissOutcome = (id) => {
        const rest = shownOutcomes.filter((o) => o.id !== id);
        focusAfterRender.current = () => {
            const next = rest.length ? root.current?.querySelector(`[data-roster-outcome="${rest[0].id}"] button`) : null;
            if (next) {
                next.focus();
                return;
            }
            focusTitle();
        };
        setDismissedOutcomes((all) => [...all, id]);
    };

    // An answer sends the walk-in prompt away; focus goes to the student's Added today tag, which stays.
    const answerWalkIn = (studentId, answer) => {
        store.answerWalkIn(shown.id, studentId, answer);
        focusAfterRender.current = () => focusRosterTag(studentId);
    };
    const focusRosterTag = (studentId) => root.current?.querySelector(`[data-roster-tag="${studentId}"] [tabindex="0"]`)?.focus();

    // The pop-up shows the student as the rows do now, so a finished check-in shows Checked at once.
    const popupStudent = popup && (students.find((s) => s.id === popup.student.id) ?? popup.student);
    const fixtureGoals = popupStudent ? STUDENT_GOALS[popupStudent.id] : undefined;
    const finished = popupStudent ? state.goals[popupStudent.id] : undefined;
    // What the host has on the way, or failed to send, for the student in the pop-up.
    const saveStates = (status) => Object.fromEntries(SAVE_KINDS.map((kind) => (
        [kind, store.saves.entries[saveKey(shown.id, popupStudent?.id, kind)]?.status === status]
    )));

    // A save that failed with its pop-up gone is a danger Flag that stays, with Try again. It is drawn only
    // with no pop-up open, so it never names a student over another's, or on a screen shared with one.
    const failures = Object.entries(store.saves.entries).filter(([, entry]) => entry.status === 'failed');
    const failedFlags = failures.filter(([key, entry]) => !entry.dismissed && key !== leading.hiddenFailure).map(([key, entry]) => ({
        id: `failed-${key}`,
        appearance: 'error',
        icon: <Icon name="triangle-exclamation" color="danger" />,
        // Open, so Try again shows without a press.
        defaultExpanded: true,
        sound: false,
        title: entry.title ?? `${entry.first}’s ${SAVE_TITLES[entry.kind]}`,
        children: 'Your entries are kept. Check your connection, then Try again.',
        actions: [{ text: 'Try again', onClick: () => retrySave(key) }],
        onDismiss: () => store.saves.dismiss(key),
    }));
    // Over a pop-up, someone else's failure is said inside it, without their name.
    const failedElsewhere = failures.some(([, entry]) => entry.sessionId !== shown.id || entry.studentId !== popup?.student.id);
    // Confirmations wait for the pop-up to close too: one landing late would sit over whoever is open now.
    const shownFlags = popup?.open || addModal.open || leading.isModalOpen ? NONE : [...failedFlags, ...flags];

    const studentPopup = popupStudent ? (
        <StudentModal
            key={popup.key}
            student={popupStudent}
            show={popup.open}
            sessionsLeft={SESSIONS_LEFT[popupStudent.id]}
            tips={STUDENT_TIPS[popupStudent.id]}
            notes={[...store.postedNotes(popupStudent.id, shown.id), ...(STUDENT_NOTES[popupStudent.id] ?? [])]}
            goals={fixtureGoals && finished ? { ...fixtureGoals, ...finished } : fixtureGoals}
            shareHidden={state.shareHidden}
            onHideShare={() => store.hideShare(shown.id)}
            onFinishCheckin={handleFinishGoalCheckin}
            onEditGoals={(studentId) => store.startGoalEdit(shown.id, studentId)}
            onLeaveEdit={(studentId) => store.clearGoalEdit(shown.id, studentId)}
            note={state.notes[popupStudent.id] ?? ''}
            onNoteChange={(text) => store.saveNote(shown.id, popupStudent.id, text)}
            onSaveNote={handleSaveNote}
            otherSaveFailed={failedElsewhere}
            saving={saveStates('saving')}
            failedSaves={saveStates('failed')}
            onRetrySave={(kind) => retrySave(saveKey(shown.id, popupStudent.id, kind))}
            onReportChange={(studentId, draft) => store.keepReport(shown.id, studentId, draft)}
            checkinDraft={state.checkinDrafts[popupStudent.id]}
            onCheckinDraftChange={(studentId, draft) => store.keepCheckin(shown.id, studentId, draft)}
            supervisor={supervisor}
            school={shown.school}
            records={MATCH_RECORDS}
            reportPending={Boolean(reports[popupStudent.id])}
            initialView={popup.preset?.view}
            initialReport={popup.preset?.report ?? state.reportDrafts[popupStudent.id]}
            initialNameEdit={popup.preset?.nameEdit}
            initialMoreOpen={popup.preset?.moreOpen}
            onSavePreferredName={handleSavePreferredName}
            onSendReport={handleSendReport}
            helped={Boolean(state.recorded[popupStudent.id]?.helped)}
            onHelped={state.recorded[popupStudent.id]?.attendance === 'Absent' ? undefined : (studentId, helped) => (
                store.record(shown.id, studentId, { ...state.recorded[studentId], helped })
            )}
            initialTab={popup.preset?.tab}
            goalsReportedAt={state.goalReports[popupStudent.id]?.at ?? null}
            goalReportDraft={popup.preset?.expected ?? state.goalReportDrafts[popupStudent.id]}
            onGoalReportChange={(studentId, expected) => store.keepGoalReport(shown.id, studentId, expected)}
            onSendGoalReport={handleSendGoalReport}
            onClose={closePopup}
        />
    ) : null;

    const addPopup = (
        <AddToRosterModal
            key={`add-${addModal.key}`}
            inline
            open={addModal.open}
            inSession={inSession}
            atSchool={atSchool}
            onAdd={addStudent}
            onClose={closeAdd}
            {...addModal.preset}
        />
    );

    const content = isReflect ? (
        <ReflectionFlowBody
            key={shown.id}
            session={reflectSession}
            initialScreen={state.draft?.screen}
            initialAnswers={reflectAnswers(state.draft?.answers, students, state.recorded, state.notes)}
            onLeave={leave}
            onSubmit={(sent) => store.markReflected(shown.id, sent?.[STUDENTS_STEP]?.shared)}
            onDraftChange={saveReflectDraft}
        />
    ) : (
        <FlowShell
            hasOwnFrame={false}
            sidebar={sidebar}
            header={leading.header ?? (
                <SessionHeader
                    title={stage.text}
                    requestedAt={state.leadRequestedAt}
                    onRequestLead={requestLead}
                    isLead={asksSupervisors}
                />
            )}
            actionsLabel="Session stages"
            leadingAction={<SaveAndExit appearance="link" spacing="default" onExit={leave} />}
            // A key for each stage's action, so the rest of a double press never lands on the next stage's.
            actions={[
                // A first stage has no Back. On a phone the two say Back and Next, so both read whole.
                prev ? (
                    <Button
                        key={`back-${stage.id}`}
                        text={isPhone ? 'Back' : `Back: ${prev.text}`}
                        spacing="default"
                        onClick={() => go(prev.id)}
                    />
                ) : null,
                leading.primary ?? <Button
                    key={`next-${stage.id}`}
                    text={isPhone ? 'Next' : `Next: ${next.text}`}
                    appearance="primary"
                    spacing="default"
                    onClick={() => go(next.id)}
                />,
            ]}
        >
            {stage.id === GET_READY ? (
                <GetReady
                    tip={shownTip}
                    title={isLed ? 'Set up Zoom' : undefined}
                    steps={setupSteps}
                    checked={state.checked}
                    onCheck={checkStep}
                    onLearnMore={onLearnMore}
                    onJoinZoom={isOpened && isRoomOpen(shown, now) ? () => onJoinZoom?.(shown) : undefined}
                    joinOpensAt={isOpened ? roomOpensLater(shown, now) : null}
                />
            ) : null}
            {leading.content}
            {stage.id === WORK ? (
                <div style={WORK_STACK}>
                    {isShortOfStudents ? (
                        <SectionMessage
                            appearance="warning"
                            title={here ? `Only ${here} of ${expected} students marked here after ${FEW_STUDENTS_AFTER_MINUTES} minutes` : `No students marked here after ${FEW_STUDENTS_AFTER_MINUTES} minutes`}
                            dismissible={false}
                            actions={[{
                                text: 'Ask supervisors',
                                onClick: askAboutFewStudents,
                                'data-agent-confirm': 'Asks supervisors in Slack what to do\nPosts to #in-session-support, which leads and supervisors read',
                            }]}
                        >
                            Keep every tutor in the room. Supervisors decide whether tutors stay, move or leave.
                        </SectionMessage>
                    ) : null}
                    <RosterOutcomes
                        outcomes={shownOutcomes}
                        supervisor={supervisor}
                        onDismiss={dismissOutcome}
                    />
                    <Students
                        students={students}
                        recorded={state.recorded}
                        status={studentsStatus}
                        onRecord={recordStudent}
                        onOpenStudent={openFromRow}
                        onRetry={isLed ? lead.onRetry : retryRoster}
                        empty={isLed ? NO_STUDENTS_OF_YOURS : undefined}
                    />
                    {studentsStatus === 'ready' ? shownWalkIns.filter((w) => !state.walkIns[w.student.id]).map(({ student }) => (
                        <WalkInPrompt
                            key={student.id}
                            student={students.find((s) => s.id === student.id) ?? student}
                            teacher={shown.teacher}
                            onAnswer={answerWalkIn}
                            onLeftFocus={focusRosterTag}
                        />
                    )) : null}
                    {studentsStatus === 'ready' ? (
                        <div>
                            <Button ref={addButton} text="Add student" iconBefore="plus" onClick={openAdd} />
                        </div>
                    ) : null}
                </div>
            ) : null}
        </FlowShell>
    );

    // Drawn in place, the pop-up covers the view's own positioned box; on a host's layer, the host's.
    const popupLayer = <OverFrame>{studentPopup}{addPopup}</OverFrame>;
    const page = (
        <div ref={root} data-session-view style={{ display: 'contents' }}>
            {content}
            {hasOwnFrame ? null : popupLayer}
            {leading.overlay}
            {shownFlags.length ? <FlagGroup position="top-end" containerPosition="absolute" data-testid="session-flags" flags={shownFlags} /> : null}
        </div>
    );

    if (!hasOwnFrame) return page;

    return (
        <div style={{ blockSize: '100%', position: 'relative' }}>
            {/* The student pop-up draws after the Frame and covers all of it. */}
            <div style={{ blockSize: '100%' }}>
                <Frame surfaceDirect toggleInPage={isReflect} sidebarDocked sidebar={sidebar}>
                    {page}
                </Frame>
            </div>
            {popupLayer}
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
     * stage, checklist, recorded attendance and engagement, Today's notes, goal check-ins, preferred names, roster changes, walk-in answers and request while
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
        startGoalEdit: PropTypes.func.isRequired,
        clearGoalEdit: PropTypes.func.isRequired,
        savePreferredName: PropTypes.func.isRequired,
        sendReport: PropTypes.func.isRequired,
        answerWalkIn: PropTypes.func.isRequired,
        addStudent: PropTypes.func.isRequired,
        removeStudent: PropTypes.func.isRequired,
        hideShare: PropTypes.func.isRequired,
        requestLead: PropTypes.func.isRequired,
        markReflected: PropTypes.func.isRequired,
        saveDraft: PropTypes.func.isRequired,
    }),
    /** The stage the opened session starts on, when the view keeps its own state: a drawn board's story. */
    initialStage: PropTypes.oneOf(LEAD_SESSION_STAGES.map((s) => s.id)),
    /** When a lead tutor was already requested in the opened session, such as "3:58 PM": a drawn board's story. */
    initialLeadRequestedAt: PropTypes.string,
    /** The Get ready steps already checked when the opened session first shows (`JOIN_AND_RECORD_STEPS` ids), such as the room range step once the lead has finished assignments. */
    initialChecked: PropTypes.arrayOf(PropTypes.oneOf([...JOIN_AND_RECORD_STEPS, ...LEAD_SETUP_STEPS].map((step) => step.id))),
    /** What Work with students has recorded in the opened session when it first shows, by student id (`{ attendance, engagement }`): a drawn board's story. */
    initialRecorded: PropTypes.objectOf(recordedShape),
    /** Preferred names already saved in the opened session when it first shows, by student id (`{ name, was, at }`): a drawn board's story. */
    initialNames: PropTypes.objectOf(PropTypes.shape({ name: PropTypes.string.isRequired, was: PropTypes.string, at: PropTypes.string })),
    /** Roster changes already sent in the opened session when it first shows, by student id (`{ change, detail, match, note, at }`): a drawn board's story. */
    initialReports: PropTypes.objectOf(PropTypes.shape({ change: PropTypes.string.isRequired, at: PropTypes.string })),
    /** Wrong goal data already reported in the opened session when it first shows, by student id (`{ expected, at }`): a drawn state's story. */
    initialGoalReports: PropTypes.objectOf(PropTypes.shape({ expected: PropTypes.string, at: PropTypes.string })),
    /**
     * A student pop-up open when the view first shows, for a drawn board's story: `{ studentId, view, tab, report, expected, nameEdit, moreOpen }`,
     * the pop-up's own opening states (`main`, `report` or `goal-report`, the tab, each report as filled, the name editor or the More menu open).
     */
    initialPopup: PropTypes.shape({
        studentId: PropTypes.string.isRequired,
        view: PropTypes.oneOf(['main', 'report', 'goal-report']),
        tab: PropTypes.oneOf(['tips', 'goals']),
        report: PropTypes.object,
        expected: PropTypes.string,
        nameEdit: PropTypes.bool,
        moreOpen: PropTypes.bool,
    }),
    /** A Flag showing when the view first shows, as the action that raises it would draw it: `{ kind: 'name' | 'sent', studentId }`, a drawn board's story. */
    initialFlag: PropTypes.shape({ kind: PropTypes.oneOf(['name', 'sent']).isRequired, studentId: PropTypes.string.isRequired }),
    /** Add student open when the view first shows, as its own opening states: `{ defaultSearch, defaultIsNew, defaultNoLast }`, a drawn board's story. */
    initialAdd: PropTypes.shape({ defaultSearch: PropTypes.string, defaultIsNew: PropTypes.bool, defaultNoLast: PropTypes.bool }),
    /** The opened session's students as Work with students lists them (`rosterOf`); defaults to the session's own. */
    roster: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        initials: PropTypes.string.isRequired,
        goalStatus: PropTypes.oneOf(GOAL_STATUSES),
        goalExempt: PropTypes.bool,
    })),
    /** Whether the opened session's students are `ready`, still `loading`, or failed to load (`error`). */
    rosterStatus: PropTypes.oneOf(['ready', 'loading', 'error']),
    /**
     * Given, the tutor leads the opened session: it has Roster and Assignments
     * between Get ready and Work with students, which then lists the lead's own students.
     */
    lead: leadShape,
    /** The same for every session the tutor leads, by session id, so switching to one shows it as its lead: a host's way to give it. */
    leads: PropTypes.objectOf(leadShape),
    /** What the lead has done when the opened session first shows (`tutorAttendance`, `moves`, `confirmed`, `zoom`): a story's state. */
    initialLead: PropTypes.object,
    /** Students added to the opened session's roster today (`WALK_IN`): `{ student, addedBy, at }` each. Each is listed last, tagged Added today, with the usual-class prompt under the list until it is answered. */
    walkIns: PropTypes.arrayOf(PropTypes.shape({
        student: PropTypes.shape({ id: PropTypes.string.isRequired, name: PropTypes.string.isRequired }).isRequired,
        addedBy: PropTypes.string.isRequired,
        at: PropTypes.string.isRequired,
    })),
    /** The active students at the tutor's schools, for Add student to look through (`SCHOOL_STUDENTS`): name, grade and teacher, what a tutor may read, and `school`. Only the session's own school is searched. */
    schoolStudents: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        school: PropTypes.string.isRequired,
    })),
    /** What the supervisor decided on roster changes sent last session (`ROSTER_OUTCOMES`), shown above Students until dismissed: a drawn board's story. */
    outcomes: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        decision: PropTypes.oneOf(['approved', 'declined']).isRequired,
        student: PropTypes.string.isRequired,
        toClass: PropTypes.string,
        reason: PropTypes.string,
    })),
    /** The moment the view reads, an ISO string or a Date. Join Zoom shows from ten minutes before the session until it ends (`isRoomOpen`). */
    now: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    /** Join Zoom on Get ready: called with the session. */
    onJoinZoom: PropTypes.func,
    /** The tip Get ready opens with (`GET_READY_TIPS`): from the last feedback by default. */
    tip: PropTypes.shape({
        id: PropTypes.string.isRequired,
        text: PropTypes.string.isRequired,
        source: PropTypes.string,
        learnMore: PropTypes.shape({ lessonId: PropTypes.string, holds: PropTypes.string }),
    }),
    /** The time a new lead tutor request is posted at. */
    leadRequestTime: PropTypes.string,
    /** The time a preferred name is saved at, as the wrap-up lists it. */
    nameSavedTime: PropTypes.string,
    /** The time a roster change is sent at, as the Move pending tag and the wrap-up give it. */
    reportSentTime: PropTypes.string,
    /** The time a student is added at, as the Added today tag gives it. */
    addedTime: PropTypes.string,
    /** The time wrong goal data is reported at, as the Goals tab gives it. */
    goalReportTime: PropTypes.string,
    /** Whether the reader leads the opened session: Need help? asks supervisors, and Work with students says when few students have come. */
    isLead: PropTypes.bool,
    /** Actions that fail on their first attempt: `'note'`, `'preferredName'`, `'report'`, `'goal'`, `'goalReport'`. */
    fails: PropTypes.arrayOf(PropTypes.oneOf(['note', 'preferredName', 'report', 'goal', 'goalReport'])),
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
    /** Saves a student's preferred name: called with the student's id and the name; reject to show the failure. */
    onSavePreferredName: PropTypes.func,
    /** Sends a roster change: called with the student's id and the report; reject to show the failure. */
    onSendReport: PropTypes.func,
    /** Adds a student to a session's roster: called with the session's id and `{ studentId }` for someone found, or `{ newStudent: { name, isLastNameMissing } }`, resolving to `{ id }`; reject to show the failure. */
    onAddStudent: PropTypes.func,
    /** Undo on an added student: called with their id; reject to show the failure. */
    onRemoveStudent: PropTypes.func,
    /** Reports wrong goal data: called with the student's id and what the tutor expected; reject to show the failure. */
    onSendGoalReport: PropTypes.func,
    /** Finishes a goal check-in: called with the student's id and the result; reject to show the failure. */
    onFinishGoalCheckin: PropTypes.func,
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
