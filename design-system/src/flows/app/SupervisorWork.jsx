import { useCallback, useMemo, useState } from 'react';
import PropTypes from 'prop-types';

import { DECIDED_RECORDINGS, OPEN_RECORDINGS } from '../admin/coaching/fixtures.js';
import useAdminCoaching from '../admin/coaching/useAdminCoaching.js';
import { ESCALATIONS } from '../admin/sessions/escalationFixtures.js';
import { CALL_OFFS, MY_CALL_OFFS } from '../admin/sessions/fixtures.js';
import { NOW, SESSIONS } from '../admin/sessions/scheduleFixtures.js';
import useAdminSessions from '../admin/sessions/useAdminSessions.jsx';
import useStudentsSession from '../admin/students/useStudentsSession.js';
import { SUPERVISOR_SIDEBAR_GROUPS } from '../admin/tutors/fixtures.js';

/** The escalations a supervisor's decisions in Coaching raised, as Sessions lists them. */
const raisedIn = ({ recordings, decisions, reviewFor, supervisor }) => recordings.map(reviewFor).flatMap((review) => (
    decisions.flagsOf(review)
        .map((flag) => decisions.decisionOf(flag)?.escalation)
        .filter(Boolean)
        .map((escalation) => ({
            ...escalation,
            teacher: SESSIONS.find((s) => s.school === escalation.school)?.teacher,
            recording: `${Math.round(review.length / 60)} min`,
            tags: [],
            activity: [
                { id: 'raised', title: 'Raised from a coaching review', at: escalation.raisedAt },
                { id: 'owner', title: `Given to ${escalation.owner}`, at: escalation.raisedAt },
            ],
            isMine: escalation.owner === supervisor,
        }))
));

/**
 * What a signed-in supervisor has done in Admin, held above the areas so it is
 * there after a visit elsewhere, and gone at Log out. It joins the areas: an
 * escalation raised in Coaching is in Sessions, and a call-off decided on Home
 * is decided in Sessions, and the other way round.
 *
 * `children` is called with:
 *
 * - `coaching`, `sessions`, `students`: what each area's page body takes.
 * - `coachingTab`, `setCoachingTab`: the tab Coaching opens on.
 * - `homeCallOffs`, `decideOnHome`, `makeLeadOnHome`: the call-offs still waiting, and Home's answers to them.
 * - `inside`, `setInside`: the Sidebar props of a record open in the page's place, or null.
 * - `groups`: the Sidebar's rows, with what still waits counted.
 */
const SupervisorWork = ({ account, children }) => {
    const coaching = useAdminCoaching({ recordings: OPEN_RECORDINGS, decided: DECIDED_RECORDINGS });
    const [coachingTab, setCoachingTab] = useState('flags');
    const raised = raisedIn(coaching);
    const sessions = useAdminSessions({
        sessions: SESSIONS,
        callOffs: CALL_OFFS,
        escalations: raised.length > 0 ? [...raised, ...ESCALATIONS] : ESCALATIONS,
        now: NOW,
        account,
    });
    const students = useStudentsSession({ supervisor: account.name });
    const [inside, setInside] = useState(null);

    const { decisions, withdrawn, count } = sessions;
    const homeCallOffs = useMemo(
        () => MY_CALL_OFFS.filter((c) => !decisions.decided[c.id] && !withdrawn.has(c.id)),
        [decisions.decided, withdrawn],
    );
    const decideOnHome = useCallback((request, outcome) => decisions.take([request], outcome), [decisions]);

    const { left } = coaching;
    const requests = students.open.length;
    const groups = useMemo(() => {
        const counts = {
            coaching: { count: left || undefined, countLabel: `${left} recordings to review` },
            'admin-sessions': { count: count || undefined, countLabel: `${count} sessions` },
            'admin-students': { count: requests || undefined, countLabel: `${requests} roster ${requests === 1 ? 'request' : 'requests'}` },
        };
        return SUPERVISOR_SIDEBAR_GROUPS.map((group) => (group.id !== 'admin' ? group : {
            ...group,
            items: group.items.map((item) => ({ ...item, ...counts[item.id] })),
        }));
    }, [left, count, requests]);

    return children({
        coaching,
        sessions,
        students,
        coachingTab,
        setCoachingTab,
        homeCallOffs,
        decideOnHome,
        makeLeadOnHome: decisions.makeLead,
        inside,
        setInside,
        groups,
    });
};

SupervisorWork.propTypes = {
    /** The signed-in supervisor. */
    account: PropTypes.shape({ name: PropTypes.string.isRequired }).isRequired,
    /** Draws the app with what is held here. */
    children: PropTypes.func.isRequired,
};

export default SupervisorWork;
