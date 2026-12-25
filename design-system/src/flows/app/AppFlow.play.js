import { expect, userEvent, waitFor, within } from 'storybook/test';

import { inTestRunner, pressKey, setTestViewport, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';

import { answerSessionInformation } from '../toolkit/reflection/SessionInformationStep.play.js';

/**
 * Log in to PLUS as either tutor or supervisor, using Google or the demo picker.
 */
export async function logIn(canvasElement, { role = 'tutor', via = 'google', onDone } = {}) {
    const canvas = within(canvasElement);
    const loginH1 = await canvas.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
    expect(loginH1).not.toHaveFocus();
    const outerStage = canvasElement.querySelector('[data-area-stage]');
    if (outerStage) {
        expect(outerStage).toHaveAttribute('data-area-key', 'signed-out');
    }

    if (via === 'demo') {
        await userEvent.click(canvas.getByRole('button', { name: 'Try a demo' }));
        const demoH1 = await canvas.findByRole('heading', { level: 1, name: 'Try a demo' });
        await waitFor(() => expect(demoH1).toHaveFocus(), { timeout: 4000 });

        const radioLabel = role === 'supervisor' ? 'Supervisor' : 'Tutor';
        const radio = await canvas.findByRole('radio', { name: radioLabel });
        radio.focus();
        await userEvent.keyboard(' ');
        await waitFor(() => expect(radio).toBeChecked());

        await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    } else {
        await userEvent.click(canvas.getByRole('button', { name: 'Continue with Google' }));
    }

    const pageStage = canvasElement.querySelector('.plus-frame__surface [data-area-stage]');
    if (role === 'supervisor') {
        const homeH1 = await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' });
        await waitFor(() => expect(homeH1).toHaveFocus(), { timeout: 4000 });
        if (outerStage) {
            await waitFor(() => expect(outerStage).toHaveAttribute('data-area-key', 'signed-in'), { timeout: 4000 });
        }
        if (pageStage) {
            await waitFor(() => expect(pageStage).toHaveAttribute('data-area-key', 'home'), { timeout: 4000 });
            await waitFor(() => expect(pageStage).toHaveAttribute('data-area-phase', 'settled'), { timeout: 4000 });
        }
        const nav = canvas.getByRole('navigation', { name: 'Main' });
        expect(within(nav).getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
        if (onDone) {
            await waitFor(() => expect(onDone).toHaveBeenCalledWith('Home as a supervisor'), { timeout: 4000 });
        }
    } else {
        const homeH1 = await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
        await waitFor(() => expect(homeH1).toHaveFocus(), { timeout: 4000 });
        if (outerStage) {
            await waitFor(() => expect(outerStage).toHaveAttribute('data-area-key', 'signed-in'), { timeout: 4000 });
        }
        if (pageStage) {
            await waitFor(() => expect(pageStage).toHaveAttribute('data-area-key', 'home'), { timeout: 4000 });
            await waitFor(() => expect(pageStage).toHaveAttribute('data-area-phase', 'settled'), { timeout: 4000 });
        }
        const nav = canvas.getByRole('navigation', { name: 'Main' });
        expect(within(nav).getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
        if (onDone) {
            await waitFor(() => expect(onDone).toHaveBeenCalledWith('Home'), { timeout: 4000 });
        }
    }
}

/**
 * Log out of PLUS via the account menu.
 */
export async function logOut(canvasElement, { onSignOut } = {}) {
    const canvas = within(canvasElement);
    const outerStage = canvasElement.querySelector('[data-area-stage]');
    const accountBtn = canvas.getByRole('button', { name: /account menu/i });
    await userEvent.click(accountBtn);
    const signOutItem = await within(document.body).findByRole('menuitem', { name: /Log out/i });
    await userEvent.click(signOutItem);

    const postLoginH1 = await canvas.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
    await waitFor(() => expect(postLoginH1).toHaveFocus(), { timeout: 4000 });
    if (outerStage) {
        await waitFor(() => expect(outerStage).toHaveAttribute('data-area-key', 'signed-out'), { timeout: 4000 });
        await waitFor(() => expect(outerStage).toHaveAttribute('data-area-phase', 'settled'), { timeout: 4000 });
    }
    await waitFor(() => expect(canvas.getByText('You have been logged out.')).toBeInTheDocument(), { timeout: 4000 });
    if (onSignOut) {
        expect(onSignOut).toHaveBeenCalled();
    }
}

/**
 * Go back to Home from another area via the Sidebar (Go to): the page fades
 * to Home, the greeting takes focus and Home is the current row.
 */
export async function goHome(canvasElement, { greeting }) {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole('navigation', { name: 'Main' });
    const pageStage = canvasElement.querySelector('.plus-frame__surface [data-area-stage]');
    await userEvent.click(within(nav).getByRole('button', { name: 'Home' }));

    const homeH1 = await canvas.findByRole('heading', { level: 1, name: greeting });
    if (pageStage) {
        await waitFor(() => expect(pageStage).toHaveAttribute('data-area-key', 'home'), { timeout: 4000 });
        await waitFor(() => expect(pageStage).toHaveAttribute('data-area-phase', 'settled'), { timeout: 4000 });
    }
    await waitFor(() => expect(homeH1).toHaveFocus(), { timeout: 4000 });
    expect(within(nav).getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
}

/**
 * Open Sessions from the Sidebar (Go to): the page fades to Sessions, its
 * title takes focus and Sessions is the current row.
 */
export async function openSessions(canvasElement) {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole('navigation', { name: 'Main' });
    const pageStage = canvasElement.querySelector('.plus-frame__surface [data-area-stage]');
    await userEvent.click(within(nav).getByRole('button', { name: 'Sessions' }));

    const sessionsH1 = await canvas.findByRole('heading', { level: 1, name: 'Sessions' });
    if (pageStage) {
        await waitFor(() => expect(pageStage).toHaveAttribute('data-area-key', 'sessions'), { timeout: 4000 });
        await waitFor(() => expect(pageStage).toHaveAttribute('data-area-phase', 'settled'), { timeout: 4000 });
    }
    await waitFor(() => expect(sessionsH1).toHaveFocus(), { timeout: 4000 });
    expect(within(nav).getByRole('button', { name: 'Sessions' })).toHaveAttribute('aria-current', 'page');
}

/** Today's schedule on Home: what Next 5 days says of each day, by its label. */
export const homeDays = (canvasElement) => Object.fromEntries(
    within(within(canvasElement).getByTestId('next-5-days')).getAllByRole('group')
        .map((tile) => tile.getAttribute('aria-label').split(': '))
);

/**
 * Walk tutor: complete journey from Log in to Log out.
 */
export async function walkTutor(canvasElement, { reduced = false, onDone, onSignOut } = {}) {
    const canvas = within(canvasElement);

    // 1. Log in as a tutor (lands on Home)
    await logIn(canvasElement, { role: 'tutor', onDone });

    // Open Inbox from Sidebar bell, mark all as read, and close it
    const bell = canvas.getByRole('button', { name: /^Inbox/i });
    await userEvent.click(bell);
    const inboxHeading = await canvas.findByRole('heading', { level: 2, name: 'Inbox' });
    await waitFor(() => expect(inboxHeading).toBeInTheDocument());

    const markAllBtn = await canvas.findByRole('button', { name: 'Mark all as read' });
    await userEvent.click(markAllBtn);
    await waitFor(() => expect(bell).not.toHaveTextContent('3'));

    const closeInboxBtn = canvas.getByRole('button', { name: 'Close' });
    await userEvent.click(closeInboxBtn);
    await waitFor(() => expect(canvas.queryByRole('heading', { level: 2, name: 'Inbox' })).toBeNull());
    await waitFor(() => expect(bell).toHaveFocus());

    // Switch to Reflections via the Sidebar
    const nav = canvas.getByRole('navigation', { name: 'Main' });
    const pageStage = canvasElement.querySelector('.plus-frame__surface [data-area-stage]');
    await userEvent.click(within(nav).getByRole('button', { name: 'Reflections' }));

    const reflectionsH1 = await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
    await waitFor(() => expect(pageStage).toHaveAttribute('data-area-key', 'reflections'), { timeout: 4000 });
    await waitFor(() => expect(pageStage).toHaveAttribute('data-area-phase', 'settled'), { timeout: 4000 });
    await waitFor(() => expect(reflectionsH1).toHaveFocus(), { timeout: 4000 });
    expect(within(nav).getByRole('button', { name: 'Reflections' })).toHaveAttribute('aria-current', 'page');

    // 2. Open a reflection row (Drill into)
    const writeBtn = canvas.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' });
    await userEvent.click(writeBtn);

    const formH1 = await canvas.findByRole('heading', { level: 1, name: 'Session information' });
    const drillStage = canvasElement.querySelector('[data-drill-stage]');
    await waitFor(() => expect(drillStage).toHaveAttribute('data-drill-phase', 'settled'), { timeout: 4000 });
    expect(drillStage).toHaveAttribute('data-drill-mode', reduced ? 'fade' : 'grow');
    if (reduced) {
        expect(drillStage.querySelector('[data-drill-shell]')).toBeNull();
    }
    await waitFor(() => expect(formH1).toHaveFocus(), { timeout: 4000 });

    // 3. Step forward and back in the form (Step)
    const stepStage = canvasElement.querySelector('[data-step-stage]');
    await answerSessionInformation(canvas);
    await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));

    const studentsH1 = await canvas.findByRole('heading', { level: 1, name: 'How did each student do?' });
    expect(studentsH1).toBeInTheDocument();
    await waitFor(() => {
        expect(stepStage).toHaveAttribute('data-step-phase', 'settled');
        expect(stepStage.querySelector('[data-step-role="current"]')).toHaveAttribute('data-step-index', '1');
    }, { timeout: 4000 });
    if (reduced) {
        expect(stepStage.querySelector('[data-step-role="previous"]')).toBeNull();
    }
    await waitFor(() => expect(studentsH1).toHaveFocus(), { timeout: 4000 });

    await userEvent.click(canvas.getByRole('button', { name: 'Back' }));

    const sessionH1Again = await canvas.findByRole('heading', { level: 1, name: 'Session information' });
    expect(sessionH1Again).toBeInTheDocument();
    await waitFor(() => {
        expect(stepStage).toHaveAttribute('data-step-phase', 'settled');
        expect(stepStage.querySelector('[data-step-role="current"]')).toHaveAttribute('data-step-index', '0');
    }, { timeout: 4000 });
    if (reduced) {
        expect(stepStage.querySelector('[data-step-role="previous"]')).toBeNull();
    }
    

    // 4. Leave by a way out (Save and exit, Climb out)
    await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));

    await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
    await waitFor(() => expect(drillStage).toHaveAttribute('data-drill-phase', 'settled'), { timeout: 4000 });
    expect(drillStage).toHaveAttribute('data-drill-mode', reduced ? 'fade' : 'shrink');
    if (reduced) {
        expect(drillStage.querySelector('[data-drill-shell]')).toBeNull();
    }
    const restoredWrite = canvas.getByRole('link', { name: 'Wed, Nov 18' });
    await waitFor(() => expect(restoredWrite).toHaveFocus(), { timeout: 4000 });

    // 5. Go to Lessons by the Sidebar (Go to)
    await userEvent.click(within(nav).getByRole('button', { name: /Lessons/ }));

    const lessonsH1 = await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
    await waitFor(() => expect(pageStage).toHaveAttribute('data-area-key', 'lessons'), { timeout: 4000 });
    await waitFor(() => expect(pageStage).toHaveAttribute('data-area-phase', 'settled'), { timeout: 4000 });
    await waitFor(() => expect(lessonsH1).toHaveFocus(), { timeout: 4000 });
    expect(within(nav).getByRole('button', { name: /Lessons/ })).toHaveAttribute('aria-current', 'page');

    // 6. Open a lesson card (Drill into)
    const resumeBtn = canvas.getByRole('button', { name: 'Resume' });
    await userEvent.click(resumeBtn);

    const lessonH1 = await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });
    const lessonsDrillStage = canvasElement.querySelector('[data-drill-stage]');
    await waitFor(() => expect(lessonsDrillStage).toHaveAttribute('data-drill-phase', 'settled'), { timeout: 4000 });
    expect(lessonsDrillStage).toHaveAttribute('data-drill-mode', reduced ? 'fade' : 'grow');
    if (reduced) {
        expect(lessonsDrillStage.querySelector('[data-drill-shell]')).toBeNull();
    }
    await waitFor(() => expect(lessonH1).toHaveFocus(), { timeout: 4000 });

    // 7. Step a section (Step)
    const nextBtn = canvas.getByRole('button', { name: 'Next' });
    await waitFor(() => expect(nextBtn).toBeEnabled(), { timeout: 4000 });
    await userEvent.click(nextBtn);

    const step2H2 = await canvas.findByRole('heading', { level: 2, name: 'Try it: a student who gives up' });
    expect(step2H2).toBeInTheDocument();
    const lessonStepStage = canvasElement.querySelector('[data-step-stage]');
    await waitFor(() => {
        expect(lessonStepStage).toHaveAttribute('data-step-phase', 'settled');
        expect(lessonStepStage.querySelector('[data-step-role="current"]')).toHaveAttribute('data-step-index', '3');
    }, { timeout: 4000 });
    if (reduced) {
        expect(lessonStepStage.querySelector('[data-step-role="previous"]')).toBeNull();
    }
    await waitFor(() => expect(lessonH1).toHaveFocus(), { timeout: 4000 });

    // 8. Climb back (Climb out)
    await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));

    await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
    await waitFor(() => expect(lessonsDrillStage).toHaveAttribute('data-drill-phase', 'settled'), { timeout: 4000 });
    expect(lessonsDrillStage).toHaveAttribute('data-drill-mode', reduced ? 'fade' : 'shrink');
    if (reduced) {
        expect(lessonsDrillStage.querySelector('[data-drill-shell]')).toBeNull();
    }
    const restoredResume = canvas.getByRole('button', { name: 'Resume' });
    await waitFor(() => expect(restoredResume).toHaveFocus(), { timeout: 4000 });

    // 9. Click one unbuilt Sidebar row (nothing happens)
    await userEvent.click(within(nav).getByRole('button', { name: 'Onboarding' }));
    expect(canvas.getByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: /Lessons/ })).toHaveAttribute('aria-current', 'page');

    // 10. Go back to Home via the Sidebar
    await goHome(canvasElement, { greeting: 'Good afternoon, Jordan' });

    // 11. Home to Sessions and back: today's session waits as a tab under the row
    await openSessions(canvasElement);
    expect(within(nav).getByRole('button', { name: '3:30 PM · Ms. Whitaker' })).toBeInTheDocument();
    await goHome(canvasElement, { greeting: 'Good afternoon, Jordan' });

    // 12. Log out, see Log in
    await logOut(canvasElement, { onSignOut });
}

