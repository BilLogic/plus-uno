import { expect, fn, userEvent, within } from 'storybook/test';

import { withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import { expectFillsWindow } from '../expectFillsWindow.js';
import { expectFitsPhone } from '../../expectFitsPhone.js';

import OnboardingPage from '@/flows/training/onboarding/OnboardingPage.jsx';

/**
 * Runs `check` at 1280 wide in the browser run; on jsdom and in plain
 * Storybook there is no runner to resize, so it runs where it is.
 */
const at1280 = (check) => (window.__vitest_browser__ ? withTestViewport(1280, 800, check) : check());

/** Every table fits its column: no scroll region is wider than its box. */
const expectTablesFit = async (canvasElement) => {
    const scrollers = [...canvasElement.querySelectorAll('.plus-table-shell-scroll')];
    await expect(scrollers.length, 'the page draws its tables').toBeGreaterThan(0);
    for (const scroller of scrollers) {
        const name = scroller.querySelector('table')?.getAttribute('aria-label');
        await expect(scroller.scrollWidth, `${name} fits its column`).toBeLessThanOrEqual(scroller.clientWidth);
        // Every title and row button shows in full, inside its cell.
        for (const button of scroller.querySelectorAll('tbody button')) {
            const cell = button.closest('td').getBoundingClientRect();
            await expect(button.scrollWidth, `"${button.textContent}" is not cut`).toBeLessThanOrEqual(button.clientWidth);
            await expect(button.getBoundingClientRect().right, `"${button.textContent}" sits inside its cell`).toBeLessThanOrEqual(cell.right);
        }
    }
};

/**
 * Training › Onboarding: the ten modules a new tutor takes in strict order and
 * the five lessons open beside them, behind one progress gate. Once all 15
 * steps are done the certificate takes the gate's place; a lead tutor sees
 * Lead Tutor Onboarding above their onboarding record.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/training/onboarding/Onboarding.stories.jsx
 */
export default {
    title: 'Screens/Training/Onboarding/Overview',
    component: OnboardingPage,
    tags: ['!dev', '!autodocs'],
    parameters: {
        layout: 'fullscreen',
        fullPage: true,
        redline: { phone: true },
    },
    args: {
        onOpenModule: fn(),
        onContinueModule: fn(),
        onOpenLesson: fn(),
        onStartLesson: fn(),
        onAlsoAction: fn(),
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
        await at1280(() => expectTablesFit(canvasElement));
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
 * Board 1.1, Loading: the section headings, Progress included, stay while
 * onboarding loads, with skeleton rows in place of the steps.
 */
export const Loading = {
    name: 'Loading',
    parameters: {
        redline: {
            accept: [
                {
                    rule: 'center-line',
                    selector: 'div.plus-container-section-content.plus-container-section-content--single > div > div',
                    label: 'span | span',
                    reason: 'The loaded title and count share a baseline, so their skeletons share a bottom edge.',
                },
            ],
        },
    },
    args: { state: 'loading' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Onboarding' })).toBeInTheDocument();
        await expect(canvas.getByRole('status')).toHaveTextContent('Loading onboarding…');
        await expect(canvas.getByRole('heading', { level: 2, name: 'Progress' })).toBeInTheDocument();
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
        await expectFillsWindow(canvasElement);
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
        await at1280(() => expectTablesFit(canvasElement));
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

/**
 * Board 1 after a module is finished: Helping Students is done, 5 of 10
 * modules and 7 of 15 steps, and Tutoring Tools is the module open.
 */
export const FinishedModule = {
    name: 'Finished module',
    args: { state: 'modules', modulesDone: 5 },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Onboarding' })).toBeInTheDocument();
        await expect(canvas.getByText('7 of 15')).toBeInTheDocument();
        const modules = canvas.getByRole('table', { name: 'Onboarding modules' });
        await expect(canvas.getByText('5 of 10 done')).toBeInTheDocument();
        await expect(within(within(modules).getByText('Helping Students').closest('tr')).getByText('Done')).toBeInTheDocument();
        const open = within(modules).getByText('Tutoring Tools').closest('tr');
        await expect(within(open).getByText('In progress')).toBeInTheDocument();
        await expect(within(open).getByRole('button', { name: 'Continue module' })).toBeInTheDocument();
    },
};

/** On a phone, nothing scrolls sideways and Continue module stays in view beside its module. */
export const TestFitsPhone = {
    name: 'Test: fits a phone',
    tags: ['!dev'],
    args: { state: 'modules' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectFitsPhone(canvasElement, () => [
            canvas.getByRole('button', { name: 'Continue module' }),
            ...canvas.getAllByRole('button', { name: 'Start' }),
        ]);
    },
};

/** On a phone, Pick your first session is in view once onboarding is done. */
export const TestDoneFitsPhone = {
    name: 'Test: done fits a phone',
    tags: ['!dev'],
    args: { state: 'done' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectFitsPhone(canvasElement, () => [canvas.getByRole('button', { name: 'Pick your first session' })]);
    },
};
