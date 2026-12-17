/**
 * Sample data for Training › Lessons: the 27-lesson catalog across 8 skill
 * groups, and the presets for each drawn board. Every name and detail matches
 * the boards and screenshots.
 *
 * Plain data only: the Lessons page and its flow pieces read these values.
 */

import { lessonBanner } from './lessonBanners';

export const TUTOR = { id: 'jordan-diaz', name: 'Jordan Diaz', role: 'Tutor' };
export const ANA_SOTO = { id: 'ana-soto', name: 'Ana Soto', role: 'Tutor' };
export const MALIK_REED = { id: 'malik-reed', name: 'Malik Reed', role: 'Tutor' };

/** Default notification and sidebar lesson counts for fixtures. */
export const INBOX_COUNT = 3;
export const LESSONS_COUNT = 2;

/** The 8 skill groups in the catalog, each with its character and tagline. */
export const SKILL_GROUPS = [
    {
        id: 'motivation-to-learn',
        title: 'Motivation to Learn',
        tagline: 'Students who want to learn keep going after a mistake.',
        character: 'social-emotional',
        color: 'orange',
        clipHref: '#clips-motivation-to-learn',
    },
    {
        id: 'build-relationships',
        title: 'Build Relationships',
        tagline: 'Students learn more from a tutor they trust.',
        character: 'relationships',
        color: 'magenta',
        clipHref: '#clips-build-relationships',
    },
    {
        id: 'understand-content',
        title: 'Understand Content',
        tagline: 'Know what a student understands before you move on.',
        character: 'mastering-content',
        color: 'teal',
        clipHref: '#clips-understand-content',
    },
    {
        id: 'understand-bias',
        title: 'Understand Bias',
        tagline: 'Everyone has biases; noticing them changes how you teach.',
        character: 'advocacy',
        color: 'lime',
        clipHref: '#clips-understand-bias',
    },
    {
        id: 'be-respectful-of-differences',
        title: 'Be Respectful of Differences',
        tagline: 'Respect for who students are keeps them in the room.',
        character: 'advocacy',
        color: 'lime',
        clipHref: '#clips-be-respectful-of-differences',
    },
    {
        id: 'manage-and-understand-feelings',
        title: 'Manage and Understand Feelings',
        tagline: 'Feelings about math shape how students try.',
        character: 'social-emotional',
        color: 'orange',
        clipHref: '#clips-manage-and-understand-feelings',
    },
    {
        id: 'stay-organized',
        title: 'Stay Organized',
        tagline: 'A well-run session leaves time for the hard part.',
        character: 'technology',
        color: 'brown',
        clipHref: '#clips-stay-organized',
    },
    {
        id: 'understand-math-content',
        title: 'Understand Math Content',
        tagline: 'Precise words help students think precisely.',
        character: 'mastering-content',
        color: 'teal',
        clipHref: '#clips-understand-math-content',
    },
];

/**
 * The 27 lessons in the catalog, in the order the Lessons board draws them.
 * `status` is 'done', 'in-progress', 'onboarding' or null.
 */
