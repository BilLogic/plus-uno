import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { MotionPreferenceContext } from '@/lib/motionPreference';
import { chooseReason } from '../toolkit/no-show/NoShowFlow.play.js';
import { answerSessionInformation } from '../toolkit/reflection/SessionInformationStep.play.js';
import { answerStudents } from '../toolkit/reflection/StudentsStep.play.js';
import { answerWrapUp } from '../toolkit/reflection/WrapUpStep.play.js';
import { answerReport } from '../toolkit/report/ReportFlow.play.js';
import { TUTOR } from '../toolkit/fixtures.js';
import { RETURNING_ASSIGNED, RETURNING_LESSONS } from '../training/lessons/fixtures.js';
import AppFlow from './AppFlow.jsx';

/**
 * Flows › App › App journey: the connected app hosting the built Flows under
 * one Frame. State is in memory: reload starts at Log in, the URL never
 * changes. Log in leads into the app; a tutor lands in Reflections; the
 * Sidebar moves between Reflections and Lessons with Go to another area fade;
 * rows for unbuilt areas do nothing; Log out returns to Log in.
 */
export default {
    title: 'Flows/App/App journey',
    component: AppFlow,
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: {
        role: 'tutor',
        hasAccepted: false,
        initialSignedIn: false,
        initialArea: 'reflections',
        initialScreen: 'login',
        initialNotice: 'none',
        account: TUTOR,
        lessons: RETURNING_LESSONS,
        assigned: RETURNING_ASSIGNED,
        reflectionsState: 'owed',
        inboxCount: 3,
        onDone: fn(),
        onInbox: fn(),
    },
};

const TEST = ['!dev'];

/**
 * The whole connected app, starting at Log in.
 */
export const WholeApp = {
    name: 'Whole app',
    render: (args) => <AppFlow {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const loginH1 = await canvas.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
        expect(loginH1).not.toHaveFocus();
    },
};

/** Test walk: first-time tutor logs in and lands in Reflections. */
export const TestLogInLandReflections = {
    name: 'Test: log in then land in Reflections',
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

        const acceptBox = canvas.getByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
        await userEvent.click(acceptBox);
        await userEvent.click(canvas.getByRole('button', { name: 'Continue to PLUS' }));

        const reflectionsH1 = await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        await waitFor(() => expect(reflectionsH1).toHaveFocus());

        const sidebarBefore = canvas.getByRole('navigation', { name: 'Main' });
        expect(sidebarBefore).not.toBeNull();

        const nav = canvas.getByRole('navigation', { name: 'Main' });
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

/** Test walk: choosing an unbuilt area does nothing. */
export const TestUnbuiltRowDoesNothing = {
    name: 'Test: a row for an unbuilt area does nothing',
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

        // Click Sessions row (unbuilt area)
        await userEvent.click(within(nav).getByRole('button', { name: 'Sessions' }));
        expect(canvas.getByRole('heading', { level: 1, name: 'Reflections' })).toBeInTheDocument();
        expect(within(nav).getByRole('button', { name: 'Reflections' })).toHaveAttribute('aria-current', 'page');

        // Click Home row (unbuilt area)
        await userEvent.click(within(nav).getByRole('button', { name: 'Home' }));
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

        // Area change to Lessons before logout
        await userEvent.click(within(nav).getByRole('button', { name: /Lessons/ }));
        const lessonsH1 = await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await waitFor(() => expect(lessonsH1).toHaveFocus());
        expect(canvas.getByRole('navigation', { name: 'Main' })).toBe(sidebarBefore);

        // Page stage key changes from Reflections to Lessons and Sidebar is not inside it
        await waitFor(() => expect(pageStage).toHaveAttribute('data-area-key', 'lessons'));
        expect(pageStage.contains(sidebarBefore)).toBe(false);

        // Return to Reflections before logout
        await userEvent.click(within(nav).getByRole('button', { name: 'Reflections' }));
        const backH1 = await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        await waitFor(() => expect(backH1).toHaveFocus());
        expect(canvas.getByRole('navigation', { name: 'Main' })).toBe(sidebarBefore);
        await waitFor(() => expect(pageStage).toHaveAttribute('data-area-key', 'reflections'));

        // Open account menu in Sidebar
        await userEvent.click(canvas.getByRole('button', { name: /account menu/i }));

        // Click Sign out / Log out
        const signOut = await within(document.body).findByRole('menuitem', { name: 'Sign out' });
        await userEvent.click(signOut);

        // Verify return to Log in with focus on h1 and outer stage's key changes on Log out
        const loginH1 = await canvas.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
        await waitFor(() => expect(loginH1).toHaveFocus());
        await waitFor(() => expect(outerStage).toHaveAttribute('data-area-key', 'signed-out'));
        await waitFor(() => expect(canvas.getByText('You have been logged out.')).toBeInTheDocument());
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
        const restoredWrite1 = canvas.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' });
        await waitFor(() => expect(restoredWrite1).toHaveFocus());
        expect(canvas.getByRole('navigation', { name: 'Main' })).toBe(sidebarBefore);

        // 2. Open Write from row again and return by Save and exit
        await userEvent.click(restoredWrite1);
        await canvas.findByRole('heading', { level: 1, name: 'Session information' });
        await userEvent.click(canvas.getByRole('link', { name: 'Save and exit' }));
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const restoredWrite2 = canvas.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' });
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
        const restoredWrite3 = canvas.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' });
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
        await userEvent.click(canvas.getByRole('link', { name: 'Save and exit' }));
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const restoredBtn = canvas.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' });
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
        await userEvent.click(canvas.getByRole('link', { name: 'Save and exit' }));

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
        const restoredBtn0 = canvas.getByRole('button', { name: 'Explain absence for Thu, Nov 5' });
        await waitFor(() => expect(restoredBtn0).toHaveFocus());

        // 2. Open again and return via Save and exit
        await userEvent.click(restoredBtn0);
        await canvas.findByRole('heading', { level: 1, name: 'Missed session' });
        await userEvent.click(canvas.getByRole('link', { name: 'Save and exit' }));

        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const restoredBtn1 = canvas.getByRole('button', { name: 'Explain absence for Thu, Nov 5' });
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
        const restoredBtn2 = canvas.getByRole('button', { name: 'Explain absence for Thu, Nov 5' });
        await waitFor(() => expect(restoredBtn2).toHaveFocus());
    },
};

