import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { newPress } from '@/storybook-docs/lib/new-press.js';
import { MotionPreferenceContext } from '@/lib/motionPreference';
import { chooseReason, reasonField } from '../toolkit/no-show/NoShowFlow.play.js';
import { answerSessionInformation } from '../toolkit/reflection/SessionInformationStep.play.js';
import { answerStudents, openSection } from '../toolkit/reflection/StudentsStep.play.js';
import { answerWrapUp } from '../toolkit/reflection/WrapUpStep.play.js';
import { answerReport } from '../toolkit/report/ReportFlow.play.js';
import { TUTOR } from '../toolkit/fixtures.js';
import { OPEN_SESSION_TABS } from '../toolkit/sessions/SessionsPage.jsx';
import { DECISION_FLAGS } from '../admin/sessions/ApprovalsTable.jsx';
import { openTutorsModals } from '../admin/tutors/TutorsFlow.play.js';
import { MY_TUTORS, SUPERVISOR_ACCOUNT } from '../admin/tutors/fixtures.js';
import {
    JOURNEY_ASSIGNED,
    JOURNEY_DONE_LESSONS,
    JOURNEY_LESSONS,
    RETURNING_ASSIGNED,
    RETURNING_LESSONS,
} from '../training/lessons/fixtures.js';
import {
    DRAWN_ANSWER,
    DRAWN_FEEDBACK_1,
    JOURNEY_LESSON_CONTENT,
} from '../training/lessons/lessonFixtures.js';
import { CERTIFICATE_EARNED_TODO_ITEMS, HOME_SESSION_TWO_SESSIONS } from '../home/fixtures.js';
import { DAY_TILE_REDLINE_ACCEPT } from '@/screens/home/home/dayTileRedline.js';
import { expectSidebarInView, expectWorkKeptThroughAResize, fieldKept, goHome, homeDays, logIn, logOut, openSessions, walkSupervisor, walkTutor } from './AppFlow.play.js';
import AppFlow from './AppFlow.jsx';

/**
 * App journey tests: the connected app hosting the built Flows under one
 * Frame. State is in memory: reload starts at Log in, the URL never changes.
 * Log in leads into the app; a tutor lands on Home; the Sidebar moves between
 * Home, Sessions, Reflections and Lessons; rows for unbuilt areas do nothing;
 * Log out returns to Log in. Tagged !dev so the Storybook tests run them and
 * the sidebar leaves the page out.
 */
export default {
    title: 'Flows/Program Administration/No blueprint scenario/App journey',
    component: AppFlow,
    tags: ['!autodocs', '!dev'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: {
        role: 'tutor',
        hasAccepted: false,
        initialSignedIn: false,
        initialArea: 'reflections',
        initialScreen: 'login',
        initialNotice: 'none',
        account: TUTOR,
        lessons: JOURNEY_LESSONS,
        assigned: JOURNEY_ASSIGNED,
        lessonContent: JOURNEY_LESSON_CONTENT,
        defaultAnswer: DRAWN_ANSWER,
        getFeedback: fn(async () => DRAWN_FEEDBACK_1),
        saveOutcome: 'success',
        onLessonUnavailable: fn(),
        onLessonDone: fn(),
        onLessonExit: fn(),
        onFeedbackError: fn(),
        reflectionsState: 'owed',
        inboxCount: 3,
        tutors: MY_TUTORS,
        onDone: fn(),
        onInbox: fn(),
        onSignOut: fn(),
        onOpenTutor: fn(),
        onBackToList: fn(),
        onRemind: fn(),
        onRemindSelected: fn(),
        onExport: fn(),
        onSaveProfile: fn(),
        onRemoveTutor: fn(),
        onAddTutorsSuccess: fn(),
        onImportTutorsSuccess: fn(),
    },
    // A walk can end while the Sidebar still fades its rows in, or the page it
    // led to fades in. Wait for both, so the accessibility scan reads the settled colors.
    afterEach: async ({ canvasElement }) => {
        await waitFor(() => expect(canvasElement.querySelector('[data-swapping]')).toBeNull());
        await waitFor(() => {
            const fading = (canvasElement.getAnimations?.({ subtree: true }) ?? []).filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity);
            expect(fading).toHaveLength(0);
        }, { timeout: 4000 });
    },
};

const TEST = ['!dev'];

/**
 * The whole connected app, starting at Log in.
 */
export const WholeApp = {
    name: 'Whole app',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const loginH1 = await canvas.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
        expect(loginH1).not.toHaveFocus();
    },
};

