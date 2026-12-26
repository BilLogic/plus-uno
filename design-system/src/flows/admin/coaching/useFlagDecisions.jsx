import React, { useEffect, useRef, useState } from 'react';

import { Icon } from '@/components';

import { usePendingDecisions } from '../../shared/usePendingDecisions.js';
import useSaves from '../../shared/useSaves.js';
import { draftFor, isEscalating } from './reviewModel.js';

const firstNameOf = (name) => name.split(' ')[0];

/** The escalation a High conduct flag raises: about the tutor, High, and the supervisor's own until they give it away. */
const escalationOf = (review, flag, { supervisor, now, turn }) => ({
    // One raised again after it was withdrawn is a new escalation, with none of what was done to the last.
    id: ['coaching', flag.id, turn > 1 && turn].filter(Boolean).join('-'),
    about: review.tutor,
    concern: 'Tutor or lead behavior',
    source: 'Coaching review',
    priority: 'High',
    owner: supervisor,
    school: review.school,
    sessionAt: review.startsAt,
    raisedAt: now,
    quote: flag.why,
});

/**
 * What a supervisor decides about flags, kept by the page so it outlives a step
 * to another flag, another recording or another tab. An answer is a draft until
 * it saves; one that fails to save keeps the draft. A saved decision has a Flag
 * with Undo, which takes back the escalation it raised too. A flag a colleague
 * decided first keeps their decision.
 *
 * @param {object} options
 * @param {string} options.supervisor The signed-in supervisor.
 * @param {string} options.now The moment it is, in local time.
 * @param {object} [options.defaultDrafts] Answers begun before, by flag id.
 * @param {object} [options.defaultDecisions] Decisions made before, by flag id.
 * @param {(flag: object, decision: object) => unknown} [options.onDecide] Saves one. Its promise may fail; an error that carries `decided` is a colleague's decision, which stands.
 * @param {(flag: object, decision: object) => unknown} [options.onUndoDecide] Takes one back. Its promise may fail.
 * @param {(recording: object, to: string) => unknown} [options.onReassign] Gives a recording to another supervisor once its Flag's time ends.
 */