const CATALOG = [
    // Motivation to Learn (6)
    {
        id: 'reacting-to-errors',
        title: 'Reacting to Errors',
        groupId: 'motivation-to-learn',
        length: '15 min',
        minutes: 15,
        hasAi: true,
        status: null,
    },
    {
        id: 'supporting-a-growth-mindset',
        title: 'Supporting a Growth Mindset',
        groupId: 'motivation-to-learn',
        length: '13 min',
        minutes: 13,
        hasAi: true,
        status: 'done',
    },
    {
        id: 'using-motivational-strategies',
        title: 'Using Motivational Strategies',
        groupId: 'motivation-to-learn',
        length: '14 min',
        minutes: 14,
        hasAi: true,
        status: 'done',
    },
    {
        id: 'giving-effective-praise',
        title: 'Giving Effective Praise',
        groupId: 'motivation-to-learn',
        length: '15 min',
        minutes: 15,
        hasAi: true,
        status: 'done',
    },
    {
        id: 'reacting-to-errors-2',
        title: 'Reacting to Errors (2.0)',
        groupId: 'motivation-to-learn',
        length: '15 min',
        minutes: 15,
        hasAi: true,
        status: 'done',
    },
    {
        id: 'giving-effective-praise-2',
        title: 'Giving Effective Praise (2.0)',
        groupId: 'motivation-to-learn',
        length: '15 min',
        minutes: 15,
        hasAi: true,
        status: 'done',
    },

    // Build Relationships (4)
    {
        id: 'getting-to-know-students',
        title: 'Getting to Know Students',
        groupId: 'build-relationships',
        length: '14 min',
        minutes: 14,
        hasAi: false,
        status: 'done',
    },
    {
        id: 'establishing-norms',
        title: 'Establishing Norms',
        groupId: 'build-relationships',
        length: '12 min',
        minutes: 12,
        hasAi: false,
        status: 'done',
    },
    {
        id: 'engaging-caregivers-families',
        title: 'Engaging Caregivers & Families',
        groupId: 'build-relationships',
        length: '16 min',
        minutes: 16,
        hasAi: false,
        status: null,
    },
    {
        id: 'generating-trust',
        title: 'Generating Trust',
        groupId: 'build-relationships',
        length: '10 min',
        minutes: 10,
        hasAi: false,
        status: 'done',
    },

    // Understand Content (7)
    {
        id: 'determining-what-students-know',
        title: 'Determining What Students Know',
        groupId: 'understand-content',
        length: '12 min',
        minutes: 12,
        hasAi: true,
        status: null,
    },
    {
        id: 'adjusting-task-difficulty',
        title: 'Adjusting Task Difficulty',
        groupId: 'understand-content',
        length: '14 min',
        minutes: 14,
        hasAi: false,
        status: 'done',
    },
    {
        id: 'ensuring-conceptual-understanding',
        title: 'Ensuring Conceptual Understanding',
        groupId: 'understand-content',
        length: '15 min',
        minutes: 15,
        hasAi: false,
        status: 'done',
    },
    {
        id: 'affirming-students-correct-attempt',
        title: 'Affirming Student’s Correct Attempt',
        groupId: 'understand-content',
        length: '13 min',
        minutes: 13,
        hasAi: false,
        status: null,
    },
    {
        id: 'prompting-students-to-explain',
        title: 'Prompting Students to Explain',
        groupId: 'understand-content',
        length: '12 min',
        minutes: 12,
        hasAi: false,
        status: null,
    },
    {
        id: 'asking-questions-to-guide-thinking',
        title: 'Asking Questions to Guide Thinking',
        groupId: 'understand-content',
        length: '12 min',
        minutes: 12,
        hasAi: false,
        status: null,
    },
    {
        id: 'determining-what-students-know-2',
        title: 'Determining What Students Know (2.0)',
        groupId: 'understand-content',
        length: '12 min',
        minutes: 12,
        hasAi: true,
        status: null,
    },

    // Understand Bias (4)
    {
        id: 'providing-feedback-to-build-trust',
        title: 'Providing Feedback to Build Trust',
        groupId: 'understand-bias',
        length: '14 min',
        minutes: 14,
        hasAi: false,
        status: null,
    },
    {
        id: 'exploring-implicit-bias',
        title: 'Exploring Implicit Bias',
        groupId: 'understand-bias',
        length: '11 min',
        minutes: 11,
        hasAi: true,
        status: 'done',
    },
    {
        id: 'avoiding-unconscious-assumptions',
        title: 'Avoiding Unconscious Assumptions',
        groupId: 'understand-bias',
        length: '11 min',
        minutes: 11,
        hasAi: true,
        status: 'done',
    },
    {
        id: 'helping-students-manage-inequity',
        title: 'Helping Students Manage Inequity',
        groupId: 'understand-bias',
        length: '14 min',
        minutes: 14,
        hasAi: true,
        status: 'done',
    },

    // Be Respectful of Differences (3)
    {
        id: 'building-cultural-competence',
        title: 'Building Cultural Competence',
        groupId: 'be-respectful-of-differences',
        length: '11 min',
        minutes: 11,
        hasAi: true,
        status: 'done',
    },
    {
        id: 'narrowing-opportunity-gaps',
        title: 'Narrowing Opportunity Gaps',
        groupId: 'be-respectful-of-differences',
        length: '14 min',
        minutes: 14,
        hasAi: true,
        status: 'done',
    },
    {
        id: 'addressing-microaggressions',
        title: 'Addressing Microaggressions',
        groupId: 'be-respectful-of-differences',
        length: '11 min',
        minutes: 11,
        hasAi: true,
        status: 'done',
    },

    // Manage and Understand Feelings (1)
    {
        id: 'responding-to-negative-self-talk',
        title: 'Responding to Negative Self-Talk',
        groupId: 'manage-and-understand-feelings',
        length: '15 min',
        minutes: 15,
        hasAi: true,
        status: 'in-progress',
        progress: 40,
        timeLeft: 'about 9 min left',
        source: 'From your November feedback',
    },

    // Stay Organized (1)
    {
        id: 'managing-time-effectively',
        title: 'Managing Time Effectively',
        groupId: 'stay-organized',
        length: '13 min',
        minutes: 13,
        hasAi: false,
        status: 'done',
    },

    // Understand Math Content (1)
    {
        id: 'using-math-vocabulary',
        title: 'Using Math Vocabulary',
        groupId: 'understand-math-content',
        length: '12 min',
        minutes: 12,
        hasAi: true,
        status: 'done',
    },
];

