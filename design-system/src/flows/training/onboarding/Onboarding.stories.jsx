import { expect, fn, userEvent, within } from 'storybook/test';

import OnboardingPage from './OnboardingPage.jsx';

/**
 * Training › Onboarding: the ten modules a new tutor takes in strict order and
 * the five lessons open beside them, behind one progress gate. Once all 15
 * steps are done the certificate takes the gate's place; a lead tutor sees
 * Lead Tutor Onboarding above their onboarding record.
 *
 * Run: npx vitest run --project=storybook design-system/src/flows/training/onboarding/Onboarding.stories.jsx
 */
export default {
    title: 'Flows/Training/Onboarding',
    component: OnboardingPage,
    tags: ['!autodocs'],
    parameters: {
        layout: 'fullscreen',
    },
    args: {
        onOpenModule: fn(),
        onContinueModule: fn(),
        onOpenLesson: fn(),
        onStartLesson: fn(),
        onEditProfile: fn(),
        onPickFirstSession: fn(),
        onStartLeadModule: fn(),
        onInbox: fn(),
    },
};

/**
 * Board 1, Onboarding: Ana Soto, 4 of 10 modules done and Module 5 (Helping
 * Students) in progress, Modules 6 to 10 locked, 2 of 5 lessons done beside
 * them, and "Also before your first session".
 */
export const Onboarding = {
    name: 'Onboarding',
    args: { state: 'modules' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Onboarding' })).toBeInTheDocument();
        await expect(canvas.getByText('6 of 15')).toBeInTheDocument();
        await expect(canvas.getByText('done · about 2 hr 10 min left')).toBeInTheDocument();
        await expect(canvas.getByText('Sessions, Students, Reflections and Feedback open after all 15 steps.')).toBeInTheDocument();

        const modules = canvas.getByRole('table', { name: 'Onboarding modules' });
        await expect(canvas.getByText('4 of 10 done')).toBeInTheDocument();
        const current = within(modules).getByText('Helping Students').closest('tr');
        await expect(within(current).getByText('In progress')).toBeInTheDocument();
        await userEvent.click(within(current).getByRole('button', { name: 'Continue module' }));
        await expect(args.onContinueModule).toHaveBeenCalledWith(expect.objectContaining({ id: 'helping-students' }));
        const locked = within(modules).getByText('Tutoring Tools').closest('tr');
        await expect(within(locked).getByText('Locked')).toBeInTheDocument();
        await expect(within(locked).getByText('Unlocks after Helping Students')).toBeInTheDocument();

        const lessons = canvas.getByRole('table', { name: 'Lessons' });
        await expect(canvas.getByText('2 of 5 done')).toBeInTheDocument();
        const next = within(lessons).getByText('Using Motivational Strategies').closest('tr');
        await userEvent.click(within(next).getByRole('button', { name: 'Start' }));
        await expect(args.onStartLesson).toHaveBeenCalledWith(expect.objectContaining({ id: 'using-motivational-strategies' }));

        await expect(canvas.getByRole('heading', { level: 2, name: 'Also before your first session' })).toBeInTheDocument();
        await expect(canvas.getByText('Add graduation year and languages')).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: /Open Slack/ })).toBeInTheDocument();
    },
};

/**
 * Board 1.1, Loading: the section headings stay while onboarding loads, with
 * skeleton rows in place of the steps.
 */
export const Loading = {
    name: 'Loading',
    args: { state: 'loading' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Onboarding' })).toBeInTheDocument();
        await expect(canvas.getByRole('status')).toHaveTextContent('Loading onboarding…');
        await expect(canvas.getByRole('heading', { level: 2, name: 'Onboarding modules' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Lessons' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Also before your first session' })).toBeInTheDocument();
        await expect(canvas.queryByText('Welcome to PLUS')).toBeNull();
    },
};

/**
 * Board 2, Onboarding done: the certificate of onboarding with one next step,
 * Pick your first session, and the finished modules and lessons folded away.
 */
export const Done = {
    name: 'Onboarding done',
    args: { state: 'done' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Onboarding' })).toBeInTheDocument();
        await expect(canvas.queryByRole('heading', { name: 'Progress' })).toBeNull();
        await expect(canvas.getByText('Certificate of onboarding')).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Ana Soto' })).toBeInTheDocument();
        await expect(canvas.getByText('10 modules and 5 lessons · about 3 hr 36 min · Thursday, Nov 19')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Pick your first session' }));
        await expect(args.onPickFirstSession).toHaveBeenCalledTimes(1);
        await expect(canvas.getByRole('button', { name: 'All 10 modules done' })).toHaveAttribute('aria-expanded', 'false');
        await expect(canvas.getByRole('button', { name: 'All 5 lessons done' })).toHaveAttribute('aria-expanded', 'false');
    },
};

/**
 * Beyond board 2: a tutor back to refresh on a procedure opens the finished
 * modules, then a module from the list.
 */
export const DoneModulesOpen = {
    name: 'Onboarding done, modules open',
    args: { state: 'done' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const fold = await canvas.findByRole('button', { name: 'All 10 modules done' });
        await userEvent.click(fold);
        await expect(fold).toHaveAttribute('aria-expanded', 'true');
        const table = await canvas.findByRole('table', { name: 'Onboarding modules' });
        await userEvent.click(within(table).getByRole('button', { name: 'Tutoring Session Responsibilities' }));
        await expect(args.onOpenModule).toHaveBeenCalledWith(expect.objectContaining({ id: 'tutoring-session-responsibilities' }));
    },
};

/**
 * Board 5, Lead tutor view: Maya R. sees Lead Tutor Onboarding, which gates
 * nothing, above the flat record of the onboarding she finished on Oct 2.
 */
export const LeadTutor = {
    name: 'Lead tutor view',
    args: { state: 'lead' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Onboarding' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Lead Tutor Onboarding' })).toBeInTheDocument();
        await expect(canvas.getByText('15 min')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Start module' }));
        await expect(args.onStartLeadModule).toHaveBeenCalledTimes(1);
        await expect(canvas.getByRole('heading', { name: 'Onboarding complete' })).toBeInTheDocument();
        await expect(canvas.getByText('10 modules and 5 lessons · Oct 2')).toBeInTheDocument();
    },
};