export function useFlagDecisions({ supervisor, now, defaultDrafts = {}, defaultDecisions = {}, onDecide, onUndoDecide, onReassign }) {
    const saves = useSaves();
    const [drafts, setDrafts] = useState(defaultDrafts);
    const [decisions, setDecisions] = useState(defaultDecisions);
    const [added, setAdded] = useState({});
    const [given, setGiven] = useState({});
    const made = useRef(0);
    // How many times each flag has raised an escalation.
    const raised = useRef({});
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    const drop = (set, id) => set(({ [id]: _was, ...rest }) => rest);

    const pending = usePendingDecisions({
        onCommit: ({ recording, to }) => new Promise((resolve) => resolve(onReassign?.(recording, to))).catch((error) => {
            if (mounted.current) {
                drop(setGiven, recording.id);
                pending.note({ isError: true, title: `${recording.tutor}’s recording wasn’t reassigned`, why: 'It is still yours to review.' });
            }
            throw error;
        }),
        onUndo: ({ recording }) => drop(setGiven, recording.id),
    });

    const flagsOf = (review) => [...review.flags, ...(added[review.id] ?? [])].sort((a, b) => a.from - b.from);
    const decisionOf = (flag) => decisions[flag.id] ?? flag.decided ?? null;
    const draftOf = (flag) => drafts[flag.id] ?? draftFor(flag);
    const setDraft = (flag, change) => setDrafts((all) => ({ ...all, [flag.id]: { ...draftFor(flag), ...all[flag.id], ...change } }));

    const undo = (flag, decision) => {
        setDrafts((all) => ({ ...all, [flag.id]: decision.answer }));
        drop(setDecisions, flag.id);
        new Promise((resolve) => resolve(onUndoDecide?.(flag, decision))).catch((error) => {
            if (mounted.current) {
                setDecisions((all) => ({ ...all, [flag.id]: decision }));
                pending.note({ isError: true, title: 'Your decision wasn’t taken back', why: 'It is still saved. Try Change decision again.' });
            }
            reportError(error);
        });
    };

    const save = (review, flag) => {
        const answer = draftOf(flag);
        const decision = {
            ...answer,
            answer,
            by: supervisor,
            at: now,
            ...(isEscalating(answer) ? { escalation: escalationOf(review, flag, { supervisor, now, turn: (raised.current[flag.id] ?? 0) + 1 }) } : {}),
        };
        const saving = saves.save(flag.id, async () => {
            try {
                await onDecide?.(flag, decision);
            } catch (error) {
                if (!error?.decided) throw error;
                if (mounted.current) setDecisions((all) => ({ ...all, [flag.id]: error.decided }));
                return;
            }
            if (!mounted.current) return;
            if (decision.escalation) raised.current[flag.id] = (raised.current[flag.id] ?? 0) + 1;
            setDecisions((all) => ({ ...all, [flag.id]: decision }));
            pending.note({
                escalationId: decision.escalation?.id,
                title: decision.escalation ? `${firstNameOf(review.tutor)}’s flag was escalated` : 'Decision saved',
                why: decision.escalation ? 'It is in Sessions, Escalations, and won’t become coaching.' : `${decision.decision}, ${flag.area.toLowerCase()}.`,
                undo: () => undo(flag, decision),
                undoWords: `Takes back your decision on ${review.tutor}’s flag${decision.escalation ? '\nWithdraws the escalation' : ''}`,
            });
        });
        // `statusOf` turns to failed, and the flag's card says so with Try again: whoever saved only needs to know whether to go on.
        return saving.then(() => true, () => false);
    };

    const addFlag = (review, { from, to, area }) => {
        made.current += 1;
        const flag = { id: `${review.id}-yours-${made.current}`, isYours: true, area, severity: null, from, to, why: '' };
        setAdded((all) => ({ ...all, [review.id]: [...(all[review.id] ?? []), flag] }));
        return flag;
    };
    const discardFlag = (review, flag) => {
        setAdded((all) => ({ ...all, [review.id]: (all[review.id] ?? []).filter((f) => f.id !== flag.id) }));
        drop(setDrafts, flag.id);
        saves.forget(flag.id);
    };

    const reassign = (recording, to) => {
        setGiven((all) => ({ ...all, [recording.id]: to }));
        pending.add({ recording, to });
    };

    const flags = pending.waiting.map(({ id, decision, news }) => {
        if (!news) {
            return {
                id,
                icon: <Icon name="circle-check" color="success" />,
                title: `Given to ${decision.to}`,
                children: `${decision.recording.tutor}’s recording is theirs to review.`,
                actions: [{ text: 'Undo', onClick: () => pending.undo(id), 'data-agent-confirm': `Keeps ${decision.recording.tutor}’s recording with you` }],
                onDismiss: pending.commit,
                timer: true,
                'data-agent-confirm': `Makes giving ${decision.recording.tutor}’s recording to ${decision.to} final`,
            };
        }
        return {
            id,
            ...(news.isError ? { appearance: 'error', defaultExpanded: true, sound: false, autohide: false } : {}),
            icon: news.isError ? <Icon name="triangle-exclamation" color="danger" /> : <Icon name="circle-check" color="success" />,
            title: news.title,
            children: news.why,
            ...(news.undo ? {
                actions: [{
                    text: 'Undo',
                    onClick: () => {
                        pending.commit(id);
                        news.undo();
                    },
                    'data-agent-confirm': news.undoWords,
                }],
                timer: true,
            } : {}),
            onDismiss: pending.commit,
        };
    });

    return {
        flagsOf,
        decisionOf,
        draftOf,
        setDraft,
        save,
        undo,
        statusOf: (flag) => saves.entries[flag.id]?.status ?? null,
        addFlag,
        discardFlag,
        reassign,
        givenTo: (id) => given[id] ?? null,
        isDone: (review) => flagsOf(review).every((flag) => decisionOf(flag)),
        /** Closes the Flag that offers to withdraw an escalation, once that escalation is closed. */
        settle: (escalationId) => pending.waiting.filter(({ news }) => news?.escalationId === escalationId).forEach(({ id }) => pending.commit(id)),
        note: pending.note,
        flags,
    };
}

export default useFlagDecisions;