/** The catalog with each lesson's card banner, where one exists. */
export const LESSONS_27 = CATALOG.map((lesson) => ({ ...lesson, banner: lessonBanner(lesson.id) }));

/** Presets for board: Lessons (returning tutor, Jordan Diaz) */
export const RETURNING_LESSONS = LESSONS_27;
export const RETURNING_ASSIGNED = [
    {
        id: 'asking-questions-to-guide-thinking',
        title: 'Asking Questions to Guide Thinking',
        details: 'Assigned by Sam R. · Nov 17',
        length: '12 min',
        minutes: 12,
        hasAi: false,
    },
];

/** Presets for board: Many lessons assigned (16 assigned) */
export const ASSIGNED_16_ASSIGNED = [
    {
        id: 'reacting-to-errors-2',
        title: 'Reacting to Errors (2.0)',
        details: 'Assigned by Sam R. · Oct 5',
        source: 'Assigned by Sam R. · Oct 5',
        length: '15 min',
        minutes: 15,
        hasAi: true,
    },
    {
        id: 'giving-effective-praise-2',
        title: 'Giving Effective Praise (2.0)',
        details: 'Assigned by Sam R. · Oct 5',
        source: 'Assigned by Sam R. · Oct 5',
        length: '15 min',
        minutes: 15,
        hasAi: true,
    },
    {
        id: 'adjusting-task-difficulty',
        title: 'Adjusting Task Difficulty',
        details: 'Assigned by Sam R. · Oct 5',
        source: 'Assigned by Sam R. · Oct 5',
        length: '14 min',
        minutes: 14,
        hasAi: false,
    },
    {
        id: 'narrowing-opportunity-gaps',
        title: 'Narrowing Opportunity Gaps',
        details: 'Assigned by Sam R. · Oct 5',
        source: 'Assigned by Sam R. · Oct 5',
        length: '14 min',
        minutes: 14,
        hasAi: true,
    },
    {
        id: 'addressing-microaggressions',
        title: 'Addressing Microaggressions',
        details: 'Assigned by Sam R. · Oct 5',
        source: 'Assigned by Sam R. · Oct 5',
        length: '11 min',
        minutes: 11,
        hasAi: true,
    },
    {
        id: 'building-cultural-competence',
        title: 'Building Cultural Competence',
        details: 'Assigned by Sam R. · Oct 5',
        source: 'Assigned by Sam R. · Oct 5',
        length: '11 min',
        minutes: 11,
        hasAi: true,
    },
    {
        id: 'exploring-implicit-bias',
        title: 'Exploring Implicit Bias',
        details: 'Assigned by Sam R. · Oct 5',
        source: 'Assigned by Sam R. · Oct 5',
        length: '11 min',
        minutes: 11,
        hasAi: true,
    },
    {
        id: 'avoiding-unconscious-assumptions',
        title: 'Avoiding Unconscious Assumptions',
        details: 'Assigned by Sam R. · Oct 5',
        source: 'Assigned by Sam R. · Oct 5',
        length: '11 min',
        minutes: 11,
        hasAi: true,
    },
    {
        id: 'helping-students-manage-inequity',
        title: 'Helping Students Manage Inequity',
        details: 'Assigned by Sam R. · Oct 5',
        source: 'Assigned by Sam R. · Oct 5',
        length: '14 min',
        minutes: 14,
        hasAi: true,
    },
    {
        id: 'providing-feedback-to-build-trust',
        title: 'Providing Feedback to Build Trust',
        details: 'Assigned by Sam R. · Oct 5',
        source: 'Assigned by Sam R. · Oct 5',
        length: '14 min',
        minutes: 14,
        hasAi: false,
    },
    {
        id: 'determining-what-students-know',
        title: 'Determining What Students Know',
        details: 'Assigned by Sam R. · Oct 5',
        source: 'Assigned by Sam R. · Oct 5',
        length: '12 min',
        minutes: 12,
        hasAi: true,
    },
    {
        id: 'determining-what-students-know-2',
        title: 'Determining What Students Know (2.0)',
        details: 'Assigned by Sam R. · Oct 5',
        source: 'Assigned by Sam R. · Oct 5',
        length: '12 min',
        minutes: 12,
        hasAi: true,
    },
    {
        id: 'prompting-students-to-explain',
        title: 'Prompting Students to Explain',
        details: 'Assigned by Sam R. · Oct 5',
        source: 'Assigned by Sam R. · Oct 5',
        length: '12 min',
        minutes: 12,
        hasAi: false,
    },
    {
        id: 'affirming-students-correct-attempt',
        title: 'Affirming Student’s Correct Attempt',
        details: 'Assigned by Sam R. · Oct 5',
        source: 'Assigned by Sam R. · Oct 5',
        length: '13 min',
        minutes: 13,
        hasAi: false,
    },
    {
        id: 'ensuring-conceptual-understanding',
        title: 'Ensuring Conceptual Understanding',
        details: 'Assigned by Sam R. · Oct 5',
        source: 'Assigned by Sam R. · Oct 5',
        length: '15 min',
        minutes: 15,
        hasAi: false,
    },
    {
        id: 'engaging-caregivers-families',
        title: 'Engaging Caregivers & Families',
        details: 'Assigned by Sam R. · Oct 5',
        source: 'Assigned by Sam R. · Oct 5',
        length: '16 min',
        minutes: 16,
        hasAi: false,
    },
];