/** Test walk: first-time tutor logs in and lands on Home. */
export const TestLogInLandHome = {
    name: 'Test: log in then land on Home',
    tags: TEST,
    args: {
        role: 'tutor',
        hasAccepted: false,
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const loginH1 = await canvas.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
        expect(loginH1).not.toHaveFocus();

        await userEvent.click(canvas.getByRole('button', { name: 'Continue with Google' }));

        const beforeH1 = await canvas.findByRole('heading', { level: 1, name: 'Before you start' });
        await waitFor(() => expect(beforeH1).toHaveFocus());
        expect(canvas.getByText(/Welcome, Jordan\./)).toBeInTheDocument();

        const acceptBox = canvas.getByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
        await userEvent.click(acceptBox);
        await userEvent.click(canvas.getByRole('button', { name: 'Continue to PLUS' }));

        const homeH1 = await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
        await waitFor(() => expect(homeH1).toHaveFocus());

        const sidebarBefore = canvas.getByRole('navigation', { name: 'Main' });
        expect(sidebarBefore).not.toBeNull();

        const nav = canvas.getByRole('navigation', { name: 'Main' });
        expect(within(nav).getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');

        await userEvent.click(within(nav).getByRole('button', { name: /Lessons/ }));

        const lessonsH1 = await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await waitFor(() => expect(lessonsH1).toHaveFocus());
        expect(canvas.getByRole('navigation', { name: 'Main' })).toBe(sidebarBefore);
        expect(args.onDone).toHaveBeenCalled();
    },
};

/** Test walk: change area from Reflections to Lessons and back. */
export const TestChangeAreaLessonsAndBack = {
    name: 'Test: change area to Lessons and back',
    tags: TEST,
    args: {
        role: 'tutor',
        hasAccepted: true,
        initialSignedIn: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const reflectionsH1 = await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        expect(reflectionsH1).not.toHaveFocus();

        const sidebarBefore = canvas.getByRole('navigation', { name: 'Main' });
        expect(sidebarBefore).not.toBeNull();

        const nav = canvas.getByRole('navigation', { name: 'Main' });
        await userEvent.click(within(nav).getByRole('button', { name: /Lessons/ }));

        const lessonsH1 = await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await waitFor(() => expect(lessonsH1).toHaveFocus());
        expect(canvas.getByRole('navigation', { name: 'Main' })).toBe(sidebarBefore);

        await userEvent.click(within(nav).getByRole('button', { name: 'Reflections' }));

        const backH1 = await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        await waitFor(() => expect(backH1).toHaveFocus());
        expect(canvas.getByRole('navigation', { name: 'Main' })).toBe(sidebarBefore);
    },
};

/**
 * Open tabs: Sessions in the app, its Schedule turned to List on Next week,
 * with today's session and Monday's open as tabs under the Sessions row.
 */
export const OpenTabs = {
    name: 'Open tabs',
    args: {
        hasAccepted: true,
        initialSignedIn: true,
        initialArea: 'sessions',
        sessionTabs: OPEN_SESSION_TABS,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Sessions' });
        const nav = canvas.getByRole('navigation', { name: 'Main' });
        const tabs = within(nav).getByRole('list', { name: 'Open Sessions' });
        expect(within(tabs).getByRole('button', { name: '3:30 PM · Ms. Whitaker' })).toBeInTheDocument();
        expect(within(tabs).getByRole('button', { name: 'Mon · Mr. Okafor' })).toBeInTheDocument();

        // The Schedule opens on Calendar; this story reads its list.
        await userEvent.click(canvas.getByRole('radio', { name: 'List' }));
        await waitFor(() => expect(canvas.getByRole('radio', { name: 'List' })).toHaveAttribute('aria-checked', 'true'));
        await userEvent.click(canvas.getByRole('button', { name: /^Show: / }));
        await waitFor(() => expect(within(document.body).getAllByRole('option', { name: 'Next week' }).length).toBeGreaterThan(0));
        await userEvent.click(within(document.body).getAllByRole('option', { name: 'Next week' }).at(-1));
        await waitFor(() => expect(canvas.getByRole('button', { name: /^Show: / })).toHaveTextContent('Show: Next week'));
    },
};

/** Test walk: Close takes one session tab away, Log out brings it back, and Close all takes every one. */
export const TestCloseSessionTabs = {
    name: 'Test: close session tabs',
    tags: TEST,
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    args: {
        hasAccepted: true,
        initialSignedIn: true,
        initialArea: 'home',
        sessionTabs: OPEN_SESSION_TABS,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
        await openSessions(canvasElement);
        let nav = canvas.getByRole('navigation', { name: 'Main' });

        // A tab's Close shows while the pointer is over its row or focus is in it.
        within(nav).getByRole('button', { name: 'Mon · Mr. Okafor' }).focus();
        await userEvent.click(await within(nav).findByRole('button', { name: 'Close Mon · Mr. Okafor' }));
        await waitFor(() => expect(within(nav).queryByRole('button', { name: 'Mon · Mr. Okafor' })).toBeNull(), { timeout: 5000 });
        expect(within(nav).getByRole('button', { name: '3:30 PM · Ms. Whitaker' })).toBeInTheDocument();

        await logOut(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Continue with Google' }));
        await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
        nav = canvas.getByRole('navigation', { name: 'Main' });
        expect(within(nav).getByRole('button', { name: 'Mon · Mr. Okafor' })).toBeInTheDocument();
        expect(within(nav).getByRole('button', { name: '3:30 PM · Ms. Whitaker' })).toBeInTheDocument();

        // Close all shows while the pointer is over the Sessions row or focus is in it.
        within(nav).getByRole('button', { name: 'Sessions' }).focus();
        await userEvent.click(await within(nav).findByRole('button', { name: 'Close all 2 sessions tabs' }));
        await waitFor(() => expect(within(nav).queryByRole('list', { name: 'Open Sessions' })).toBeNull(), { timeout: 5000 });
        expect(canvas.getByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
    },
};

const HOME_WALK = {
    tags: TEST,
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
};
const HOME_ARGS = { hasAccepted: true, initialSignedIn: true, initialArea: 'home' };
const GREETING = { greeting: 'Good afternoon, Jordan' };

/** Sessions, with its Schedule turned to List. */
const openSessionsList = async (canvasElement) => {
    await openSessions(canvasElement);
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('radio', { name: 'List' }));
    await waitFor(() => expect(canvas.getByRole('radio', { name: 'List' })).toHaveAttribute('aria-checked', 'true'));
    return canvas;
};

/** Test walk: with two sessions at one school today, Open session on Home opens the one the card shows. */
export const TestOpenTheSessionHomeShows = {
    ...HOME_WALK,
    name: 'Test: Home opens the session it shows',
    args: { ...HOME_ARGS, homeSession: HOME_SESSION_TWO_SESSIONS },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const nav = within(canvas.getByRole('navigation', { name: 'Main' }));
        await userEvent.click(await canvas.findByRole('button', { name: 'Alvarez' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Open session' }));
        await canvas.findByRole('heading', { level: 1, name: 'Get ready' });
        await waitFor(() => expect(nav.getByRole('button', { name: /^Switch session/ })).toHaveAccessibleName('Switch session: 1:40 PM · Alvarez'));

        await openSessions(canvasElement);
        await goHome(canvasElement, GREETING);
        await userEvent.click(canvas.getByRole('button', { name: 'Whitaker' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Open session' }));
        await canvas.findByRole('heading', { level: 1, name: 'Get ready' });
        await waitFor(() => expect(nav.getByRole('button', { name: /^Switch session/ })).toHaveAccessibleName('Switch session: 3:30 PM · Ms. Whitaker'));
    },
};

/** Test walk: a fill-in taken, then undone, in Sessions shows on Home each time. */
export const TestHomeFollowsATake = {
    ...HOME_WALK,
    name: 'Test: Home follows a fill-in taken and undone in Sessions',
    args: HOME_ARGS,
    play: async ({ canvasElement }) => {
        await expect(homeDays(canvasElement)['Wed 25']).toBe('— · Free');
        let canvas = await openSessionsList(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Take session, Roosevelt Middle, Wed, Nov 25' }));
        await goHome(canvasElement, GREETING);
        await expect(homeDays(canvasElement)['Wed 25']).toBe('10:00 AM · Haddad');

        await openSessions(canvasElement);
        canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Undo' }));
        await goHome(canvasElement, GREETING);
        await expect(homeDays(canvasElement)['Wed 25']).toBe('— · Free');
    },
};

/** Test walk: a session called off, then withdrawn, in Sessions shows on Home each time. */
export const TestHomeFollowsACallOff = {
    ...HOME_WALK,
    name: 'Test: Home follows a session called off and withdrawn in Sessions',
    args: HOME_ARGS,
    play: async ({ canvasElement }) => {
        const body = within(document.body);
        const more = 'More actions, Westview K-8, Mon, Nov 23';
        await expect(homeDays(canvasElement)['Mon 23']).toBe('1:45 PM · Okafor');
        const canvas = await openSessionsList(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: /^Show: / }));
        await userEvent.click((await body.findAllByRole('option', { name: 'Next week' })).at(-1));
        await userEvent.click(await canvas.findByRole('button', { name: more }));
        await userEvent.click(await body.findByRole('menuitem', { name: 'Call off this session' }));
        const dialog = within(await body.findByRole('dialog'));
        await userEvent.click(await dialog.findByRole('combobox', { name: /Reason/ }));
        await userEvent.click((await body.findAllByRole('option', { name: 'Illness' })).at(-1));
        await userEvent.click(dialog.getByRole('button', { name: 'Call off session' }));
        await waitFor(() => expect(body.queryByRole('dialog')).toBeNull());
        await goHome(canvasElement, GREETING);
        await expect(homeDays(canvasElement)['Mon 23']).toBe('1:45 PM · Called off');

        await openSessions(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: more }));
        await userEvent.click(await body.findByRole('menuitem', { name: 'Withdraw call-off' }));
        await goHome(canvasElement, GREETING);
        await expect(homeDays(canvasElement)['Mon 23']).toBe('1:45 PM · Okafor');
    },
};

/** Test walk: choosing an unbuilt area does nothing. */
export const TestUnbuiltRowDoesNothing = {
    name: 'Test: a row for an unbuilt area does nothing',
    tags: TEST,
    args: {
        role: 'tutor',
        hasAccepted: true,
        initialSignedIn: true,
        initialArea: 'reflections',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const reflectionsH1 = await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        expect(reflectionsH1).not.toHaveFocus();

        const sidebarBefore = canvas.getByRole('navigation', { name: 'Main' });
        expect(sidebarBefore).not.toBeNull();

        const nav = canvas.getByRole('navigation', { name: 'Main' });

        // Click Onboarding row (unbuilt area)
        await userEvent.click(within(nav).getByRole('button', { name: 'Onboarding' }));
        expect(canvas.getByRole('heading', { level: 1, name: 'Reflections' })).toBeInTheDocument();
        expect(within(nav).getByRole('button', { name: 'Reflections' })).toHaveAttribute('aria-current', 'page');

        // Verify built area change still works and Sidebar DOM node is preserved
        await userEvent.click(within(nav).getByRole('button', { name: /Lessons/ }));
        const lessonsH1 = await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await waitFor(() => expect(lessonsH1).toHaveFocus());
        expect(canvas.getByRole('navigation', { name: 'Main' })).toBe(sidebarBefore);
    },
};

/** Test walk: logging out returns to Log in. */
export const TestLogOutReturnsToLogIn = {
    name: 'Test: log out returns to Log in',
    tags: TEST,
    args: {
        role: 'tutor',
        hasAccepted: true,
        initialSignedIn: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const reflectionsH1 = await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        expect(reflectionsH1).not.toHaveFocus();

        const sidebarBefore = canvas.getByRole('navigation', { name: 'Main' });
        expect(sidebarBefore).not.toBeNull();

        // Outer stage keyed on signed-in / signed-out
        const outerStage = canvasElement.querySelector('[data-area-stage]');
        expect(outerStage).toHaveAttribute('data-area-key', 'signed-in');

        // The page's stage inside Frame
        const pageStage = canvasElement.querySelector('.plus-frame__surface [data-area-stage]');
        expect(pageStage).toHaveAttribute('data-area-key', 'reflections');

        // The Sidebar landmark is not inside that stage
        expect(pageStage.contains(sidebarBefore)).toBe(false);

        const nav = canvas.getByRole('navigation', { name: 'Main' });

        // Area change to Lessons before Log out
        await userEvent.click(within(nav).getByRole('button', { name: /Lessons/ }));
        const lessonsH1 = await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await waitFor(() => expect(lessonsH1).toHaveFocus());
        expect(canvas.getByRole('navigation', { name: 'Main' })).toBe(sidebarBefore);

        // Page stage key changes from Reflections to Lessons and Sidebar is not inside it
        await waitFor(() => expect(pageStage).toHaveAttribute('data-area-key', 'lessons'));
        expect(pageStage.contains(sidebarBefore)).toBe(false);

        // Return to Reflections before Log out
        await userEvent.click(within(nav).getByRole('button', { name: 'Reflections' }));
        const backH1 = await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        await waitFor(() => expect(backH1).toHaveFocus());
        expect(canvas.getByRole('navigation', { name: 'Main' })).toBe(sidebarBefore);
        await waitFor(() => expect(pageStage).toHaveAttribute('data-area-key', 'reflections'));

        // Open account menu in Sidebar
        await userEvent.click(canvas.getByRole('button', { name: /account menu/i }));

        // Click Log out
        const signOut = await within(document.body).findByRole('menuitem', { name: 'Log out' });
        await userEvent.click(signOut);

        // Verify return to Log in with focus on h1 and outer stage's key changes on Log out
        const loginH1 = await canvas.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
        await waitFor(() => expect(loginH1).toHaveFocus());
        await waitFor(() => expect(outerStage).toHaveAttribute('data-area-key', 'signed-out'));
        await waitFor(() => expect(canvas.getByText('You have been logged out.')).toBeInTheDocument());
    },
};

/** Test walk: the account menu opens and closes from the keyboard on a long page, and the page stays where it was. */
export const TestAccountMenuKeepsThePageStill = {
    name: 'Test: account menu keeps the page still',
    tags: TEST,
    args: {
        hasAccepted: true,
        initialSignedIn: true,
        initialArea: 'home',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
        await expectSidebarInView(canvasElement);
        const account = canvas.getByRole('button', { name: /account menu/i });
        account.focus();
        await expectSidebarInView(canvasElement);
        await userEvent.keyboard('{Enter}');
        await within(document.body).findByRole('menuitem', { name: 'Profile' });
        await expectSidebarInView(canvasElement);
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(within(document.body).queryByRole('menuitem', { name: 'Profile' })).toBeNull());
        await waitFor(() => expect(account).toHaveFocus());
        await expectSidebarInView(canvasElement);
    },
};

/** Test walk: the account menu opens Profile, and an edit left unsaved is still there on the way back. */
export const TestProfileFromTheAccountMenu = {
    name: 'Test: open Profile from the account menu',
    tags: TEST,
    args: {
        hasAccepted: true,
        initialSignedIn: true,
        initialArea: 'home',
        onSaveMyProfile: fn(),
    },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        const openProfile = async () => {
            await userEvent.click(canvas.getByRole('button', { name: /account menu/i }));
            await userEvent.click(await within(document.body).findByRole('menuitem', { name: 'Profile' }));
            await canvas.findByRole('heading', { level: 1, name: 'Profile' });
            // The page takes typing once its fade in is over.
            const pageStage = canvas.getByRole('heading', { level: 1, name: 'Profile' }).closest('[data-area-stage]');
            await waitFor(() => expect(pageStage).toHaveAttribute('data-area-phase', 'settled'));
        };
        await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
        await openProfile();
        await userEvent.type(canvas.getByRole('textbox', { name: /Another email/ }), 'jordan@example.com');

        await userEvent.click(within(canvas.getByRole('navigation', { name: 'Main' })).getByText('Home'));
        await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
        await waitFor(() => expect(canvas.queryByRole('heading', { level: 1, name: 'Profile' })).toBeNull());
        await openProfile();
        const other = canvas.getByRole('textbox', { name: /Another email/ });
        await expect(other).toHaveValue('jordan@example.com');
        await userEvent.click(canvas.getByRole('button', { name: 'Save About you' }));
        await canvas.findByText('Saved');
        await expect(args.onSaveMyProfile).toHaveBeenCalledWith('about', expect.objectContaining({ otherEmail: 'jordan@example.com' }));
    },
};

/** Test walk: Write reflection opens with Drill, returns by Sidebar back arrow, Save and exit, and submit confirmation. */
export const TestDrillWriteAndWaysOut = {
    name: 'Test: drill into Write reflection and return by each way out',
    tags: TEST,
    args: {
        role: 'tutor',
        hasAccepted: true,
        initialSignedIn: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const sidebarBefore = canvas.getByRole('navigation', { name: 'Main' });

        // 1. Open Write from row and return by Sidebar back arrow
        await userEvent.click(canvas.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' }));
        const formH1 = await canvas.findByRole('heading', { level: 1, name: 'Session information' });
        await waitFor(() => expect(formH1).toHaveFocus());
        expect(canvas.getByRole('navigation', { name: 'Main' })).toBe(sidebarBefore);

        await userEvent.click(canvas.getByRole('button', { name: 'Reflections' }));
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const restoredWrite1 = canvas.getByRole('link', { name: /^Wed, Nov 18(,|$)/ });
        await waitFor(() => expect(restoredWrite1).toHaveFocus());
        expect(canvas.getByRole('navigation', { name: 'Main' })).toBe(sidebarBefore);

        // 2. Open Write from row again and return by Save and exit
        await userEvent.click(restoredWrite1);
        await canvas.findByRole('heading', { level: 1, name: 'Session information' });
        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const restoredWrite2 = canvas.getByRole('link', { name: /^Wed, Nov 18(,|$)/ });
        await waitFor(() => expect(restoredWrite2).toHaveFocus());

        // 3. Open Write, answer all steps, submit, and return by Back to reflections on confirmation
        await userEvent.click(restoredWrite2);
        await canvas.findByRole('heading', { level: 1, name: 'Session information' });
        await answerSessionInformation(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
        await canvas.findByRole('heading', { level: 1, name: 'How did each student do?' });
        await answerStudents(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Wrap-up' }));
        await canvas.findByRole('heading', { level: 1, name: 'Wrap-up' });
        await answerWrapUp(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));

        const confirmation = await canvas.findByRole('dialog', { name: 'Reflection submitted' });
        const backToReflections = within(confirmation).getByRole('button', { name: 'Back to reflections' });
        await waitFor(() => expect(backToReflections).toHaveFocus());
        await userEvent.click(backToReflections);

        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const restoredWrite3 = canvas.getByRole('link', { name: /^Wed, Nov 18(,|$)/ });
        await waitFor(() => expect(restoredWrite3).toHaveFocus());
    },
};

/** Test walk: steps forward and back inside Reflection form using Step along the axis. */
export const TestDrillReflectionSteps = {
    name: 'Test: step forward and back inside Reflection form',
    tags: TEST,
    args: {
        role: 'tutor',
        hasAccepted: true,
        initialSignedIn: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });

        await userEvent.click(canvas.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' }));
        await canvas.findByRole('heading', { level: 1, name: 'Session information' });

        // Answer Step 0 and advance to Step 1
        await answerSessionInformation(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));

        const studentsH1 = await canvas.findByRole('heading', { level: 1, name: 'How did each student do?' });
        expect(studentsH1).toBeInTheDocument();

        // Step back to Step 0
        await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
        const infoH1 = await canvas.findByRole('heading', { level: 1, name: 'Session information' });
        expect(infoH1).toBeInTheDocument();

        // Leave via Save and exit
        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const restoredBtn = canvas.getByRole('link', { name: /^Wed, Nov 18(,|$)/ });
        await waitFor(() => expect(restoredBtn).toHaveFocus());
    },
};

/** Test walk: Due banner Write reflection opens form with Drill, returns with focus on opener. */
export const TestDrillDueBanner = {
    name: 'Test: Due banner opens form and returns with focus on opener',
    tags: TEST,
    args: {
        role: 'tutor',
        hasAccepted: true,
        initialSignedIn: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });

        const bannerBtn = canvas.getByRole('button', { name: 'Write reflection' });
        await userEvent.click(bannerBtn);

        await canvas.findByRole('heading', { level: 1, name: 'Session information' });
        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));

        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const restoredBannerBtn = canvas.getByRole('button', { name: 'Write reflection' });
        await waitFor(() => expect(restoredBannerBtn).toHaveFocus());
    },
};

