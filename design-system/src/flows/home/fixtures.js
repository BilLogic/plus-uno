import { TUTOR } from '../toolkit/fixtures.js';

export { TUTOR };

/** Fixed reference date for the boards: Thursday, Nov 19, 2026. */
export const DEFAULT_DATE = '2026-11-19';

/** Fixed reference time for board 1 (Before the session, 35 min before 3:30 pm): 2:55 pm. */
export const DEFAULT_NOW = '2026-11-19T14:55:00';

/** Fixed time for Starts soon (12 min before 3:30 pm): 3:18 pm. */
export const NOW_STARTS_SOON = '2026-11-19T15:18:00';

/** Fixed time for Starting now (at 3:30 pm). */
export const NOW_STARTING_NOW = '2026-11-19T15:30:00';

/** Fixed time for Live (34 min left before 4:30 pm): 3:56 pm. */
export const NOW_LIVE = '2026-11-19T15:56:00';

/** Fixed time for Ending soon (4 min left before 4:30 pm): 4:26 pm. */
export const NOW_ENDING_SOON = '2026-11-19T16:26:00';

/** Fixed time for Ended (after 4:30 pm): 4:45 pm. */
export const NOW_ENDED = '2026-11-19T16:45:00';

/** Fixed time for Semester over (Friday, Dec 18, 2026): matching its board. */
export const NOW_SEMESTER_OVER = '2026-12-18T14:55:00';

/** Parses Date or ISO string into a Date object; falls back to DEFAULT_NOW. */
export function toDate(val) {
    if (val instanceof Date) return val;
    if (typeof val === 'string' && val.trim()) {
        const d = new Date(val);
        if (!Number.isNaN(d.getTime())) return d;
    }
    return new Date(DEFAULT_NOW);
}

/** Formats date line as drawn on the board (e.g. 'Thursday, Nov 19'). */
export function deriveDateLine(now) {
    const d = toDate(now);
    const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${weekdays[d.getDay()]}, ${months[d.getMonth()]} ${d.getDate()}`;
}

/** Derives time-of-day greeting (e.g. 'Good afternoon, Jordan'). */
export function deriveGreeting(now, name) {
    const firstName = name ? name.split(' ')[0] : '';
    const d = toDate(now);
    const hour = d.getHours();
    let timeGreeting = 'Good afternoon';
    if (hour < 12) timeGreeting = 'Good morning';
    else if (hour >= 17) timeGreeting = 'Good evening';
    return firstName ? `${timeGreeting}, ${firstName}` : timeGreeting;
}

/** Next 5 days tiles for Thu Nov 19. */
export const DEFAULT_NEXT_DAYS = [
    { day: 'Thu 19', time: '3:30', status: 'Today', isToday: true },
    { day: 'Fri 20', time: '2:15', status: 'Canceled', isCanceled: true },
    { day: 'Mon 23', time: '1:45', status: 'Okafor' },
    { day: 'Tue 24', time: '3:30', status: 'Whitaker' },
    { day: 'Wed 25', time: '—', status: 'Free', isFree: true },
];

/** Default session fixture: Lincoln Middle, Ms. Whitaker, 3:30 to 4:30. */
export const HOME_SESSION_DEFAULT = {
    id: 'lincoln-middle-thu-nov-19',
    school: 'Lincoln Middle',
    teacher: 'Ms. Whitaker',
    date: '2026-11-19',
    dateLabel: 'Thursday, Nov 19',
    time: '3:30 to 4:30',
    startTime: '15:30',
    endTime: '16:30',
    days: DEFAULT_NEXT_DAYS,
};

/** Two sessions today fixture: Alvarez at 1:40, Whitaker at 3:30. */
export const HOME_SESSION_TWO_SESSIONS = {
    id: 'lincoln-middle-thu-nov-19-two',
    school: 'Lincoln Middle',
    teacher: 'Ms. Whitaker',
    date: '2026-11-19',
    dateLabel: 'Thursday, Nov 19',
    time: '3:30 to 4:30',
    startTime: '15:30',
    endTime: '16:30',
    sessions: [
        { id: 'alvarez', teacher: 'Alvarez', startTime: '13:40', endTime: '14:40', time: '1:40 to 2:40' },
        { id: 'whitaker', teacher: 'Ms. Whitaker', startTime: '15:30', endTime: '16:30', time: '3:30 to 4:30', isSelected: true },
    ],
    days: [
        { day: 'Thu 19', time: '1:40 +1', status: 'Today', isToday: true },
        { day: 'Fri 20', time: '2:15', status: 'Canceled', isCanceled: true },
        { day: 'Mon 23', time: '1:45', status: 'Okafor' },
        { day: 'Tue 24', time: '3:30', status: 'Whitaker' },
        { day: 'Wed 25', time: '—', status: 'Free', isFree: true },
    ],
};

/** Free day fixture: next session on Monday, Nov 23. */
export const HOME_SESSION_FREE_DAY = {
    id: 'westview-mon-nov-23',
    school: 'Westview K-8',
    teacher: 'Mr. Okafor',
    date: '2026-11-23',
    dateLabel: 'Monday, Nov 23',
    time: '1:45 to 2:45',
    startTime: '13:45',
    endTime: '14:45',
    isFreeDay: true,
    countdown: 'in 4 days',
    days: [
        { day: 'Thu 19', time: '—', status: 'Free', isToday: true, isFree: true },
        { day: 'Fri 20', time: '2:15', status: 'Canceled', isCanceled: true },
        { day: 'Mon 23', time: '1:45', status: 'Okafor' },
        { day: 'Tue 24', time: '3:30', status: 'Whitaker' },
        { day: 'Wed 25', time: '—', status: 'Free', isFree: true },
    ],
};

/** Today canceled fixture: next session Friday, Nov 20. */
export const HOME_SESSION_TODAY_CANCELED = {
    id: 'westview-fri-nov-20',
    school: 'Westview K-8',
    teacher: 'Mr. Okafor',
    date: '2026-11-20',
    dateLabel: 'Friday, Nov 20',
    time: '2:15 to 3:15',
    startTime: '14:15',
    endTime: '15:15',
    isTodayCanceled: true,
    countdown: 'tomorrow',
    days: [
        { day: 'Thu 19', time: '3:30', status: 'Canceled', isToday: true, isCanceled: true },
        { day: 'Fri 20', time: '2:15', status: 'Okafor' },
        { day: 'Mon 23', time: '1:45', status: 'Okafor' },
        { day: 'Tue 24', time: '3:30', status: 'Whitaker' },
        { day: 'Wed 25', time: '—', status: 'Free', isFree: true },
    ],
};

/** Semester over fixture: winter break. */
export const HOME_SESSION_SEMESTER_OVER = {
    id: 'semester-over',
    date: '2026-12-18',
    dateLabel: 'Friday, Dec 18 · Winter break',
    isSemesterOver: true,
    countdown: 'No session',
    subtext: 'Spring sign-up shows here when it opens in January.',
    days: [
        { day: 'Fri 18', time: 'Break', status: 'Today', isToday: true },
        { day: 'Mon 21', time: 'Break', status: 'Break' },
        { day: 'Tue 22', time: 'Break', status: 'Break' },
        { day: 'Wed 23', time: 'Break', status: 'Break' },
        { day: 'Thu 24', time: 'Break', status: 'Break' },
    ],
};
