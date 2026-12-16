/**
 * Sample data for Training › Lesson: the one drawn lesson (Using Motivational Strategies),
 * its sections, scenario, student chat, and drawn answer.
 *
 * Plain data only: the LessonView flow and its stories read these values.
 */

import { LESSONS_27 } from './fixtures.js';

const PROMPTING_LESSON = LESSONS_27.find((lesson) => lesson.id === 'prompting-students-to-explain');

export const MOTIVATIONAL_STRATEGIES_SECTIONS = [
    { id: 'why-motivation-dips', title: 'Why motivation dips', done: true },
    { id: 'value-and-expectancy', title: 'Value and expectancy', done: true },
    { id: 'try-it-why-do-we-even-need-this', title: 'Try it: “Why do we even need this?”', done: false },
    { id: 'try-it-a-student-who-gives-up', title: 'Try it: a student who gives up', done: false },
    { id: 'wrap-up', title: 'Wrap-up', done: false },
];

export const DRAWN_QUESTION = {
    id: 'question-1',
    sectionMeta: 'Section 3 of 5 · question 1 of 3',
    sectionTitle: 'Try it: “Why do we even need this?”',
    scenario: 'Kiera has been quiet for ten minutes. Then she types in chat:',
    student: {
        name: 'Kiera',
        grade: 'Grade 7',
        medium: 'chat',
        line: 'why do we even need fractions, I’m never using this',
    },
    title: 'What would you say to Kiera?',
};

export const DRAWN_ANSWER = 'Fair question! Fractions show up when you split a pizza or double a recipe. Want to try this one with your favorite recipe and see if it works?';

export const SHORT_ANSWER = 'ok';

export const DRAWN_LESSON = {
    id: 'using-motivational-strategies',
    title: 'Using Motivational Strategies',
    sections: MOTIVATIONAL_STRATEGIES_SECTIONS,
    currentSectionId: 'try-it-why-do-we-even-need-this',
};

export const DRAWN_FEEDBACK_1 = {
    count: 'Feedback 1 of 3',
    whatYouDidWell: 'You took her question seriously and tied fractions to something she does, which raises how much the task matters to her.',
    tryNextTime: 'Let her choose the example, so the reason to learn is hers, not yours.',
    forExample: '“Pick one: pizza slices or your playlist. You choose, and we’ll find the fractions in it.”',
};

export const DRAWN_FEEDBACK_3 = {
    count: 'Feedback 3 of 3',
    whatYouDidWell: 'She picks the example now, so the reason to learn is hers.',
    tryNextTime: 'Right after she picks, name a step she can finish in two minutes.',
    forExample: '“Great, playlist. Let’s find what fraction of it is rap. Two minutes, go.”',
};

export const REVISED_ANSWER = 'That’s a fair question. Pick one: pizza slices or your playlist? You choose, and we’ll find the fractions in it together.';

export const DONE_LESSON_SECTIONS = [
    { id: 'why-motivation-dips', title: 'Why motivation dips', done: true },
    { id: 'value-and-expectancy', title: 'Value and expectancy', done: true },
    { id: 'try-it-why-do-we-even-need-this', title: 'Try it: “Why do we even need this?”', done: true },
    { id: 'try-it-a-student-who-gives-up', title: 'Try it: a student who gives up', done: true },
    { id: 'wrap-up', title: 'Wrap-up', done: true },
];

export const DRAWN_DONE_LESSON = {
    id: 'using-motivational-strategies',
    title: 'Using Motivational Strategies',
    sections: DONE_LESSON_SECTIONS,
    currentSectionId: 'try-it-why-do-we-even-need-this',
};

export const DRAWN_CHECK_YOURSELF_QUESTION = {
    id: 'question-2',
    kind: 'check-yourself',
    sectionMeta: 'Section 3 of 5 · question 2 of 3',
    sectionTitle: 'Try it: “Why do we even need this?”',
    scenario: 'Kiera has been quiet for ten minutes. Then she types in chat:',
    student: {
        name: 'Kiera',
        grade: 'Grade 7',
        medium: 'chat',
        line: 'why do we even need fractions, I’m never using this',
    },
    title: 'Which reply would most raise Kiera’s belief that she can succeed?',
    options: [
        {
            value: '“Let’s do the first step together, then you try the next one.”',
            label: '“Let’s do the first step together, then you try the next one.”',
        },
        {
            value: '“This is easy, you’ll get it.”',
            label: '“This is easy, you’ll get it.”',
        },
        {
            value: '“Let’s skip fractions for today.”',
            label: '“Let’s skip fractions for today.”',
        },
    ],
    correctValue: '“Let’s do the first step together, then you try the next one.”',
    modelAnswer: 'Right. A small step she can finish raises her expectancy of success.',
};

export const DRAWN_CHECK_YOURSELF_ANSWER = '“Let’s do the first step together, then you try the next one.”';

// This lesson has no content of its own drawn yet and stands on the drawn lesson's sections until it does.
export const DRAWN_PROMPTING_LESSON = {
    ...DRAWN_LESSON,
    id: PROMPTING_LESSON.id,
    title: PROMPTING_LESSON.title,
    sections: MOTIVATIONAL_STRATEGIES_SECTIONS.map((section) => ({ ...section, done: false })),
    currentSectionId: MOTIVATIONAL_STRATEGIES_SECTIONS[0].id,
};

export const JOURNEY_LESSON_CONTENT = {
    'using-motivational-strategies': {
        lesson: DRAWN_LESSON,
        questions: {
            'try-it-why-do-we-even-need-this': DRAWN_QUESTION,
        },
        doneFeedback: DRAWN_FEEDBACK_1,
        doneRating: 'helpful',
    },
    'prompting-students-to-explain': {
        lesson: DRAWN_PROMPTING_LESSON,
        questions: {
            'try-it-why-do-we-even-need-this': DRAWN_QUESTION,
        },
        doneFeedback: DRAWN_FEEDBACK_1,
        doneRating: 'helpful',
    },
};




