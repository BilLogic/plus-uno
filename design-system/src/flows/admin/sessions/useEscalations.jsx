import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { Icon } from '@/components';

import { usePendingDecisions } from '../../shared/usePendingDecisions.js';
import useSaves from '../../shared/useSaves.js';
import { dayWord } from './escalationModel.js';

const NO_DRAFT = { note: '', isShared: false };

/** What a saved field did, for the escalation's activity. */
const activityOf = (field, value, by, now) => {
    if (field === 'priority') return `${by} set ${value}`;
    if (field === 'owner') return `Given to ${value}`;
    return value ? `Due ${dayWord(value, now)}` : 'Due date follows the priority';
};

const FIELD_WORDS = { priority: 'priority', owner: 'owner', due: 'due date' };

/** How a value reads in the Flag that says it didn't save. */
const readValue = (field, value, now) => {
    if (field !== 'due') return value;
    return value ? dayWord(value, now) : 'the priority’s date';
};

/**
 * What a supervisor does to escalations, kept by the page so it outlives a
 * change of tab. A field saves as it changes: the new value shows at once, and
 * one that fails goes back with a Flag to try again. Closing one takes it out
 * of the open queue with a Flag and Undo, and is sent when that Flag's time
 * ends. One that fails to close opens again with its note kept.
 *
 * @param {object} options
 * @param {object[]} options.escalations As the server has them.
 * @param {string} options.supervisor The signed-in supervisor's name.
 * @param {string} options.now The moment it is, in local time.
 * @param {(escalation: object, change: object) => unknown} [options.onChange] Saves one field; its promise may fail.
 * @param {(escalation: object, closing: { note: string, isShared: boolean }) => unknown} [options.onClose] Closes one; its promise may fail.
 * @param {(escalation: object) => void} [options.onUndoClose] Called when Undo opens one again.
 * @param {boolean} [options.isHeld] A Modal covers the Flags.
 * @returns `rows`, the escalations with every change on them; `draftOf` and
 *   `setDraft` for a closing note; `change`, `close`; `table`, whose
 *   `onPutBack` says where focus goes; and `flags`.
 */