/**
 * Walk supervisor: complete journey from Log in to Log out.
 */
export async function walkSupervisor(canvasElement, { reduced = false, onDone, onBackToList, onSignOut } = {}) {
    const canvas = within(canvasElement);

    // 1. Log in as a supervisor
    await logIn(canvasElement, { role: 'supervisor', onDone });

    // Lands on Home
    await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' });

    // Navigate to Tutors via Sidebar
    const nav = canvas.getByRole('navigation', { name: 'Main' });
    const tutorsNavBtn = within(nav).getByRole('button', { name: 'Tutors' });
    await userEvent.click(tutorsNavBtn);

    const tutorsH1 = await canvas.findByRole('heading', { level: 1, name: 'Tutors' });
    const pageStage = canvasElement.querySelector('.plus-frame__surface [data-area-stage]');
    if (pageStage) {
        await waitFor(() => expect(pageStage).toHaveAttribute('data-area-key', 'tutors'), { timeout: 4000 });
        await waitFor(() => expect(pageStage).toHaveAttribute('data-area-phase', 'settled'), { timeout: 4000 });
    }
    await waitFor(() => expect(tutorsH1).toHaveFocus(), { timeout: 4000 });

    // 2. Open a tutor (Ben Carter) (Drill into)
    const benRowBtn = within(canvasElement.querySelector('main')).getByRole('link', { name: 'Ben Carter' });
    await userEvent.click(benRowBtn);

    const recordH1 = await canvas.findByRole('heading', { level: 1, name: 'Ben Carter' });
    const drillStage = canvasElement.querySelector('[data-drill-stage]');
    await waitFor(() => expect(drillStage).toHaveAttribute('data-drill-phase', 'settled'), { timeout: 4000 });
    expect(drillStage).toHaveAttribute('data-drill-mode', reduced ? 'fade' : 'grow');
    if (reduced) {
        expect(drillStage.querySelector('[data-drill-shell]')).toBeNull();
    }
    await waitFor(() => expect(recordH1).toHaveFocus(), { timeout: 4000 });

    expect(within(nav).getByRole('button', { name: 'Ben Carter' })).toHaveAttribute('aria-current', 'page');

    // 3. Switch record tabs (Switch views)
    const statusTab = canvas.getByRole('tab', { name: 'Status' });
    await userEvent.click(statusTab);

    expect(await canvas.findByText('Clearances')).toBeInTheDocument();
    const slideStage = canvasElement.querySelector('[data-slide-views]');
    await waitFor(() => {
        expect(slideStage).toHaveAttribute('data-view-phase', 'settled');
        expect(slideStage.querySelector('[data-view-role="current"]')).toHaveAttribute('data-view-key', 'status');
    }, { timeout: 4000 });
    if (reduced) {
        expect(slideStage.querySelector('[data-view-role="previous"]')).toBeNull();
    }
    expect(statusTab).toHaveAttribute('aria-selected', 'true');
    await waitFor(() => expect(statusTab).toHaveFocus(), { timeout: 4000 });

    // 4. Climb back by the Breadcrumb (Climb out)
    const breadcrumbBack = canvas.getByRole('link', { name: 'Tutors' });
    await userEvent.click(breadcrumbBack);

    await canvas.findByRole('heading', { level: 1, name: 'Tutors' });
    await waitFor(() => expect(drillStage).toHaveAttribute('data-drill-phase', 'settled'), { timeout: 4000 });
    expect(drillStage).toHaveAttribute('data-drill-mode', reduced ? 'fade' : 'shrink');
    if (reduced) {
        expect(drillStage.querySelector('[data-drill-shell]')).toBeNull();
    }
    const restoredBenBtn = within(canvasElement.querySelector('main')).getByRole('link', { name: 'Ben Carter' });
    await waitFor(() => expect(restoredBenBtn).toHaveFocus(), { timeout: 4000 });
    if (onBackToList) {
        expect(onBackToList).toHaveBeenCalled();
    }

    // 5. Open a second tutor (Hugo Baker) (Drill into)
    const devRowBtn = within(canvasElement.querySelector('main')).getByRole('link', { name: 'Hugo Baker' });
    await userEvent.click(devRowBtn);

    const devH1 = await canvas.findByRole('heading', { level: 1, name: 'Hugo Baker' });
    await waitFor(() => expect(drillStage).toHaveAttribute('data-drill-phase', 'settled'), { timeout: 4000 });
    expect(drillStage).toHaveAttribute('data-drill-mode', reduced ? 'fade' : 'grow');
    if (reduced) {
        expect(drillStage.querySelector('[data-drill-shell]')).toBeNull();
    }
    await waitFor(() => expect(devH1).toHaveFocus(), { timeout: 4000 });

    // 6. See two session tabs
    const firstTab = within(nav).getByRole('button', { name: 'Ben Carter' });
    const secondTab = within(nav).getByRole('button', { name: 'Hugo Baker' });
    expect(firstTab).toBeInTheDocument();
    expect(secondTab).toBeInTheDocument();
    expect(secondTab).toHaveAttribute('aria-current', 'page');

    // 7. Reselect the first (Ben Carter) (Drill into / Add and remove, then Go to)
    await userEvent.click(firstTab);

    const benH1Again = await canvas.findByRole('heading', { level: 1, name: 'Ben Carter' });
    expect(benH1Again).toBeInTheDocument();
    await waitFor(() => expect(drillStage).toHaveAttribute('data-drill-phase', 'settled'), { timeout: 4000 });
    expect(drillStage).toHaveAttribute('data-drill-mode', reduced ? 'fade' : 'grow');
    if (reduced) {
        expect(drillStage.querySelector('[data-drill-shell]')).toBeNull();
    }
    await waitFor(() => expect(firstTab).toHaveFocus(), { timeout: 4000 });
    expect(within(nav).getByRole('button', { name: 'Ben Carter' })).toHaveAttribute('aria-current', 'page');

    // 8. Close a tab (Close Ben Carter) (Climb out / Add and remove, then Go to)
    // Close takes the count's place on hover and keyboard focus, so reach the tab first.
    within(nav).getByRole('button', { name: 'Ben Carter' }).focus();
    const closeBenBtn = within(nav).getByRole('button', { name: 'Close Ben Carter' });
    await userEvent.click(closeBenBtn);

    await canvas.findByRole('heading', { level: 1, name: 'Tutors' });
    await waitFor(() => expect(drillStage).toHaveAttribute('data-drill-phase', 'settled'), { timeout: 4000 });
    expect(drillStage).toHaveAttribute('data-drill-mode', reduced ? 'fade' : 'shrink');
    if (reduced) {
        expect(drillStage.querySelector('[data-drill-shell]')).toBeNull();
    }
    expect(within(nav).queryByRole('button', { name: 'Ben Carter' })).toBeNull();
    expect(within(nav).getByRole('button', { name: 'Hugo Baker' })).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: 'Tutors' })).toHaveAttribute('aria-current', 'page');
    const restoredRowAfterClose = within(canvasElement.querySelector('main')).getByRole('link', { name: 'Hugo Baker' });
    await waitFor(() => expect(restoredRowAfterClose).toHaveFocus(), { timeout: 4000 });

    // 9. Go back to Home via the Sidebar
    await goHome(canvasElement, { greeting: 'Good afternoon, Sam' });

    // 10. Log out, see Log in
    await logOut(canvasElement, { onSignOut });
}

