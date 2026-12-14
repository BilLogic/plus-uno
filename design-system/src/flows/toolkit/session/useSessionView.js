import { useCallback, useMemo, useState } from 'react';

import { SESSION_STAGES } from '../fixtures.js';

const indexOfStage = (id) => SESSION_STAGES.findIndex((stage) => stage.id === id);

/**
 * A session as the tutor first opens it: on Get ready, nothing moved past,
 * no reflection sent and no lead tutor asked for. `furthest` is the index of
 * the furthest stage the tutor has been on.
 */
const FRESH = { stage: SESSION_STAGES[0].id, furthest: 0, reflected: false, leadRequestedAt: null };

/** A session's state as given: a stage given alone counts as reached. */
const startOf = (given = {}) => ({
    ...FRESH,
    ...given,
    furthest: Math.max(given.furthest ?? 0, indexOfStage(given.stage ?? FRESH.stage)),
});

/**
 * What the tutor did in each session they opened, kept in memory by session
 * id, so leaving a session and coming back, or switching to another session
 * and back, finds it as it was: the stage they were on, the stages they moved
 * past, whether the reflection was sent, and when they asked for a lead
 * tutor. `initial` seeds sessions by id (`{ stage, leadRequestedAt }`), as a
 * story draws them; `reset` returns to it, as Log out does.
 */
const useSessionView = (initial) => {
    const [seed] = useState(() => initial ?? {});
    const [byId, setById] = useState(seed);

    const stateOf = useCallback((id) => startOf(byId[id]), [byId]);

    const change = useCallback((id, next) => {
        setById((all) => ({ ...all, [id]: next(startOf(all[id])) }));
    }, []);

    const goTo = useCallback((id, stage) => change(id, (s) => ({
        ...s,
        stage,
        furthest: Math.max(s.furthest, indexOfStage(stage)),
    })), [change]);

    const requestLead = useCallback((id, time) => change(id, (s) => ({ ...s, leadRequestedAt: time })), [change]);

    const markReflected = useCallback((id) => change(id, (s) => ({ ...s, reflected: true })), [change]);

    const reset = useCallback(() => setById(seed), [seed]);

    return useMemo(() => ({ stateOf, goTo, requestLead, markReflected, reset }), [goTo, markReflected, requestLead, reset, stateOf]);
};

/** Whether a stage shows done: the tutor has moved past it, or, for Reflect, sent the reflection. */
export const isStageDone = (state, stageId) => (stageId === 'reflect'
    ? state.reflected
    : indexOfStage(stageId) < state.furthest);

export default useSessionView;
