/** What earns each milestone badge. */
import { COMPETENCIES } from '../clips/fixtures.js';

export const AREAS = [
    { id: 'social-emotional', subject: 'social-emotional', name: 'Social-emotional' },
    { id: 'relationships', subject: 'relationship', name: 'Relationship' },
    { id: 'mastering-content', subject: 'mastering-content', name: 'Mastering content' },
    { id: 'advocacy', subject: 'advocacy', name: 'Advocacy' },
    { id: 'technology-tools', subject: 'technology-tools', name: 'Technology tools' },
];

/** One badge per competency area: every lesson in it done. */
export const areaMilestones = (lessons) => AREAS.map(({ id, subject, name }) => {
    const groups = COMPETENCIES.filter((c) => c.subject === subject).map((c) => c.id);
    const inArea = lessons.filter((lesson) => groups.includes(lesson.groupId));
    return { id, name, done: inArea.filter((l) => l.status === 'done').length, of: inArea.length, unit: 'lessons' };
}).filter((area) => area.of > 0);

/**
 * Badges for the moments that say who a tutor is becoming. Each has a nickname
 * and, under it, the plain `meaning`. Each one is earned
 * by something the app records; `toEarn` says what that is, and `happened`
 * (from the tutor's history) says when and how it did.
 *
 * Two have rules of their own:
 * - Grew from feedback is earned only when a person confirms the tutor acted
 *   on a suggestion, such as a supervisor marking the follow-up done. The AI's
 *   read of a transcript can suggest it but never awards it, so `tookAdvice`
 *   counts only with a `confirmedBy`.
 * - Helped reach a goal goes to every tutor who worked with the student on
 *   that goal, not to one of them, so its words say the tutor helped.
 */
const MOMENTS = [
    { id: 'first-session', key: 'firstSession', name: 'Mic Check', meaning: 'Showed up', toEarn: 'Tutor your first session' },
    { id: 'stepped-in', key: 'firstFillIn', name: 'Short Notice', meaning: 'Stepped in', toEarn: 'Fill in for another tutor' },
    { id: 'grew-from-feedback', key: 'tookAdvice', name: 'Freshly Sharpened', meaning: 'Grew from feedback', toEarn: 'A supervisor confirms you tried a suggestion' },
    { id: 'goal-reached', key: 'goalReached', name: 'On Belay', meaning: 'Helped reach a goal', toEarn: 'Help a student reach a goal you worked on together' },
    // Only lead tutors can lead a session, so nobody else is shown it as something to earn.
    { id: 'led-the-room', key: 'firstLed', name: 'Air Traffic', meaning: 'Led the room', isHiddenUntilEarned: true },
];

export const tutoringMilestones = (history = {}) => {
    const sessions = history.sessions ?? 0;
    const { tookAdvice } = history;
    const happened = {
        ...history,
        tookAdvice: tookAdvice?.confirmedBy ? `${tookAdvice.confirmedBy} confirmed ${tookAdvice.what}` : undefined,
    };
    const moments = MOMENTS
        .filter(({ key, isHiddenUntilEarned }) => happened[key] || !isHiddenUntilEarned)
        .map(({ id, key, name, meaning, toEarn }) => ({ id, name, meaning, done: happened[key] ? 1 : 0, of: 1, note: happened[key] ?? toEarn }));
    // The one count kept: at 100 the number itself means something.
    const hundred = { id: 'hundred-sessions', name: 'Long Haul', meaning: '100 sessions', done: Math.min(sessions, 100), of: 100, unit: 'sessions' };
    return [...moments, hundred];
};
