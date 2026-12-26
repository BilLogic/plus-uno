/** Seconds as a clip writes them: "0:07", "45:10", "1:02:03". */
export const formatTime = (seconds) => {
    const whole = Math.max(0, Math.floor(seconds));
    const hours = Math.floor(whole / 3600);
    const minutes = Math.floor((whole % 3600) / 60);
    const rest = String(whole % 60).padStart(2, '0');
    return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
};

/** A typed time in seconds, or `null` when it is not one: "2:05", "02:05" and "1:02:03" are. */
export const parseTime = (text) => {
    const match = /^(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)$/.exec(text.trim());
    if (!match) return null;
    const [, hours, minutes, seconds] = match;
    if (hours !== undefined && Number(minutes) > 59) return null;
    return Number(hours ?? 0) * 3600 + Number(minutes) * 60 + Number(seconds);
};

/** The index of the line being said at `time`, or -1 before the first. */
export const lineAt = (transcript, time) => transcript.findLastIndex((line) => line.at <= time);

/** The first letters of a name's first and last words, for an Avatar that sits beside the name and so stays decorative. */
export const initialsOf = (name) => {
    const words = name.replaceAll('.', '').split(' ');
    return `${words[0][0]}${words.length > 1 ? words.at(-1)[0] : ''}`;
};