/**
 * The whole app is in the window: its first Sidebar row and the account row at
 * its foot both show, so nothing outside the Page area has scrolled.
 * @param {HTMLElement} canvasElement
 */
export const expectSidebarInView = async (canvasElement) => {
    const nav = within(canvasElement).getByRole('navigation', { name: 'Main' });
    const home = within(nav).getByRole('button', { name: 'Home' }).getBoundingClientRect();
    const account = within(canvasElement).getByRole('button', { name: /account menu/i }).getBoundingClientRect();
    const top = canvasElement.querySelector('.plus-page-view__well')?.getBoundingClientRect().top ?? 0;
    await expect(home.top, 'the first Sidebar row is in view').toBeGreaterThanOrEqual(top);
    await expect(account.bottom, 'the account row is in view').toBeLessThanOrEqual(window.innerHeight);
};

const WINDOW_HEIGHT = 900;

/**
 * Leaves work half done in a wide window, then puts the app beside another window and back: narrowed to 900, widened to
 * 1100, and Ctrl+[ pressed twice. Test runner only, since it resizes the window and presses real keys.
 * @param {HTMLElement} canvasElement
 * @param {() => Promise<(when: string) => Promise<void>>} startWork does the work, and resolves to a check that it is all still there
 */
export async function expectWorkKeptThroughAResize(canvasElement, startWork) {
    if (!inTestRunner()) return;
    const frame = canvasElement.querySelector('.plus-frame');
    const sidebarState = (docked, why) => waitFor(() => {
        expect(frame.classList.contains('plus-frame--sidebar-docked'), why).toBe(docked);
        expect(Boolean(frame.querySelector('.plus-frame__sidebar')), why).toBe(docked);
    });
    await withTestViewport(1440, WINDOW_HEIGHT, async () => {
        await sidebarState(true, 'docked at 1440');
        const expectKept = await startWork();

        await setTestViewport(900, WINDOW_HEIGHT);
        await sidebarState(false, 'closed at 900');
        await expectKept('narrowed to 900');

        await setTestViewport(1100, WINDOW_HEIGHT);
        await sidebarState(true, 'docked at 1100');
        await expectKept('widened to 1100');

        window.focus();
        await pressKey('Control+BracketLeft');
        await sidebarState(false, 'the first Ctrl+[');
        await expectKept('the first Ctrl+[');
        await pressKey('Control+BracketLeft');
        await sidebarState(true, 'the second Ctrl+[');
        await expectKept('the second Ctrl+[');
    });
}

/** A check that `field` is the same field, with `value` in it and focus on it. */
export const fieldKept = (field, value) => async (when) => {
    await expect(field.isConnected, `${when}: the page was not built again`).toBe(true);
    await expect(field, `${when}: what they wrote`).toHaveValue(value);
    await expect(field, `${when}: where they were writing`).toHaveFocus();
};