export const ASSIGNED_16_LESSONS = LESSONS_27.map((lesson) => {
    // 5 done in this board: Building Cultural Competence, Using Motivational Strategies, Getting to Know Students, Establishing Norms, Generating Trust
    const doneIds = [
        'building-cultural-competence',
        'using-motivational-strategies',
        'getting-to-know-students',
        'establishing-norms',
        'generating-trust',
    ];
    return {
        ...lesson,
        status: doneIds.includes(lesson.id) ? 'done' : null,
        progress: undefined,
        timeLeft: undefined,
        source: undefined,
    };
});

/** Presets for board: First visit (Ana Soto) */
export const FIRST_VISIT_ASSIGNED = [
    {
        id: 'using-motivational-strategies',
        title: 'Using Motivational Strategies',
        eyebrow: 'Onboarding lesson 3 of 5',
        details: 'Onboarding lesson 3 of 5',
        source: 'Required before you sign up for sessions',
        length: '14 min',
        minutes: 14,
        hasAi: true,
        isOnboarding: true,
    },
    {
        id: 'building-cultural-competence',
        title: 'Building Cultural Competence',
        eyebrow: 'Onboarding lesson 4 of 5',
        details: 'Onboarding lesson 4 of 5',
        length: '11 min',
        minutes: 11,
        hasAi: true,
        isOnboarding: true,
    },
    {
        id: 'generating-trust',
        title: 'Generating Trust',
        eyebrow: 'Onboarding lesson 5 of 5',
        details: 'Onboarding lesson 5 of 5',
        length: '10 min',
        minutes: 10,
        hasAi: false,
        isOnboarding: true,
    },
];

