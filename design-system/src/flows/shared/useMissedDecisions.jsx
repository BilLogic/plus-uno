import React, { useState } from 'react';

import { Icon } from '@/components';

import { MISSED_TAGS } from './missedSessions.js';
import { usePendingDecisions } from './usePendingDecisions.js';

/** What a saved decision's Flag says: who it is about, then what it does to the count. */
const flagWords = (record, outcome) => ({
    title: `${MISSED_TAGS[outcome].text} ${record.tutor}`,
    body: outcome === 'unexcused'
        ? `Makes ${record.unexcusedBefore + 1} this term.`
        : `Count stays at ${record.unexcusedBefore}.`,
});

/**
 * Missed-session decisions, the same as a call-off's: each shows at once with
 * its own Flag and Undo, and is reported through `onDecide` when the Flag's
 * time ends, it is dismissed, or the person leaves the page.
 *
 * `held` is what a host already has, by record id. `onPutBack` hears an Undo.
 *
 * @returns `decisions` (outcome by record id), `take(record, outcome)` and `flags` for a `FlagGroup`.
 */
export function useMissedDecisions({ held, onDecide, onPutBack } = {}) {
    const [own, setOwn] = useState({});
    const pending = usePendingDecisions({
        onCommit: ({ record, outcome }) => onDecide?.(record, outcome),
        onUndo: ({ record }) => {
            setOwn(({ [record.id]: _undone, ...rest }) => rest);
            onPutBack?.(record);
        },
    });

    const take = (record, outcome) => {
        setOwn((all) => ({ ...all, [record.id]: outcome }));
        pending.add({ record, outcome });
    };

    const flags = pending.waiting.map(({ id, decision: { record, outcome } }) => {
        const words = flagWords(record, outcome);
        const whose = `the decision on ${record.tutor}’s missed session`;
        return {
            id,
            icon: <Icon name="circle-check" color="success" />,
            title: words.title,
            children: words.body,
            actions: [{ text: 'Undo', onClick: () => pending.undo(id), 'data-agent-confirm': `Takes back ${whose}` }],
            onDismiss: pending.commit,
            timer: true,
            'data-agent-confirm': `Makes ${whose} final\nYou can’t undo this`,
        };
    });

    return { decisions: { ...held, ...own }, take, flags };
}

export default useMissedDecisions;
