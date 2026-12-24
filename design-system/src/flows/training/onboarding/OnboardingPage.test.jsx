import React from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import OnboardingPage from './OnboardingPage.jsx';
import { formatMinutes, LESSONS, MODULES, moduleRowsOf, progressOf } from './fixtures.js';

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

    it('counts the progress gate from modules and lessons done', () => {
        expect(progressOf(4, 2)).toMatchObject({
            done: '6 of 15',
            label: 'done · about 2 hr 10 min left',
            lockLine: 'Sessions, Students, Reflections and Feedback open after all 15 steps.',
            percent: 40,
        });
        expect(progressOf(10, 4).lockLine).toBe('Sessions, Students, Reflections and Feedback open after this last step.');
        expect(progressOf(10, 5)).toMatchObject({ label: 'done', lockLine: '' });
    });

    it('does not call the first module in progress before any module is done', () => {
        expect(moduleRowsOf(0)[0]).toMatchObject({ status: 'not-started', action: 'Start module' });
        expect(moduleRowsOf(4)[4]).toMatchObject({ status: 'in-progress', action: 'Continue module' });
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
        it('shows the progress gate: steps done, time left, and what opens after', () => {
            render(<OnboardingPage />);
            expect(screen.getByRole('heading', { level: 2, name: 'Progress' })).toBeInTheDocument();
            expect(screen.getByText('6 of 15')).toBeInTheDocument();
            expect(screen.getByText('done · about 2 hr 10 min left')).toBeInTheDocument();
            expect(screen.getByRole('progressbar', { name: '4 of 10 modules and 2 of 5 lessons done' })).toBeInTheDocument();
            expect(screen.getByText('Sessions, Students, Reflections and Feedback open after all 15 steps.')).toBeInTheDocument();
        });

        it('lists the ten modules in order: done, in progress with Continue module, then locked', () => {
            const onContinueModule = vi.fn();
            const onOpenModule = vi.fn();
            render(<OnboardingPage onContinueModule={onContinueModule} onOpenModule={onOpenModule} />);
            expect(screen.getByRole('heading', { level: 2, name: 'Onboarding modules' })).toBeInTheDocument();
            expect(screen.getByText('4 of 10 done')).toBeInTheDocument();
            const table = screen.getByRole('table', { name: 'Onboarding modules' });
            expect(within(table).getAllByRole('row')).toHaveLength(11);

            const done = rowOf(table, 'Welcome to PLUS');
            expect(within(done).getByText('Done')).toBeInTheDocument();
            expect(within(done).getByText('15 min')).toBeInTheDocument();
            fireEvent.click(within(done).getByRole('button', { name: 'Welcome to PLUS' }));
            expect(onOpenModule).toHaveBeenCalledWith(expect.objectContaining({ id: 'welcome-to-plus' }));

            const current = rowOf(table, 'Helping Students');
            expect(within(current).getByText('In progress')).toBeInTheDocument();
            fireEvent.click(within(current).getByRole('button', { name: 'Continue module' }));
            expect(onContinueModule).toHaveBeenCalledWith(expect.objectContaining({ id: 'helping-students' }));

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
            expect(screen.getByRole('heading', { level: 2, name: 'Also before your first session' })).toBeInTheDocument();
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

        it('keeps the status region mounted with no text once loaded', () => {
            const { rerender } = render(<OnboardingPage state="loading" />);
            const status = screen.getByRole('status');
            expect(status).toHaveTextContent('Loading onboarding…');
            rerender(<OnboardingPage state="modules" />);
            expect(screen.getByRole('status')).toBe(status);
            expect(status).toHaveTextContent('');
        });
    });

    describe('done', () => {
        it('shows the certificate with one next step in place of the progress gate', () => {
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

        it('draws no heading or count inside the folds, one h1, and a teal seal', () => {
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
            expect(container.querySelector('.plus-tile')).toHaveClass('plus-tile--teal');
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
        it('keeps the section headings, Progress included, and says it is loading', () => {
            render(<OnboardingPage state="loading" />);
            expect(screen.getByRole('status')).toHaveTextContent('Loading onboarding…');
            expect(screen.getByRole('heading', { level: 2, name: 'Onboarding modules' })).toBeInTheDocument();
            expect(screen.getByRole('heading', { level: 2, name: 'Lessons' })).toBeInTheDocument();
            expect(screen.getByRole('heading', { level: 2, name: 'Also before your first session' })).toBeInTheDocument();
            expect(screen.queryByText('Welcome to PLUS')).toBeNull();
            expect(screen.getByRole('heading', { level: 2, name: 'Progress' })).toBeInTheDocument();
        });
    });
});