/** Test walk: Explain absence opens No-show form, returns by Sidebar back, Save and exit, and sent confirmation. */
export const TestDrillExplainAbsenceAndWaysOut = {
    name: 'Test: Explain absence opens No-show form and returns by each way out',
    tags: TEST,
    args: {
        role: 'tutor',
        hasAccepted: true,
        initialSignedIn: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });

        // 1. Open and return via Sidebar back arrow
        await userEvent.click(canvas.getByRole('button', { name: 'Explain absence for Thu, Nov 5' }));
        await canvas.findByRole('heading', { level: 1, name: 'Missed session' });
        await userEvent.click(canvas.getByRole('button', { name: 'Reflections' }));

        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const restoredBtn0 = canvas.getByRole('link', { name: /^Thu, Nov 5(,|$)/ });
        await waitFor(() => expect(restoredBtn0).toHaveFocus());

        // 2. Open again and return via Save and exit
        await userEvent.click(restoredBtn0);
        await canvas.findByRole('heading', { level: 1, name: 'Missed session' });
        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));

        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const restoredBtn1 = canvas.getByRole('link', { name: /^Thu, Nov 5(,|$)/ });
        await waitFor(() => expect(restoredBtn1).toHaveFocus());

        // 3. Open again, submit with reason, return via sent confirmation
        await userEvent.click(restoredBtn1);
        await canvas.findByRole('heading', { level: 1, name: 'Missed session' });
        await chooseReason(canvasElement, 'Illness');
        await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));

        const sentDialog = await canvas.findByRole('dialog', { name: 'Sent to Sam R.' });
        const backToReflections = within(sentDialog).getByRole('button', { name: 'Back to reflections' });
        await waitFor(() => expect(backToReflections).toHaveFocus());
        await userEvent.click(backToReflections);

        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const restoredBtn2 = canvas.getByRole('link', { name: /^Thu, Nov 5(,|$)/ });
        await waitFor(() => expect(restoredBtn2).toHaveFocus());
    },
};

/** Test walk: a session that did not happen opens the report, returns by Sidebar back, Save and exit, and submit confirmation. */
export const TestDrillReportAndWaysOut = {
    name: 'Test: a session that did not happen is reported and returns by each way out',
    tags: TEST,
    args: {
        role: 'tutor',
        hasAccepted: true,
        initialSignedIn: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });

        // 1. Open and return via Sidebar back arrow
        await userEvent.click(canvas.getByRole('button', { name: 'Write the reflection for Mon, Nov 9' }));
        await canvas.findByRole('heading', { level: 1, name: 'Session information' });
        await userEvent.click(canvas.getByRole('checkbox', { name: 'Session did not happen' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Reflections' }));

        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const restoredBtn1 = canvas.getByRole('link', { name: /^Mon, Nov 9(,|$)/ });
        await waitFor(() => expect(restoredBtn1).toHaveFocus());

        // 2. Open again and return via Save and exit
        await userEvent.click(restoredBtn1);
        await canvas.findByRole('heading', { level: 1, name: 'Session information' });
        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));

        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const restoredBtn2 = canvas.getByRole('link', { name: /^Mon, Nov 9(,|$)/ });
        await waitFor(() => expect(restoredBtn2).toHaveFocus());

        // 3. Open again, fill report, submit, return via Report sent modal
        await userEvent.click(restoredBtn2);
        await canvas.findByRole('heading', { level: 1, name: 'Session information' });
        await answerReport(canvas, { reason: 'Technical difficulties', whatHappened: 'Zoom failed to connect.', recording: 'No' });
        await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));

        const sentDialog = await canvas.findByRole('dialog', { name: 'Report sent' });
        const backToReflections = within(sentDialog).getByRole('button', { name: 'Back to reflections' });
        await waitFor(() => expect(backToReflections).toHaveFocus());
        await userEvent.click(backToReflections);

        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const restoredBtn3 = canvas.getByRole('link', { name: /^Mon, Nov 9(,|$)/ });
        await waitFor(() => expect(restoredBtn3).toHaveFocus());
    },
};

/** Test walk: a submitted row opens its reflection read-only, returns via Sidebar back arrow. */
export const TestDrillViewAndReturn = {
    name: 'Test: A row opens its submitted reflection read-only and returns with focus on opener',
    tags: TEST,
    args: {
        role: 'tutor',
        hasAccepted: true,
        initialSignedIn: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });

        await userEvent.click(canvas.getByRole('link', { name: /^Tue, Nov 17(,|$)/ }));
        await canvas.findByRole('heading', { level: 1, name: 'How did each student do?' });

        await userEvent.click(canvas.getByRole('button', { name: 'Reflections' }));
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const restoredViewBtn = canvas.getByRole('link', { name: /^Tue, Nov 17(,|$)/ });
        await waitFor(() => expect(restoredViewBtn).toHaveFocus());
    },
};

/** Test walk: Area change to Lessons still works after drill into form and return. */
export const TestDrillThenAreaChange = {
    name: 'Test: area change to Lessons still works after a drill',
    tags: TEST,
    args: {
        role: 'tutor',
        hasAccepted: true,
        initialSignedIn: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const sidebarBefore = canvas.getByRole('navigation', { name: 'Main' });

        await userEvent.click(canvas.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' }));
        await canvas.findByRole('heading', { level: 1, name: 'Session information' });
        expect(canvas.getByRole('navigation', { name: 'Main' })).toBe(sidebarBefore);

        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        expect(canvas.getByRole('navigation', { name: 'Main' })).toBe(sidebarBefore);

        // Area change to Lessons works normally after drill
        const nav = canvas.getByRole('navigation', { name: 'Main' });
        await userEvent.click(within(nav).getByRole('button', { name: /Lessons/ }));

        const lessonsH1 = await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await waitFor(() => expect(lessonsH1).toHaveFocus());
        expect(canvas.getByRole('navigation', { name: 'Main' })).toBe(sidebarBefore);
    },
};

/** Test walk: Under reduced motion nothing travels; drill and step change complete and focus lands correctly. */
export const TestDrillReducedMotion = {
    name: 'Test: drill and step through a form under reduced motion',
    tags: TEST,
    decorators: [(Story) => <MotionPreferenceContext.Provider value={true}><Story /></MotionPreferenceContext.Provider>],
    args: {
        role: 'tutor',
        hasAccepted: true,
        initialSignedIn: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });

        // Drill into form under reduced motion
        await userEvent.click(canvas.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' }));

        const stage = canvasElement.querySelector('[data-drill-stage]');
        expect(stage).toHaveAttribute('data-drill-mode', 'fade');

        const step1H1 = await canvas.findByRole('heading', { level: 1, name: 'Session information' });
        expect(step1H1).toBeInTheDocument();
        await waitFor(() => expect(step1H1).toHaveFocus());

        // Step change completes under reduced motion
        await answerSessionInformation(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));

        const step2H1 = await canvas.findByRole('heading', { level: 1, name: 'How did each student do?' });
        expect(step2H1).toBeInTheDocument();

        // Leave via Save and exit and assert focus lands correctly on opener
        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        expect(stage).toHaveAttribute('data-drill-mode', 'fade');
        const restoredBtn = canvas.getByRole('link', { name: /^Wed, Nov 18(,|$)/ });
        await waitFor(() => expect(restoredBtn).toHaveFocus());
        // The Sidebar fades back from its inner mode; the story ends at rest, not mid-fade.
        await waitFor(() => expect(canvasElement.querySelector('.plus-container-sidebar__swap[data-swapping="true"]')).toBeNull());
    },
};

