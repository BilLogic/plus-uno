/**
 * Escalations as data: when each is due, which ones a view shows and in what
 * order, and how a record writes its days. Nothing here reads the clock.
 */

import { addDays, dateLabel, dateOf, dayOf, monthDay, toDate } from '../../toolkit/sessions/slotDates.js';
import { formatTime } from '../../shared/sessionTimes.js';

export const ALL = 'all';

export const DEFAULT_FILTERS = { status: 'open', scope: 'mine', concern: ALL };

/** School days a priority allows: High the next day, the rest within two. */
const DAYS_ALLOWED = { High: 1, Medium: 2, Low: 2 };

const isWeekend = (day) => [0, 6].includes(dateOf(day).getDay());

const today = (now) => dayOf(toDate(now));

/** The day an escalation is due, as `YYYY-MM-DD`: the one set by hand, or what its priority allows, weekends skipped. */
export const dueOf = ({ due, raisedAt, priority }) => {
    if (due) return due;
    let day = raisedAt.slice(0, 10);
    for (let left = DAYS_ALLOWED[priority]; left > 0;) {
        day = addDays(day, 1);
        if (!isWeekend(day)) left -= 1;
    }
    return day;
};

export const isOverdue = (escalation, now) => dueOf(escalation) < today(now);

/** "Today", "Tomorrow", "Yesterday", or "Mon, Nov 23". */
export const dayWord = (day, now) => {
    const from = today(now);
    if (day === from) return 'Today';
    if (day === addDays(from, 1)) return 'Tomorrow';
    if (day === addDays(from, -1)) return 'Yesterday';
    return dateLabel(dateOf(day));
};

/** "Wed, Nov 18 at 3:12 PM". */
export const momentOf = (iso) => `${dateLabel(toDate(iso))} at ${formatTime(iso)}`;

/** "Nov 13", the day a moment fell on. */
export const shortDayOf = (iso) => monthDay(iso.slice(0, 10));

/** Where it was raised: "Grace Kim’s reflection", or "a coaching review". */
export const raisedIn = ({ reporter }) => (reporter ? `${reporter}’s reflection` : 'a coaching review');

/** The supervisor's own: from their tutors, or theirs to handle whoever's tutor raised it. */
export const isFor = (escalation, supervisor) => Boolean(escalation.isMine) || escalation.owner === supervisor;

const RANK = { High: 0, Medium: 1, Low: 2 };

const text = (value) => (a, b) => value(a).localeCompare(value(b), undefined, { sensitivity: 'base' });

/** How each sortable column orders two escalations. */
const SORTS = {
    about: text((e) => e.about),
    concern: text((e) => e.concern),
    source: text((e) => e.source),
    priority: (a, b) => RANK[a.priority] - RANK[b.priority],
    owner: text((e) => e.owner),
    due: text((e) => dueOf(e)),
    closedBy: text((e) => e.closed?.by ?? ''),
};

/** The open queue's own order: soonest due first, the higher priority first on one day. Closed: newest first. */
const inOrder = (status) => (status === 'closed'
    ? (a, b) => b.closed.at.localeCompare(a.closed.at)
    : (a, b) => SORTS.due(a, b) || SORTS.priority(a, b) || a.raisedAt.localeCompare(b.raisedAt));

const matches = (e, query) => [e.about, e.reporter, e.school, e.teacher, e.concern, e.quote, e.owner, e.closed?.note]
    .some((value) => value?.toLowerCase().includes(query));

/** The escalations a view's status and scope hold, before search and Concern. */
export const inView = (escalations, { status, scope }, supervisor) => escalations.filter((e) => (
    Boolean(e.closed) === (status === 'closed') && (scope === ALL || isFor(e, supervisor))
));

/** The rows the table shows, in order. */
export const shownFrom = (escalations, filters, supervisor, search, sort) => {
    const query = search.trim().toLowerCase();
    const rows = inView(escalations, filters, supervisor)
        .filter((e) => (filters.concern === ALL || e.concern === filters.concern) && (!query || matches(e, query)))
        .sort(inOrder(filters.status));
    const compare = sort.order !== 'none' && SORTS[sort.key];
    if (!compare) return rows;
    return rows.sort((a, b) => compare(a, b) * (sort.order === 'descending' ? -1 : 1));
};
