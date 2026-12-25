import { useCallback, useRef } from 'react';

import { SESSIONS_DEFAULT_NOW } from './fixtures.js';
import { MONTHS } from './sessions/slotDates.js';

/**
 * The session switcher in a Toolkit session flow's inner Sidebar (the
 * session view, Reflection, No-show and Report what happened): one line per
 * session, and the session shown added to today's when it is not among them.
 */

/**
 * The switcher's `onChange` for a form about one session. The page that holds
 * the form opens the session picked, through `onSwitchSession(id)`. The
 * identity stays the same, so a Sidebar reported to a page is not sent again.
 */
export const useSwitchSession = (onSwitchSession) => {
    const latest = useRef(onSwitchSession);
    latest.current = onSwitchSession;
    return useCallback((id) => latest.current?.(id), []);
};

/** A switcher line: the time, then the teacher: "3:30 PM · Ms. Whitaker" today, "Wed Nov 18 3:30 PM · Ms. Whitaker" another day. */
export const switcherText = (session) => `${(session.startLabel ?? '').replace(/^today\s+/, '')} · ${session.teacher}`;

/** The switcher's options, one per session, in the order given. */
export const switcherOptions = (sessions) => sessions.map((s) => ({ id: s.id, text: switcherText(s) }));

const now = new Date(SESSIONS_DEFAULT_NOW);
const TODAY = now.getMonth() * 100 + now.getDate();

/** The day a start names, comparable within the fixtures' year: "today …" is today, "Wed Nov 18 3:30" Nov 18; null when it names none. */
const dayOf = (startLabel = '') => {
    if (/^today\b/.test(startLabel)) return TODAY;
    const match = startLabel.match(new RegExp(`\\b(${MONTHS.join('|')}) (\\d{1,2})\\b`));
    return match ? MONTHS.indexOf(match[1]) * 100 + Number(match[2]) : null;
};

/**
 * The sessions the switcher lists: `sessions` (in time order) when `session`
 * is among them, else with `session` added where its day falls, or last when
 * its start names no day.
 */
export const switcherSessions = (sessions, session) => {
    if (sessions.some((s) => s.id === session.id)) return sessions;
    const day = dayOf(session.startLabel);
    const at = day == null ? -1 : sessions.findIndex((s) => (dayOf(s.startLabel) ?? Infinity) > day);
    return at < 0 ? [...sessions, session] : [...sessions.slice(0, at), session, ...sessions.slice(at)];
};
