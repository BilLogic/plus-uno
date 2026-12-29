/**
 * Reads a recording's analysis file into what the review shows. The file holds
 * the transcript in ten-minute parts, each timed MM:SS from its own start, and
 * the AI's flags with a confidence from 0 to 1.
 */

const secondsOf = (text) => text.split(':').reduce((sum, part) => sum * 60 + Number(part), 0);

/** How sure, in the words the review uses. */
const confidenceWord = (value) => (value >= 0.8 ? 'high' : value >= 0.6 ? 'medium' : 'low');

export const recordingFrom = ({ segmentSeconds, segments, flags }) => ({
    lines: segments.flatMap(({ segment, events }) => {
        const start = (segment - 1) * segmentSeconds;
        return events.map(({ time, until, type, speaker, role, text, answer, marked }) => ({
            at: start + secondsOf(time),
            kind: type,
            ...(until ? { to: start + secondsOf(until) } : {}),
            ...(speaker ? { who: speaker, role } : {}),
            text,
            ...(answer ? { answer } : {}),
            ...(marked === 'wrong' ? { isWrong: true } : {}),
        }));
    }),
    flags: flags.map(({ id, category, severity, confidence, observation, evidence: [{ from, to }] }) => ({
        id,
        area: category,
        severity,
        confidence: confidenceWord(confidence),
        from: secondsOf(from),
        to: secondsOf(to),
        why: observation,
    })),
});
