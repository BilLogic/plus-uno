import { useCallback, useRef } from 'react';

import { LAST_WEEK, LEADS, POINTS } from './debriefFixtures.js';
import { FOLLOW_UPS, WRAPS } from './feedbackFixtures.js';
import { ME } from './fixtures.js';
import { HIGHLIGHTS } from './highlightFixtures.js';
import { NOW, reviewOf } from './reviewFixtures.js';
import { useDebrief } from './useDebrief.jsx';
import { useFeedback } from './useFeedback.jsx';
import { useFlagDecisions } from './useFlagDecisions.jsx';
import { useFollowUps } from './useFollowUps.jsx';
import { useHighlights } from './useHighlights.jsx';

const NONE = [];

/**
 * Everything a supervisor has done in Coaching, for whoever outlives its page:
 * flags decided and drafts begun, highlights, coach reviews, follow-ups and the
 * debrief. An app that holds it finds all of it again after another area. Pass
 * the result to `CoachingPageBody` as `coaching`.
 */
export function useAdminCoaching({
    recordings = NONE,
    decided = NONE,
    highlights: suggested = HIGHLIGHTS,
    wraps = WRAPS,
    followUps = FOLLOW_UPS,
    lastWeek = LAST_WEEK,
    points = POINTS,
    leads = LEADS,
    supervisor = ME,
    now = NOW,
    review = {},
    debriefView = {},
    onDecideFlag,
    onUndoFlag,
    onReassign,
    onDecideHighlight,
    onUndoHighlight,
    onSendWraps,
    onFollowUp,
    onSaveDebrief,
    onSendDebrief,
}) {
    const decisions = useFlagDecisions({
        supervisor,
        now,
        defaultDrafts: review.defaultDrafts,
        defaultDecisions: review.defaultDecisions,
        onDecide: onDecideFlag,
        onUndoDecide: onUndoFlag,
        onReassign,
    });
    const highlights = useHighlights({ highlights: suggested, supervisor, today: now.slice(0, 10), onDecide: onDecideHighlight, onUndoDecide: onUndoHighlight });
    const feedback = useFeedback({ wraps, onSend: onSendWraps });
    const follow = useFollowUps({ followUps, now, onSend: onFollowUp });
    const debrief = useDebrief({ lastWeek, points, leads, now, onSave: onSaveDebrief, onSend: onSendDebrief, defaults: debriefView.defaults });

    // Each recording's review is made once, so its lines and flags keep their identity.
    const reviews = useRef(new Map());
    const reviewFor = useCallback((recording) => {
        if (!reviews.current.has(recording.id)) reviews.current.set(recording.id, reviewOf(recording));
        return reviews.current.get(recording.id);
    }, []);

    // What was finished or given away here leaves the queue; what was finished joins the decided ones.
    const isFinished = (recording) => decisions.isDone(reviewFor(recording));
    const waiting = recordings.filter((r) => !decisions.givenTo(r.id) && !isFinished(r));
    const finished = recordings.filter(isFinished).map((r) => ({ ...r, decision: decisions.decisionOf(reviewFor(r).flags[0]).decision }));

    return {
        recordings,
        waiting,
        decided: finished.length > 0 ? [...finished, ...decided] : decided,
        /** The recordings left to the supervisor, for the Sidebar's count. */
        left: waiting.filter((r) => r.supervisor === supervisor).length,
        supervisor,
        now,
        decisions,
        highlights,
        feedback,
        follow,
        debrief,
        reviewFor,
        isFinished,
        flags: [...decisions.flags, ...highlights.flags, ...feedback.flags, ...follow.flags, ...debrief.flags],
    };
}

export default useAdminCoaching;