/** Test walk: Resume an assigned lesson, request and rate AI feedback, step through sections, finish and return with focus on Lessons h1. */
export const TestDrillLessonResumeToFinish = {
    name: 'Test: resume a lesson and finish it',
    tags: TEST,
    args: {
        role: 'tutor',
        hasAccepted: true,
        initialSignedIn: true,
        initialArea: 'lessons',
        lessons: JOURNEY_LESSONS,
        assigned: JOURNEY_ASSIGNED,
        onLessonDone: fn(),
        onLessonExit: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);

        // 1. Initial screen: Lessons
        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await expect(canvas.getByText('18 of 27 done')).toBeInTheDocument();
        const resumeBtn = canvas.getByRole('button', { name: 'Resume' });
        await expect(resumeBtn).toBeInTheDocument();

        // 2. Click Resume -> lands in lesson with focus on h1
        await userEvent.click(resumeBtn);

        const lessonH1 = await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });
        await waitFor(() => expect(lessonH1).toHaveFocus());

        // 3. Request feedback
        const getFeedbackBtn = canvas.getByRole('button', { name: 'Get feedback' });
        await userEvent.click(getFeedbackBtn);

        await waitFor(() => {
            expect(args.getFeedback).toHaveBeenCalledWith(DRAWN_ANSWER);
        });
        await canvas.findByText('Feedback 1 of 3');

        // 4. Rate feedback
        const helpfulBtn = canvas.getByRole('button', { name: 'Helpful' });
        await userEvent.click(helpfulBtn);
        await waitFor(() => expect(helpfulBtn).toHaveAttribute('aria-pressed', 'true'));
        await canvas.findByRole('button', { name: /Revise/ });

        // 5. Next through the sections
        const nextBtn = canvas.getByRole('button', { name: 'Next' });
        await waitFor(() => expect(nextBtn).toBeEnabled());
        await userEvent.click(nextBtn);

        await canvas.findByRole('heading', { level: 2, name: 'Try it: a student who gives up' });
        const nextBtn2 = await canvas.findByRole('button', { name: 'Next' });
        await waitFor(() => expect(nextBtn2).toBeEnabled());
        await userEvent.click(nextBtn2);

        await canvas.findByRole('heading', { level: 2, name: 'Wrap-up' });
        const finishBtn = await canvas.findByRole('button', { name: 'Finish' });
        await userEvent.click(finishBtn);

        // 6. Back on Lessons screen: focus on Lessons h1
        const lessonsH1 = await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await waitFor(() => expect(lessonsH1).toHaveFocus());

        // Catalog count one higher
        await expect(canvas.getByText('19 of 27 done')).toBeInTheDocument();

        // Flag has title only, no body and no Undo
        const flag = canvas.getByText('Lesson complete');
        await expect(flag).toBeInTheDocument();
        const flagAlert = flag.closest('.plus-flag');
        await expect(within(flagAlert).queryByRole('button', { name: /Undo/i })).toBeNull();

        // Finished lesson shows Done in catalog
        const finishedCard = canvas.getByRole('button', { name: /Using Motivational Strategies/ });
        await expect(within(finishedCard).getByText('Done')).toBeInTheDocument();

        await waitFor(() => {
            expect(args.onLessonDone).toHaveBeenCalledWith('using-motivational-strategies');
        });
    },
};

/** Test walk: a lesson left partway keeps the tutor's answer while they go to Home and back; Log out clears it. */
export const TestLessonKeepsWorkAcrossAreas = {
    name: 'Test: a lesson keeps its answer across areas until Log out',
    tags: TEST,
    args: {
        hasAccepted: true,
        initialSignedIn: true,
        initialArea: 'lessons',
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const mine = 'I would ask which sport she likes, then find the fractions in it.';
        const resume = async () => {
            await userEvent.click(await canvas.findByRole('button', { name: 'Resume' }));
            return canvas.findByRole('textbox');
        };
        const box = await resume();
        await userEvent.clear(box);
        await userEvent.type(box, mine);
        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));
        await waitFor(() => expect(canvas.queryByRole('textbox')).toBeNull());

        await userEvent.click(canvas.getByRole('button', { name: 'Home' }));
        await waitFor(() => expect(canvas.queryByRole('heading', { level: 1, name: 'Lessons' })).toBeNull());
        await userEvent.click(canvas.getByRole('button', { name: /^Lessons/ }));
        await expect(await resume()).toHaveValue(mine);

        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));
        await waitFor(() => expect(canvas.queryByRole('textbox')).toBeNull());
        await logOut(canvasElement, args);
        await userEvent.click(canvas.getByRole('button', { name: 'Continue with Google' }));
        await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
        await userEvent.click(canvas.getByRole('button', { name: /^Lessons/ }));
        await expect(await resume()).toHaveValue(DRAWN_ANSWER);
    },
};

/** Test walk: a student's goal check-in, over the session's class list, stays open with its answer while the window changes size. */
export const TestCheckInKeptThroughAResize = {
    name: 'Test: a goal check-in is kept through a resize',
    tags: TEST,
    args: {
        hasAccepted: true,
        initialSignedIn: true,
        initialArea: 'sessions',
        sessionTabs: OPEN_SESSION_TABS,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const page = within(canvasElement.ownerDocument.body);
        await expectWorkKeptThroughAResize(canvasElement, async () => {
            await userEvent.click(await canvas.findByRole('button', { name: '3:30 PM · Ms. Whitaker' }));
            await userEvent.click(await canvas.findByRole('button', { name: 'Next: Work with students' }));
            await userEvent.click(await canvas.findByRole('button', { name: 'Notes and goals, Iris Calloway' }));
            const popup = await page.findByRole('dialog', { name: 'Iris Calloway' });
            await userEvent.click(within(popup).getByRole('button', { name: 'Start goal check-in' }));
            const checkin = await page.findByRole('dialog', { name: 'Iris C.' });
            const goal = within(checkin).getByRole('textbox', { name: 'Progress goal, skills a week' });
            await userEvent.clear(goal);
            await userEvent.type(goal, '4');
            return async (when) => {
                await expect(page.queryByRole('dialog', { name: 'Iris C.' }), `${when}: the check-in is open`).toBe(checkin);
                await fieldKept(goal, '4')(when);
            };
        });
    },
};

/** Test walk: a half-written reflection stays on its step with its answers while the window changes size. */
export const TestReflectionKeptThroughAResize = {
    name: 'Test: a half-written reflection is kept through a resize',
    tags: TEST,
    args: {
        hasAccepted: true,
        initialSignedIn: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectWorkKeptThroughAResize(canvasElement, async () => {
            await userEvent.click(await canvas.findByRole('button', { name: 'Write the reflection for Wed, Nov 18' }));
            await canvas.findByRole('heading', { level: 1, name: 'Session information' });
            await answerSessionInformation(canvas);
            await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));
            await canvas.findByRole('heading', { level: 1, name: 'How did each student do?' });
            const iris = await openSection(canvas, 'Iris Calloway');
            await userEvent.click(iris.getByRole('radio', { name: 'On track' }));
            const picked = iris.getByRole('radio', { name: 'Consistent' });
            await userEvent.click(picked);
            return async (when) => {
                await expect(picked.isConnected, `${when}: the page was not built again`).toBe(true);
                await expect(iris.getByRole('radio', { name: 'On track' }), `${when}: Goal progress`).toBeChecked();
                await expect(picked, `${when}: Effort`).toBeChecked();
                await expect(picked, `${when}: where they were answering`).toHaveFocus();
            };
        });
    },
};

/** Test walk: a half-written report of what happened stays open with its text while the window changes size. */
export const TestReportKeptThroughAResize = {
    name: 'Test: a half-written report is kept through a resize',
    tags: TEST,
    args: {
        hasAccepted: true,
        initialSignedIn: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectWorkKeptThroughAResize(canvasElement, async () => {
            await userEvent.click(await canvas.findByRole('button', { name: 'Write the reflection for Mon, Nov 9' }));
            await canvas.findByRole('heading', { level: 1, name: 'Session information' });
            await userEvent.click(canvas.getByRole('checkbox', { name: 'Session did not happen' }));
            const what = canvas.getByLabelText('What happened?');
            await userEvent.type(what, 'Zoom failed to connect.');
            return fieldKept(what, 'Zoom failed to connect.');
        });
    },
};

/** Test walk: a half-written lesson answer keeps its text and its cursor while the window changes size. */
export const TestLessonAnswerKeptThroughAResize = {
    name: 'Test: a lesson answer is kept through a resize',
    tags: TEST,
    args: {
        hasAccepted: true,
        initialSignedIn: true,
        initialArea: 'lessons',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectWorkKeptThroughAResize(canvasElement, async () => {
            await userEvent.click(await canvas.findByRole('button', { name: 'Resume' }));
            const answer = await canvas.findByRole('textbox');
            await userEvent.clear(answer);
            await userEvent.type(answer, 'I would ask which sport she likes.');
            return fieldKept(answer, 'I would ask which sport she likes.');
        });
    },
};

/** Test walk: Open a Done lesson read-only, advance sections, Next leaves and focus returns to opener card. */
export const TestDrillLessonDoneReadOnly = {
    name: 'Test: open a Done lesson read-only',
    tags: TEST,
    args: {
        role: 'tutor',
        hasAccepted: true,
        initialSignedIn: true,
        initialArea: 'lessons',
        lessons: JOURNEY_DONE_LESSONS,
        assigned: JOURNEY_ASSIGNED,
        onLessonDone: fn(),
        onLessonExit: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);

        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        const doneCard = canvas.getByRole('button', { name: /Using Motivational Strategies/ });
        await userEvent.click(doneCard);

        const lessonH1 = await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });
        await waitFor(() => expect(lessonH1).toHaveFocus());

        // Footer has Back and Next only, no Save and exit
        await expect(canvas.getByRole('button', { name: 'Back' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: 'Save and exit' })).toBeNull();

        // Read-only asserts
        await expect(canvas.queryByRole('textbox')).toBeNull();
        await expect(canvas.queryByRole('button', { name: 'Get feedback' })).toBeNull();
        await expect(canvas.getByText('Rating submitted: Helpful')).toBeInTheDocument();

        // Advance to last section
        const nextBtn = canvas.getByRole('button', { name: 'Next' });
        await userEvent.click(nextBtn);

        await canvas.findByRole('heading', { level: 2, name: 'Try it: a student who gives up' });
        const nextBtn2 = await canvas.findByRole('button', { name: 'Next' });
        await userEvent.click(nextBtn2);

        await canvas.findByRole('heading', { level: 2, name: 'Wrap-up' });

        // On the last section the button says where it goes
        const lastNextBtn = canvas.getByRole('button', { name: 'Back to lessons' });
        await expect(canvas.queryByRole('button', { name: 'Finish' })).toBeNull();
        await userEvent.click(lastNextBtn);

        // Returns to Lessons with no Flag, count unchanged, focus on opener card
        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await waitFor(() => expect(canvas.getByRole('button', { name: /Using Motivational Strategies/ })).toHaveFocus());
        await expect(canvas.getByText('19 of 27 done')).toBeInTheDocument();
        await expect(canvas.queryByText('Lesson complete')).toBeNull();
        expect(args.onLessonDone).not.toHaveBeenCalled();
    },
};

