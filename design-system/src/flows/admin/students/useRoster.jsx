import React, { useEffect, useRef, useState } from 'react';

import { Icon, useFlagQueue } from '@/components';
import { reportFailure } from '@/lib/reportFailure';

import { monthDay } from '../../toolkit/sessions/slotDates.js';
import { aboutOf, applyDecision, askOf, classOf, count, findStudent, isPending, OUTCOMES, readUpdate, restore, teachersClass, toldHow, undoOf } from './studentModel.js';

const NO_DRAFT = { isDeclining: false, reason: '' };

/** What a decision did, for its Flag: a title and one line. */
export const decisionWords = ({ request, outcome, ...choice }, name) => {
    const told = toldHow(request);
    switch (outcome) {
        case 'approved': return {
            title: { move: isPending(request.on, choice.at) ? `${name} moves to ${teachersClass(request.toClassId)} on ${monthDay(request.on)}` : `Moved ${name} to ${teachersClass(request.toClassId)}`, left: `Marked ${name} as left the school`, remove: `Took ${name} off the roster` }[request.type],
            line: told,
        };
        case 'declined': return { title: `Declined the request for ${name}`, line: `${told.replace(/ sees it /, ' sees your reason ')}` };
        case 'merged': return { title: `Combined ${name}’s records`, line: 'Sessions and notes are in one place now.' };
        case 'kept-separate': return { title: `Kept ${name}’s records separate`, line: 'They won’t be suggested as duplicates again.' };
        case 'data-team': return { title: `Sent ${name}’s records to the data team`, line: 'They get both records by email.' };
        case 'details-added': return { title: `Added ${name}’s details`, line: told };
        case 'class-confirmed': return { title: `${name} is in ${teachersClass(choice.classId)}`, line: told };
        case 'name-kept': return { title: `Kept the name ${name}`, line: told };
        case 'name-reverted': return { title: `Put back the name ${name}`, line: told };
        case 'applied': return { title: `Applied ${choice.include.length} of ${request.changes.length} changes`, line: `${request.school}’s roster is up to date.` };
        case 'skipped': return { title: `Skipped ${request.school}’s update`, line: 'The roster stays as it is.' };
        case 'closed': return { title: `Closed the request for ${name}`, line: 'Nothing changed on the roster.' };
        case 'added': return {
            title: `${choice.isMove ? 'Moved' : 'Added'} ${name} to ${teachersClass(choice.classId)}`,
            line: choice.student ? 'No tutor has them yet.' : 'Their tutors see it at their next session.',
        };
        default: return { title: OUTCOMES[outcome].label, line: told };
    }
};

/** What several moves approved together did, for their one Flag. */
export const movesWords = (decisions) => ({
    title: `Approved ${count(decisions.length, 'move')}`,
    line: decisions.every(({ request }) => request.role !== 'teacher') ? 'Each tutor sees it at their next session.' : 'Everyone who asked is told.',
});

/**
 * The students and their roster requests with every decision made on this page.
 *
 * A decision shows at once and is saved right away, so another supervisor sees
 * it; Undo is a second save that puts every record back. It works from the Flag
 * and, for 14 days, from Recently decided. A save that fails takes the decision
 * back and says so; an Undo that fails leaves it standing and says so. Moves
 * approved together are saved one by one and share one Flag: its count and its
 * Undo follow the ones that still stand, and each has its own Undo below.
 *
 * @param {object} options
 * @param {object[]} options.students Every student, as the server has them.
 * @param {object[]} options.requests What waits for a decision.
 * @param {object[]} options.decided What was decided before, newest first.
 * @param {string} options.supervisor The signed-in supervisor's name.
 * @param {string} options.now The moment it is, in local time.
 * @param {(request: object, decision: object) => unknown} [options.onDecide] Saves one; its promise may fail.
 * @param {(decision: object) => unknown} [options.onUndo] Takes one back; its promise may fail.
 * @param {(roster: object, request?: object) => unknown} [options.onAskTeacher] Emails a teacher their roster to check; its promise may fail.
 * @param {(decision: object) => unknown} [options.onAdd] Adds a student; its promise may fail.
 */
