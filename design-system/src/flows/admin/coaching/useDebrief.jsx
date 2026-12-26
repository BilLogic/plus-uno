import React, { useEffect, useRef, useState } from 'react';

import { Icon } from '@/components';

import { usePendingDecisions } from '../../shared/usePendingDecisions.js';
import { ACTIONS, DEBRIEF, DRAFT_SAVED_AT } from './debriefFixtures.js';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const AGENDA = 'agenda';
export const SUGGESTED = 'suggested';
export const DISMISSED = 'dismissed';

/**
 * The weekly debrief, kept by the page so it outlives a change of tab. Every
 * change saves the draft by itself; a save that fails keeps the change here and
 * offers Try again. What leaves a list has a Flag with Undo, which puts it back
 * where it was. The debrief is sent once the supervisor confirms; it can still
 * change after that, and nothing is sent again until they send the update.
 */
export function useDebrief({ debrief = DEBRIEF, lastWeek, points, actions = ACTIONS, leads, now, onSave, onSend, defaults = {} }) {
    const [doc, setDoc] = useState({ points, actions: defaults.actions ?? actions });
    const [save, setSave] = useState({ status: defaults.saveStatus ?? 'saved', at: DRAFT_SAVED_AT });
    const [sent, setSent] = useState(defaults.sentAt ? { at: defaults.sentAt, doc: defaults.isChanged ? null : doc } : null);
    const current = useRef(doc);
    const turn = useRef(0);
    const made = useRef(0);
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);
    const pending = usePendingDecisions({});

    const store = (next) => {
        turn.current += 1;
        const mine = turn.current;
        setSave((was) => ({ ...was, status: 'saving' }));
        new Promise((resolve) => resolve(onSave?.(next))).then(
            // Only the newest save's result counts: an older one says nothing about what is here now.
            () => { if (mounted.current && mine === turn.current) setSave({ status: 'saved', at: now }); },
            (error) => {
                if (mounted.current && mine === turn.current) setSave((was) => ({ ...was, status: 'failed' }));
                reportError(error);
            },
        );
    };
    const change = (make) => {
        current.current = make(current.current);
        setDoc(current.current);
        store(current.current);
    };
    const patch = (list, id, with_) => change((was) => ({ ...was, [list]: was[list].map((item) => (item.id === id ? { ...item, ...with_ } : item)) }));
    const newId = () => {
        made.current += 1;
        return `yours-${made.current}`;
    };

    /** Takes one out, with Undo back to the place it had. */
    const remove = (list, item, title) => {
        const at = current.current[list].findIndex((other) => other.id === item.id);
        change((was) => ({ ...was, [list]: was[list].filter((other) => other.id !== item.id) }));
        pending.note({
            title,
            why: `“${item.text}”`,
            undo: () => change((was) => ({ ...was, [list]: [...was[list].slice(0, at), item, ...was[list].slice(at)] })),
        });
    };

    const agenda = doc.points.filter((point) => point.place === AGENDA);
    const isChanged = Boolean(sent) && sent.doc !== doc;

    const flags = pending.waiting.map(({ id, news }) => ({
        id,
        icon: <Icon name="circle-check" color="success" />,
        title: news.title,
        children: news.why,
        ...(news.undo ? {
            actions: [{
                text: 'Undo',
                onClick: () => {
                    pending.commit(id);
                    news.undo();
                },
                'data-agent-confirm': 'Puts it back where it was',
            }],
            timer: true,
        } : {}),
        onDismiss: pending.commit,
    }));

    return {
        debrief,
        lastWeek,
        leads,
        now,
        agenda,
        suggested: doc.points.filter((point) => point.place === SUGGESTED),
        actions: doc.actions,
        save,
        retrySave: () => store(current.current),
        sentAt: sent?.at ?? null,
        isChanged,
        canSend: agenda.length + doc.actions.length > 0,
        /** Whether last week's action is already among this week's. */
        isCarried: (action) => doc.actions.some((other) => other.from === action.id),
        carry: (action, due) => change((was) => ({ ...was, actions: [...was.actions, { id: newId(), from: action.id, text: action.text, lead: action.lead, due }] })),
        addPoint: (text) => change((was) => ({ ...was, points: [...was.points, { id: newId(), place: AGENDA, source: 'You', text }] })),
        editPoint: (id, text) => patch('points', id, { text }),
        removePoint: (point) => remove('points', point, 'Point removed'),
        promote: (point) => change((was) => ({ ...was, points: [...was.points.filter((other) => other.id !== point.id), { ...point, place: AGENDA }] })),
        dismiss: (point) => remove('points', point, 'Suggestion dismissed'),
        addAction: (action) => change((was) => ({ ...was, actions: [...was.actions, { ...action, id: newId() }] })),
        editAction: (id, action) => patch('actions', id, action),
        removeAction: (action) => remove('actions', action, 'Action removed'),
        send: async () => {
            const was = current.current;
            const isUpdate = Boolean(sent);
            await onSend?.(was);
            if (!mounted.current) return;
            setSent({ at: now, doc: was });
            pending.note({ title: isUpdate ? 'Update sent' : 'Debrief sent', why: `${plural(leads.length, 'lead')} got it on Slack.` });
        },
        flags,
    };
}

export default useDebrief;