/** Test walk: Under reduced motion nothing travels; lesson drill and section step complete. */
export const TestDrillLessonReducedMotion = {
    name: 'Test: lesson drill and step under reduced motion',
    tags: TEST,
    decorators: [(Story) => <MotionPreferenceContext.Provider value={true}><Story /></MotionPreferenceContext.Provider>],
    args: {
        role: 'tutor',
        hasAccepted: true,
        initialSignedIn: true,
        initialArea: 'lessons',
        lessons: JOURNEY_LESSONS,
        assigned: JOURNEY_ASSIGNED,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });

        // Drill into lesson under reduced motion
        await userEvent.click(canvas.getByRole('button', { name: 'Resume' }));

        const stage = canvasElement.querySelector('[data-drill-stage]');
        expect(stage).toHaveAttribute('data-drill-mode', 'fade');

        const lessonH1 = await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });
        expect(lessonH1).toBeInTheDocument();
        await waitFor(() => expect(lessonH1).toHaveFocus());

        // Step change completes under reduced motion
        const nextBtn = canvas.getByRole('button', { name: 'Next' });
        await waitFor(() => expect(nextBtn).toBeEnabled());
        await userEvent.click(nextBtn);

        const stepStage = canvasElement.querySelector('[data-step-stage]');
        expect(stepStage).toBeInTheDocument();

        const sec2H2 = await canvas.findByRole('heading', { level: 2, name: 'Try it: a student who gives up' });
        expect(sec2H2).toBeInTheDocument();

        // Leave via Save and exit and assert focus lands correctly on opener
        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));
        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        expect(stage).toHaveAttribute('data-drill-mode', 'fade');
        const restoredBtn = canvas.getByRole('button', { name: 'Resume' });
        await waitFor(() => expect(restoredBtn).toHaveFocus());
    },
};

/**
 * Whole connected app as a supervisor, resting at Home.
 */
export const WholeAppSupervisor = {
    name: 'Whole app as a supervisor',
    tags: TEST,
    args: {
        role: 'supervisor',
        account: SUPERVISOR_ACCOUNT,
        initialSignedIn: true,
        initialArea: 'home',
        tutors: MY_TUTORS,
    },
};

/**
 * Test walk: supervisor logs in and lands on Home.
 */
export const TestSupervisorLogIn = {
    name: 'Test: supervisor logs in and lands on Home',
    tags: TEST,
    args: {
        role: 'supervisor',
        account: SUPERVISOR_ACCOUNT,
        initialSignedIn: false,
        initialScreen: 'login',
        tutors: MY_TUTORS,
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const loginH1 = await canvas.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
        expect(loginH1).not.toHaveFocus();

        await userEvent.click(canvas.getByRole('button', { name: 'Continue with Google' }));

        const homeH1 = await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' });
        await waitFor(() => expect(homeH1).toHaveFocus());
        await expect(args.onDone).toHaveBeenCalledWith('Home as a supervisor');

        const nav = canvas.getByRole('navigation', { name: 'Main' });
        expect(within(nav).getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
        expect(canvas.getByRole('button', { name: /Sam Rivera.*account menu/i })).toBeInTheDocument();
    },
};

/**
 * Test walk: supervisor full walk from log in, open, switch tabs, climb back, reselect tab, close tab, and open two tutors.
 */
export const TestSupervisorRecordJourney = {
    name: 'Test: supervisor walk from log in across record and tabs',
    tags: TEST,
    args: {
        role: 'supervisor',
        account: SUPERVISOR_ACCOUNT,
        initialSignedIn: false,
        initialScreen: 'login',
        tutors: MY_TUTORS,
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);

        // 1. Log in as supervisor
        const loginH1 = await canvas.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
        expect(loginH1).not.toHaveFocus();
        await userEvent.click(canvas.getByRole('button', { name: 'Continue with Google' }));

        const homeH1 = await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' });
        await waitFor(() => expect(homeH1).toBeInTheDocument(), { timeout: 4000 });
        await expect(args.onDone).toHaveBeenCalledWith('Home as a supervisor');

        const nav = canvas.getByRole('navigation', { name: 'Main' });
        expect(within(nav).getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');

        // Navigate to Tutors by Sidebar
        const tutorsNavBtn = within(nav).getByRole('button', { name: 'Tutors' });
        await userEvent.click(tutorsNavBtn);

        const tutorsH1 = await canvas.findByRole('heading', { level: 1, name: 'Tutors' });
        await waitFor(() => expect(tutorsH1).toBeInTheDocument(), { timeout: 4000 });
        expect(within(nav).getByRole('button', { name: 'Tutors' })).toHaveAttribute('aria-current', 'page');

        // 2. Open a tutor (Ben Carter)
        const benRowBtn = await canvas.findByRole('link', { name: 'Ben Carter' });
        await userEvent.click(benRowBtn);

        // Prove Drill: assert drill stage mode is 'grow'
        const drillStage = canvasElement.querySelector('[data-drill-stage]');
        await expect(drillStage).toBeInTheDocument();
        await waitFor(() => expect(drillStage).toHaveAttribute('data-drill-mode', 'grow'));

        const recordH1 = await canvas.findByRole('heading', { level: 1, name: 'Ben Carter' });
        await waitFor(() => expect(recordH1).toHaveFocus(), { timeout: 4000 });

        const tutorTab = within(nav).getByRole('button', { name: 'Ben Carter' });
        await expect(tutorTab).toBeInTheDocument();
        await expect(tutorTab).toHaveAttribute('aria-current', 'page');

        // 3. Switch tabs to Status
        const statusTab = canvas.getByRole('tab', { name: 'Status' });
        await userEvent.click(statusTab);

        const slideStage = canvasElement.querySelector('[data-slide-views]');
        await expect(slideStage).toBeInTheDocument();
        await waitFor(() => expect(slideStage).toHaveAttribute('data-view-phase', 'settled'), { timeout: 4000 });
        await expect(statusTab).toHaveAttribute('aria-selected', 'true');
        await expect(await canvas.findByText('Clearances')).toBeInTheDocument();

        // 4. Climb back by the Breadcrumb (focus on the row)
        const breadcrumbBack = canvas.getByRole('link', { name: 'Tutors' });
        await userEvent.click(breadcrumbBack);

        await waitFor(() => expect(drillStage).toHaveAttribute('data-drill-phase', 'settled'), { timeout: 4000 });
        await canvas.findByRole('heading', { level: 1, name: 'Tutors' });
        const main = canvasElement.querySelector('main');
        const benBtnAfter = within(main).getByRole('link', { name: 'Ben Carter' });
        await waitFor(() => expect(benBtnAfter).toHaveFocus(), { timeout: 4000 });
        await expect(args.onBackToList).toHaveBeenCalled();

        // Session tabs stay while the supervisor is back on the list
        const persistentTab = within(nav).getByRole('button', { name: 'Ben Carter' });
        await expect(persistentTab).toBeInTheDocument();
        await expect(within(nav).getByRole('button', { name: 'Tutors' })).toHaveAttribute('aria-current', 'page');

        // 5. Reselect the tab drills to that record
        await userEvent.click(persistentTab);
        await waitFor(() => expect(drillStage).toHaveAttribute('data-drill-phase', 'settled'), { timeout: 4000 });
        await canvas.findByRole('heading', { level: 1, name: 'Ben Carter' });
        await expect(persistentTab).toHaveAttribute('aria-current', 'page');

        // 6. Close the tab removes it and climbs back to list (assert where focus lands)
        // Close takes the count's place on hover and keyboard focus, so reach the tab first.
        within(nav).getByRole('button', { name: 'Ben Carter' }).focus();
        const closeBtn = within(nav).getByRole('button', { name: 'Close Ben Carter' });
        await userEvent.click(closeBtn);

        await waitFor(() => expect(drillStage).toHaveAttribute('data-drill-phase', 'settled'), { timeout: 4000 });
        const listH1 = await canvas.findByRole('heading', { level: 1, name: 'Tutors' }, { timeout: 4000 });
        await expect(within(nav).queryByRole('button', { name: 'Ben Carter' })).toBeNull();
        await expect(within(nav).getByRole('button', { name: 'Tutors' })).toHaveAttribute('aria-current', 'page');
        await waitFor(() => expect(document.activeElement).not.toBe(closeBtn), { timeout: 4000 });

        // 7. Open two tutors and see two tabs
        const benRowBtn2 = within(main).getByRole('link', { name: 'Ben Carter' });
        await userEvent.click(benRowBtn2);
        await canvas.findByRole('heading', { level: 1, name: 'Ben Carter' });

        const breadcrumbBack2 = canvas.getByRole('link', { name: 'Tutors' });
        await userEvent.click(breadcrumbBack2);
        await canvas.findByRole('heading', { level: 1, name: 'Tutors' });

        const devRowBtn = within(main).getByRole('link', { name: 'Hugo Baker' });
        await userEvent.click(devRowBtn);
        await canvas.findByRole('heading', { level: 1, name: 'Hugo Baker' });
        await waitFor(() => expect(drillStage).toHaveAttribute('data-drill-phase', 'settled'), { timeout: 4000 });

        await expect(within(nav).getByRole('button', { name: 'Ben Carter' })).toBeInTheDocument();
        await expect(within(nav).getByRole('button', { name: 'Hugo Baker' })).toBeInTheDocument();
    },
};

/**
 * Test walk: supervisor under reduced motion.
 */
export const TestSupervisorReducedMotion = {
    name: 'Test: supervisor under reduced motion',
    tags: TEST,
    decorators: [
        (Story) => (
            <MotionPreferenceContext.Provider value={true}>
                <Story />
            </MotionPreferenceContext.Provider>
        ),
    ],
    args: {
        role: 'supervisor',
        account: SUPERVISOR_ACCOUNT,
        initialSignedIn: true,
        initialArea: 'tutors',
        tutors: MY_TUTORS,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const main = canvasElement.querySelector('main');

        await canvas.findByRole('heading', { level: 1, name: 'Tutors' });
        const benBtn = within(main).getByRole('link', { name: 'Ben Carter' });
        await userEvent.click(benBtn);

        const drillStage = canvasElement.querySelector('[data-drill-stage]');
        await expect(drillStage).toBeInTheDocument();
        // Assert reduced mode is fade and no previous view element travels
        await expect(drillStage).toHaveAttribute('data-drill-mode', 'fade');
        await expect(drillStage.querySelector('[data-drill-shell]')).toBeNull();

        const recordH1 = await canvas.findByRole('heading', { level: 1, name: 'Ben Carter' });
        await waitFor(() => expect(recordH1).toHaveFocus(), { timeout: 4000 });

        const statusTab = canvas.getByRole('tab', { name: 'Status' });
        await userEvent.click(statusTab);

        const slideStage = canvasElement.querySelector('[data-slide-views]');
        await expect(slideStage).toBeInTheDocument();
        // Under reduced motion: no previous view element travels, stable settle assertion
        await expect(slideStage.querySelector('[data-view-role="previous"]')).toBeNull();
        await waitFor(() => expect(slideStage).toHaveAttribute('data-view-phase', 'settled'), { timeout: 4000 });
        await expect(slideStage.querySelector('[data-view-role="current"]')).toHaveAttribute('data-view-key', 'status');
        await expect(statusTab).toHaveAttribute('aria-selected', 'true');
        await expect(await canvas.findByText('Clearances')).toBeInTheDocument();

        const breadcrumb = canvas.getByRole('link', { name: 'Tutors' });
        await userEvent.click(breadcrumb);

        // Climb back under reduced motion: mode is fade and no drill shell travels
        await expect(drillStage).toHaveAttribute('data-drill-mode', 'fade');
        await expect(drillStage.querySelector('[data-drill-shell]')).toBeNull();

        await canvas.findByRole('heading', { level: 1, name: 'Tutors' });
        await waitFor(() => expect(drillStage).toHaveAttribute('data-drill-phase', 'settled'), { timeout: 4000 });
        await waitFor(() => expect(within(main).getByRole('link', { name: 'Ben Carter' })).toHaveFocus(), { timeout: 4000 });
    },
};

/** In the app, Add tutors and Remove tutor cover the whole Frame and read whole in the window. */
export const TestTutorsModalsCoverTheFrame = {
    name: 'Test: Add tutors and Remove tutor cover the Frame',
    tags: TEST,
    args: TestSupervisorReducedMotion.args,
    play: ({ canvasElement }) => openTutorsModals(canvasElement),
};

/**
 * Test walk: tutor walks the whole app.
 * Continuous story from Log in to Log out through Reflections and Lessons.
 */
export const TestTutorWalksTheWholeApp = {
    name: 'Test: tutor walks the whole app',
    tags: TEST,
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    args: {
        hasAccepted: true,
    },
    play: async ({ canvasElement }) => {
        await walkTutor(canvasElement, { reduced: false });
    },
};

/**
 * Test walk: a tutor who has earned Certified Tutor logs in, lands on Home and
 * claims the certificate; the story ends on the open certificate modal once
 * every animation has settled.
 */
export const TestClaimCertificateFromHome = {
    name: 'Test: claim the certificate from Home',
    tags: TEST,
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    args: {
        hasAccepted: true,
        homeTodoItems: CERTIFICATE_EARNED_TODO_ITEMS,
    },
    play: async ({ canvasElement, args }) => {
        await logIn(canvasElement, { role: 'tutor', onDone: args.onDone });

        const canvas = within(canvasElement);
        const claim = canvas.getByRole('button', { name: 'Claim certificate' });
        await expect(claim).toHaveTextContent(/^Claim$/);
        await userEvent.click(claim);

        const dialog = await canvas.findByRole('dialog', { name: 'You earned your certificate' });
        await waitFor(() => {
            expect(dialog).toBeVisible();
            const running = (canvasElement.getAnimations?.({ subtree: true }) ?? []).filter((a) => a.playState === 'running');
            expect(running).toHaveLength(0);
        }, { timeout: 4000 });
        await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Close' })).toHaveFocus());
        const nav = canvas.getByRole('navigation', { name: 'Main', hidden: true });
        await expect(nav.closest('[inert]')).toHaveAttribute('aria-hidden', 'true');
    },
};

/**
 * Test walk: supervisor walks the whole app.
 * Continuous story from Log in to Log out through Tutors, record tabs, and session tabs.
 */
export const TestSupervisorWalksTheWholeApp = {
    name: 'Test: supervisor walks the whole app',
    tags: TEST,
    args: {
        role: 'supervisor',
        account: SUPERVISOR_ACCOUNT,
    },
    play: async ({ canvasElement }) => {
        await walkSupervisor(canvasElement, { reduced: false });
    },
};

/** Test walk: Coaching opens from Home and from the Sidebar, inside the app's own Frame. */
export const TestSupervisorOpensCoaching = {
    name: 'Test: supervisor opens Coaching from Home and the sidebar',
    tags: TEST,
    args: {
        ...HOME_ARGS,
        role: 'supervisor',
        account: SUPERVISOR_ACCOUNT,
        onCoaching: fn(),
    },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        const row = (name) => within(canvas.getByRole('navigation', { name: 'Main' })).getByRole('button', { name });
        await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' }, { timeout: 4000 });
        await userEvent.click(within(canvasElement.querySelector('main')).getByRole('button', { name: 'Coaching' }));
        const title = await canvas.findByRole('heading', { level: 1, name: 'Coaching' });
        await waitFor(() => expect(title).toHaveFocus(), { timeout: 4000 });
        await expect(args.onCoaching).toHaveBeenCalledTimes(1);
        await expect(row(/^Coaching/)).toHaveAttribute('aria-current', 'page');
        await expect(canvas.getAllByRole('navigation', { name: 'Main' })).toHaveLength(1);

        // A recording's Panel floats over the app, and leaves with the area.
        await userEvent.click(canvasElement.querySelector('main [data-recording-id]'));
        await canvas.findByRole('complementary');
        await userEvent.click(row('Home'));
        await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' }, { timeout: 4000 });
        await waitFor(() => expect(canvas.queryByRole('complementary')).toBeNull(), { timeout: 4000 });

        await userEvent.click(row(/^Coaching/));
        await canvas.findByRole('heading', { level: 1, name: 'Coaching' });
    },
};