/** Test walk: Report what happened opens Report form, returns by Sidebar back, Save and exit, and submit confirmation. */
export const TestDrillReportAndWaysOut = {
    name: 'Test: Report what happened opens Report form and returns by each way out',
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
        await userEvent.click(canvas.getByRole('button', { name: 'Report what happened for Mon, Nov 9' }));
        await canvas.findByRole('heading', { level: 1, name: 'Report what happened' });
        await userEvent.click(canvas.getByRole('button', { name: 'Reflections' }));

        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const restoredBtn1 = canvas.getByRole('button', { name: 'Report what happened for Mon, Nov 9' });
        await waitFor(() => expect(restoredBtn1).toHaveFocus());

        // 2. Open again and return via Save and exit
        await userEvent.click(restoredBtn1);
        await canvas.findByRole('heading', { level: 1, name: 'Report what happened' });
        await userEvent.click(canvas.getByRole('link', { name: 'Save and exit' }));

        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const restoredBtn2 = canvas.getByRole('button', { name: 'Report what happened for Mon, Nov 9' });
        await waitFor(() => expect(restoredBtn2).toHaveFocus());

        // 3. Open again, fill report, submit, return via Report sent modal
        await userEvent.click(restoredBtn2);
        await canvas.findByRole('heading', { level: 1, name: 'Report what happened' });
        await answerReport(canvas, { reason: 'Technical difficulties', whatHappened: 'Zoom failed to connect.', recording: 'No' });
        await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));

        const sentDialog = await canvas.findByRole('dialog', { name: 'Report sent' });
        const backToReflections = within(sentDialog).getByRole('button', { name: 'Back to reflections' });
        await waitFor(() => expect(backToReflections).toHaveFocus());
        await userEvent.click(backToReflections);

        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const restoredBtn3 = canvas.getByRole('button', { name: 'Report what happened for Mon, Nov 9' });
        await waitFor(() => expect(restoredBtn3).toHaveFocus());
    },
};

/** Test walk: View on a submitted row opens read-only reflection, returns via Sidebar back arrow. */
export const TestDrillViewAndReturn = {
    name: 'Test: View opens submitted reflection read-only and returns with focus on opener',
    tags: TEST,
    args: {
        role: 'tutor',
        hasAccepted: true,
        initialSignedIn: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });

        await userEvent.click(canvas.getByRole('button', { name: 'View the reflection for Tue, Nov 17' }));
        await canvas.findByRole('heading', { level: 1, name: 'How did each student do?' });

        await userEvent.click(canvas.getByRole('button', { name: 'Reflections' }));
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const restoredViewBtn = canvas.getByRole('button', { name: 'View the reflection for Tue, Nov 17' });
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

        await userEvent.click(canvas.getByRole('link', { name: 'Save and exit' }));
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

        const step1H1 = await canvas.findByRole('heading', { level: 1, name: 'Session information' });
        expect(step1H1).toBeInTheDocument();
        await waitFor(() => expect(step1H1).toHaveFocus());

        // Step change completes under reduced motion
        await answerSessionInformation(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Next: Students' }));

        const step2H1 = await canvas.findByRole('heading', { level: 1, name: 'How did each student do?' });
        expect(step2H1).toBeInTheDocument();

        // Leave via Save and exit and assert focus lands correctly on opener
        await userEvent.click(canvas.getByRole('link', { name: 'Save and exit' }));
        await canvas.findByRole('heading', { level: 1, name: 'Reflections' });
        const restoredBtn = canvas.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' });
        await waitFor(() => expect(restoredBtn).toHaveFocus());
    },
};
