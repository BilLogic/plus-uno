import { useRef, useState } from 'react';

import { useFlagQueue } from '@/components';

import { signedUpSession, takenFillIn } from '../fixtures.js';
import { actionLabel, dayOf } from './SessionsList.jsx';
import { weekdaysOf } from './SignUpModal.jsx';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** A `YYYY-MM-DD` day as a Date at local midnight. */
const dateOf = (day) => {
    const [y, m, d] = day.split('-').map(Number);
    return new Date(y, m - 1, d);
};

/** The Monday of a day's week, as `YYYY-MM-DD`: two days in one week share it. */
export const mondayOf = (day) => {
    const date = dateOf(day);
    date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
    return dayOf(date);
};

/** A week's band as the Schedule writes one, Monday to Friday: "Nov 23 to 27", or "Nov 30 to Dec 4" across a month. */
const bandOf = (monday) => {
    const start = dateOf(monday);
    const end = new Date(start);
    end.setDate(start.getDate() + 4);
    const to = end.getMonth() === start.getMonth() ? end.getDate() : `${MONTHS[end.getMonth()]} ${end.getDate()}`;
    return `${MONTHS[start.getMonth()]} ${start.getDate()} to ${to}`;
};

/** "Tue, Dec 1", as the Schedule writes a session's date. */
const labelOf = (date) => `${WEEKDAYS[date.getDay()]}, ${MONTHS[date.getMonth()]} ${date.getDate()}`;

/** "Thu Nov 19", as a tip writes the day something happened. */
const tipDayOf = (now) => {
    const date = now instanceof Date ? now : new Date(now);
    return `${WEEKDAYS[date.getDay()]} ${MONTHS[date.getMonth()]} ${date.getDate()}`;
};

/**
 * The sessions a weekly slot adds to Mine once the tutor signs up: one a week
 * from its first session to its last, each tagged New with a tip that says
 * when they signed up. Mine places only those its ranges reach.
 */
export const sessionsOfSlot = (slot, now) => {
    const tip = `You signed up for ${weekdaysOf(slot)} on ${tipDayOf(now)}`;
    const rows = [];
    for (const date = dateOf(slot.sortDate); dayOf(date) <= slot.lastDay; date.setDate(date.getDate() + 7)) {
        rows.push(signedUpSession(slot, dayOf(date), labelOf(date), tip));
    }
    return rows;
};

/** "2 of 5" with one more tutor signed up: "3 of 5". */
const oneMore = (tutors) => {
    const [signed, needed] = tutors.split(' of ');
    return `${Number(signed) + 1} of ${needed}`;
};

/** "2 of 5" with every spot taken: "5 of 5". */
const allTaken = (tutors) => {
    const needed = tutors.split(' of ')[1];
    return `${needed} of ${needed}`;
};

/**
 * Mine with the sessions the tutor added: fill-ins they took, tagged Fill-in, and the
 * sessions of weekly slots they signed up for, tagged New. Each lands in every
 * range whose span holds its day (from the Monday of the range's first
 * session to its last session): in the week band of the same week, or in a
 * band of its own, in date order, when the tutor has nothing else that week.
 * The list orders each week's rows itself.
 */
export const withTaken = (mine, taken) => {
    if (!taken.length) return mine;
    return Object.fromEntries(Object.entries(mine).map(([range, weeks]) => {
        const days = weeks.flatMap((week) => week.rows.map((row) => row.day)).sort();
        if (!days.length) return [range, weeks];
        const from = mondayOf(days[0]);
        const to = days[days.length - 1];
        const landing = taken.filter((row) => row.day >= from && row.day <= to);
        if (!landing.length) return [range, weeks];
        const next = weeks.map((week) => ({ ...week, monday: mondayOf(week.rows[0]?.day ?? from), rows: [...week.rows] }));
        landing.forEach((row) => {
            const monday = mondayOf(row.day);
            const week = next.find((w) => w.rows.some((r) => mondayOf(r.day) === monday));
            if (week) week.rows.push(row);
            else next.push({ band: bandOf(monday), monday, rows: [row] });
        });
        return [range, next
            .sort((a, b) => a.monday.localeCompare(b.monday))
            .map(({ monday, ...week }) => week)];
    }));
};

/** The row nearest after `row` in `rows` that has an action, else the nearest before it; null when there is none. */
const neighborOf = (rows, row) => {
    const at = rows.findIndex((r) => r.id === row.id);
    if (at < 0) return null;
    const after = rows.slice(at + 1).find(actionLabel);
    return after ?? [...rows.slice(0, at)].reverse().find(actionLabel) ?? null;
};

