/**
 * Canned data only Session information draws; shared session data is in
 * `../fixtures.js`. Nothing here is uploaded: the recording's upload is a
 * timed walk through these values, in memory.
 *
 * - `percents` — the overall upload percent at each tick after a pick, then
 *   the per-file percents shown at that overall percent, in the order of
 *   `REFLECTION_SESSION.recording.files`. 46 overall is the value the boards
 *   draw; 12 is where the boards' picker starts.
 * - `failsAt` — the overall percent at which `failedFile` stops, as the
 *   upload-failed board draws it. The other files keep the percent they had.
 *   Retry finishes the whole upload.
 * - `tickMs` — the time between two upload values.
 */
export const SESSION_INFORMATION_FIXTURES = {
    upload: {
        percents: [
            { overall: 12, files: [18, 16, 14, 12] },
            { overall: 46, files: [69, 61, 52, 44] },
        ],
        failsAt: 46,
        failedFile: 2,
        tickMs: 1200,
    },
};
