import React from 'react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import OnboardingModuleView from './OnboardingModuleView.jsx';
import { HELPING_STUDENTS, PROFILE_LIVE, PROFILE_REGULAR, SESSION_RESPONSIBILITIES } from './moduleFixtures.js';
import { blockFits, isRight, ordinal, rows, stepsOf, visibleBlocks } from './moduleSteps.js';

afterEach(() => {
    cleanup();
});

describe('Training › module steps', () => {
    it('lists Before you start, each reading section, a step for each quiz question and its summary, then Reflect and Module done', () => {
        expect(stepsOf(HELPING_STUDENTS).map((step) => [step.title, step.kind])).toEqual([
            ['Before you start', 'cover'],
            ['Before students join', 'reading'],
            ['Getting started', 'reading'],
            ['Tutoring', 'reading'],
            ['Tools for supporting students', 'reading'],
            ['Quiz', 'quiz'],
            ['Quiz', 'quiz'],
            ['Quiz', 'quiz'],
            ['Quiz', 'quiz-done'],
            ['Reflect', 'reflect'],
            ['Reflect', 'done'],
        ]);
    });

    it('ends a module with no reflection after its quiz, under the Quiz row', () => {
        const steps = stepsOf(SESSION_RESPONSIBILITIES);
        expect(steps.slice(-2).map((step) => [step.id, step.rowId, step.kind])).toEqual([['quiz-done', 'quiz', 'quiz-done'], ['module-done', 'quiz', 'done']]);
        expect(rows(steps, []).map((row) => row.id)).toEqual(['before-you-start', 'before-a-session', 'during-a-session', 'after-a-session', 'quiz']);
        expect(SESSION_RESPONSIBILITIES.questions).toBe(SESSION_RESPONSIBILITIES.quiz.length);
        expect(SESSION_RESPONSIBILITIES.next.id).toBe('helping-students');
    });

    it('folds the quiz steps into one Sidebar row, ticked once all are done, with upcoming steps disabled', () => {
        const steps = stepsOf(HELPING_STUDENTS);
        const quizIds = steps.filter((step) => step.rowId === 'quiz').map((step) => step.id);
        const rowsFor = (done) => rows(steps, done);
        expect(rowsFor([]).map((row) => row.id)).toEqual(['before-you-start', 'before-students-join', 'getting-started', 'tutoring', 'tools-for-supporting-students', 'quiz', 'reflect']);
        expect(rowsFor(quizIds.slice(1)).find((row) => row.id === 'quiz').done).toBe(false);
        expect(rowsFor(quizIds).find((row) => row.id === 'quiz').done).toBe(true);
    });

    it('turns off the rows past the tutor’s answers, says why, and keeps a done one open', () => {
        const steps = stepsOf({ ...HELPING_STUDENTS, upcoming: [{ id: 'later', title: 'Later' }] });
        const ids = steps.map((step) => step.id);
        const off = (done, current) => rows(steps, done, current).filter((row) => row.disabled).map((row) => row.id);
        expect(off([], 'before-you-start')).toEqual(['before-students-join', 'getting-started', 'tutoring', 'tools-for-supporting-students', 'quiz', 'reflect', 'later']);
        // Partway through the quiz, back on the cover: the Quiz row is still open and Reflect is not
        expect(off(ids.slice(0, ids.indexOf('quiz-2')), 'before-you-start')).toEqual(['reflect', 'later']);
        expect(off(ids, 'before-you-start')).toEqual(['later']);
        const text = (id) => rows(steps, [], 'before-you-start').find((row) => row.id === id).disabledText;
        expect(text('before-you-start')).toBeUndefined();
        expect(text('reflect')).toBe('Finish the earlier steps first.');
        expect(text('later')).toBe('Opens after the reading');
    });

    it('keeps one Reflect row for Reflect and Module done, ticked once both are done', () => {
        const steps = stepsOf(HELPING_STUDENTS);
        const row = (done) => rows(steps, done).find((candidate) => candidate.id === 'reflect');
        expect(row(['reflect']).done).toBe(false);
        expect(row(['reflect', 'module-done']).done).toBe(true);
    });

    it('names the next module and counts what is left from the module list', () => {
        expect(HELPING_STUDENTS.next).toEqual({ id: 'tutoring-tools', title: 'Tutoring Tools' });
        expect(HELPING_STUDENTS.number).toBe(5);
        expect(HELPING_STUDENTS.total - HELPING_STUDENTS.number).toBe(5);
    });

    it('judges a single answer and a select-all answer as right only when it is exactly the right one', () => {
        const [single, multiple] = HELPING_STUDENTS.quiz;
        expect(isRight(single, single.correct[0])).toBe(true);
        expect(isRight(single, 'later')).toBe(false);
        expect(isRight(multiple, [...multiple.correct].reverse())).toBe(true);
        expect(isRight(multiple, multiple.correct.slice(0, 1))).toBe(false);
        expect(isRight(multiple, [...multiple.correct, 'working'])).toBe(false);
    });

    it('names the try a question was got right on', () => {
        expect([2, 3, 4, 7].map(ordinal)).toEqual(['second', 'third', 'fourth', '7th']);
    });

    it('keeps a block with no profile condition for everyone and a conditioned one only for a match', () => {
        expect(blockFits({ type: 'text' }, PROFILE_LIVE)).toBe(true);
        expect(blockFits({ type: 'glossary', profile: { dashboard: 'live' } }, PROFILE_LIVE)).toBe(true);
        expect(blockFits({ type: 'glossary', profile: { dashboard: 'live' } }, PROFILE_REGULAR)).toBe(false);
        expect(blockFits({ type: 'glossary', profile: { dashboard: 'live' } }, undefined)).toBe(false);
    });

    it('shows one glossary of the Tutoring section for each profile', () => {
        const tutoring = HELPING_STUDENTS.sections.find((section) => section.id === 'tutoring');
        const glossaries = (profile) => visibleBlocks(tutoring, profile).filter((block) => block.type === 'glossary');
        expect(glossaries(PROFILE_LIVE)).toHaveLength(1);
        expect(glossaries(PROFILE_REGULAR)).toHaveLength(1);
        expect(glossaries(PROFILE_LIVE)[0]).not.toBe(glossaries(PROFILE_REGULAR)[0]);
    });
});

