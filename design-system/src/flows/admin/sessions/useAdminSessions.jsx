import { useMemo, useRef, useState } from 'react';

import { firstStageOf } from '../session-view/sessionViewModel.js';
import { useCancellations } from '../session-view/useCancellations.jsx';
import { isFor } from './escalationModel.js';
import { callOffFor } from './scheduleModel.js';
import { useSharedCallOffDecisions } from './useCallOffDecisions.jsx';
import { useEscalations } from './useEscalations.jsx';

/**
 * What Admin › Sessions holds while a supervisor is elsewhere in the app: what
 * they decided, closed and canceled, with the Flags that can still take it
 * back, the tab they were on and the session they had open. `SessionsPageBody`
 * draws it. `count` is what waits for them, for the Sidebar.
 */
export function useAdminSessions({
    sessions,
    callOffs,
    escalations,
    now,
    account,
    defaultTab = 'schedule',
    defaultOpenSession = null,
    onTabChange,
    onDecide,
    onUndo,
    onMakeLead,
    onChangeEscalation,
    onCloseEscalation,
    onUndoCloseEscalation,
    onCancelSession,
    onUndoCancelSession,
}) {
    const [tab, setTab] = useState(defaultTab);
    // A record asked for from another tab: which tab opens it, and a number that is new for each ask.
    const [ask, setAsk] = useState(null);
    const asks = useRef(0);
    // The session open in the page's place, and the stage of it that shows.
    const [view, setView] = useState(() => {
        const session = defaultOpenSession && sessions.find((s) => s.id === defaultOpenSession.id);
        return session ? { id: session.id, stage: defaultOpenSession.stage ?? firstStageOf(session, now) } : null;
    });
    const [canceling, setCanceling] = useState(null);

    const cancellations = useCancellations({
        sessions,
        now,
        isModalOpen: Boolean(canceling),
        onCancel: onCancelSession,
        onUndoCancel: onUndoCancelSession,
        onReopen: (session) => setCanceling(session.id),
    });
    const { withdrawn } = cancellations;
    // A canceled session's call-off needs no decision while it stays canceled.
    const toSettle = useMemo(() => callOffs.filter((c) => !withdrawn.has(c.id)), [callOffs, withdrawn]);

    const [waiting, setWaiting] = useState(callOffs);
    const canceled = cancellations.sessions.filter((session) => session.canceled);
    const decisions = useSharedCallOffDecisions({
        callOffs: toSettle,
        onDecide,
        onUndo,
        onMakeLead,
        // Undo, or a decision that didn't save, can put a call-off back once its session is canceled.
        onQueueChange: (left) => {
            setWaiting(left);
            canceled.forEach((session) => {
                const request = callOffFor(session, left);
                if (request) cancellations.withdraw(session, request);
            });
        },
        isCanceled: (request) => canceled.some((session) => callOffFor(session, [request])),
    });
    const held = useEscalations({
        escalations,
        supervisor: account.name,
        now,
        onChange: onChangeEscalation,
        onClose: onCloseEscalation,
        onUndoClose: onUndoCloseEscalation,
        isHeld: decisions.isHeld,
    });
    const toDecide = waiting.filter((c) => c.isMine).length;
    const openEscalations = held.rows.filter((e) => !e.closed && isFor(e, account.name)).length;

    const go = (next) => {
        setView(null);
        setTab(next);
        onTabChange?.(next);
    };

    return {
        sessions: cancellations.sessions,
        callOffs,
        toSettle,
        withdrawn,
        now,
        account,
        decisions,
        held,
        cancellations,
        count: toDecide + openEscalations,
        tab,
        go,
        /** Goes to a tab with one of its records open. */
        openIn: (next, id) => {
            asks.current += 1;
            setAsk({ tab: next, id, at: asks.current });
            go(next);
        },
        askFor: (name) => (ask?.tab === name ? ask : undefined),
        forgetAsk: () => setAsk(null),
        view,
        setView,
        canceling,
        setCanceling,
    };
}

export default useAdminSessions;
