/** The strip shows this many seconds at once, and more only for a longer clip. */
export const STRIP_SECONDS = 240;
/** A new suggestion starts at this length, inside the aim. */
export const START_SECONDS = 150;
/** The start and end stay at least this far apart. */
export const MIN_SECONDS = 5;
/** Aim for a clip between these lengths. It is advice: a shorter or longer clip can still be sent. */
export const AIM_SECONDS = [120, 180];

const clamp = (value, low, high) => Math.min(Math.max(value, low), Math.max(low, high));

/** The clip a recording opens with: its first two and a half minutes, or all of a shorter one. */
export const firstWindow = (total) => ({
    start: 0,
    end: Math.min(START_SECONDS, total),
    viewStart: 0,
    viewLength: Math.min(STRIP_SECONDS, total),
});

/** The strip moved to where the whole clip is in view. It stays where it is when it already is. */
export const showWindow = ({ start, end, viewStart, viewLength }, total) => {
    const length = Math.min(total, Math.max(STRIP_SECONDS, Math.ceil((end - start) / 60) * 60 + 60));
    // A clip that got short again brings the strip back to its own length.
    if (viewLength <= length && start >= viewStart && end <= viewStart + viewLength) return { start, end, viewStart, viewLength };
    const centered = start - (length - (end - start)) / 2;
    return { start, end, viewStart: clamp(Math.floor(centered / 60) * 60, 0, total - length), viewLength: length };
};

/** Earlier or Later: the strip and the clip move together, so the clip never leaves the strip. */
export const moveWindow = (win, by, total) => {
    const viewStart = clamp(win.viewStart + by, 0, total - win.viewLength);
    const moved = viewStart - win.viewStart;
    return { ...win, viewStart, start: win.start + moved, end: win.end + moved };
};

/** The clip starting at `start`: the end stays when it still comes after, and otherwise the clip keeps its length. */
export const startAt = (win, start, total) => {
    const from = clamp(start, 0, total - MIN_SECONDS);
    const end = win.end >= from + MIN_SECONDS ? win.end : Math.min(total, from + (win.end - win.start));
    return showWindow({ ...win, start: from, end }, total);
};

/** The whole clip moved so that it starts at `start`, at the length it has. */
export const placeAt = (win, start, total) => {
    const length = win.end - win.start;
    const from = clamp(start, 0, total - length);
    return showWindow({ ...win, start: from, end: from + length }, total);
};

/** Whether the clip's length is inside the aim. */
export const isInAim = ({ start, end }) => end - start >= AIM_SECONDS[0] && end - start <= AIM_SECONDS[1];
