import React, { useEffect, useRef, useState } from 'react';

import { Icon } from '@/components';

import { usePendingDecisions } from '../../shared/usePendingDecisions.js';
import { IMPROVEMENT } from './feedbackFixtures.js';

export const TO_CHECK = 'check';
export const ACCEPTED = 'accepted';
export const SKIPPED = 'skipped';

const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Where a group of items stands: to check while any improvement is, then accepted if any was. */
export const standing = (items) => {
    const asked = items.filter((item) => item.kind === IMPROVEMENT);
    const counted = asked.length > 0 ? asked : items;
    if (counted.some((item) => item.status === TO_CHECK)) return TO_CHECK;
    return counted.some((item) => item.status === ACCEPTED) ? ACCEPTED : SKIPPED;
};

/**
 * The coach reviews as the supervisor checks them, kept by the page. There is
 * one decision for each item, so grouping by suggestion or by tutor shows the
 * same thing twice and never disagrees. Edits are kept as they are typed. A
 * decision has a Flag with Undo and is sent when the Flag's time ends; one that
 * fails puts its items back to check.
 */
export function useFeedback({ wraps, onSend }) {
    const [decided, setDecided] = useState({});
    const latest = useRef(decided);
    latest.current = decided;
    const [edits, setEdits] = useState({});
    const [left, setLeft] = useState({});
    const [added, setAdded] = useState([]);
    const made = useRef(0);
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    const putBack = (before) => setDecided((all) => {
        const next = { ...all };
        Object.entries(before).forEach(([id, was]) => {
            if (was) next[id] = was;
            else delete next[id];
        });
        return next;
    });

    const pending = usePendingDecisions({
        // An item changed again since is left out: its newer choice is the one that counts.
        onCommit: (decision) => new Promise((resolve) => resolve(onSend?.(decision.items.filter((item) => latest.current[item.id] === item.status)))).catch((error) => {
            if (mounted.current) {
                putBack(decision.before);
                pending.note({ failed: decision });
            }
            throw error;
        }),
        onUndo: ({ before, isOwn }) => {
            putBack(before);
            if (isOwn) setAdded((all) => all.filter((item) => !(item.id in before)));
        },
    });

    const items = [...wraps.items, ...added].map((item) => ({
        ...item,
        // An edit for one tutor stands over an edit of the suggestion for everyone.
        ...(item.suggestion ? edits[item.suggestion] : {}),
        ...edits[item.id],
        status: decided[item.id] ?? TO_CHECK,
    }));

    /** Decides items at once: `changes` is item id to status. */
    const decide = (changes, words) => {
        const ids = Object.keys(changes);
        setDecided((all) => ({ ...all, ...changes }));
        pending.add({
            words,
            changes,
            before: Object.fromEntries(ids.map((id) => [id, decided[id]])),
            items: items.filter((item) => changes[item.id]).map((item) => ({ ...item, status: changes[item.id] })),
        });
    };

    const suggestions = wraps.suggestions.map((s) => {
        const own = items.filter((item) => item.suggestion === s.id);
        return { ...s, ...edits[s.id], items: own, status: standing(own) };
    });
    const tutors = [...new Set(items.map((item) => item.tutor))].sort((a, b) => a.localeCompare(b)).map((tutor) => {
        const own = items.filter((item) => item.tutor === tutor);
        const look = own.find((item) => item.status === TO_CHECK && wraps.suggestions.find((s) => s.id === item.suggestion)?.look);
        return { id: tutor, tutor, items: own, status: standing(own), look: look ? wraps.suggestions.find((s) => s.id === look.suggestion).look : undefined };
    });

    const flags = pending.waiting.map(({ id, decision, news }) => {
        if (news && !news.failed) {
            return { id, appearance: 'error', icon: <Icon name="triangle-exclamation" color="danger" />, defaultExpanded: true, sound: false, autohide: false, title: news.title, children: news.why, onDismiss: pending.commit };
        }
        if (news) {
            const { failed } = news;
            return {
                id,
                appearance: 'error',
                icon: <Icon name="triangle-exclamation" color="danger" />,
                defaultExpanded: true,
                sound: false,
                autohide: false,
                title: 'Your choices weren’t saved',
                children: `${count(Object.keys(failed.changes).length, 'item is', 'items are')} back to check. Nothing went to tutors.`,
                actions: [{
                    text: 'Try again',
                    onClick: () => {
                        pending.commit(id);
                        decide(failed.changes, failed.words);
                    },
                    'data-agent-confirm': 'Makes the same choices again',
                }],
                onDismiss: pending.commit,
            };
        }
        return {
            id,
            icon: <Icon name="circle-check" color="success" />,
            title: decision.words.title,
            children: decision.words.why,
            actions: [{ text: 'Undo', onClick: () => pending.undo(id), 'data-agent-confirm': 'Puts these items back to check' }],
            onDismiss: pending.commit,
            timer: true,
            'data-agent-confirm': 'Makes these choices final',
        };
    });

    return {
        wraps,
        items,
        suggestions,
        tutors,
        decide,
        /** Puts one decided item back to check. Taking a choice back sends nothing. */
        reopen: (id) => {
            const was = decided[id];
            const unsent = pending.drop((decision) => Object.keys(decision.changes).length === 1 && decision.changes[id]);
            putBack({ [id]: undefined });
            if (unsent.length > 0) return;
            const item = items.find((other) => other.id === id);
            new Promise((resolve) => resolve(onSend?.([{ ...item, status: TO_CHECK }]))).catch((error) => {
                if (mounted.current) {
                    putBack({ [id]: was });
                    pending.note({ title: 'Your change wasn’t saved', why: 'The item is as it was. Try Change again.' });
                }
                reportError(error);
            });
        },
        edit: (id, change) => setEdits((all) => ({ ...all, [id]: { ...all[id], ...change } })),
        /** The tutors a suggestion is left out for, kept while its Panel is away. */
        leftOut: (id) => left[id] ?? [],
        setLeftOut: (id, names) => setLeft((all) => ({ ...all, [id]: names })),
        /** Adds the supervisor's own item to a tutor's review, already accepted. */
        add: (tutor, item) => {
            made.current += 1;
            const own = { ...item, id: `yours-${made.current}`, tutor, source: 'You' };
            setAdded((all) => [...all, own]);
            setDecided((all) => ({ ...all, [own.id]: ACCEPTED }));
            pending.add({
                words: { title: 'Item added', why: `It goes to ${tutor.split(' ')[0]} with the review.` },
                changes: { [own.id]: ACCEPTED },
                before: { [own.id]: undefined },
                items: [{ ...own, status: ACCEPTED }],
                isOwn: true,
            });
        },
        /** Takes the supervisor's own item out again: skipped, for whoever was already sent it. */
        remove: (id) => {
            const at = added.findIndex((item) => item.id === id);
            const own = added[at];
            const unsent = pending.drop((decision) => decision.changes?.[id] && Object.keys(decision.changes).length === 1);
            setAdded((all) => all.filter((item) => item.id !== id));
            if (unsent.length > 0 || !decided[id]) return;
            new Promise((resolve) => resolve(onSend?.([{ ...own, status: SKIPPED }]))).catch((error) => {
                if (mounted.current) {
                    setAdded((all) => [...all.slice(0, at), own, ...all.slice(at)]);
                    pending.note({ title: 'The item wasn’t removed', why: `It is still in ${own.tutor.split(' ')[0]}’s review. Try Remove again.` });
                }
                reportError(error);
            });
        },
        flags,
    };
}

export default useFeedback;
