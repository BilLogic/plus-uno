import React, { useEffect, useRef, useState } from 'react';

import { Icon } from '@/components';

import { usePendingDecisions } from '../../shared/usePendingDecisions.js';
import { addDays, dateLabel, dateOf } from '../../toolkit/sessions/slotDates.js';
import { DAYS_TO_ANSWER, PLACES } from './highlightFixtures.js';

const firstNameOf = (name) => name.split(' ')[0];

/** Whether any of these places needs the tutor's yes first. */
export const needsYes = (places) => PLACES.some((place) => place.needsYes && places.includes(place.value));

/** The last day a tutor can answer: "Thu, Nov 26". */
export const answerBy = (highlight) => dateLabel(dateOf(addDays(highlight.askedOn, DAYS_TO_ANSWER)));

/** What a decision tells the supervisor once it is made. */
const wordsOf = ({ highlight, places }) => {
    const first = firstNameOf(highlight.tutor);
    if (places.length === 0) return { title: 'Highlight skipped', why: `${first} isn’t told.` };
    if (!needsYes(places)) return { title: 'Highlight approved', why: `Only ${first} sees it, in their next coach review.` };
    return { title: `${first} is asked to share it`, why: `They have ${DAYS_TO_ANSWER} days. Until they say yes, only they can see it.` };
};

/**
 * What becomes of highlights, kept by the page so it outlives a change of tab.
 * Approving picks where a clip goes; any place other than the tutor's own coach
 * review waits for their yes. A decision has a Flag with Undo and is sent when
 * that Flag's time ends. One that fails comes back to approve, and says so.
 */
export function useHighlights({ highlights, supervisor, today, onDecide, onUndoDecide }) {
    const [decided, setDecided] = useState({});
    const [added, setAdded] = useState([]);
    const [picks, setPicks] = useState({});
    const grid = useRef({});
    const made = useRef(0);
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);
    const putBack = (id) => setDecided(({ [id]: _was, ...rest }) => rest);

    const pending = usePendingDecisions({
        onCommit: (decision) => new Promise((resolve) => resolve(onDecide?.(decision.highlight, decision.places))).catch((error) => {
            if (mounted.current) {
                putBack(decision.highlight.id);
                pending.note({ failed: decision });
            }
            throw error;
        }),
        onUndo: ({ highlight, places }) => {
            putBack(highlight.id);
            grid.current.onPutBack?.(highlight);
            onUndoDecide?.(highlight, places);
        },
    });

    const rows = [...added, ...highlights].map((h) => (
        // A colleague's decision that has landed since stands over one still waiting here.
        decided[h.id] && h.status === 'approve' ? { ...h, ...decided[h.id] } : h
    ));

    const decide = (highlight, places) => {
        setDecided((all) => ({
            ...all,
            [highlight.id]: places.length === 0 ? { status: 'declined' } : { places, askedOn: today, status: needsYes(places) ? 'waiting' : 'shared' },
        }));
        pending.add({ highlight, places });
    };

    /** One the supervisor made from a recording: approved as it is made, so it goes straight to the tutor. */
    const add = (review, clip) => {
        made.current += 1;
        const highlight = {
            id: `yours-${made.current}`,
            title: clip.title,
            tutor: review.tutor,
            school: review.school,
            session: review.startsAt.slice(0, 10),
            length: clip.length,
            skill: clip.skill,
            source: 'You',
            by: supervisor,
            why: clip.why,
            lesson: clip.lesson,
            places: ['library', ...(clip.lesson ? ['lesson'] : [])],
            status: 'waiting',
            askedOn: today,
            isReady: false,
        };
        setAdded((all) => [highlight, ...all]);
        pending.note({ title: 'Added to highlights', why: `${firstNameOf(review.tutor)} has until ${answerBy(highlight)} to say whether it’s shared.` });
        return highlight;
    };

    const flags = pending.waiting.map(({ id, decision, news }) => {
        if (news?.failed) {
            const { highlight, places } = news.failed;
            return {
                id,
                appearance: 'error',
                icon: <Icon name="triangle-exclamation" color="danger" />,
                defaultExpanded: true,
                sound: false,
                autohide: false,
                title: `“${highlight.title}” didn’t save`,
                children: 'It is back in the ones to approve.',
                actions: [{
                    text: 'Try again',
                    onClick: () => {
                        pending.commit(id);
                        decide(highlight, places);
                    },
                    'data-agent-confirm': places.length > 0 ? 'Approves the highlight' : 'Skips the highlight',
                }],
                onDismiss: pending.commit,
            };
        }
        if (news) return { id, icon: <Icon name="circle-check" color="success" />, title: news.title, children: news.why, onDismiss: pending.commit };
        const { title, why } = wordsOf(decision);
        return {
            id,
            icon: <Icon name="circle-check" color="success" />,
            title,
            children: why,
            actions: [{ text: 'Undo', onClick: () => pending.undo(id), 'data-agent-confirm': `Puts “${decision.highlight.title}” back to approve` }],
            onDismiss: pending.commit,
            timer: true,
            'data-agent-confirm': `Makes the decision on “${decision.highlight.title}” final`,
        };
    });

    return {
        rows,
        /** The places picked in the Panel so far, kept while another highlight is read. */
        picksOf: (id) => picks[id] ?? ['review', 'library'],
        setPicks: (id, places) => setPicks((all) => ({ ...all, [id]: places })),
        decide,
        add,
        grid,
        flags,
    };
}

export default useHighlights;