export function useEscalations({ escalations, supervisor, now, onChange, onClose, onUndoClose, isHeld = false }) {
    const saves = useSaves();
    // What saved since the page loaded: the fields by escalation, and the activity they add.
    const [saved, setSaved] = useState({});
    const [closed, setClosed] = useState({});
    const [drafts, setDrafts] = useState({});
    const table = useRef({});
    const failed = useRef(new Map());
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    const reopen = (id) => setClosed(({ [id]: _was, ...rest }) => rest);

    const pending = usePendingDecisions({
        onCommit: (closing) => new Promise((resolve) => resolve(onClose?.(closing.escalation, { note: closing.note, isShared: closing.isShared })))
            .catch((error) => {
                if (mounted.current) {
                    reopen(closing.escalation.id);
                    failed.current.set(closing.escalation.id, pending.note({ unclosed: closing }));
                }
                throw error;
            }),
        onUndo: ({ escalation }) => {
            reopen(escalation.id);
            table.current.onPutBack?.(escalation);
            onUndoClose?.(escalation);
        },
        isHeld,
    });

    // One that someone else closed or took away while this supervisor's close still waited: theirs stands.
    const stillOpen = escalations.filter((escalation) => !escalation.closed).map((escalation) => escalation.id).join(' ');
    useLayoutEffect(() => {
        const open = new Set(stillOpen.split(' '));
        const known = new Set(escalations.map((escalation) => escalation.id));
        const dropped = pending.drop(({ escalation }) => !open.has(escalation.id));
        dropped.forEach(({ escalation }) => {
            reopen(escalation.id);
            pending.note(known.has(escalation.id)
                ? { title: `${escalation.about}’s escalation was already closed`, why: 'Another supervisor closed it first. Your note was not added.' }
                : { title: `${escalation.about}’s escalation was withdrawn`, why: 'It was taken back before it closed. Your note was not added.' });
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps -- only one that opened or closed is news
    }, [stillOpen]);

    const underWay = (id, field) => {
        const entry = saves.entries[`${id} ${field}`];
        return entry?.status === 'saving' ? { [field]: entry.value } : {};
    };

    const rows = escalations.map((escalation) => {
        const { id } = escalation;
        const since = saved[id] ?? { fields: {}, activity: [] };
        return {
            ...escalation,
            ...since.fields,
            ...underWay(id, 'priority'),
            ...underWay(id, 'owner'),
            ...underWay(id, 'due'),
            activity: [...escalation.activity, ...since.activity],
            ...(closed[id] && !escalation.closed ? { closed: closed[id] } : {}),
        };
    });

    const change = (escalation, field, value) => {
        const { id } = escalation;
        if ((escalation[field] ?? '') === (value ?? '')) return;
        saves.save(`${id} ${field}`, async () => {
            await onChange?.(escalation, { [field]: value });
            if (!mounted.current) return;
            setSaved((prev) => {
                const since = prev[id] ?? { fields: {}, activity: [] };
                return {
                    ...prev,
                    [id]: {
                        fields: { ...since.fields, [field]: value },
                        activity: [...since.activity, { id: `${field}-${since.activity.length}`, title: activityOf(field, value, supervisor, now), at: now }],
                    },
                };
            });
        }, { id, field, value, about: escalation.about }).catch(reportError);
    };

    const setDraft = (id, change_) => setDrafts((prev) => ({ ...prev, [id]: { ...NO_DRAFT, ...prev[id], ...change_ } }));

    const close = (escalation, { note, isShared }) => {
        const { id } = escalation;
        if (failed.current.has(id)) pending.commit(failed.current.get(id));
        failed.current.delete(id);
        setClosed((prev) => ({ ...prev, [id]: { by: supervisor, at: now, note, isShared } }));
        pending.add({ escalation, note, isShared });
    };

    const saveFlags = Object.entries(saves.entries)
        .filter(([, entry]) => entry.status === 'failed')
        .map(([key, { field, value, about }]) => ({
            id: `save-${key}`,
            appearance: 'error',
            icon: <Icon name="triangle-exclamation" color="danger" />,
            defaultExpanded: true,
            sound: false,
            autohide: false,
            title: `${about}’s ${FIELD_WORDS[field]} didn’t save`,
            children: 'It is back to what it was.',
            actions: [{ text: 'Try again', onClick: () => saves.retry(key), 'data-agent-confirm': `Changes the ${FIELD_WORDS[field]} of ${about}’s escalation to ${readValue(field, value, now)}` }],
            onDismiss: () => saves.forget(key),
        }));

    const flags = [...saveFlags, ...pending.waiting.map(({ id, decision, news }) => {
        if (news?.unclosed) {
            const { escalation, note, isShared } = news.unclosed;
            return {
                id,
                appearance: 'error',
                icon: <Icon name="triangle-exclamation" color="danger" />,
                defaultExpanded: true,
                sound: false,
                autohide: false,
                title: `${escalation.about}’s escalation didn’t close`,
                children: 'It is open again, with your note kept.',
                actions: [{ text: 'Try again', onClick: () => close(escalation, { note, isShared }), 'data-agent-confirm': `Closes ${escalation.about}’s escalation` }],
                onDismiss: pending.commit,
            };
        }
        if (news) return { id, icon: <Icon name="circle-info" />, title: news.title, children: news.why, onDismiss: pending.commit };
        const { escalation, isShared } = decision;
        return {
            id,
            icon: <Icon name="circle-check" color="success" />,
            title: `Closed ${escalation.about}’s escalation`,
            children: isShared ? `${escalation.reporter.split(' ')[0]} gets your note by email.` : 'Only supervisors see your note.',
            actions: [{ text: 'Undo', onClick: () => pending.undo(id), 'data-agent-confirm': `Opens ${escalation.about}’s escalation again` }],
            onDismiss: pending.commit,
            timer: true,
            'data-agent-confirm': `Makes closing ${escalation.about}’s escalation final`,
        };
    })];

    return { rows, draftOf: (id) => drafts[id] ?? NO_DRAFT, setDraft, change, close, table, flags };
}

export default useEscalations;
