import { useCallback, useMemo, useState } from 'react';

import { JOIN_AND_RECORD_STEPS, LEAD_SESSION_STAGES, SESSION_STAGES } from '../fixtures.js';
import useSaves from '../../shared/useSaves.js';
import { reportToSend } from './RosterChangesSection.jsx';

// A lead's stages hold every stage a tutor has, in the same order.
const indexOfStage = (id) => LEAD_SESSION_STAGES.findIndex((stage) => stage.id === id);

/**
 * A session as the tutor first opens it: on Get ready, nothing checked or
 * moved past, no reflection sent or drafted, no lead tutor asked for and
 * no student marked or noted. `checked` holds Get ready's checklist by step id;
 * `recorded` holds Work with students' attendance and engagement by student
 * id (`{ attendance, engagement }`, with `helped` for a goal-exempt student); `notes` holds each student's Today's
 * note from the student pop-up, by student id; `goals` holds each finished
 * goal check-in, by student id (`{ effort, progress, strategy }`), which
 * marks the student Checked; `editingGoal` holds the student whose check-in
 * is being edited, which un-checks them until the update is saved;
 * `shareHidden` is set once Don't show again
 * hides the goal check-in's share message; `names` holds each preferred
 * name saved, by student id (`{ name, was, at }`); `reports` each roster
 * change sent to the supervisor, by student id (`{ change, detail, match,
 * note, at }`); `goalReports` each report of wrong goal data, by student id
 * (`{ expected, at }`), and `goalReportDrafts` what is typed of one not yet
 * sent; `walkIns` each walk-in's usual-class answer, by student id;
 * `added` each student the tutor added (`{ student, addedBy, at }`), in order;
 * `furthest` is the index
 * of the furthest stage the tutor has been on; `reportDrafts` and
 * `checkinDrafts` hold, by student id, a roster change not yet sent and a
 * goal check-in not yet finished, so closing the pop-up keeps them; `draft` is the reflection as
 * Reflect last reported it (`{ screen, answers }`). `lead` holds what only a
 * lead tutor does (`useLeadStages`): tutors marked and students moved, by id.
 */
const FRESH = { posted: {}, stage: SESSION_STAGES[0].id, checked: {}, recorded: {}, notes: {}, goals: {}, editingGoal: null, shareHidden: false, names: {}, reports: {}, goalReports: {}, reportDrafts: {}, goalReportDrafts: {}, checkinDrafts: {}, walkIns: {}, added: [], furthest: 0, reflected: false, draft: null, leadRequestedAt: null, lead: {} };

const without = (map, key) => {
    const { [key]: _gone, ...rest } = map;
    return rest;
};

/** Whether what is chosen now differs from what was just saved. */
const newerThan = (now, saved) => now !== undefined && JSON.stringify(now) !== JSON.stringify(saved);

/** A sent report without the time it was sent. */
const sentOf = ({ at: _at, ...report }) => report;

/** A session's state as given: a stage given alone counts as reached. */
const startOf = (given = {}) => ({
    ...FRESH,
    ...given,
    furthest: Math.max(given.furthest ?? 0, indexOfStage(given.stage ?? FRESH.stage)),
});

/**
 * What the tutor did in each session they opened, kept in memory by session
 * id, so leaving a session and coming back, or switching to another session
 * and back, finds it as it was: the stage they were on, Get ready's
 * checklist, each student's attendance and engagement, each student's
 * Today's note and finished goal check-in, preferred names saved, roster
 * changes sent, students added and walk-ins answered, whether the share message was
 * hidden, the stages they moved past, the reflection's step and answers, whether it was sent, and when they
 * asked for a lead tutor. `saves` (`useSaves`) holds what is on its way to
 * the server or failed to get there. `initial` seeds sessions by id
 * (`{ stage, checked, recorded, notes, goals, names, reports, walkIns, added, shareHidden, leadRequestedAt }`), as a story draws
 * them; `reset` returns to it, as Log out does.
 */
