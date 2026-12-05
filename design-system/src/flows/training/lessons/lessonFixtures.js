/**
 * Sample data for Training › Lesson: the one drawn lesson (Using Motivational Strategies),
 * its sections, scenario, student chat, and drawn answer.
 *
 * Plain data only: the LessonView flow and its stories read these values.
 */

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
