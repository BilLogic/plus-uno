/** What earns each milestone badge. The thresholds are proposals until Bill confirms them. */
import { COMPETENCIES } from '../clips/fixtures.js';

const AREAS = [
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

/** The badges for tutoring itself: sessions run, and reflections in on time in a row. */
export const tutoringMilestones = ({ sessions = 0, bestStreak = 0 } = {}) => [
    { id: 'first-session', name: 'First session', done: Math.min(sessions, 1), of: 1, unit: 'sessions' },
    { id: 'many-sessions', name: '25 sessions', done: Math.min(sessions, 25), of: 25, unit: 'sessions' },
    { id: 'hundred-sessions', name: '100 sessions', done: Math.min(sessions, 100), of: 100, unit: 'sessions' },
    { id: 'reflection-streak', name: '5 on time in a row', done: Math.min(bestStreak, 5), of: 5, unit: 'reflections' },
];
