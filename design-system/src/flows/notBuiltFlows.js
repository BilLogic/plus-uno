/**
 * Flows the Flow map lists as not built: named here with their role, and given no page. The Flows overview shows them
 * under their phase, so a reader sees what is still to come. A Flow leaves this list when its record and page are added.
 * A role in brackets on the map is the role; no bracket means Tutor, and Supervisor inside Admin.
 */
export const NOT_BUILT_FLOWS = [
    { phase: 'Onboarding', name: 'Give or change my research and photo consent', role: 'Tutor' },
    { phase: 'Onboarding', name: 'Complete my profile', role: 'Tutor' },
    { phase: 'Pre-session', name: 'Request more tutors for my session', role: 'Lead tutor' },
    { phase: 'In-session', name: 'Assign students to tutors', role: 'Lead tutor' },
    { phase: 'In-session', name: 'Reassign students when a tutor is missing', role: 'Lead tutor' },
    { phase: 'In-session', name: 'Watch a session as it runs', role: 'Supervisor' },
    { phase: 'Post-session', name: 'Watch a clip', role: 'Tutor' },
    { phase: 'Post-session', name: 'Suggest a clip', role: 'Tutor' },
    { phase: 'Post-session', name: 'Share highlights with a tutor', role: 'Supervisor' },
    { phase: 'Post-session', name: 'Give a tutor feedback and follow up', role: 'Supervisor' },
    { phase: 'Post-session', name: 'Prepare a debrief', role: 'Supervisor' },
    { phase: 'Program Administration', name: 'Approve roster requests', role: 'Supervisor' },
    { phase: 'Program Administration', name: "Check a teacher's roster", role: 'Supervisor' },
    { phase: 'Program Administration', name: 'Update rosters from the school system', role: 'Supervisor' },
    { phase: 'Program Administration', name: 'Resolve duplicate students', role: 'Supervisor' },
    { phase: 'Program Administration', name: 'Add a student by searching first', role: 'Supervisor' },
    { phase: 'Program Administration', name: 'Read research results', role: 'Supervisor' },
];
