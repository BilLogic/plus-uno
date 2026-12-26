import React, { useEffect, useRef, useState } from 'react';

import { Icon } from '@/components';

import { usePendingDecisions } from '../../shared/usePendingDecisions.js';
import { FOLLOW_UP_LESSONS } from './feedbackFixtures.js';

const firstNameOf = (name) => name.split(' ')[0];
export const lessonOf = (value) => FOLLOW_UP_LESSONS.find((lesson) => lesson.value === value);

/** The channels a note can take. A note never goes to a chat inside the app. */
export const SLACK = 'slack';
export const DIGEST = 'digest';
export const REVIEW = 'review';

/**
 * Follow-ups as the supervisor sends them, kept by the page. A lesson, a note
 * or a reminder has a Flag with Undo, and goes out when the Flag's time ends;
 * one that fails comes back as it was, and says so.
 *
 * What is sent: `{ type: 'lesson', followUp, lesson, tutors, due, note }`,
 * `{ type: 'note', followUp, text, channel }` or `{ type: 'remind', followUp }`.
 */
export function useFollowUps({ followUps, now, onSend }) {
    const [sent, setSent] = useState({});
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);
    const today = now.slice(0, 10);

    const after = (message) => {
        const { followUp, type } = message;
        if (type === 'remind') return { remindedOn: today };
        const what = type === 'lesson' ? 'Lesson' : { [SLACK]: 'Slack', [DIGEST]: 'Friday digest', [REVIEW]: 'Coach review' }[message.channel];
        return {
            kind: type,
            lesson: message.lesson ?? followUp.lesson,
            ...(type === 'lesson' ? {} : { note: message.text }),
            status: 'progress',
            sentOn: today,
            last: { what, day: today },
            landed: 'early',
            more: undefined,
            notesThisWeek: followUp.notesThisWeek + (type === 'note' && message.channel !== REVIEW ? 1 : 0),
        };
    };

    const pending = usePendingDecisions({
        onCommit: (decision) => new Promise((resolve) => resolve(onSend?.(decision.message))).catch((error) => {
            if (mounted.current) {
                setSent((all) => ({ ...all, [decision.message.followUp.id]: decision.before }));
                pending.note({ failed: decision.message });
            }
            throw error;
        }),
        onUndo: ({ message, before }) => setSent((all) => ({ ...all, [message.followUp.id]: before })),
    });

    const rows = followUps.map((f) => ({ ...f, ...sent[f.id] }));

    const send = (message) => {
        const { id } = message.followUp;
        const before = sent[id];
        setSent((all) => ({ ...all, [id]: { ...all[id], ...after(message) } }));
        pending.add({ message, before });
    };

    const wordsOf = ({ type, followUp, lesson, tutors = [], channel }) => {
        const first = firstNameOf(followUp.tutor);
        if (type === 'remind') return { title: `${first} gets a reminder`, why: 'On Slack, in a few seconds.' };
        if (type === 'lesson') return { title: 'Lesson assigned', why: `“${lessonOf(lesson).label}”, to ${[first, ...tutors.map(firstNameOf)].join(', ')}.` };
        return {
            [SLACK]: { title: `${first} gets your note`, why: 'On Slack, in a few seconds.' },
            [DIGEST]: { title: 'Added to the Friday digest', why: `${first} gets it by email.` },
            [REVIEW]: { title: 'Added to the next coach review', why: `You check it with ${first}’s other items.` },
        }[channel];
    };

    const flags = pending.waiting.map(({ id, decision, news }) => {
        if (news) {
            return {
                id,
                appearance: 'error',
                icon: <Icon name="triangle-exclamation" color="danger" />,
                defaultExpanded: true,
                sound: false,
                autohide: false,
                title: `Nothing went to ${firstNameOf(news.failed.followUp.tutor)}`,
                children: 'The follow-up is as it was, with what you wrote.',
                actions: [{
                    text: 'Try again',
                    onClick: () => {
                        pending.commit(id);
                        send(news.failed);
                    },
                    'data-agent-confirm': 'Sends it again',
                }],
                onDismiss: pending.commit,
            };
        }
        const { title, why } = wordsOf(decision.message);
        return {
            id,
            icon: <Icon name="circle-check" color="success" />,
            title,
            children: why,
            actions: [{ text: 'Undo', onClick: () => pending.undo(id), 'data-agent-confirm': 'Stops it before it goes out' }],
            onDismiss: pending.commit,
            timer: true,
            'data-agent-confirm': 'Sends it now',
        };
    });

    return { rows, send, flags };
}

export default useFollowUps;