export const FIRST_VISIT_LESSONS = LESSONS_27.map((lesson) => {
    // 2 done on first visit: e.g. Getting to Know Students, Establishing Norms
    const doneIds = ['getting-to-know-students', 'establishing-norms'];
    const onboardingIds = ['using-motivational-strategies', 'building-cultural-competence', 'generating-trust'];
    return {
        ...lesson,
        status: doneIds.includes(lesson.id) ? 'done' : onboardingIds.includes(lesson.id) ? 'onboarding' : null,
        progress: undefined,
        timeLeft: undefined,
        source: undefined,
    };
});

/** Presets for board: Nothing assigned (Jordan Diaz caught up) */
export const CAUGHT_UP_LESSONS = LESSONS_27.map((lesson) => {
    const doneIds = [
        'building-cultural-competence',
        'using-motivational-strategies',
        'getting-to-know-students',
        'establishing-norms',
        'generating-trust',
    ];
    return {
        ...lesson,
        status: doneIds.includes(lesson.id) ? 'done' : null,
        progress: undefined,
        timeLeft: undefined,
        source: undefined,
    };
});
export const CAUGHT_UP_ASSIGNED = [];

/** Presets for board: Every lesson done */
export const ALL_DONE_LESSONS = LESSONS_27.map((lesson) => ({
    ...lesson,
    status: 'done',
    progress: undefined,
    timeLeft: undefined,
    source: undefined,
}));
export const ALL_DONE_ASSIGNED = [];

/** Presets for board: Lesson complete (with success Flag) */
export const COMPLETE_ASSIGNED = [
    {
        id: 'asking-questions-to-guide-thinking',
        title: 'Asking Questions to Guide Thinking',
        details: 'Assigned by Sam R. · Nov 17',
        source: 'Assigned by Sam R. · Nov 17',
        length: '12 min',
        minutes: 12,
        hasAi: false,
    },
];
export const COMPLETE_LESSONS = LESSONS_27.map((lesson) => {
    // 19 done (the 18 from RETURNING plus responding-to-negative-self-talk completed)
    if (lesson.id === 'responding-to-negative-self-talk') {
        return {
            ...lesson,
            status: 'done',
            progress: undefined,
            timeLeft: undefined,
            source: undefined,
        };
    }
    return lesson;
});

/** Presets for the Lessons journey flow: top card is Using Motivational Strategies in progress */
export const JOURNEY_LESSONS = LESSONS_27.map((lesson) => {
    if (lesson.id === 'using-motivational-strategies') {
        return {
            ...lesson,
            status: 'in-progress',
            progress: 40,
            timeLeft: 'about 9 min left',
            source: 'From your November feedback',
        };
    }
    if (lesson.id === 'responding-to-negative-self-talk') {
        return {
            ...lesson,
            status: 'done',
            progress: undefined,
            timeLeft: undefined,
            source: undefined,
        };
    }
    return lesson;
});
export const JOURNEY_ASSIGNED = RETURNING_ASSIGNED;

/** Presets for the Lessons journey flow with Using Motivational Strategies completed and idle */
export const JOURNEY_DONE_LESSONS = JOURNEY_LESSONS.map((lesson) => {
    if (lesson.id === 'using-motivational-strategies') {
        return {
            ...lesson,
            status: 'done',
            progress: undefined,
            timeLeft: undefined,
            source: undefined,
        };
    }
    return lesson;
});

