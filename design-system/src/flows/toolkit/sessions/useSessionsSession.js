import { useRef, useState } from 'react';

import { useFlagQueue } from '@/components';

import { takenFillIn } from '../fixtures.js';
import { actionLabel, dayOf } from './SessionsList.jsx';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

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

/**
 * Mine with the fill-ins the tutor took. Each lands, tagged Fill-in, in every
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
 * The Sessions page's session: what the tutor took this visit, the fill-ins
 * another tutor took first (`gone`), and the Flags that report each take.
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
 */
export const useSessionsSession = (data, { onTakeSession, onUndoTake } = {}) => {
    const [taken, setTaken] = useState([]);
    const [gone, setGone] = useState([]);
    const queue = useFlagQueue();
    const seq = useRef(0);

    const byId = new Map([...data.all, ...data.open].map((row) => [row.id, row]));
    const open = data.open.filter((row) => !taken.includes(row.id) && !gone.includes(row.id));
    const all = data.all
        .filter((row) => !gone.includes(row.id))
        .map((row) => (taken.includes(row.id) ? { ...row, kind: 'took' } : row));
    const mine = withTaken(data.mine, taken.map((id) => takenFillIn(byId.get(id))));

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

    return { open, all, mine, flags: queue.visible, take, undo, dismiss };
};

export default useSessionsSession;