describe('Training › OnboardingModuleView', () => {
    it('draws no cover when the module has none', () => {
        render(<OnboardingModuleView module={{ ...HELPING_STUDENTS, cover: undefined }} />);
        expect(screen.getByRole('heading', { level: 2, name: 'Before you start' })).toBeInTheDocument();
        expect(document.querySelector('[data-testid="module-cover"]')).toBeNull();
    });
});

describe('Training › OnboardingModuleView quiz', () => {
    const open = (props) => render(<OnboardingModuleView module={HELPING_STUDENTS} {...props} />);
    const next = () => screen.getByRole('button', { name: 'Next' });

    it('says Not quite at once on a wrong pick, keeps Next on the question, and lets the tutor change it', async () => {
        const user = userEvent.setup();
        const onAnswer = vi.fn();
        open({ currentStepId: 'quiz-1', onAnswer });
        expect(screen.getByText(`Quiz · question 1 of ${HELPING_STUDENTS.quiz.length}`)).toBeInTheDocument();
        await user.click(screen.getByRole('radio', { name: 'When their turn comes on the dashboard' }));
        expect(screen.getByRole('status', { name: 'Your answer' })).toHaveTextContent('Not quite. Help requests come first, even mid-rotation. Pick again.');
        await user.click(next());
        expect(screen.getByText(`Quiz · question 1 of ${HELPING_STUDENTS.quiz.length}`)).toBeInTheDocument();
        const wrong = screen.getByRole('radio', { name: 'When their turn comes on the dashboard' });
        await waitFor(() => expect(wrong).toHaveFocus());
        expect(wrong).toHaveAccessibleDescription(/^Not quite\..*Pick again\.$/);
        await user.click(screen.getByRole('radio', { name: 'Right away' }));
        expect(screen.getByRole('status', { name: 'Your answer' })).toHaveTextContent(/^Right\./);
        expect(next()).toBeEnabled();
        // Only the first pick is handed over
        expect(onAnswer).toHaveBeenCalledTimes(1);
        expect(onAnswer).toHaveBeenCalledWith('help-request', 'dashboard-turn');
    });

    it('gives no feedback on a select-all question until enough are picked, then judges the set', async () => {
        const user = userEvent.setup();
        const onAnswer = vi.fn();
        open({ currentStepId: 'quiz-2', onAnswer });
        await user.click(screen.getByRole('checkbox', { name: 'Needs motivation' }));
        expect(screen.getByRole('status', { name: 'Your answer' })).toBeEmptyDOMElement();
        await user.click(next());
        expect(screen.getByText('Select all that apply.')).toBeInTheDocument();
        await user.click(screen.getByRole('checkbox', { name: 'Needs content help' }));
        expect(screen.queryByText('Select all that apply.')).toBeNull();
        expect(screen.getByRole('status', { name: 'Your answer' })).toHaveTextContent(/^Right\./);
        expect(next()).toBeEnabled();
        expect(onAnswer).toHaveBeenCalledWith('needs-you-soon', ['needs-motivation', 'needs-content-help']);
    });

    it('lists first-try results on the summary and shows no score', () => {
        open({
            currentStepId: 'quiz-done',
            initialAnswers: {
                'help-request': { picks: ['dashboard-turn', 'right-away'], selected: 'right-away' },
                'needs-you-soon': { picks: [['needs-motivation', 'needs-content-help']], selected: ['needs-motivation', 'needs-content-help'] },
                'late-student': { picks: ['you'], selected: 'you' },
            },
        });
        expect(screen.getByRole('heading', { level: 2, name: 'Quiz done' })).toBeInTheDocument();
        expect(screen.queryByText('Quiz · done')).toBeNull();
        expect(screen.getByText('You answered all three. Two were right on the first try.')).toBeInTheDocument();
        expect(screen.getByText('Right on the second try: help requests come first.')).toBeInTheDocument();
        expect(screen.getAllByText('Right on the first try.')).toHaveLength(2);
        expect(screen.getByText('Scores are not graded. The quiz is here to help you check what you learned.')).toBeInTheDocument();
        expect(document.body.textContent).not.toMatch(/\d+ ?(\/|of) ?3|%/);
    });
});

