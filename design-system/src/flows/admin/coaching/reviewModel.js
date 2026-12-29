/**
 * A recording's review as data: how its times read, which visit a second falls
 * in, what a flag still needs before it can be saved, and what happens to it
 * then. Nothing here reads the clock.
 */

/** The area whose High flags are a conduct concern, and never coaching. */
export const CONDUCT = 'Communication & conduct';

export const UNEXCUSED = 'Unexcused';
export const EXCUSED = 'Excused';
export const NOT_A_VIOLATION = 'Not a violation';

export const REASONS = ['Context makes it fine', 'Wrong person', 'Audio unclear', 'Other'];

/** The shortest and longest clip a highlight takes, in seconds. */
export const CLIP_MIN = 10;
export const CLIP_MAX = 180;

/** Seconds as the recording counts them: 860 is "14:20". */
export const formatAt = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** "14:20" in seconds, or null for anything that isn't a time. */
export const parseAt = (text) => {
    const match = /^\s*(\d{1,3}):([0-5]\d)\s*$/.exec(text ?? '');
    return match ? Number(match[1]) * 60 + Number(match[2]) : null;
};

/** "14:20 to 14:50". */
export const rangeOf = ({ from, to }) => `${formatAt(from)} to ${formatAt(to)}`;

/** Seconds in words, for a name that is heard: "14 minutes 20 seconds". */
export const spokenAt = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return [m > 0 && `${m} minute${m === 1 ? '' : 's'}`, (s > 0 || m === 0) && `${s} second${s === 1 ? '' : 's'}`].filter(Boolean).join(' ');
};

/** The visit a second falls in, or null between visits. */
export const visitAt = (visits, at) => visits.find((v) => at >= v.from && at < v.to) ?? null;

/** The visit a line is listed under: the one it falls in, else the last that started, else the first. */
export const visitFor = (visits, at) => visitAt(visits, at) ?? visits.findLast((v) => v.from <= at) ?? visits[0];

export const isInside = (at, { from, to }) => at >= from && at <= to;

/** What a decision starts from: the AI's area and severity, nothing decided. */
export const draftFor = (flag) => ({ decision: null, area: flag.area, severity: flag.severity, reason: null, note: '' });

/** Whether saving this answer raises an escalation: a conduct flag that stands, at High. */
export const isEscalating = ({ decision, area, severity }) => (
    (decision === UNEXCUSED || decision === EXCUSED) && area === CONDUCT && severity === 'High'
);

/** What an answer still needs before it can be saved, by field. */
export const missingFrom = ({ decision, severity, reason, note }) => ({
    ...(decision ? {} : { decision: 'Choose a decision' }),
    ...(decision && decision !== NOT_A_VIOLATION && !severity ? { severity: 'Choose a severity' } : {}),
    ...(decision === NOT_A_VIOLATION && !reason ? { reason: 'Choose why it isn’t a violation' } : {}),
    ...(decision === NOT_A_VIOLATION && reason === 'Other' && !note.trim() ? { note: 'Say why in a few words' } : {}),
});

/** What is wrong with a clip's times, by field. */
export const clipFaults = ({ start, end, length }) => {
    const from = parseAt(start);
    const to = parseAt(end);
    if (from === null || from >= length) return { start: `Use minutes and seconds, up to ${formatAt(length)}` };
    if (to === null || to > length) return { end: `Use minutes and seconds, up to ${formatAt(length)}` };
    if (to <= from) return { end: 'End after the start' };
    if (to - from < CLIP_MIN) return { end: `Make it at least ${CLIP_MIN} seconds` };
    if (to - from > CLIP_MAX) return { end: `Keep it to ${CLIP_MAX / 60} minutes` };
    return {};
};

/** The first flag still to decide after `id`, going round to the start; null when none is left. */
export const nextToDecide = (flags, id, isDecided) => {
    const at = flags.findIndex((f) => f.id === id);
    const round = [...flags.slice(at + 1), ...flags.slice(0, Math.max(0, at + 1))];
    return round.find((f) => f.id !== id && !isDecided(f)) ?? null;
};

/** An area in a word or two, where a flag is named in little room. */
export const SHORT_AREAS = { [CONDUCT]: 'Conduct', 'Assigned student coverage': 'Coverage', 'Conversational engagement': 'Engagement', 'Greeting & transitions': 'Greeting', 'Rotation patterns': 'Rotation', 'Student non-compliance': 'Off task' };
