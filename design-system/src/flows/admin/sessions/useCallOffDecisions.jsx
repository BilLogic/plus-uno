import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { Icon } from '@/components';
import { formatTime } from '../../shared/sessionTimes.js';
import { usePendingDecisions } from '../../shared/usePendingDecisions.js';

/** A request's start as a Date, read from its `startsAt` in local time. */
export const startOf = (request) => new Date(request.startsAt);

export const firstNameOf = (name) => name.split(' ')[0];

/** "Fridays", the weekday a weekly change recurs on. */
export const weekdaysOf = (request) => `${startOf(request).toLocaleDateString('en-US', { weekday: 'long' })}s`;

/** "2:10 PM", as the Flags write a session's time. */
export const timeOf = (request) => formatTime(startOf(request));

const DECISION_WORDS = { excused: 'Excused', unexcused: 'Unexcused', approved: 'Approved', declined: 'Declined' };

/** What making the fill-in lead does, for an agent to be refused with. */
export const makeLeadConfirm = (request) => `Makes ${request.fillIn} the lead\nMessages them on Slack`;

/** What a decision's Flag says: who it is about, then what follows from it. */
export const decisionFlag = (request, outcome, leadMade, isCanceled = false) => {
    const first = firstNameOf(request.name);
    const weeklySeat = `${request.schoolShort} ${weekdaysOf(request)}`;
    const session = `${request.schoolShort} ${timeOf(request)}`;
    const line = {
        unexcused: `Makes ${request.unexcused + 1} this term.`,
        approved: `${first} leaves ${weeklySeat} from ${request.startsFrom}.`,
        declined: `${first} stays on ${weeklySeat}.`,
    }[outcome];
    // A Flag holds two lines, so who leads is all it says when that is in question. The Panel has the count.
    const body = request.noLead && !isCanceled ? (leadMade ? `${request.fillIn} leads ${session}.` : `${session} still needs a lead.`) : line;
    return { title: `${DECISION_WORDS[outcome]} ${request.name}`, body };
};

/**
 * What to say when requests leave the queue from outside, before this
 * supervisor decides them. The queue can't tell which of the two happened, so
 * it names both.
 */
export const goneWords = (requests) => {
    const [first] = requests;
    const isOne = requests.length === 1;
    const what = first.type === 'weekly' ? 'weekly change' : 'call-off';
    return {
        header: `This ${what} no longer needs a decision`,
        title: isOne ? `${first.name}’s ${what} no longer needs a decision` : `${requests.length} call-offs no longer need a decision`,
        why: isOne ? 'Another supervisor decided it, or the tutor withdrew it.' : 'Another supervisor decided them, or the tutors withdrew them.',
        result: isOne ? 'It stays as it is.' : 'They stay as they are.',
    };
};

/**
 * Call-off decisions, the same wherever the Panel opens: each one lands as its
 * own Flag with Undo, is reported through `onDecide` when the Flag's time ends,
 * and one that fails or no longer needs a decision says so. `isCanceled` says
 * whether a request's session is canceled, so its Flag no longer asks for a lead.
 *
 * @returns `decided` (outcome by request id) and `leadsMade`; `take` marks
 *   requests decided and `add` gives each its Flag; `sendNow` is for a decision
 *   that asked first; `makeLead`; and `flags` for a `FlagGroup`.
 */