/** Test walk: what a supervisor decides in one place is decided everywhere, and is there after a visit elsewhere. */
export const TestSupervisorDecisionsAgree = {
    name: 'Test: a call-off decided on Home is decided in Sessions',
    tags: TEST,
    args: {
        ...HOME_ARGS,
        role: 'supervisor',
        account: SUPERVISOR_ACCOUNT,
        onOpenSchedule: fn(),
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const row = (name) => within(canvas.getByRole('navigation', { name: 'Main' })).getAllByRole('button', { name }).at(-1);
        await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' }, { timeout: 4000 });
        await userEvent.click(canvas.getByRole('button', { name: /^Decide Nina Becker/ }));
        const panel = within(await canvas.findByRole('complementary'));
        await userEvent.click(panel.getByRole('radio', { name: 'Excused' }));
        await userEvent.click(panel.getByRole('button', { name: 'Save and next' }));

        await userEvent.click(row(/^Sessions/));
        const title = await canvas.findByRole('heading', { level: 1, name: 'Sessions' });
        await waitFor(() => expect(title).toHaveFocus(), { timeout: 4000 });
        await userEvent.click(canvas.getByRole('tab', { name: 'Approvals' }));
        await expect(await canvas.findByText('Amelia Blue')).toBeInTheDocument();
        await expect(canvas.queryByText('Nina Becker')).toBeNull();
    },
};

/** The supervisor's app from Home, and the moves the walks below share. */
const SUPERVISOR_HOME = { ...HOME_ARGS, role: 'supervisor', account: SUPERVISOR_ACCOUNT };
const supervisorMoves = (canvasElement) => {
    const canvas = within(canvasElement);
    const row = (name) => within(canvas.getByRole('navigation', { name: 'Main' })).getAllByRole('button', { name }).at(-1);
    const arrive = async (name) => {
        const title = await canvas.findByRole('heading', { level: 1, name }, { timeout: 4000 });
        await waitFor(() => expect(title).toHaveFocus(), { timeout: 4000 });
        await newPress();
    };
    return {
        canvas,
        panel: async () => within(await canvas.findByRole('complementary')),
        toHome: async () => {
            await userEvent.click(row('Home'));
            await arrive('Good afternoon, Sam');
        },
        to: async (area) => {
            await userEvent.click(row(new RegExp(`^${area}`)));
            await arrive(area);
        },
        today: () => within(canvas.getByTestId('today-sessions-hero')),
        fillIns: () => within(canvas.getByTestId('fill-ins-card')),
        toDo: (id) => canvas.queryByTestId(`supervisor-todo-row-${id}`),
    };
};

