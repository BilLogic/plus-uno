import React from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import OnboardingFlow from './OnboardingFlow.jsx';
import OnboardingPage from './OnboardingPage.jsx';
import { formatMinutes, LESSONS, MODULES, moduleRowsOf, modulesPageOf, progressOf } from './fixtures.js';

import { actionsIn } from '@/flows/shared/describedControls.jsx';
afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

const rowOf = (table, name) => within(table).getByText(name).closest('tr');

describe('Training › Onboarding fixtures', () => {
    it('writes minutes the way the page does', () => {
        expect(formatMinutes(15)).toBe('15 min');
        expect(formatMinutes(130)).toBe('2 hr 10 min');
        expect(formatMinutes(180)).toBe('3 hr');
    });

    it('counts the progress line from modules and lessons done', () => {
        expect(progressOf(4, 2)).toMatchObject({
            done: '6 of 15 steps done',
            left: 'About 2 hr 10 min left to unlock the Toolkit',
            percent: 40,
        });
    });

    it('does not call the first module in progress before any module is done', () => {
        expect(moduleRowsOf(0)[0]).toMatchObject({ status: 'not-started' });
        expect(moduleRowsOf(4)[4]).toMatchObject({ status: 'in-progress' });
    });

    it('names one next step in every state, and that step has no button of its own in its table', () => {
        const at = (modules, lessons) => {
            const page = modulesPageOf(modules, lessons);
            const row = [...page.modules.rows, ...page.lessons.rows].find((step) => step.title === page.next?.step.title);
            expect(row?.action).toBeUndefined();
            return page.next && [page.next.detail, page.next.step.title, page.next.action, page.progress.done, page.progress.left];
        };
        expect(at(0, 0)).toEqual(['Module 1 of 10 · 15 min', 'Welcome to PLUS', 'Start', '0 of 15 steps done', 'About 3 hr 36 min left to unlock the Toolkit']);
        expect(at(4, 2)).toEqual(['Module 5 of 10 · 15 min', 'Helping Students', 'Continue', '6 of 15 steps done', 'About 2 hr 10 min left to unlock the Toolkit']);
        expect(at(9, 5)).toEqual(['Module 10 of 10 · 15 min', 'Handling Difficult Situations', 'Continue', '14 of 15 steps done', 'About 15 min left to unlock the Toolkit']);
        expect(at(10, 2)).toEqual(['Lesson 3 of 5 · 14 min', 'Using Motivational Strategies', 'Start', '12 of 15 steps done', 'About 35 min left to unlock the Toolkit']);
        expect(at(10, 4)).toEqual(['Lesson 5 of 5 · 10 min', 'Generating Trust', 'Start', '14 of 15 steps done', 'About 10 min left to unlock the Toolkit']);
        expect(at(10, 5)).toBeNull();
    });
});

