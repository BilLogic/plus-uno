/**
 * Canned data only Session information draws; shared session data is in
 * `../fixtures.js`. Nothing here is uploaded: the recording's upload is a
 * timed walk through these values, in memory.
 *
 * - `percents` — the overall upload percent at each tick after a pick, with
 *   the per-file percents shown at that overall percent, in the order of
 *   `REFLECTION_SESSION.recording.files`. 46 overall is the value the boards
 *   draw; 12 is where the boards' picker starts. After the last value the
 *   upload is done.
 * - `failedFile` — the file the upload-failed board draws as failed, at 46.
 *   Only that state's story starts there; Retry finishes the whole upload.
 * - `tickMs` — the time between two upload values.
 * - `paused` — holds an upload where it is. Off in the flow; a story that
 *   rests on the uploading board turns it on while it shows.
 */
export const SESSION_INFORMATION_FIXTURES = {
    upload: {
        percents: [
            { overall: 12, files: [18, 16, 14, 12] },
            { overall: 46, files: [69, 61, 52, 44] },
        ],
        failedFile: 2,
        tickMs: 1200,
        paused: false,
    },
    /** Each student's avatar color, following the boards' roster tints in roster order. */
    avatarColors: {
        'iris-calloway': 'purple',
        'mateo-brandt': 'teal',
        'wren-haddad': 'yellow',
        'lena-duarte': 'blue',
        'tobias-kerr': 'green',
    },
};