export function useCallOffDecisions({ callOffs, onDecide, onUndo, onMakeLead, onQueueChange, onPutBack, onRetry, isCanceled = () => false, isHeld = false }) {
    const [decided, setDecided] = useState({});
    const [leadsMade, setLeadsMade] = useState({});

    // Read and written between renders, so two changes in one go both count.
    const decidedRef = useRef(decided);
    const changeDecided = (change) => {
        const next = { ...decidedRef.current };
        change(next);
        decidedRef.current = next;
        setDecided(next);
        onQueueChange?.(callOffs.filter((c) => !next[c.id]));
    };

    // The queue also changes from outside. What the page counts follows.
    const callOffIds = callOffs.map((c) => c.id).join(' ');
    const reportedIds = useRef(callOffIds);
    useEffect(() => {
        if (reportedIds.current === callOffIds) return;
        reportedIds.current = callOffIds;
        onQueueChange?.(callOffs.filter((c) => !decidedRef.current[c.id]));
        // eslint-disable-next-line react-hooks/exhaustive-deps -- only a request that came or went is news
    }, [callOffIds]);

    // A send can fail long after this render, when the queue has moved on.
    const latest = useRef({});
    latest.current = { callOffs, onQueueChange };
    // The Flag of each decision that did not save, by request id: deciding it again closes its Flag.
    const failed = useRef(new Map());
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    /** A decision that did not save was not made: its request goes back in the queue, and a Flag says so. */
    const decisionFailed = (decision) => {
        const { request } = decision;
        if (!mounted.current || !latest.current.callOffs.some((c) => c.id === request.id)) return;
        const next = { ...decidedRef.current };
        delete next[request.id];
        decidedRef.current = next;
        setDecided(next);
        latest.current.onQueueChange?.(latest.current.callOffs.filter((c) => !next[c.id]));
        if (decision.flagId) pending.commit(decision.flagId);
        failed.current.set(request.id, pending.note({ unsaved: decision }));
    };

    const pending = usePendingDecisions({
        onCommit: (decision) => new Promise((resolve) => resolve(onDecide?.(decision.request, decision.outcome)))
            .catch((error) => {
                decisionFailed(decision);
                throw error;
            }),
        onUndo: ({ request }) => {
            changeDecided((next) => { delete next[request.id]; });
            onPutBack?.(request);
            onUndo?.(request);
        },
        isHeld,
    });

    // A decision still waiting on its Flag never overrules someone who got there first: once its request
    // has left `callOffs`, it is neither sent nor undone, and a Flag says why. A sent one is left as it is.
    // Before paint, so no timer or way out of the page can send it first.
    useLayoutEffect(() => {
        const ids = new Set(callOffs.map((c) => c.id));
        const dropped = pending.drop(({ request }) => !ids.has(request.id)).map(({ request }) => request);
        if (dropped.length === 0) return;
        const next = { ...decidedRef.current };
        dropped.forEach((r) => { delete next[r.id]; });
        decidedRef.current = next;
        setDecided(next);
        // Call-offs share one Flag. There are words for one weekly change at a time, so each has its own.
        const callOffsGone = dropped.filter((r) => r.type !== 'weekly');
        [callOffsGone, ...dropped.filter((r) => r.type === 'weekly').map((r) => [r])]
            .filter((group) => group.length > 0)
            .forEach((group) => pending.note(goneWords(group)));
        // eslint-disable-next-line react-hooks/exhaustive-deps -- only a request that came or went is news
    }, [callOffIds]);

    /** Marks requests decided; a Flag that said one of them did not save closes. */
    const take = (requests, outcome) => {
        requests.forEach((r) => {
            if (failed.current.has(r.id)) pending.commit(failed.current.get(r.id));
            failed.current.delete(r.id);
        });
        changeDecided((next) => requests.forEach((r) => { next[r.id] = outcome; }));
    };

    const add = (requests, outcome) => requests.forEach((request) => pending.add({ request, outcome }));

    const sendNow = (decision) => {
        const sent = { ...decision };
        sent.flagId = pending.sendNow(sent);
    };

    const tryAgain = ({ request, outcome }) => {
        onRetry?.(request, outcome);
        sendNow({ request, outcome });
    };

    // Sent once however often it is pressed. One that does not save was not made: the session needs a lead again.
    const leadsSent = useRef(new Set());
    const makeLead = (request) => {
        if (leadsSent.current.has(request.id)) return;
        leadsSent.current.add(request.id);
        setLeadsMade((prev) => ({ ...prev, [request.id]: true }));
        new Promise((resolve) => resolve(onMakeLead?.(request))).catch((error) => {
            leadsSent.current.delete(request.id);
            if (mounted.current) {
                setLeadsMade(({ [request.id]: _made, ...rest }) => rest);
                pending.note({ leadUnsaved: request });
            }
            reportError(error);
        });
    };

    const flags = pending.waiting.map(({ id, isSent, decision, news }) => {
        // Normal, not warning: a warning Flag folds its line away behind Expand, and the line is the news.
        if (news?.unsaved) {
            const { request, outcome } = news.unsaved;
            return {
                id,
                appearance: 'error',
                icon: <Icon name="triangle-exclamation" color="danger" />,
                defaultExpanded: true,
                sound: false,
                autohide: false,
                title: `${request.name}’s decision didn’t save`,
                children: 'It is back in the queue.',
                actions: [{ text: 'Try again', onClick: () => tryAgain(news.unsaved), 'data-agent-confirm': `Marks ${request.name}’s request ${DECISION_WORDS[outcome]}` }],
                onDismiss: pending.commit,
            };
        }
        if (news?.leadUnsaved) {
            const request = news.leadUnsaved;
            return {
                id,
                appearance: 'error',
                icon: <Icon name="triangle-exclamation" color="danger" />,
                defaultExpanded: true,
                sound: false,
                autohide: false,
                title: `${request.fillIn} wasn’t made lead`,
                children: `${request.schoolShort} ${timeOf(request)} still needs a lead.`,
                actions: [{
                    text: 'Try again',
                    onClick: () => {
                        pending.commit(id);
                        makeLead(request);
                    },
                    'data-agent-confirm': makeLeadConfirm(request),
                }],
                onDismiss: pending.commit,
            };
        }
        if (news) return { id, icon: <Icon name="calendar-xmark" />, title: news.title, children: news.why, onDismiss: pending.commit };
        const { request, outcome } = decision;
        const leadMade = Boolean(leadsMade[request.id]);
        const text = decisionFlag(request, outcome, leadMade, isCanceled(request));
        const what = request.type === 'weekly' ? 'weekly change' : 'call-off';
        return {
            id,
            icon: <Icon name="circle-check" color="success" />,
            title: text.title,
            children: text.body,
            actions: [
                ...(request.noLead && !leadMade && !isCanceled(request)
                    ? [{ text: `Make ${firstNameOf(request.fillIn)} lead`, onClick: () => makeLead(request), 'data-agent-confirm': makeLeadConfirm(request) }]
                    : []),
                ...(isSent
                    ? []
                    : [{ text: 'Undo', onClick: () => pending.undo(id), 'data-agent-confirm': `Takes back the decision on ${request.name}’s ${what}\nReturns it to the queue` }]),
            ],
            onDismiss: pending.commit,
            // Undo with a countdown: the decision is reported when it ends or the Flag is dismissed, and
            // dismissing it early makes it final, so an agent is refused that too.
            ...(!isSent && {
                timer: true,
                'data-agent-confirm': `Makes the decision on ${request.name}’s ${what} final\nYou can’t undo this`,
            }),
        };
    });

    return { decided, leadsMade, take, add, sendNow, makeLead, flags };
}

/**
 * Call-off decisions a page holds for its tabs, so one made in Approvals shows
 * in the Schedule and outlives a change of tab. The queue says through `table`
 * where focus goes on Undo and Try again, and through `setHeld` that a Modal
 * covers the Flags.
 */
export function useSharedCallOffDecisions(options) {
    const table = useRef({});
    const [isHeld, setHeld] = useState(false);
    const decisions = useCallOffDecisions({
        ...options,
        isHeld,
        onPutBack: (request) => table.current.onPutBack?.(request),
        onRetry: (request, outcome) => (table.current.onRetry ?? ((r, o) => decisions.take([r], o)))(request, outcome),
    });
    return { ...decisions, table, isHeld, setHeld };
}
