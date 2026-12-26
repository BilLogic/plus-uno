import React, { useEffect, useMemo, useRef, useState } from 'react';

import { Icon } from '@/components';
import { reportFailure } from '@/lib/reportFailure';

import { formatTime } from '../../shared/sessionTimes.js';
import { hasStarted } from './sessionViewModel.js';

/** "Garfield 2:10 PM". */
const nameOf = (session) => `${session.schoolShort} ${formatTime(session.startsAt)}`;

/** What undoing does, for an agent to be refused with. */
export const undoConfirm = (session) => `Puts ${nameOf(session)} back on\nEmails its tutors`;

/**
 * The sessions a supervisor cancels, and puts back on until they start.
 *
 * A cancellation shows once it has saved. While it is on its way, a second
 * press does nothing. One that fails with its Modal closed says so in a Flag.
 * When someone else changes the same session, what they did replaces what was
 * done here.
 *
 * @returns `sessions` as they stand now; `withdrawn`, the ids of the call-offs
 *   that no longer need a decision since their session is canceled, which
 *   `withdraw` adds one to; `isSending(id)`
 *   and `hasFailed(id)` for the Modal, and `wasCanceledHere(id)` once it has saved; `cancel`, `undo`, `forget`; and `flags`.
 */
export function useCancellations({ sessions, now, isModalOpen, onCancel, onUndoCancel, onReopen }) {
    // By session id: what this supervisor made of it, and the `canceled` it had before.
    const [changes, setChanges] = useState({});
    const [attempts, setAttempts] = useState({});
    const [news, setNews] = useState([]);
    const busy = useRef(new Set());
    const count = useRef(0);
    const latest = useRef({});
    latest.current = { now, isModalOpen, onReopen };
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    const shown = useMemo(() => sessions.map((session) => {
        const change = changes[session.id];
        if (!change || change.was !== session.canceled) return session;
        const { canceled: _was, cancelNote: _note, canceledAt: _at, ...rest } = session;
        return change.canceled ? { ...rest, canceled: change.canceled, cancelNote: change.note, canceledAt: change.at } : rest;
    }), [sessions, changes]);

    const withdrawn = useMemo(() => new Set(shown.flatMap((session) => (
        session.canceled ? changes[session.id]?.withdrawn ?? [] : []
    ))), [shown, changes]);

    const say = (item) => {
        count.current += 1;
        setNews((prev) => [{ id: `cancellation-${count.current}`, ...item }, ...prev]);
    };
    const dismiss = (id) => setNews((prev) => prev.filter((item) => item.id !== id));
    const mark = (id, attempt) => setAttempts(({ [id]: _was, ...rest }) => (attempt ? { ...rest, [id]: attempt } : rest));
    const givenOf = (id) => sessions.find((session) => session.id === id);

    /** Sends one change, once however often it is pressed. */
    const send = async (session, run, onSaved, onFailed) => {
        if (busy.current.has(session.id)) return;
        busy.current.add(session.id);
        mark(session.id, 'sending');
        try {
            await reportFailure(run)?.();
            busy.current.delete(session.id);
            if (!mounted.current) return;
            mark(session.id, null);
            onSaved();
        } catch {
            busy.current.delete(session.id);
            if (mounted.current) onFailed();
        }
    };

    /** Cancels a session; `requests` are its call-offs still to decide. */
    const cancel = (session, { reason, note, isOther }, requests = []) => send(
        session,
        () => onCancel?.(session, { reason, note }),
        () => {
            setChanges((prev) => ({
                ...prev,
                [session.id]: {
                    was: givenOf(session.id)?.canceled,
                    canceled: isOther ? note : reason,
                    note: isOther ? '' : note,
                    at: latest.current.now,
                    withdrawn: requests.map((request) => request.id),
                },
            }));
            if (!latest.current.isModalOpen) say({ kind: 'canceled', session });
        },
        () => {
            mark(session.id, 'failed');
            if (!latest.current.isModalOpen) say({ kind: 'not-canceled', session });
        },
    );

    /** A call-off put back in the queue after its session was canceled here needs no decision either. */
    const withdraw = (session, request) => setChanges((prev) => {
        const change = prev[session.id];
        if (!change?.canceled || change.withdrawn.includes(request.id)) return prev;
        return { ...prev, [session.id]: { ...change, withdrawn: [...change.withdrawn, request.id] } };
    });

    /** Puts a canceled session back on. */
    const undo = (session) => {
        if (hasStarted(session, latest.current.now)) return undefined;
        setNews((prev) => prev.filter((item) => item.session.id !== session.id));
        return send(
            session,
            () => onUndoCancel?.(session),
            () => {
                setChanges((prev) => ({ ...prev, [session.id]: { was: givenOf(session.id)?.canceled } }));
                say({ kind: 'back-on', session });
            },
            () => {
                mark(session.id, null);
                say({ kind: 'not-back-on', session });
            },
        );
    };

    const failure = { appearance: 'error', icon: <Icon name="triangle-exclamation" color="danger" />, defaultExpanded: true, sound: false, autohide: false };
    const success = { icon: <Icon name="circle-check" color="success" /> };
    const flagOf = {
        canceled: (session) => ({ ...success, title: `Canceled ${nameOf(session)}`, children: `Its tutors are told by email. Tell ${session.teacher} yourself.` }),
        'not-canceled': (session, id) => ({
            ...failure,
            title: `${nameOf(session)} wasn’t canceled`,
            children: 'It still runs. Your reason is kept.',
            actions: [{ text: 'Try again', onClick: () => { dismiss(id); latest.current.onReopen?.(session); } }],
        }),
        'back-on': (session) => ({ ...success, title: `${nameOf(session)} is back on`, children: `Its tutors are told by email. If ${session.teacher} heard it was canceled, let them know.` }),
        'not-back-on': (session) => ({
            ...failure,
            title: `${nameOf(session)} is still canceled`,
            children: 'The change didn’t save.',
            // Once it has started there is nothing left to try.
            ...(!hasStarted(session, now) && { actions: [{ text: 'Try again', onClick: () => undo(session), 'data-agent-confirm': undoConfirm(session) }] }),
        }),
    };

    return {
        sessions: shown,
        withdrawn,
        isSending: (id) => attempts[id] === 'sending',
        hasFailed: (id) => attempts[id] === 'failed',
        wasCanceledHere: (id) => Boolean(changes[id]?.canceled) && shown.some((s) => s.id === id && s.canceled === changes[id].canceled),
        cancel,
        withdraw,
        undo,
        forget: (id) => { if (!busy.current.has(id)) mark(id, null); },
        flags: news.map(({ id, kind, session }) => ({ id, ...flagOf[kind](session, id), onDismiss: () => dismiss(id) })),
    };
}

export default useCancellations;
