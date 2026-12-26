import { useState } from 'react';

import { NOW } from '../sessions/scheduleFixtures.js';
import { SUPERVISOR_ACCOUNT } from '../tutors/fixtures.js';
import { DECIDED, REQUESTS, STUDENTS } from './studentFixtures.js';
import { useRoster } from './useRoster.jsx';

/**
 * What Students keeps while someone is elsewhere in the app: every decision and
 * half-written reason, the Flags with their Undo, and the open tab. Hold it above
 * the area and pass it to `StudentsPageBody` as `session`. `open.length` is the
 * count on the Sidebar's Students row.
 *
 * @param {object} [options] `defaultTab`, and every option of `useRoster`; the records default to the fixtures'.
 */
export function useStudentsSession({
    students = STUDENTS,
    requests = REQUESTS,
    decided = DECIDED,
    supervisor = SUPERVISOR_ACCOUNT.name,
    now = NOW,
    defaultTab = 'students',
    ...saves
} = {}) {
    const [tab, setTab] = useState(defaultTab);
    const roster = useRoster({ students, requests, decided, supervisor, now, ...saves });
    return { ...roster, tab, setTab };
}

export default useStudentsSession;
