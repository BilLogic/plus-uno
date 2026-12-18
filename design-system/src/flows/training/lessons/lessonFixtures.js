/**
 * Sample data for Training › Lesson: the drawn lesson (Using Motivational Strategies),
 * its sections, scenario, student chat, and drawn answer, and the sections and questions
 * of Prompting Students to Explain.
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

/*
 * Prompting Students to Explain: the lesson's own sections, scenarios and questions, in the lesson's own words.
 * Left out because the Lesson view has no place for them: the warm-up ratings, the attention check, the
 * agree-or-disagree scale (and the open question that follows it), the whiteboard image of the worked example,
 * and the closing feedback survey.
 */
const PROMPTING_SECTION_COUNT = 13;

const promptingMeta = (index) => `Section ${index} of ${PROMPTING_SECTION_COUNT}`;

const JAKE_SCENARIO = 'You are tutoring a student named Jake, who is struggling with solving multi-step linear equations. He is looking at the problem 4(x - 2) = 4 and is completely stuck. He says, “I don’t even know where to start.” Recognizing he needs a concrete model, you decide to provide a worked example. After you finish, Jake nods and says:';
const JAKE = { name: 'Jake', line: 'Oh, okay. I see.' };

const AHAN_SCENARIO = 'You are tutoring Ahan on adding fractions with unlike denominators. He tries to solve 1/4 + 1/2 by adding across the numerators and denominators, getting 2/6. You identify this as a common conceptual misunderstanding. To help him, you draw a worked example using visual models. You first illustrate 1/4 of a pizza, then 2/4, then the summation of 3/4. Ahan says:';
const AHAN = { name: 'Ahan', line: 'Oh, I get it now. The answer is 3/4.' };

const choices = (labels) => labels.map((label) => ({ value: label, label }));

const JAKE_BEST = '“Jake, can you explain to me the reasoning behind each step in the example? I’d like to hear your thoughts.”';
const AHAN_BEST = 'It’s great that you got that question right! It’s also important to understand why it’s right. What did you do differently to get to 3/4?';
const AHAN_RATIONALE = 'Encouraging the student to explain their process supports them in reflecting and reinforcing their understanding.';

export const PROMPTING_SECTIONS = [
    {
        id: 'introduction',
        title: 'Introduction',
        meta: promptingMeta(1),
        done: false,
        reading: 'When tutors prompt students to explain their thinking, students don’t just “do” math — they learn math more deeply. Research shows that when tutors prompt students to explain their thoughts it helps build conceptual understanding.',
    },
    { id: 'scenario-1-say', title: 'Scenario 1, question 1', done: false },
    { id: 'scenario-1-best', title: 'Scenario 1, question 2', done: false },
    { id: 'scenario-1-why', title: 'Scenario 1, question 3', done: false },
    { id: 'scenario-1-rationale', title: 'Scenario 1, question 4', done: false },
    {
        id: 'learning-objectives',
        title: 'Learning objectives',
        meta: promptingMeta(6),
        done: false,
        reading: 'Upon completion you will be able to: Use open-ended prompts that invite students to explain their thinking. Guide students who give incomplete or incorrect explanations. Reflect on how explanation prompts improve learning.',
    },
    {
        id: 'research-says',
        title: 'Research says',
        meta: promptingMeta(7),
        done: false,
        reading: 'Research shows that when students explain their thinking, they learn more. This is because it helps them think about their own thinking — a process called metacognition. When students explain their thought process it helps them catch mistakes, better understand what they know, and strengthen their learning (Chi et al., 1994; Rittle-Johnson et al., 2017). In the scenario above, the most effective strategy is: “Jake, can you explain to me the reasoning behind each step in the example? I’d like to hear your thoughts.” This type of question shows the student that you care about their reasoning, not just whether they got the correct answer. It invites them to talk through their steps, which helps them clarify their own thinking while giving you a window into their understanding. Recent evidence reinforces this approach: Wang et al. (2024) found that tutors who prompted students to explain used higher-quality instructional strategies and their students were significantly more likely to master topics. Notably, less-experienced tutors saw the greatest gains, with their students improving mastery rates by up to 9 percentage points. When you ask students to explain their thinking, keep these in mind: Ask open-ended questions. Avoid yes/no questions—encourage full explanations. Focus on their process. It’s about how they solved it, not just if they were right. Keep it judgment-free. Even if the answer is wrong, show curiosity, not criticism. Help them reflect. Give them space to think about and adjust their approach. Examples of effective prompts to students to encourage them to explain include: Can you walk me through how you solved this problem? What steps did you take to arrive at this answer? Why do you think this approach worked? What would you do differently if you encountered a similar problem? Prompting students to explain their thinking doesn’t just help them solve the problem at hand—it teaches them to reflect on their learning, identify gaps in their understanding, and become more confident, independent thinkers. By making space for students to explain, you’re reinforcing one of the most effective strategies for deep, lasting learning.',
    },
    { id: 'reflect', title: 'Reflect', done: false },
    { id: 'scenario-2-say', title: 'Scenario 2, question 1', done: false },
    { id: 'scenario-2-best', title: 'Scenario 2, question 2', done: false },
    { id: 'scenario-2-why', title: 'Scenario 2, question 3', done: false },
    { id: 'scenario-2-rationale', title: 'Scenario 2, question 4', done: false },
    {
        id: 'conclusion',
        title: 'Conclusion',
        meta: promptingMeta(13),
        done: false,
        reading: 'Research shows that asking students to explain their thinking—especially through process-focused prompts—can lead to deeper, more lasting understanding. In the scenario above, the most effective strategy is: “It’s great that you got that question right! It’s also important to understand why it’s right. What did you do differently on your second attempt?” When students talk through their reasoning, they strengthen their grasp of the material and can catch their own mistakes. This approach helps them reflect on their ideas and thought processes more deeply, which makes learning more meaningful and effective (Chi et al., 1994; Rittle-Johnson et al., 2017). References: Chi et al. (1994); Rittle-Johnson et al. (2017); Wang, R. E., Ribeiro, A. T., Robinson, C. D., Loeb, S., & Demszky, D. (2024). Tutor copilot: A human-ai approach for scaling real-time expertise. arXiv:2410.03017.',
    },
];

