import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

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