/** Test walk: a lead made in Sessions shows on Home's call-off and cards, and is still there on the next visit. */
export const TestSupervisorLeadShowsOnHome = {
    name: 'Test: a lead made in Sessions shows on Home',
    tags: TEST,
    args: SUPERVISOR_HOME,
    play: async ({ canvasElement }) => {
        const { canvas, panel, toHome, to, today, fillIns, toDo } = supervisorMoves(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' }, { timeout: 4000 });
        await expect(toDo('calloff-amelia-blue')).toHaveTextContent('Garfield · no lead yet');
        await expect(today().getByText('No lead')).toBeInTheDocument();
        await expect(fillIns().getByText('Garfield Middle, 2:10 PM')).toBeInTheDocument();

        await to('Sessions');
        await userEvent.click(canvas.getByRole('tab', { name: 'Approvals' }));
        await userEvent.click(await canvas.findByRole('link', { name: /^Amelia Blue/ }));
        await userEvent.click((await panel()).getByRole('button', { name: 'Make Kofi lead' }));

        await toHome();
        await expect(toDo('calloff-amelia-blue')).toHaveTextContent('Garfield · Kofi leads');
        await expect(today().queryByText('No lead')).toBeNull();
        await expect(fillIns().queryByText('Garfield Middle, 2:10 PM')).toBeNull();
        await userEvent.click(canvas.getByRole('button', { name: /^Decide Amelia Blue/ }));
        await expect((await panel()).queryByRole('button', { name: 'Make Kofi lead' })).toBeNull();
    },
};

/** Test walk: a decision made on one page can be undone from the other, and both queues agree. */
export const TestSupervisorUndoFromAnotherPage = {
    name: 'Test: a call-off decided in Sessions is undone from Home, and the other way round',
    tags: TEST,
    args: SUPERVISOR_HOME,
    play: async ({ canvasElement }) => {
        const { canvas, panel, toHome, to, toDo } = supervisorMoves(canvasElement);
        const undo = async () => {
            const flags = within(await canvas.findByTestId(DECISION_FLAGS));
            await userEvent.click(await flags.findByRole('button', { name: 'Undo' }));
        };
        const decideNina = async () => {
            const nina = await panel();
            await userEvent.click(nina.getByRole('radio', { name: 'Excused' }));
            await userEvent.click(nina.getByRole('button', { name: /^Save/ }));
        };
        await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' }, { timeout: 4000 });
        await to('Sessions');
        await userEvent.click(canvas.getByRole('tab', { name: 'Approvals' }));
        await userEvent.click(await canvas.findByRole('link', { name: /^Nina Becker/ }));
        await decideNina();
        await toHome();
        await expect(toDo('calloff-nina-becker')).toBeNull();
        await undo();
        await waitFor(() => expect(toDo('calloff-nina-becker')).toBeInTheDocument());
        await waitFor(() => expect(within(toDo('calloff-nina-becker')).getByRole('link', { name: 'Nina Becker called off' })).toHaveFocus());

        await newPress();
        await userEvent.click(canvas.getByRole('button', { name: /^Decide Nina Becker/ }));
        await decideNina();
        await to('Sessions');
        await expect(canvas.queryByRole('link', { name: /^Nina Becker/ })).toBeNull();
        await undo();
        await expect(await canvas.findByRole('link', { name: /^Nina Becker/ })).toBeInTheDocument();
    },
};

/** Test walk: a session canceled in Sessions leaves Home's counts and To do, stays gone after an Undo of its call-off, and comes back with the cancellation. */
export const TestSupervisorCanceledSessionLeavesHome = {
    name: 'Test: a canceled session is gone from Home, and back when it is put back on',
    tags: TEST,
    args: SUPERVISOR_HOME,
    play: async ({ canvasElement }) => {
        const { canvas, panel, toHome, to, today, toDo } = supervisorMoves(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' }, { timeout: 4000 });
        await expect(today().getByText('Today · 16 sessions at 11 schools')).toBeInTheDocument();
        // Decided first, so its Undo is still there once the session is canceled.
        await userEvent.click(canvas.getByRole('button', { name: /^Decide Amelia Blue/ }));
        const amelia = await panel();
        await userEvent.click(amelia.getByRole('radio', { name: 'Excused' }));
        await userEvent.click(amelia.getByRole('button', { name: /^Save/ }));
        await userEvent.click((await panel()).getByRole('button', { name: 'Close' }));

        await to('Sessions');
        const openGarfield = async () => {
            await userEvent.click(await canvas.findByRole('button', { name: /^Garfield 2:10 PM/ }));
            await userEvent.click((await panel()).getByRole('button', { name: 'Open session' }));
        };
        const back = async () => userEvent.click(within(canvas.getByRole('navigation', { name: 'Main' })).getByRole('button', { name: 'Sessions' }));
        await openGarfield();
        await userEvent.click(await canvas.findByRole('button', { name: 'Cancel session' }));
        const modal = within(await body.findByRole('alertdialog', { name: 'Cancel this session?' }));
        await userEvent.click(modal.getByRole('combobox', { name: /^Reason/ }));
        const [reason] = await body.findAllByRole('option');
        await waitFor(() => expect(getComputedStyle(reason).pointerEvents).not.toBe('none'));
        await userEvent.click(reason);
        await userEvent.click(modal.getByRole('button', { name: 'Cancel session' }));
        await canvas.findByRole('button', { name: 'Undo cancellation' });

        await back();
        await canvas.findByRole('heading', { level: 1, name: 'Sessions' });
        await toHome();
        await expect(today().getByText(/^Today · 15 sessions at/)).toBeInTheDocument();
        await expect(today().queryByText('Garfield 2:10 PM')).toBeNull();
        const flags = within(canvas.getByTestId(DECISION_FLAGS));
        await expect(flags.queryByRole('button', { name: 'Make Kofi lead' })).toBeNull();
        await userEvent.click(flags.getByRole('button', { name: 'Undo' }));
        await waitFor(() => expect(canvas.queryByRole('button', { name: 'Undo' })).toBeNull());
        await expect(toDo('calloff-amelia-blue')).toBeNull();

        await to('Sessions');
        await openGarfield();
        await userEvent.click(await canvas.findByRole('button', { name: 'Undo cancellation' }));
        await canvas.findByRole('button', { name: 'Cancel session' });
        await back();
        await canvas.findByRole('heading', { level: 1, name: 'Sessions' });
        await toHome();
        await expect(today().getByText('Today · 16 sessions at 11 schools')).toBeInTheDocument();
        await expect(toDo('calloff-amelia-blue')).toBeInTheDocument();
    },
};

/** Test walk: a student who left is off the roster of the session still to come, and back on it after Undo. */
export const TestSupervisorRosterFollowsStudents = {
    name: 'Test: a student who left is off the coming session, and back after Undo',
    tags: TEST,
    args: SUPERVISOR_HOME,
    play: async ({ canvasElement }) => {
        const { canvas, panel, to } = supervisorMoves(canvasElement);
        const rosterOf = async (session, count) => {
            await userEvent.click(await canvas.findByRole('button', { name: new RegExp(`^${session}`) }));
            await expect(await (await panel()).findByText(`${count} on the roster`)).toBeInTheDocument();
            await userEvent.click((await panel()).getByRole('button', { name: 'Close' }));
            await newPress();
        };
        await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' }, { timeout: 4000 });
        await to('Sessions');
        await rosterOf('Lincoln 3:30 PM', 20);

        await to('Students');
        await userEvent.click(canvas.getByRole('tab', { name: 'Roster requests' }));
        await userEvent.click(await canvas.findByRole('link', { name: 'Ava Brooks, Left the school' }));
        await userEvent.click((await panel()).getByRole('button', { name: 'Approve' }));
        await waitFor(() => expect(canvas.queryByRole('link', { name: 'Ava Brooks, Left the school' })).toBeNull());

        await to('Sessions');
        await rosterOf('Lincoln 3:30 PM', 19);

        await to('Students');
        await userEvent.click(await canvas.findByRole('button', { name: 'Undo: Approved, Left the school, Ava Brooks' }));
        await to('Sessions');
        await rosterOf('Lincoln 3:30 PM', 20);
    },
};

/** Test walk: a session swaps the Sidebar to its stages and Back returns; a call-off leads to its tutor's record. */
export const TestSupervisorOpensSessionAndTutor = {
    name: 'Test: Sessions opens a session, and a tutor’s record',
    tags: TEST,
    args: {
        ...HOME_ARGS,
        role: 'supervisor',
        account: SUPERVISOR_ACCOUNT,
        initialArea: 'admin-sessions',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Sessions' }, { timeout: 4000 });
        await userEvent.click(await canvas.findByRole('button', { name: /^Garfield 2:10 PM/ }));
        await userEvent.click(within(await canvas.findByRole('complementary')).getByRole('button', { name: 'Open session' }));
        await canvas.findByRole('heading', { level: 1, name: /Garfield/ });
        const sidebar = within(canvas.getByRole('navigation', { name: 'Main' }));
        await expect(sidebar.queryByRole('button', { name: 'Tutors' })).toBeNull();
        await userEvent.click(sidebar.getByRole('button', { name: 'Sessions' }));
        await canvas.findByRole('heading', { level: 1, name: 'Sessions' });

        await userEvent.click(canvas.getByRole('tab', { name: 'Approvals' }));
        await userEvent.click(await canvas.findByRole('link', { name: /^Nina Becker/ }));
        await userEvent.click(within(await canvas.findByRole('complementary')).getByRole('link', { name: "Open Nina's page" }));
        await canvas.findByRole('heading', { level: 1, name: /Nina Becker/ });
        await waitFor(() => expect(canvasElement.querySelector('[data-drill-phase]')).toHaveAttribute('data-drill-phase', 'settled'), { timeout: 4000 });
    },
};

/** Test walk: a High conduct flag escalated in Coaching opens as an escalation in Sessions, and the review is kept. */
export const TestSupervisorEscalatesAFlag = {
    name: 'Test: a flag escalated in Coaching is in Sessions',
    tags: TEST,
    args: {
        ...HOME_ARGS,
        role: 'supervisor',
        account: SUPERVISOR_ACCOUNT,
        initialArea: 'coaching',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Start reviewing' }, { timeout: 4000 }));
        await canvas.findByRole('heading', { level: 1, name: 'Lucas Ferreira, Carver Middle' });
        await userEvent.click(await canvas.findByRole('radio', { name: 'Unexcused' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Save and escalate' }));
        await canvas.findByRole('heading', { level: 2, name: 'Flag 2 of 3' });
        await userEvent.click(canvas.getByRole('button', { name: 'Previous flag' }));
        await newPress();
        await userEvent.click(await canvas.findByRole('button', { name: 'Open escalation' }));

        await canvas.findByRole('heading', { level: 1, name: 'Sessions' });
        await expect(canvas.getByRole('tab', { name: 'Escalations', selected: true })).toBeInTheDocument();
        const panel = within(await canvas.findByRole('complementary', { name: 'Escalation' }));
        await expect(panel.getByRole('heading', { name: 'Lucas Ferreira' })).toBeInTheDocument();
        await userEvent.click(panel.getByRole('button', { name: 'Close' }));
        await expect(await within(canvas.getByRole('table', { name: 'Open escalations' })).findByRole('link', { name: /^Lucas Ferreira/ })).toBeInTheDocument();
    },
};

/** Test walk: an escalation given away and closed in Sessions reads so in Coaching, and its decision can't be taken back. */
export const TestSupervisorClosedEscalationInCoaching = {
    name: 'Test: an escalation closed in Sessions is closed in Coaching',
    tags: TEST,
    args: { ...SUPERVISOR_HOME, initialArea: 'coaching' },
    play: async ({ canvasElement }) => {
        const { canvas } = supervisorMoves(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Start reviewing' }, { timeout: 4000 }));
        await canvas.findByRole('heading', { level: 1, name: 'Lucas Ferreira, Carver Middle' });
        await userEvent.click(await canvas.findByRole('radio', { name: 'Unexcused' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Save and escalate' }));
        await canvas.findByRole('heading', { level: 2, name: 'Flag 2 of 3' });
        await userEvent.click(canvas.getByRole('button', { name: 'Previous flag' }));
        await newPress();
        await expect(await canvas.findByRole('button', { name: 'Change decision' })).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Open escalation' }));

        const panel = within(await canvas.findByRole('complementary', { name: 'Escalation' }));
        const note = panel.getByRole('textbox', { name: /^Closing note/ });
        await userEvent.type(note, 'Spoke with Lucas.');
        await expect(note).toHaveValue('Spoke with Lucas.');
        await userEvent.click(panel.getByRole('button', { name: 'Close escalation' }));
        await waitFor(() => expect(canvas.queryByRole('button', { name: 'Close escalation' })).toBeNull());
        await newPress();

        await userEvent.click(within(canvas.getByRole('navigation', { name: 'Main' })).getByRole('button', { name: /^Coaching/ }));
        await userEvent.click(await canvas.findByRole('button', { name: /^(Start|Keep|Continue) reviewing/ }, { timeout: 4000 }));
        await expect(await canvas.findByText('You closed it. Your decision stands.')).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: 'Change decision' })).toBeNull();
        await expect(canvas.queryByRole('button', { name: 'Undo' })).toBeNull();
    },
};

/** Test walk: a roster request decided in Students stays decided after a visit elsewhere, and can still be undone. */
export const TestSupervisorStudentsKept = {
    name: 'Test: a roster decision is kept through another area',
    tags: TEST,
    args: {
        ...HOME_ARGS,
        role: 'supervisor',
        account: SUPERVISOR_ACCOUNT,
        initialArea: 'admin-students',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const sidebar = within(await canvas.findByRole('navigation', { name: 'Main' }, { timeout: 4000 }));
        const row = (name) => sidebar.getAllByRole('button', { name }).at(-1);
        await canvas.findByRole('heading', { level: 1, name: 'Students' });
        const before = row(/^Students/).textContent;
        await userEvent.click(canvas.getByRole('tab', { name: /^Roster requests/ }));
        const jose = { name: 'Jose Delgado, Move to Mr. Osei’s class' };
        await userEvent.click(await canvas.findByRole('link', jose));
        await userEvent.click(within(await canvas.findByRole('complementary')).getByRole('button', { name: 'Approve' }));
        await waitFor(() => expect(row(/^Students/).textContent).not.toBe(before));

        await userEvent.click(row(/^Coaching/));
        await canvas.findByRole('heading', { level: 1, name: 'Coaching' });
        await userEvent.click(row(/^Students/));
        await canvas.findByRole('heading', { level: 1, name: 'Students' });
        await expect(canvas.getByRole('tab', { name: /^Roster requests/, selected: true })).toBeInTheDocument();
        await expect(canvas.queryByRole('link', jose)).toBeNull();
        await userEvent.click(canvas.getByRole('button', { name: /^Undo: Approved, .*Jose Delgado$/ }));
        await expect(await canvas.findByRole('link', jose)).toBeInTheDocument();
        await waitFor(() => expect(row(/^Students/).textContent).toBe(before));
    },
};

/** Whole connected app as a lead tutor, resting at Home. */
export const WholeAppLeadTutor = {
    name: 'Whole app as a lead tutor',
    tags: TEST,
    args: { role: 'lead', account: undefined, inboxCount: undefined, initialSignedIn: true, initialArea: 'home' },
};

/** Test walk: a lead tutor logs in, opens the session they lead from Home, marks a tutor absent, reassigns, and finds it kept after a visit elsewhere. */
export const TestLeadTutorRunsTheirSession = {
    name: 'Test: lead tutor logs in and runs the session they lead',
    tags: TEST,
    args: { role: 'lead', account: undefined, inboxCount: undefined, hasAccepted: true, initialSignedIn: false, initialScreen: 'login' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const page = within(canvasElement.ownerDocument.body);
        const stages = () => within(canvas.getByRole('group', { name: 'Session stages' }));
        await userEvent.click(await canvas.findByRole('button', { name: 'Continue with Google' }, { timeout: 4000 }));
        await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Maya' }, { timeout: 4000 });
        await expect(canvas.getByText('You lead')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: /Maya R\., .*account menu/ })).toBeInTheDocument();
        await newPress();
        await userEvent.click(canvas.getByRole('button', { name: 'Open session' }));
        await canvas.findByRole('region', { name: 'Set up Zoom' }, { timeout: 4000 });
        await userEvent.click(stages().getByRole('button', { name: 'Next: Roster' }));
        await userEvent.click(await canvas.findByRole('button', { name: /^Attendance for Sam Okafor/ }));
        await userEvent.click(await page.findByRole('menuitem', { name: 'Absent' }));
        await newPress();
        await userEvent.click(await canvas.findByRole('button', { name: 'Reassign 4 students' }));
        await canvas.findByRole('heading', { level: 1, name: 'Assignments' });
        await newPress();
        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));
        await canvas.findByRole('heading', { level: 1, name: 'Sessions' }, { timeout: 4000 });
        await newPress();
        await goHome(canvasElement, { greeting: 'Good afternoon, Maya' });
        await newPress();
        await userEvent.click(canvas.getByRole('button', { name: 'Open session' }));
        await canvas.findByRole('heading', { level: 1, name: 'Assignments' }, { timeout: 4000 });
        await expect(canvas.getAllByText('Moved from Sam'), 'kept until Log out').toHaveLength(4);
        await expect(within(canvas.getByRole('list', { name: 'Maya R.' })).getAllByRole('listitem')).toHaveLength(4);
    },
};

/** Whole connected app as a researcher, resting at AI accuracy. */
export const WholeAppResearcher = {
    name: 'Whole app as a researcher',
    tags: TEST,
    args: { role: 'researcher', account: undefined, inboxCount: undefined, initialSignedIn: true, initialArea: 'ai-accuracy' },
};

/** Test walk: a researcher logs in to AI accuracy, opens a report, and logs out. */
export const TestResearcherLogsIn = {
    name: 'Test: researcher logs in and lands on AI accuracy',
    tags: TEST,
    args: { role: 'researcher', account: undefined, inboxCount: undefined, initialSignedIn: false, initialScreen: 'login' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Continue with Google' }, { timeout: 4000 }));
        await expect(args.onDone).toHaveBeenCalledWith('AI accuracy');
        const sidebar = within(await canvas.findByRole('navigation', { name: 'Main' }, { timeout: 4000 }));
        await canvas.findByRole('heading', { level: 1, name: 'AI accuracy' });
        await expect(sidebar.queryByRole('button', { name: /^(Home|Tutors|Lessons)/ })).toBeNull();
        await expect(canvas.getByRole('button', { name: /Kai Chen, .*account menu/ })).toBeInTheDocument();
        await userEvent.click(await canvas.findByRole('link', { name: 'Camera on flags point at the student tile' }));
        await canvas.findByRole('complementary', { name: 'Report' });
        await logOut(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
    },
};

/**
 * Test walk: tutor walks the whole app under reduced motion.
 */
export const TestTutorWalksReducedMotion = {
    name: 'Test: tutor walks the whole app under reduced motion',
    tags: TEST,
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    decorators: [
        (Story) => (
            <MotionPreferenceContext.Provider value={true}>
                <Story />
            </MotionPreferenceContext.Provider>
        ),
    ],
    args: {
        hasAccepted: true,
    },
    play: async ({ canvasElement }) => {
        await walkTutor(canvasElement, { reduced: true });
    },
};

/**
 * Test walk: supervisor walks the whole app under reduced motion.
 */
export const TestSupervisorWalksReducedMotion = {
    name: 'Test: supervisor walks the whole app under reduced motion',
    tags: TEST,
    decorators: [
        (Story) => (
            <MotionPreferenceContext.Provider value={true}>
                <Story />
            </MotionPreferenceContext.Provider>
        ),
    ],
    args: {
        role: 'supervisor',
        account: SUPERVISOR_ACCOUNT,
    },
    play: async ({ canvasElement }) => {
        await walkSupervisor(canvasElement, { reduced: true });
    },
};

/**
 * Test walk: supervisor opening an update in the Inbox marks it read, and the Inbox keeps count.
 */
export const TestSupervisorInboxOpenUpdateMarksRead = {
    name: 'Test: supervisor opens an update in the Inbox, marking it read and decrementing the count',
    tags: TEST,
    args: {
        role: 'supervisor',
        account: SUPERVISOR_ACCOUNT,
        initialSignedIn: true,
        initialArea: 'home',
        tutors: MY_TUTORS,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const bell = await canvas.findByRole('button', { name: /^Inbox, 3 unread/i });
        await userEvent.click(bell);

        const panel = await canvas.findByRole('complementary', { name: 'Inbox' });
        await expect(panel).toBeInTheDocument();

        const unreadLink = within(panel).getByRole('link', { name: /Nina Becker called off/i });
        await userEvent.click(unreadLink);

        // Opening the item marks it read and decrements the count to 2
        await waitFor(() => {
            expect(canvas.getByRole('button', { name: /^Inbox, 2 unread/i })).toBeInTheDocument();
        });

        // Reopening the Inbox shows the opened item is no longer on the Unread tab
        const reopenBell = canvas.getByRole('button', { name: /^Inbox, 2 unread/i });
        await userEvent.click(reopenBell);
        const reopenedPanel = await canvas.findByRole('complementary', { name: 'Inbox' });
        const unreadTab = within(reopenedPanel).getByRole('tab', { name: /^Unread/i });
        await userEvent.click(unreadTab);
        expect(within(reopenedPanel).queryByText(/Nina Becker called off/i)).toBeNull();

        // Mark as read button appears on hover and marks read in place while keeping Inbox open
        const row = within(reopenedPanel).getByRole('link', { name: /Amelia Blue called off/i }).closest('.plus-notification-item');
        await userEvent.hover(row);
        const markReadBtn = within(row).getByRole('button', { name: 'Mark as read' });
        await userEvent.click(markReadBtn);
        await expect(reopenedPanel).toBeInTheDocument();
        await waitFor(() => {
            expect(canvas.getByRole('button', { name: /^Inbox, 1 unread/i })).toBeInTheDocument();
        });

        // The page behind the Inbox may still be fading in, which the contrast check would read
        const pageStage = canvasElement.querySelector('.plus-frame__surface [data-area-stage]');
        await waitFor(() => expect(pageStage).toHaveAttribute('data-area-phase', 'settled'));
    },
};

/**
 * Test walk: tutor opening an update in the Inbox marks it read, and the Inbox keeps count.
 */
export const TestTutorInboxOpenUpdateMarksRead = {
    name: 'Test: tutor opens an update in the Inbox, marking it read and decrementing the count',
    tags: TEST,
    args: {
        role: 'tutor',
        account: TUTOR,
        initialSignedIn: true,
        initialArea: 'home',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const bell = await canvas.findByRole('button', { name: /^Inbox, 3 unread/i });
        await userEvent.click(bell);

        const panel = await canvas.findByRole('complementary', { name: 'Inbox' });
        await expect(panel).toBeInTheDocument();

        const unreadLink = within(panel).getByRole('link', { name: /Sam R\. assigned a lesson/i });
        await userEvent.click(unreadLink);

        // Opening the item marks it read, decrements the count to 2, and opens Lessons
        await waitFor(() => {
            expect(canvas.getByRole('button', { name: /^Inbox, 2 unread/i })).toBeInTheDocument();
        });
        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });

        const pageStage = canvasElement.querySelector('.plus-frame__surface [data-area-stage]');
        if (pageStage) {
            await waitFor(() => expect(pageStage).toHaveAttribute('data-area-phase', 'settled'));
        }

        // Reopening the Inbox shows the lesson update is no longer on the Unread tab
        const reopenBell = canvas.getByRole('button', { name: /^Inbox, 2 unread/i });
        await userEvent.click(reopenBell);
        const reopenedPanel = await canvas.findByRole('complementary', { name: 'Inbox' });
        const unreadTab = within(reopenedPanel).getByRole('tab', { name: /^Unread/i });
        await userEvent.click(unreadTab);
        expect(within(reopenedPanel).queryByText(/Sam R\. assigned a lesson/i)).toBeNull();
    },
};


/** Test walk: Switch session on a form opens the session picked, and the form keeps its answers. */
export const TestFormSwitchesSession = {
    name: 'Test: Switch session on a form opens the other session and keeps the draft',
    tags: TEST,
    args: {
        role: 'tutor',
        hasAccepted: true,
        initialSignedIn: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        const forms = [
            { open: 'Write the reflection for Mon, Nov 9', title: 'Session information', back: null },
            { open: 'Explain absence for Thu, Nov 5', title: 'Missed session', back: 'Thu, Nov 5' },
            { open: 'Write the reflection for Wed, Nov 18', title: 'Session information', back: null },
        ];
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        for (const form of forms) {
            await userEvent.click(canvas.getByRole('button', { name: form.open }));
            await canvas.findByRole('heading', { level: 1, name: form.title });
            if (form.title === 'Missed session') await chooseReason(canvasElement, 'Illness');
            await userEvent.click(canvas.getByRole('button', { name: /^Switch session/ }));
            await userEvent.click((await body.findAllByRole('menuitem', { name: /2:15 PM/ })).at(-1));

            // The other session's view, in Sessions, with its own name on the switcher.
            await waitFor(() => expect(canvas.queryByRole('heading', { level: 1, name: form.title })).toBeNull());
            await waitFor(() => expect(canvas.getByRole('button', { name: /^Switch session: .*2:15 PM/ })).toBeVisible());

            await userEvent.click(within(canvas.getByRole('navigation', { name: 'Main' })).getByRole('button', { name: 'Sessions' }));
            await canvas.findByRole('heading', { level: 1, name: 'Sessions' });
            await userEvent.click(within(canvas.getByRole('navigation', { name: 'Main' })).getByRole('button', { name: /^Reflections/ }));
            await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
            if (form.title === 'Missed session') {
                await userEvent.click(canvas.getByRole('link', { name: form.back }));
                await canvas.findByRole('heading', { level: 1, name: form.title });
                await expect(reasonField(canvas), 'the draft is kept').toHaveTextContent('Illness');
                await userEvent.click(canvas.getByRole('button', { name: 'Reflections' }));
                await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
            }
        }
    },
};