export function useRoster({ students, requests, decided, supervisor, now, onDecide, onUndo, onAskTeacher, onAdd }) {
    const [made, setMade] = useState([]);
    const [undone, setUndone] = useState([]);
    const [asked, setAsked] = useState({});
    const [drafts, setDrafts] = useState({});
    const { visible, push, dismiss } = useFlagQueue();
    const table = useRef({});
    const saving = useRef(new Map());
    const added = useRef(0);
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    const isStanding = (d) => !undone.includes(d.id);
    const mine = made.filter(isStanding);
    const past = decided.filter((d) => isStanding(d) && !mine.some((m) => m.request.id === d.request.id));
    const standing = [...mine, ...past];
    const takenBack = decided.filter((d) => !isStanding(d));

    const rows = [...mine].reverse().reduce((next, d) => applyDecision(next, d, now), takenBack.reduce(restore, students));
    const settled = new Set(mine.flatMap((d) => [d.request.id, ...(d.settles ?? [])]));
    const back = takenBack.map((d) => d.request).filter((r) => r.type !== 'add' && !requests.some(({ id }) => id === r.id));
    const open = [...requests, ...back].filter((r) => !settled.has(r.id));

    // Read when a save comes back, which can be long after the render that sent it.
    const latest = useRef({});
    latest.current = { requests, visible, stands: new Set(mine.map((d) => d.id)) };

    const say = (flag) => {
        added.current += 1;
        const id = `roster-flag-${added.current}`;
        push({ id, ...flag });
        return id;
    };
    // A Flag leaves once none of what it is about is left to say.
    const quiet = (...ids) => latest.current.visible.filter((f) => {
        if (f.kind === 'moved') return f.decisions.every((d) => ids.includes(d.id) || !latest.current.stands.has(d.id));
        if (f.kind === 'moves-unsaved') return f.decisions.every((d) => ids.includes(d.request.id));
        return ids.includes(f.decision?.id) || (f.kind === 'unsaved' && ids.includes(f.decision?.request.id));
    }).forEach((f) => dismiss(f.id));
    const send = (callback, ...args) => new Promise((resolve) => resolve(callback?.(...args)));

    const record = (request, choice) => {
        added.current += 1;
        const settles = request.type === 'school-update' && choice.outcome === 'applied'
            ? readUpdate(request, rows, open, standing).filter(({ id, settles: asks }) => asks && choice.include.includes(id)).map(({ settles: asks }) => asks.id)
            : [];
        return { ...choice, id: `made-${added.current}`, by: supervisor, at: now, request, settles };
    };

    const decide = (request, choice) => {
        const decision = record(request, choice);
        const name = aboutOf(request, applyDecision(rows, decision, now));
        quiet(request.id);
        setMade((prev) => [decision, ...prev]);
        say({ kind: 'done', decision, name });
        const save = send(onDecide, request, decision).then(() => true, (error) => {
            if (mounted.current) {
                setMade((prev) => prev.filter((d) => d !== decision));
                quiet(decision.id);
                say({ kind: 'unsaved', decision, name, isTaken: !latest.current.requests.some((r) => r.id === request.id) });
            }
            reportError(error);
            return false;
        });
        saving.current.set(decision.id, save);
        return decision;
    };

    /** Approves several moves with one press. Each is its own decision; what didn't save comes back under one Flag. */
    const approveMoves = (asks) => {
        const decisions = asks.map((request) => record(request, { outcome: 'approved' }));
        if (decisions.length < 2) return decisions.map(({ request }) => decide(request, { outcome: 'approved' }));
        quiet(...asks.map((r) => r.id));
        setMade((prev) => [...decisions, ...prev]);
        say({ kind: 'moved', decisions });
        const saves = decisions.map((decision) => send(onDecide, decision.request, decision).then(() => null, (error) => {
            reportError(error);
            return decision;
        }));
        decisions.forEach((decision, i) => saving.current.set(decision.id, saves[i].then((failed) => !failed)));
        Promise.all(saves).then((all) => {
            const failed = all.filter(Boolean);
            if (failed.length === 0 || !mounted.current) return;
            setMade((prev) => prev.filter((d) => !failed.includes(d)));
            quiet(...failed.map((d) => d.id));
            say({ kind: 'moves-unsaved', decisions: failed });
        });
        return decisions;
    };

    const undo = (decision) => {
        if (undone.includes(decision.id)) return;
        const name = aboutOf(decision.request, rows);
        setUndone((prev) => [...prev, decision.id]);
        quiet(decision.id);
        table.current.onPutBack?.(decision);
        // One still being saved is taken back once it is: the two never cross on their way.
        Promise.resolve(saving.current.get(decision.id) ?? true).then((isSaved) => isSaved && send(onUndo, decision)).catch((error) => {
            if (mounted.current) {
                setUndone((prev) => prev.filter((id) => id !== decision.id));
                say({ kind: 'not-undone', decision, name });
            }
            reportError(error);
        });
    };

    const askTeacher = (classId, request) => {
        if (asked[classId]) return;
        const roster = classOf(classId);
        setAsked((prev) => ({ ...prev, [classId]: now }));
        const id = say({ kind: 'asked', roster });
        send(onAskTeacher, roster, request).catch((error) => {
            if (mounted.current) {
                dismiss(id);
                setAsked(({ [classId]: _was, ...rest }) => rest);
                say({ kind: 'not-asked', roster, request });
            }
            reportError(error);
        });
    };

    /** Adds a student once the save comes back, so the form can keep what was typed when it fails. `asker` is the request it answers. */
    const add = async ({ newStudent, studentId, classId }, asker) => {
        added.current += 1;
        const student = newStudent && { id: `new-${added.current}`, tutors: [], lastSession: null, sessions: 0, notes: 0, status: 'active', classId, ...newStudent };
        const request = { id: `add-${added.current}`, type: 'add', studentId: student?.id ?? studentId, from: supervisor, role: 'supervisor', sentAt: now };
        const decision = { ...record(request, { outcome: 'added', student, classId, isMove: findStudent(rows, studentId)?.status === 'active' }), settles: asker ? [asker.id] : [] };
        await reportFailure(send)(onAdd, decision);
        if (!mounted.current) return;
        setMade((prev) => [decision, ...prev]);
        say({ kind: 'done', decision, name: student?.name ?? findStudent(rows, studentId).name });
    };

    const failure = { appearance: 'error', icon: <Icon name="triangle-exclamation" color="danger" />, defaultExpanded: true, sound: false, autohide: false };
    const isLeft = (f) => f.kind !== 'moved' || f.decisions.some((d) => standing.includes(d));
    const flags = visible.filter(isLeft).map(({ id, kind, decision, decisions, name, roster, request, isTaken }) => {
        const onDismiss = () => dismiss(id);
        if (kind === 'moved') {
            const left = decisions.filter((d) => standing.includes(d));
            const undoable = left.filter((d) => undoOf(d, standing, now).can);
            const { title, line } = movesWords(left);
            return {
                id,
                icon: <Icon name="circle-check" color="success" />,
                title,
                children: line,
                actions: undoable.length > 0 ? [{
                    text: undoable.length === left.length ? 'Undo' : `Undo, ${undoable.length}`,
                    // The last one undone is the first in the list, so focus lands on its row.
                    onClick: () => {
                        if (undoable.length === left.length) dismiss(id);
                        [...undoable].reverse().forEach(undo);
                    },
                    'data-agent-confirm': `Takes back ${count(undoable.length, 'move')}\nPuts every record back as it was`,
                }] : [],
                onDismiss,
            };
        }
        if (kind === 'moves-unsaved') {
            const again = decisions.filter((d) => open.some((r) => r.id === d.request.id)).map((d) => d.request);
            const taken = decisions.length - again.length;
            return {
                ...failure,
                id,
                title: `${count(decisions.length, 'move')} didn’t save`,
                children: [
                    again.length > 0 && `${again.map((r) => aboutOf(r, rows)).join(', ')}: back in the list.`,
                    taken > 0 && `${taken} already decided by another supervisor.`,
                ].filter(Boolean).join(' '),
                actions: again.length > 0 ? [{
                    text: 'Try again',
                    onClick: () => {
                        dismiss(id);
                        approveMoves(again);
                    },
                    'data-agent-confirm': `Approves ${count(again.length, 'move')}`,
                }] : [],
                onDismiss,
            };
        }
        if (kind === 'done') {
            const { title, line } = decisionWords(decision, name);
            return {
                id,
                icon: <Icon name="circle-check" color="success" />,
                title,
                children: line,
                actions: undoOf(decision, standing, now).can
                    ? [{ text: 'Undo', onClick: () => undo(decision), 'data-agent-confirm': `Takes back: ${title}\nPuts every record back as it was` }]
                    : [],
                onDismiss,
            };
        }
        if (kind === 'unsaved') {
            return {
                ...failure,
                id,
                title: isTaken ? `${name} was already decided` : `The decision on ${name} didn’t save`,
                children: isTaken ? 'Another supervisor got there first. Theirs stands.' : 'It is back in the list, with what you wrote.',
                actions: isTaken ? [] : [{ text: 'Try again', onClick: () => decide(decision.request, decision), 'data-agent-confirm': `${OUTCOMES[decision.outcome].label}: ${askOf(decision.request)}, ${name}` }],
                onDismiss,
            };
        }
        if (kind === 'not-undone') {
            return {
                ...failure,
                id,
                title: `Undo didn’t save for ${name}`,
                children: 'The decision still stands.',
                actions: [{
                    text: 'Try again',
                    onClick: () => {
                        dismiss(id);
                        undo(decision);
                    },
                    'data-agent-confirm': `Takes back the decision on ${name}`,
                }],
                onDismiss,
            };
        }
        if (kind === 'not-asked') {
            return {
                ...failure,
                id,
                title: `The email to ${roster.teacher} didn’t send`,
                children: 'Their roster is not checked yet.',
                actions: [{
                    text: 'Try again',
                    onClick: () => {
                        dismiss(id);
                        askTeacher(roster.id, request);
                    },
                    'data-agent-confirm': `Emails ${roster.teacher} their roster to check`,
                }],
                onDismiss,
            };
        }
        return { id, icon: <Icon name="envelope" />, title: `Emailed ${roster.teacher}`, children: 'What they report shows in Roster requests.', onDismiss };
    });

    return {
        students: rows,
        open,
        standing,
        asked,
        flags,
        table,
        decide,
        approveMoves,
        undo,
        askTeacher,
        add,
        draftOf: (id) => drafts[id] ?? NO_DRAFT,
        setDraft: (id, next) => setDrafts((prev) => ({ ...prev, [id]: { ...NO_DRAFT, ...prev[id], ...next } })),
    };
}

export default useRoster;