const useSessionView = (initial) => {
    const [seed] = useState(() => initial ?? {});
    const [byId, setById] = useState(seed);
    const saves = useSaves();

    const stateOf = useCallback((id) => startOf(byId[id]), [byId]);

    const change = useCallback((id, next) => {
        setById((all) => ({ ...all, [id]: next(startOf(all[id])) }));
    }, []);

    const goTo = useCallback((id, stage) => change(id, (s) => ({
        ...s,
        stage,
        furthest: Math.max(s.furthest, indexOfStage(stage)),
    })), [change]);

    const check = useCallback((id, stepId, value) => change(id, (s) => ({
        ...s,
        checked: { ...s.checked, [stepId]: value },
    })), [change]);

    const record = useCallback((id, studentId, row) => change(id, (s) => ({
        ...s,
        recorded: { ...s.recorded, [studentId]: row },
    })), [change]);

    const saveNote = useCallback((id, studentId, text) => change(id, (s) => ({
        ...s,
        notes: { ...s.notes, [studentId]: text },
    })), [change]);

    const finishCheckin = useCallback((id, studentId, result) => change(id, (s) => ({
        ...s,
        goals: { ...s.goals, [studentId]: result },
        // A save can land late: another student's edit, opened since, stays open, and so does anything
        // chosen for this one since it was sent.
        editingGoal: s.editingGoal === studentId ? null : s.editingGoal,
        checkinDrafts: newerThan(s.checkinDrafts[studentId]?.result, result) ? s.checkinDrafts : without(s.checkinDrafts, studentId),
    })), [change]);

    const keepReport = useCallback((id, studentId, draft) => change(id, (s) => ({
        ...s,
        reportDrafts: { ...s.reportDrafts, [studentId]: draft },
    })), [change]);

    const sendGoalReport = useCallback((id, studentId, goalReport) => change(id, (s) => ({
        ...s,
        goalReports: { ...s.goalReports, [studentId]: goalReport },
        goalReportDrafts: without(s.goalReportDrafts, studentId),
    })), [change]);

    const keepGoalReport = useCallback((id, studentId, expected) => change(id, (s) => ({
        ...s,
        goalReportDrafts: { ...s.goalReportDrafts, [studentId]: expected },
    })), [change]);

    const keepCheckin = useCallback((id, studentId, draft) => change(id, (s) => ({
        ...s,
        checkinDrafts: { ...s.checkinDrafts, [studentId]: draft },
    })), [change]);

    const startGoalEdit = useCallback((id, studentId) => change(id, (s) => ({
        ...s,
        editingGoal: studentId,
    })), [change]);

    // Named with a student, it ends only that student's edit; with none, whichever is open.
    const clearGoalEdit = useCallback((id, studentId) => change(id, (s) => (
        studentId && s.editingGoal !== studentId ? s : { ...s, editingGoal: null }
    )), [change]);

    // Null takes the name away, back to the legal one.
    const savePreferredName = useCallback((id, studentId, entry) => change(id, (s) => {
        const { [studentId]: _old, ...names } = s.names;
        return { ...s, names: entry ? { ...names, [studentId]: entry } : names };
    }), [change]);

    const sendReport = useCallback((id, studentId, report) => change(id, (s) => ({
        ...s,
        reports: { ...s.reports, [studentId]: report },
        reportDrafts: newerThan(s.reportDrafts[studentId] && reportToSend(s.reportDrafts[studentId]), sentOf(report))
            ? s.reportDrafts
            : without(s.reportDrafts, studentId),
    })), [change]);

    const answerWalkIn = useCallback((id, studentId, answer) => change(id, (s) => ({
        ...s,
        walkIns: { ...s.walkIns, [studentId]: answer },
    })), [change]);

    const addStudent = useCallback((id, entry) => change(id, (s) => ({
        ...s,
        added: [...s.added.filter((a) => a.student.id !== entry.student.id), entry],
    })), [change]);

    // Off the roster only: what was recorded or written for them is kept by their id, never erased.
    const removeStudent = useCallback((id, studentId) => change(id, (s) => ({
        ...s,
        added: s.added.filter((a) => a.student.id !== studentId),
        walkIns: without(s.walkIns, studentId),
    })), [change]);

    const hideShare = useCallback((id) => change(id, (s) => ({ ...s, shareHidden: true })), [change]);

    const requestLead = useCallback((id, time) => change(id, (s) => ({ ...s, leadRequestedAt: time })), [change]);

    // `notes` are what Wrap-up listed, and only they are shared: a report of a session that did not happen lists none.
    const markReflected = useCallback((id, notes) => change(id, (s) => ({
        ...s,
        reflected: true,
        posted: notes ?? {},
    })), [change]);

    /** The signed-in tutor's shared notes about a student, from every session they have reflected on, as `STUDENT_NOTES` rows. */
    const postedNotes = useCallback((studentId, currentId) => Object.entries(byId)
        .filter(([, s]) => s.posted?.[studentId]?.trim())
        .map(([id, s]) => ({ when: 'Today', author: 'You', text: s.posted[studentId], current: id === currentId })), [byId]);

    const saveDraft = useCallback((id, draft) => change(id, (s) => ({ ...s, draft })), [change]);

    const updateLead = useCallback((id, next) => change(id, (s) => ({ ...s, lead: { ...s.lead, ...next(s.lead) } })), [change]);

    const { reset: resetSaves } = saves;
    const reset = useCallback(() => {
        setById(seed);
        resetSaves();
    }, [resetSaves, seed]);

    return useMemo(
        () => ({ stateOf, goTo, check, record, saveNote, finishCheckin, startGoalEdit, clearGoalEdit, savePreferredName, sendReport, keepReport, sendGoalReport, keepGoalReport, keepCheckin, answerWalkIn, addStudent, removeStudent, hideShare, requestLead, markReflected, postedNotes, saveDraft, updateLead, saves, reset }),
        [addStudent, answerWalkIn, check, clearGoalEdit, finishCheckin, goTo, hideShare, keepCheckin, keepGoalReport, keepReport, markReflected, postedNotes, record, removeStudent, requestLead, reset, saveDraft, saveNote, savePreferredName, saves, sendGoalReport, sendReport, startGoalEdit, stateOf, updateLead]
    );
};

/** Whether every Get ready step is checked: a tutor's Join and record, or the `steps` given. */
export const isChecklistDone = (checked = {}, steps = JOIN_AND_RECORD_STEPS) => steps.every((step) => checked[step.id]);

/**
 * Whether a stage shows done: the tutor has moved past it; for Get ready,
 * also every step checked; for Reflect, the reflection sent.
 */
export const isStageDone = (state, stageId, steps) => {
    if (stageId === 'reflect') return state.reflected;
    const passed = indexOfStage(stageId) < state.furthest;
    return stageId === SESSION_STAGES[0].id ? passed || isChecklistDone(state.checked, steps) : passed;
};

export default useSessionView;