/**
 * The Sessions page's session: what the tutor took and signed up for this
 * visit, the fill-ins another tutor took first (`gone`), the weekly slots
 * that filled while the tutor decided (`filled`), and the Flags that report
 * each take and sign-up.
 * Held in one hook so the app can hold it later. Reads the drawn state's
 * `data` and returns the lists as the page shows them, with the handlers.
 *
 * - `take(row, { from })`: a fill-in goes straight through. It leaves Open to
 *   you, lands in Mine and reads "You took this" in All sessions, and its own
 *   Flag, with a countdown and Undo, goes on top of the stack. One another
 *   tutor took first leaves Open to you and All sessions, with a warning Flag.
 *   Returns the Flag's id and the row now in the taken one's place.
 * - `undo(flagId)`: gives that Flag's fill-in back and takes its Flag away.
 * - `dismiss(flagId)`: the Flag's ×, or its countdown ending; a take stays.
 * - `signUp(row, { from })`: signs the tutor up for a weekly slot, unless it
 *   filled meanwhile (`alreadyFull`). Signed up, the slot leaves Open to you,
 *   reads "You signed up" with one more tutor in All sessions, adds its
 *   sessions to Mine tagged New, and its own Flag goes on top of the stack.
 *   Returns the result, `signedUp` with the Flag's id, or `filled`.
 * - `markFull(row, { from })`: a slot found full leaves Open to you and reads
 *   "Weekly · Full" in All sessions. Returns the row now in its place.
 *
 * `now` dates the New tags' tip.
 */
export const useSessionsSession = (data, { onTakeSession, onUndoTake, now } = {}) => {
    const [taken, setTaken] = useState([]);
    const [gone, setGone] = useState([]);
    const [signedUp, setSignedUp] = useState([]);
    const [filled, setFilled] = useState([]);
    const queue = useFlagQueue();
    const seq = useRef(0);

    const byId = new Map([...data.all, ...data.open].map((row) => [row.id, row]));
    const left = [...taken, ...gone, ...signedUp, ...filled];
    const open = data.open.filter((row) => !left.includes(row.id));
    const all = data.all
        .filter((row) => !gone.includes(row.id))
        .map((row) => {
            if (taken.includes(row.id)) return { ...row, kind: 'took' };
            if (signedUp.includes(row.id)) return { ...row, kind: 'signed', tutors: oneMore(row.tutors) };
            if (filled.includes(row.id)) return { ...row, full: true, tutors: allTaken(row.tutors) };
            return row;
        });
    const mine = withTaken(data.mine, [
        ...taken.map((id) => takenFillIn(byId.get(id))),
        ...signedUp.flatMap((id) => sessionsOfSlot(byId.get(id), now)),
    ]);
    const add = (setList, id) => setList((ids) => (ids.includes(id) ? ids : [...ids, id]));

    const take = (row, { from = 'open' } = {}) => {
        onTakeSession?.(row, { from });
        const next = neighborOf(from === 'all' ? all : open, row);
        seq.current += 1;
        const id = `take-fill-in-${row.id}-${seq.current}`;
        const result = row.alreadyTaken ? 'takenFirst' : 'taken';
        if (row.alreadyTaken) setGone((ids) => (ids.includes(row.id) ? ids : [...ids, row.id]));
        else setTaken((ids) => (ids.includes(row.id) ? ids : [...ids, row.id]));
        queue.push({ id, result, session: row, from, next });
        return { id, result, next };
    };

    const flagById = (flagId) => queue.visible.find((f) => f.id === flagId) ?? queue.queued.find((f) => f.id === flagId);

    const undo = (flagId) => {
        const flag = flagById(flagId);
        if (!flag) return null;
        setTaken((ids) => ids.filter((id) => id !== flag.session.id));
        queue.dismiss(flagId);
        onUndoTake?.(flag.session, { from: flag.from });
        return flag;
    };

    const dismiss = (flagId) => {
        const flag = flagById(flagId);
        queue.dismiss(flagId);
        return flag ?? null;
    };

    const signUp = (row, { from = 'open' } = {}) => {
        if (row.alreadyFull) return { result: 'filled' };
        seq.current += 1;
        const id = `sign-up-${row.id}-${seq.current}`;
        add(setSignedUp, row.id);
        queue.push({ id, result: 'signedUp', session: row, from });
        return { id, result: 'signedUp' };
    };

    const markFull = (row, { from = 'open' } = {}) => {
        const next = neighborOf(from === 'all' ? all : open, row);
        add(setFilled, row.id);
        return { next };
    };

    return { open, all, mine, flags: queue.visible, take, undo, dismiss, signUp, markFull };
};

export default useSessionsSession;
