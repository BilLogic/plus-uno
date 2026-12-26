/** A new tutor's profile: only what PLUS had from their application. */
export const NEW_PROFILE = {
    preferredName: 'Jordan Diaz',
    pronouns: '',
    slackEmail: '',
    otherEmail: '',
    university: 'Carnegie Mellon',
    position: null,
    graduates: null,
    languages: [],
};

/** A profile with every answer in. */
export const FULL_PROFILE = {
    preferredName: 'Jordan Diaz',
    pronouns: 'they/them',
    slackEmail: 'jordan.diaz@example.edu',
    otherEmail: '',
    university: 'Carnegie Mellon',
    position: 'Undergraduate student',
    graduates: 'Spring 2028',
    languages: ['English', 'Spanish'],
};

/** What the tutor can read but not change here. */
export const PROFILE_RECORD = {
    plusEmail: 'jordan.diaz@example.edu',
    clearances: 'Cleared',
    onboarding: '15 of 15 done',
    supervisor: 'Sam R.',
};

export const NEW_PROFILE_RECORD = { ...PROFILE_RECORD, onboarding: '6 of 15 done' };

export const UNIVERSITIES = ['Carnegie Mellon', 'Duquesne', 'Pitt'];
export const POSITIONS = ['Undergraduate student', 'Graduate student', 'Working professional'];
export const GRADUATION_TERMS = ['Fall 2026', 'Spring 2027', 'Fall 2027', 'Spring 2028', 'Fall 2028', 'Spring 2029', 'Fall 2029', 'Spring 2030', 'Later'];
export const LANGUAGES = ['English', 'Spanish', 'Mandarin', 'Arabic', 'French', 'Hindi', 'Portuguese', 'Vietnamese'];