describe('Training › OnboardingPage', () => {
    it('has one h1, Onboarding, with the Onboarding row selected in the Sidebar', () => {
        render(<OnboardingPage />);
        const h1s = screen.getAllByRole('heading', { level: 1 });
        expect(h1s).toHaveLength(1);
        expect(h1s[0]).toHaveTextContent('Onboarding');
        const nav = screen.getByRole('navigation', { name: 'Main' });
        expect(within(nav).getByRole('button', { name: /Onboarding/ })).toHaveAttribute('aria-current', 'page');
    });

    describe('in progress', () => {
        it('opens on one card: the next step with the page’s one Continue, steps done, and what the time left unlocks', () => {
            const onContinueModule = vi.fn();
            render(<OnboardingPage onContinueModule={onContinueModule} />);
            expect(screen.queryByRole('heading', { name: 'Progress' })).toBeNull();
            expect(screen.getByRole('heading', { level: 2, name: /^Module 5 of 10 · 15 min\s*Helping Students$/ })).toBeInTheDocument();
            fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
            expect(onContinueModule).toHaveBeenCalledWith(expect.objectContaining({ id: 'helping-students' }));
            expect(screen.getByText('6 of 15 steps done')).toBeInTheDocument();
            expect(screen.getByText('About 2 hr 10 min left to unlock the Toolkit')).toBeInTheDocument();
            expect(screen.getByRole('progressbar', { name: '4 of 10 modules and 2 of 5 lessons done' })).toBeInTheDocument();
            expect(screen.queryByText(/open after all 15 steps/)).toBeNull();
        });

        it('shows the next lesson once every module is done, and only the other lessons keep their Start', () => {
            const onStartLesson = vi.fn();
            render(<OnboardingPage modulesDone={10} onStartLesson={onStartLesson} />);
            const card = screen.getByRole('heading', { level: 2, name: /Lesson 3 of 5 · 14 min/ }).closest('.plus-container-card');
            fireEvent.click(within(card).getByRole('button', { name: 'Start' }));
            expect(onStartLesson).toHaveBeenCalledWith(expect.objectContaining({ id: 'using-motivational-strategies' }));
            const table = screen.getByRole('table', { name: 'Lessons' });
            expect(within(rowOf(table, 'Using Motivational Strategies')).queryByRole('button', { name: /^Start/ })).toBeNull();
            expect(within(rowOf(table, 'Generating Trust')).getByRole('button', { name: 'Start: Generating Trust' })).toBeInTheDocument();
        });

        it('gives way to the certificate once all 15 steps are done', () => {
            render(<OnboardingPage modulesDone={10} lessonsDone={5} />);
            expect(screen.getByText('Certificate of onboarding')).toBeInTheDocument();
            expect(screen.queryByText('15 of 15 steps done')).toBeNull();
        });

        it('lists the ten modules in order: done, in progress, then locked, none with a button of its own', () => {
            const onOpenModule = vi.fn();
            render(<OnboardingPage onOpenModule={onOpenModule} />);
            expect(screen.getByRole('heading', { level: 2, name: 'Onboarding modules' })).toBeInTheDocument();
            expect(screen.getByText('4 of 10 done')).toBeInTheDocument();
            const table = screen.getByRole('table', { name: 'Onboarding modules' });
            expect(within(table).getAllByRole('row')).toHaveLength(11);

            const done = rowOf(table, 'Welcome to PLUS');
            expect(within(done).getByText('Done')).toBeInTheDocument();
            expect(within(done).getByText('15 min')).toBeInTheDocument();
            fireEvent.click(within(done).getByRole('link', { name: 'Welcome to PLUS' }));
            expect(onOpenModule).toHaveBeenCalledWith(expect.objectContaining({ id: 'welcome-to-plus' }));

            const current = rowOf(table, 'Helping Students');
            expect(within(current).getByText('In progress')).toBeInTheDocument();
            expect(within(current).queryByRole('button'), 'the module under way has no word').toBeNull();
            fireEvent.click(within(current).getByRole('link', { name: 'Helping Students' }));
            expect(onOpenModule).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'helping-students' }));

            const locked = rowOf(table, 'Tutoring Tools');
            expect(within(locked).getByText('Locked')).toBeInTheDocument();
            expect(actionsIn(locked), 'a locked module offers no action to press; its tip is allowed').toHaveLength(0);
            expect(within(locked).getByText('Unlocks after Helping Students')).toBeInTheDocument();
            expect(within(rowOf(table, 'Goal-Setting Practices')).getByText('20 min')).toBeInTheDocument();
        });

        it('lists the five lessons beside the modules, each one not started with its Start', () => {
            const onStartLesson = vi.fn();
            render(<OnboardingPage onStartLesson={onStartLesson} />);
            expect(screen.getByRole('heading', { level: 2, name: 'Lessons' })).toBeInTheDocument();
            expect(screen.getByText('2 of 5 done')).toBeInTheDocument();
            const table = screen.getByRole('table', { name: 'Lessons' });
            expect(within(rowOf(table, 'Getting to Know Students')).getByText('Done')).toBeInTheDocument();
            const next = rowOf(table, 'Using Motivational Strategies');
            expect(within(next).getByText('Not started')).toBeInTheDocument();
            fireEvent.click(within(next).getByRole('button', { name: 'Start: Using Motivational Strategies' }));
            expect(onStartLesson).toHaveBeenCalledWith(expect.objectContaining({ id: 'using-motivational-strategies' }));
        });

        it('names each Start button for its lesson row so none share a name', () => {
            render(<OnboardingPage />);
            const startButtons = screen.getAllByRole('button', { name: /^Start/ });
            expect(startButtons.length).toBeGreaterThan(1);
            const names = startButtons.map((btn) => btn.getAttribute('aria-label') || btn.textContent);
            const unique = new Set(names);
            expect(unique.size).toBe(startButtons.length);
            expect(screen.getByRole('button', { name: 'Start: Using Motivational Strategies' })).toBeInTheDocument();
        });

        it('shows a cover on every module and lesson row', () => {
            render(<OnboardingPage />);
            for (const [name, steps] of [['Onboarding modules', MODULES], ['Lessons', LESSONS]]) {
                const table = screen.getByRole('table', { name });
                const covers = steps.map((step) => rowOf(table, step.title).querySelector('img')?.getAttribute('src') ?? '');
                steps.forEach((step, i) => expect(covers[i], step.title).toContain(step.id));
                expect(new Set(covers).size).toBe(steps.length);
            }
        });

        it('lists what else is due before the first session', () => {
            const onAlsoAction = vi.fn();
            render(<OnboardingPage onAlsoAction={onAlsoAction} />);
            fireEvent.click(screen.getByRole('button', { name: 'Edit profile' }));
            expect(onAlsoAction).toHaveBeenCalledWith(expect.objectContaining({ id: 'profile' }));
            expect(screen.getByRole('heading', { level: 2, name: 'Optional' })).toBeInTheDocument();
            expect(screen.getByText('Add graduation year and languages')).toBeInTheDocument();
            expect(screen.getByText('Questions go to #in-session-support')).toBeInTheDocument();
            expect(screen.getByRole('link', { name: /Open Slack/ })).toBeInTheDocument();
        });

        it('locks the Toolkit in the Sidebar and draws no count on the Onboarding row', () => {
            render(<OnboardingPage />);
            const nav = screen.getByRole('navigation', { name: 'Main' });
            expect(within(nav).getByRole('button', { name: 'Sessions' })).toHaveAttribute('aria-disabled', 'true');
            expect(within(nav).getByText('Complete your assigned training to unlock the Toolkit')).toBeInTheDocument();
            expect(within(nav).getByRole('button', { name: 'Onboarding' })).toBeInTheDocument();
            expect(within(nav).queryByText(/onboarding modules? left/)).toBeNull();
        });

        it('keeps the Toolkit locked while only lessons are left, as the card says', () => {
            render(<OnboardingPage modulesDone={10} />);
            const nav = screen.getByRole('navigation', { name: 'Main' });
            expect(within(nav).getByRole('button', { name: 'Sessions' })).toHaveAttribute('aria-disabled', 'true');
            expect(within(nav).getByText('Complete your assigned training to unlock the Toolkit')).toBeInTheDocument();
        });

        it('keeps the status region mounted and says when the page is in', () => {
            const { rerender } = render(<OnboardingPage state="loading" />);
            const status = screen.getByRole('status');
            expect(status).toHaveTextContent('Loading onboarding…');
            rerender(<OnboardingPage state="modules" />);
            expect(screen.getByRole('status')).toBe(status);
            expect(status).toHaveTextContent('Onboarding loaded');
        });
    });

    describe('done', () => {
        it('shows the certificate with one next step in place of the next-step card', () => {
            const onPickFirstSession = vi.fn();
            render(<OnboardingPage state="done" onPickFirstSession={onPickFirstSession} />);
            expect(screen.queryByRole('heading', { name: 'Progress' })).toBeNull();
            expect(screen.queryByRole('table', { name: 'Onboarding modules' })).toBeNull();
            expect(screen.getByText('Certificate of onboarding')).toBeInTheDocument();
            expect(screen.getByRole('heading', { level: 2, name: 'Ana Soto' })).toBeInTheDocument();
            expect(screen.getByText('10 modules and 5 lessons · about 3 hr 36 min · Thursday, Nov 19')).toBeInTheDocument();
            fireEvent.click(screen.getByRole('button', { name: 'Pick your first session' }));
            expect(onPickFirstSession).toHaveBeenCalledTimes(1);
        });

        it('folds the finished modules and lessons away until opened', () => {
            render(<OnboardingPage state="done" />);
            const modules = screen.getByRole('button', { name: 'All 10 modules done' });
            expect(modules).toHaveAttribute('aria-expanded', 'false');
            expect(screen.getByRole('button', { name: 'All 5 lessons done' })).toHaveAttribute('aria-expanded', 'false');
            fireEvent.click(modules);
            expect(modules).toHaveAttribute('aria-expanded', 'true');
            expect(screen.getByRole('table', { name: 'Onboarding modules' })).toBeInTheDocument();
        });

        it('draws no heading or count inside the folds, one h1, and the onboarding certificate face', () => {
            const { container } = render(<OnboardingPage state="done" />);
            fireEvent.click(screen.getByRole('button', { name: 'All 10 modules done' }));
            fireEvent.click(screen.getByRole('button', { name: 'All 5 lessons done' }));
            expect(screen.getByRole('table', { name: 'Onboarding modules' })).toBeInTheDocument();
            expect(screen.getByRole('table', { name: 'Lessons' })).toBeInTheDocument();
            expect(screen.queryByRole('heading', { name: 'Onboarding modules' })).toBeNull();
            expect(screen.queryByRole('heading', { name: 'Lessons' })).toBeNull();
            expect(screen.queryByText('10 of 10 done')).toBeNull();
            expect(screen.queryByText('5 of 5 done')).toBeNull();
            expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
            expect(container.querySelector('[data-color-mode="light"] img').getAttribute('src')).toContain('frame-onboarding');
        });
    });

    describe('lead tutor', () => {
        it('puts Lead Tutor Onboarding above the onboarding record', () => {
            const onStartLeadModule = vi.fn();
            render(<OnboardingPage state="lead" onStartLeadModule={onStartLeadModule} />);
            expect(screen.getByRole('heading', { level: 2, name: 'Lead Tutor Onboarding' })).toBeInTheDocument();
            expect(screen.getByText('15 min')).toBeInTheDocument();
            fireEvent.click(screen.getByRole('button', { name: 'Start module' }));
            expect(onStartLeadModule).toHaveBeenCalledTimes(1);
            expect(screen.getByRole('heading', { name: 'Onboarding complete' })).toBeInTheDocument();
            expect(screen.getByText('10 modules and 5 lessons · Oct 2')).toBeInTheDocument();
            expect(screen.queryByText('Certificate of onboarding')).toBeNull();
            expect(screen.queryByRole('heading', { name: 'Progress' })).toBeNull();
            expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        });
    });

    describe('loading', () => {
        it('keeps the section headings and says it is loading', () => {
            render(<OnboardingPage state="loading" />);
            expect(screen.getByRole('status')).toHaveTextContent('Loading onboarding…');
            expect(screen.getByRole('heading', { level: 2, name: 'Onboarding modules' })).toBeInTheDocument();
            expect(screen.getByRole('heading', { level: 2, name: 'Lessons' })).toBeInTheDocument();
            expect(screen.getByRole('heading', { level: 2, name: 'Optional' })).toBeInTheDocument();
            expect(screen.queryByText('Welcome to PLUS')).toBeNull();
        });
    });
});

describe('Training › OnboardingFlow', () => {
    it('reports the lesson that Start names, from the card and from its row', () => {
        const onStartLesson = vi.fn();
        render(<OnboardingFlow initialModulesDone={10} onStartLesson={onStartLesson} />);
        const card = screen.getByRole('heading', { level: 2, name: /Lesson 3 of 5/ }).closest('.plus-container-card');
        fireEvent.click(within(card).getByRole('button', { name: 'Start' }));
        expect(onStartLesson).toHaveBeenLastCalledWith('using-motivational-strategies');
        const table = screen.getByRole('table', { name: 'Lessons' });
        fireEvent.click(within(rowOf(table, 'Generating Trust')).getByRole('button', { name: 'Start: Generating Trust' }));
        expect(onStartLesson).toHaveBeenLastCalledWith('generating-trust');
    });
});