describe('Training › OnboardingModuleView Reflect and Module done', () => {
    const open = (props) => render(<OnboardingModuleView module={HELPING_STUDENTS} {...props} />);
    const answerBox = () => screen.getByRole('textbox', { name: HELPING_STUDENTS.reflection });
    const ANSWER = 'I would check on quiet students during my first round.';

    it('asks the reflection question as a plain written answer, with Finish module waiting for text', async () => {
        const user = userEvent.setup();
        open({ currentStepId: 'reflect' });
        expect(screen.getByText('Last step')).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Reflect' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 3, name: HELPING_STUDENTS.reflection })).toBeInTheDocument();
        expect(screen.getByText('Your answer finishes this module. Your supervisor can read it.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Finish module' })).toBeDisabled();
        await user.type(answerBox(), ANSWER);
        expect(screen.getByRole('button', { name: 'Finish module' })).toBeEnabled();
        expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
    });

    it('finishes with the written answer, then shows Module done with counts from the module list', async () => {
        const user = userEvent.setup();
        const onComplete = vi.fn();
        const initialAnswers = Object.fromEntries(HELPING_STUDENTS.quiz.map(({ id, kind, correct }) => {
            const selected = kind === 'multiple' ? correct : correct[0];
            return [id, { picks: [selected], selected }];
        }));
        open({ currentStepId: undefined, initialReflection: ANSWER, initialAnswers, onComplete });
        await user.click(screen.getByRole('button', { name: 'Start module' }));
        while (!screen.queryByRole('button', { name: 'Finish module' })) {
            await user.click(screen.getByRole('button', { name: 'Next' }));
        }
        await user.click(screen.getByRole('button', { name: 'Finish module' }));
        expect(onComplete).toHaveBeenCalledTimes(1);
        expect(onComplete).toHaveBeenCalledWith(ANSWER);
        expect(screen.getByRole('heading', { level: 2, name: /^Module \d+ of 10 done$/ })).toBeInTheDocument();
        expect(screen.getByText('Module 5 of 10 done')).toBeInTheDocument();
        expect(screen.getByText('Five modules to go before you can sign up for sessions. Next up is Tutoring Tools.')).toBeInTheDocument();
        expect(document.querySelector('[data-testid="module-cover"] img')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Save and exit' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
    });

    it('calls Start next module and Back to onboarding from Module done', async () => {
        const user = userEvent.setup();
        const onStartNextModule = vi.fn();
        const onExitToOnboarding = vi.fn();
        open({ currentStepId: 'module-done', completed: true, onStartNextModule, onExitToOnboarding });
        await user.click(screen.getByRole('button', { name: 'Start next module' }));
        expect(onStartNextModule).toHaveBeenCalledWith('tutoring-tools');
        await user.click(screen.getByRole('button', { name: 'Back to onboarding' }));
        expect(onExitToOnboarding).toHaveBeenCalledTimes(1);
    });

    it('says one module to go when one is left, and names no next module after the last', () => {
        const { rerender } = open({ currentStepId: 'module-done', completed: true, module: { ...HELPING_STUDENTS, number: 9 } });
        expect(screen.getByText('One module to go before you can sign up for sessions. Next up is Tutoring Tools.')).toBeInTheDocument();
        rerender(<OnboardingModuleView module={{ ...HELPING_STUDENTS, number: 10, next: null }} currentStepId="module-done" completed />);
        expect(screen.getByText('Module 10 of 10 done')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Start next module' })).toBeNull();
        expect(screen.queryByText(/to go before/)).toBeNull();
    });

    it('counts the lessons still to do on Module done, with or without modules left', () => {
        const { rerender } = open({ currentStepId: 'module-done', completed: true, lessonsLeft: 3 });
        expect(screen.getByText('Five modules and three lessons to go before you can sign up for sessions. Next up is Tutoring Tools.')).toBeInTheDocument();
        rerender(<OnboardingModuleView module={{ ...HELPING_STUDENTS, number: 10, next: null }} currentStepId="module-done" completed lessonsLeft={1} />);
        expect(screen.getByText('One lesson to go before you can sign up for sessions.')).toBeInTheDocument();
    });

    it('reopens a done module read-only with its answers kept', async () => {
        const user = userEvent.setup();
        const onAnswer = vi.fn();
        const answers = { 'help-request': { picks: ['right-away'], selected: 'right-away' } };
        open({ currentStepId: 'quiz-1', completed: true, initialAnswers: answers, initialReflection: ANSWER, onAnswer });
        expect(screen.getByText('You finished this module. Your answers are kept, and you can read it any time.')).toBeInTheDocument();
        const right = screen.getByRole('radio', { name: 'Right away' });
        expect(right).toBeChecked();
        expect(screen.getByRole('status', { name: 'Your answer' })).toHaveTextContent('Right. Help requests come first, even mid-rotation.');
        expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
        expect(screen.getByRole('button', { name: 'Back' })).toBeEnabled();
        expect(screen.queryByRole('button', { name: 'Save and exit' })).toBeNull();
        await user.click(screen.getByText('Only if the lead tutor asks'));
        expect(onAnswer).not.toHaveBeenCalled();
        expect(right).toBeChecked();
    });

    it('shows the kept reflection read-only on a reopened module, with no Finish module', () => {
        open({ currentStepId: 'reflect', completed: true, initialReflection: ANSWER });
        expect(answerBox()).toHaveValue(ANSWER);
        expect(answerBox()).toHaveAttribute('readonly');
        expect(screen.queryByRole('button', { name: 'Finish module' })).toBeNull();
    });

    it('ticks every Sidebar row on a done module', () => {
        open({ currentStepId: 'module-done', completed: true });
        const list = screen.getByRole('list', { name: 'Module sections' });
        expect(within(list).getAllByText('Done')).toHaveLength(7);
    });
});
