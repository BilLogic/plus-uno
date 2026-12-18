import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import OnboardingModuleView from './OnboardingModuleView.jsx';
import { HELPING_STUDENTS, PROFILE_LIVE, PROFILE_REGULAR } from './moduleFixtures.js';
import { blockFits, isRight, ordinal, rows, stepsOf, visibleBlocks } from './moduleSteps.js';

afterEach(() => {
    cleanup();
});

describe('Training › module steps', () => {
    it('lists Before you start, each reading section, a step for each quiz question and its summary, then Reflect as upcoming', () => {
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
            ['Reflect', 'upcoming'],
        ]);
    });

    it('folds the quiz steps into one Sidebar row, ticked once all are done, with upcoming steps disabled', () => {
        const steps = stepsOf(HELPING_STUDENTS);
        const quizIds = steps.filter((step) => step.rowId === 'quiz').map((step) => step.id);
        const rowsFor = (done) => rows(steps, done);
        expect(rowsFor([]).map((row) => row.id)).toEqual(['before-you-start', 'before-students-join', 'getting-started', 'tutoring', 'tools-for-supporting-students', 'quiz', 'reflect']);
        expect(rowsFor(quizIds.slice(1)).find((row) => row.id === 'quiz').done).toBe(false);
        expect(rowsFor(quizIds).find((row) => row.id === 'quiz').done).toBe(true);
        expect(rowsFor([]).find((row) => row.id === 'reflect')).toMatchObject({ disabled: true, disabledText: 'Opens after the reading' });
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

    it('says Not quite at once on a wrong pick, keeps Next waiting, and lets the tutor change it', async () => {
        const user = userEvent.setup();
        const onAnswer = vi.fn();
        open({ currentStepId: 'quiz-1', onAnswer });
        expect(screen.getByText(`Quiz · question 1 of ${HELPING_STUDENTS.quiz.length}`)).toBeInTheDocument();
        await user.click(screen.getByRole('radio', { name: 'When their turn comes on the dashboard' }));
        expect(screen.getByRole('status', { name: 'Your answer' })).toHaveTextContent('Not quite. Help requests come first, even mid-rotation. Pick again.');
        expect(next()).toBeDisabled();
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
        expect(next()).toBeDisabled();
        await user.click(screen.getByRole('checkbox', { name: 'Needs content help' }));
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
        expect(screen.getByText('You answered all three. Two were right on the first try.')).toBeInTheDocument();
        expect(screen.getByText('Right on the second try: help requests come first.')).toBeInTheDocument();
        expect(screen.getAllByText('Right on the first try.')).toHaveLength(2);
        expect(screen.getByText('Scores are not graded. The quiz is here to help you check what you learned.')).toBeInTheDocument();
        expect(document.body.textContent).not.toMatch(/\d+ ?(\/|of) ?3|%/);
    });
});