const openQuestion = (id, index, scenario, student, title) => ({
    id,
    sectionMeta: promptingMeta(index),
    scenario,
    student,
    title,
});

const choiceQuestion = (id, index, scenario, student, title, labels, correctValue, modelAnswer) => ({
    id,
    kind: 'check-yourself',
    sectionMeta: promptingMeta(index),
    scenario,
    student,
    title,
    options: choices(labels),
    correctValue,
    modelAnswer,
});

const SAY_NEXT = 'What exactly would you say to the student next?';
const BEST_RESPONSE = 'Which of the following would be the best response to the student?';
const WHY_BEST = 'Why do you think the strategy you selected in the previous question is the best response to the student?';
const ALIGNS = 'Which of the following statements aligns with the rationale you chose and explained in the previous two questions?';

const JAKE_RATIONALE_LABEL = 'When students explain their thinking it helps them identify gaps in their understanding and reflect on their reasoning.';

export const PROMPTING_QUESTIONS = {
    'scenario-1-say': openQuestion('scenario-1-say', 2, JAKE_SCENARIO, JAKE, SAY_NEXT),
    'scenario-1-best': choiceQuestion(
        'scenario-1-best', 3, JAKE_SCENARIO, JAKE, BEST_RESPONSE,
        [
            '“Awesome! I’m glad that made sense. Let’s move on to the next problem and see if you can solve it now that you understand the process.”',
            '“Okay, now that we’ve done that example, I’m going to apply this method to a more complicated problem. Stop me and explain what’s confusing you if you get lost.”',
            JAKE_BEST,
            '“Jake, let me explain the reasoning behind each step. For the first step, you are applying the distributive property. For the second step, ....”',
        ],
        JAKE_BEST,
        'This type of question shows the student that you care about their reasoning, not just whether they got the correct answer.',
    ),
    'scenario-1-why': openQuestion('scenario-1-why', 4, JAKE_SCENARIO, JAKE, WHY_BEST),
    'scenario-1-rationale': choiceQuestion(
        'scenario-1-rationale', 5, JAKE_SCENARIO, JAKE, ALIGNS,
        [
            'The best way for a student to convey their understanding is to have them do a problem themselves while you observe.',
            'Carefully explaining the reasoning will model how the student should be explaining their own thoughts as they go.',
            'Having the student explain why they’re confused will help them realize what they’re doing differently from you.',
            JAKE_RATIONALE_LABEL,
        ],
        JAKE_RATIONALE_LABEL,
        'When students explain their thought process it helps them catch mistakes, better understand what they know, and strengthen their learning.',
    ),
    reflect: {
        id: 'reflect',
        sectionMeta: promptingMeta(8),
        title: 'In your own words, explain why prompting students to explain their reasoning is important for their learning.',
    },
    'scenario-2-say': openQuestion('scenario-2-say', 9, AHAN_SCENARIO, AHAN, SAY_NEXT),
    'scenario-2-best': choiceQuestion(
        'scenario-2-best', 10, AHAN_SCENARIO, AHAN, BEST_RESPONSE,
        [
            AHAN_BEST,
            'It looks like you added the denominators together in your first try. Was that the correct thing to do, or should you have found a common denominator first?',
            'Ahan, great job calculating the total! You had some trouble at first, but you got it right in the end and that’s what matters.',
            'Wait, hold on. Did you understand how to solve that or did you just guess based on the last step in the picture? You aren’t going to get the questions right if you just randomly guess.',
        ],
        AHAN_BEST,
        'When students talk through their reasoning, they strengthen their grasp of the material and can catch their own mistakes.',
    ),
    'scenario-2-why': openQuestion('scenario-2-why', 11, AHAN_SCENARIO, AHAN, WHY_BEST),
    'scenario-2-rationale': choiceQuestion(
        'scenario-2-rationale', 12, AHAN_SCENARIO, AHAN, ALIGNS,
        [
            'Prompting the student to tell you whether a particular step was correct will help you determine if they understand what went wrong.',
            'Pointing out that the student seemed to struggle is a great way to encourage them to explain their mistake so they can catch similar mistakes in the future.',
            AHAN_RATIONALE,
            'Asking if the student really understood prompts them to stop and make sure they don’t have any confusion before moving on.',
        ],
        AHAN_RATIONALE,
        'This approach helps them reflect on their ideas and thought processes more deeply, which makes learning more meaningful and effective.',
    ),
};

export const DRAWN_PROMPTING_LESSON = {
    id: PROMPTING_LESSON.id,
    title: PROMPTING_LESSON.title,
    sections: PROMPTING_SECTIONS,
    currentSectionId: PROMPTING_SECTIONS[0].id,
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
        questions: PROMPTING_QUESTIONS,
        doneFeedback: DRAWN_FEEDBACK_1,
        doneRating: 'helpful',
    },
};
