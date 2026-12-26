/**
 * Flows the Flow map lists as not built: named here with their role, and given no page. The Flows overview shows them
 * under their phase, so a reader sees what is still to come. A Flow leaves this list when its record and page are added.
 * A role in brackets on the map is the role; no bracket means Tutor, and Supervisor inside Admin.
 */
export const NOT_BUILT_FLOWS = [
    { phase: 'Onboarding', name: 'Give or change my research and photo consent', role: 'Tutor' },
    { phase: 'Post-session', name: 'Watch a clip', role: 'Tutor' },
    { phase: 'Post-session', name: 'Suggest a clip', role: 'Tutor' },
];
