import { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';

import { DECIDED_RECORDINGS, OPEN_RECORDINGS } from '../admin/coaching/fixtures.js';
import useAdminCoaching from '../admin/coaching/useAdminCoaching.js';
import { ESCALATIONS } from '../admin/sessions/escalationFixtures.js';
import { CALL_OFFS, MY_CALL_OFFS } from '../admin/sessions/fixtures.js';
import { NOW, SESSIONS } from '../admin/sessions/scheduleFixtures.js';
import { withRosters } from '../admin/sessions/sessionRosters.js';
import useAdminSessions from '../admin/sessions/useAdminSessions.jsx';
import { STUDENTS } from '../admin/students/studentFixtures.js';
import useStudentsSession from '../admin/students/useStudentsSession.js';
import { SUPERVISOR_SIDEBAR_GROUPS } from '../admin/tutors/fixtures.js';
import { DEFAULT_SUPERVISOR_TODO_ITEMS } from '../home/fixtures.js';
import { coachingToDosOf, supervisorDayOf } from '../home/supervisorDay.js';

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
 * is decided in Sessions, and the other way round, with one Undo. A student who
 * joins or leaves a class in Students is on or off its coming sessions. Home counts
 * the day and its jobs from what Sessions and Coaching hold.
 *
 * `children` is called with:
 *
 * - `coaching`, `sessions`, `students`: what each area's page body takes.
 * - `coachingTab`, `setCoachingTab`: the tab Coaching opens on.
 * - `home`: what Home's body takes: its cards, its To do and the call-off decisions it shares with Sessions.
 * - `inside`, `setInside`: the Sidebar props of a record open in the page's place, or null.
 * - `groups`: the Sidebar's rows, with what still waits counted.
 */
const SupervisorWork = ({ account, children }) => {
    const coaching = useAdminCoaching({ recordings: OPEN_RECORDINGS, decided: DECIDED_RECORDINGS });
    const [coachingTab, setCoachingTab] = useState('flags');
    const raised = raisedIn(coaching);
    const students = useStudentsSession({ supervisor: account.name });
    const { students: roster } = students;
    const scheduled = useMemo(() => withRosters(SESSIONS, { before: STUDENTS, students: roster, now: NOW }), [roster]);
    const sessions = useAdminSessions({
        sessions: scheduled,
        callOffs: CALL_OFFS,
        escalations: raised.length > 0 ? [...raised, ...ESCALATIONS] : ESCALATIONS,
        now: NOW,
        account,
    });
    const [inside, setInside] = useState(null);

    const { decisions, withdrawn, count } = sessions;
    const { rows: escalations } = sessions.held;

    // Coaching shows an escalation as it stands in Sessions. Once it is closed there, it can't be withdrawn here.
    const { decisions: flagDecisions } = coaching;
    const decisionOf = (flag) => {
        const decision = flagDecisions.decisionOf(flag);
        const now = decision?.escalation && escalations.find(({ id }) => id === decision.escalation.id);
        return now ? { ...decision, escalation: now } : decision;
    };
    const closed = escalations.filter((escalation) => escalation.closed).map(({ id }) => id).join(' ');
    useEffect(() => {
        closed.split(' ').forEach(flagDecisions.settle);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- only one that closed is news
    }, [closed]);

    const home = {
        callOffs: MY_CALL_OFFS.filter((request) => !withdrawn.has(request.id)),
        callOffDecisions: decisions,
        todoItems: coachingToDosOf(DEFAULT_SUPERVISOR_TODO_ITEMS, { left: coaching.left, followUps: coaching.follow.rows, debrief: coaching.debrief }),
        ...supervisorDayOf({ sessions: sessions.sessions, callOffs: MY_CALL_OFFS, decided: decisions.decided, leadsMade: decisions.leadsMade, now: NOW }),
    };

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
        coaching: {
            ...coaching,
            decisions: { ...flagDecisions, decisionOf, undo: (flag) => flagDecisions.undo(flag, flagDecisions.decisionOf(flag)) },
        },
        sessions,
        students,
        coachingTab,
        setCoachingTab,
        home,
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
