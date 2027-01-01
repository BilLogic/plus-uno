import React, { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import { MotionPreferenceContext } from '@/lib/motionPreference';
import { TUTOR } from '@/flows/toolkit/fixtures.js';
import {
    JOURNEY_ASSIGNED,
    JOURNEY_LESSONS,
} from '@/flows/training/lessons/fixtures.js';
import { JOURNEY_LESSON_CONTENT } from '@/flows/training/lessons/lessonFixtures.js';
import AppFlow from '@/flows/app/AppFlow.jsx';
import { expectSidebarInView } from '@/flows/app/AppFlow.play.js';
import HomePage from '@/flows/home/HomePage.jsx';
import SupervisorHomePage from '@/flows/home/SupervisorHomePage.jsx';
import { DAY_TILE_REDLINE_ACCEPT } from './dayTileRedline.js';
import { settleAnimations } from '@/storybook-docs/lib/overlay-motion-plays.js';
import { expectFitsPhone } from '../../expectFitsPhone.js';
import {
    ANA_SOTO,
    CERTIFICATE_EARNED_TODO_ITEMS,
    DEFAULT_NOW,
    HOME_SESSION_DEFAULT,
    LEAD_ACCOUNT,
    LEAD_AS_OF,
    LEAD_DEFAULT_NOW,
    LEAD_HOME_SESSION,
    NOW_NEW_TUTOR,
    NOW_ONBOARDED,
    NOW_WAITING,
    DEFAULT_SUPERVISOR_TODO_ITEMS,
    SUPERVISOR_ACCOUNT,
    SUPERVISOR_DEFAULT_NOW,
    SUPERVISOR_FILL_INS,
    SUPERVISOR_KEEPING_UP,
    SUPERVISOR_TODAY_HERO,
} from '@/flows/home/fixtures.js';

/**
 * Next 5 days uses the Card title style (Heading xs, 14 medium), the same
 * style as the other side-column titles.
 * @param {ReturnType<typeof within>} canvas
 */
const expectNext5DaysTitleStyle = async (canvas) => {
    const next = canvas.getByRole('heading', { level: 2, name: 'Next 5 days' });
    await expect(next).toHaveAttribute('data-size', 'xs');
    const peer = canvas.queryAllByRole('heading', { level: 2, name: /students in your group|Tutor roster|Student progress/i })[0];
    if (!peer) return;
    const nextStyle = window.getComputedStyle(next);
    const peerStyle = window.getComputedStyle(peer);
    await expect(nextStyle.fontSize).toBe(peerStyle.fontSize);
    await expect(nextStyle.fontWeight).toBe(peerStyle.fontWeight);
};

/**
 * Home with a host that loads its sessions again on Try again, as an app
 * does. Each press takes the next of `outcomes`; until its reply is in, the
 * message stays.
 */
const HomeThatRetries = ({ outcomes = ['ready'], onRetry, onReply, sessionsStatus, ...props }) => {
    const [status, setStatus] = useState(sessionsStatus);
    const [left, setLeft] = useState(outcomes);
    const retry = (part) => {
        onRetry?.(part);
        const next = left[0];
        setLeft(left.slice(1));
        setTimeout(() => {
            setStatus(next);
            onReply?.(next);
        }, 300);
    };
    return <HomePage {...props} sessionsStatus={status} onRetry={retry} />;
};

/**
 * Home › States: the tutor's landing page after logging in.
 * Shows the greeting and the Today card (next session countdown,
 * day timeline with Now, primary action, and Next 5 days).
 * The Lead stories draw the same page for a lead tutor.
 */
export default {
    title: 'Screens/Home/Overview',
    component: HomePage,
    tags: ['!dev', '!autodocs'],
    parameters: {
        layout: 'fullscreen',
        fullPage: true,
        redline: { phone: true },
    },
    args: {
        now: DEFAULT_NOW,
        session: HOME_SESSION_DEFAULT,
        account: TUTOR,
        lessonsLeft: 3,
        onInbox: fn(),
        onInboxOpenChange: fn(),
        onMarkAllRead: fn(),
        onOpenSession: fn(),
        onJoinZoom: fn(),
        onBackToSession: fn(),
        onSelectSession: fn(),
    },
};

/**
 * The tutor Home screen at rest.
 * Shows greeting, Next session card, Next 5 days, To do,
 * 6 students in your group, 58 sessions tutored so far, and Clips.
 */
export const Tutor = {
    name: 'Tutor',
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
        await expect(canvas.getByText('Thursday, Nov 19')).toBeInTheDocument();

        // Next session card
        await expect(canvas.getByText('Next session')).toBeInTheDocument();
        await expect(canvas.getByTestId('countdown')).toHaveTextContent('in 35 min');
        await expect(canvas.getByText('Lincoln Middle, Ms. Whitaker')).toBeInTheDocument();
        await expect(canvas.getByText('3:30–4:30 PM')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Open session' })).toBeInTheDocument();

        // Timeline
        await expect(canvas.getByTestId('day-timeline')).toBeInTheDocument();
        await expect(canvas.getByTestId('now-marker')).toBeInTheDocument();
        await expect(canvas.getByText('8 AM')).toBeInTheDocument();
        await expect(canvas.getByText('5 PM')).toBeInTheDocument();

        // Next 5 days
        await expect(canvas.getByRole('heading', { level: 2, name: 'Next 5 days' })).toBeInTheDocument();
        await expectNext5DaysTitleStyle(canvas);
        const todayTile = canvas.getByTestId('day-tile-today');
        await expect(todayTile).toBeInTheDocument();
        await expect(todayTile).toHaveTextContent('Thu 19');
        await expect(todayTile).toHaveTextContent('3:30 PM');
        await expect(todayTile).toHaveTextContent('Today');

        const sessionTitle = canvas.getByRole('heading', { level: 2, name: 'Next session' });
        const openSession = canvas.getByRole('button', { name: 'Open session' });
        const titleBox = sessionTitle.getBoundingClientRect();
        const openBox = openSession.getBoundingClientRect();
        const titleCenter = titleBox.top + titleBox.height / 2;
        const openCenter = openBox.top + openBox.height / 2;
        await expect(Math.abs(titleCenter - openCenter)).toBeLessThan(1);

        // To do
        await expect(canvas.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
        await expect(canvas.getByText('Tuesday’s reflection')).toBeInTheDocument();
        await expect(canvas.getByText(/Certified Tutor · 18 of 27 lessons/)).toBeInTheDocument();

        // Students card
        const studentsCard = canvas.getByTestId('students-card');
        await expect(within(studentsCard).getByRole('heading', { level: 2, name: '6 students in your group' })).toBeInTheDocument();

        // Semester map
        await expect(canvas.getByRole('heading', { level: 2, name: '58 sessions tutored so far' })).toBeInTheDocument();

        // Clips
        await expect(canvas.getByRole('heading', { level: 2, name: 'Clips' })).toBeInTheDocument();
    },
};

/** The tutor Home with a notice under the greeting: a fill-in is open. */
export const TutorNotice = {
    name: 'Tutor: a notice',
    parameters: Tutor.parameters,
    args: { notice: 'fillin' },
    play: async ({ canvasElement }) => {
        const notice = await within(canvasElement).findByTestId('home-notice');
        await expect(notice).toHaveTextContent('A fill-in is open');
        await expect(notice).toHaveTextContent('Take session');
    },
};

/**
 * Wherever the columns stack (768 and 1024) the page is one column with Next 5 days right under
 * Next session, in the DOM as well as on screen; at 1100 and wider the side column sits beside the main one.
 */
export const TestColumnsStackTablet = {
    name: 'Test: columns stack up to 1100',
    tags: ['!dev'],
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    play: async ({ canvasElement }) => {
        // Widths are only real in a browser: jsdom lays nothing out, so the unit run skips it.
        if (navigator.userAgent.includes('jsdom')) return;
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
        const nextSessionEl = () => canvas.getByTestId('next-session-card');
        const nextDaysEl = () => canvas.getByTestId('next-5-days');
        const toDoEl = () => canvas.getByRole('heading', { level: 2, name: 'To do' });
        const nextSession = () => nextSessionEl().getBoundingClientRect();
        const nextDays = () => nextDaysEl().getBoundingClientRect();
        const toDo = () => toDoEl().getBoundingClientRect();
        const follows = (a, b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
        for (const width of [768, 1024, 1100]) {
            await withTestViewport(width, 1024, async () => {
                await waitFor(() => expect(nextDays().top).toBeGreaterThanOrEqual(nextSession().bottom));
                await waitFor(() => expect(nextDays().bottom).toBeLessThanOrEqual(toDo().top));
                await waitFor(() => expect(Math.abs(nextDays().width - nextSession().width)).toBeLessThan(1));
                // What a screen reader and the Tab key meet follows the picture.
                await expect(follows(nextSessionEl(), nextDaysEl())).toBe(true);
                await expect(follows(nextDaysEl(), toDoEl())).toBe(true);
                for (const tile of nextDaysEl().querySelectorAll('.plus-home-day-tile')) {
                    await expect(tile.getBoundingClientRect().right).toBeLessThanOrEqual(nextDays().right);
                    await expect(tile.scrollWidth).toBeLessThanOrEqual(tile.clientWidth);
                }
            });
        }
        for (const width of [1150, 1280, 1440]) {
            await withTestViewport(width, 800, async () => {
                await waitFor(() => expect(nextDays().left).toBeGreaterThanOrEqual(nextSession().right));
                await waitFor(() => expect(Math.abs(nextDays().top - nextSession().top)).toBeLessThan(1));
                // Five across: none of the days drops to a second row.
                const tops = [...nextDaysEl().querySelectorAll('[role="group"]')].map((day) => Math.round(day.getBoundingClientRect().top));
                await waitFor(() => expect(new Set(tops).size).toBe(1));
            });
        }
    },
};

/**
 * The tutor Home loading state.
 * Real section headings stay, content is skeleton shaped as drawn,
 * and the To do tabs are hidden until loaded.
 */
export const TutorLoading = {
    name: 'Tutor loading',
    args: {
        status: 'loading',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        // Real page heading and date line stay
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
        await expect(canvas.getByText('Thursday, Nov 19')).toBeInTheDocument();

        // Screen reader announcement
        await expect(canvas.getByText('Loading Home…')).toBeInTheDocument();

        // Real section headings stay
        await expect(canvas.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Next 5 days' })).toBeInTheDocument();
        await expectNext5DaysTitleStyle(canvas);
        await expect(canvas.getByRole('heading', { level: 2, name: 'Clips' })).toBeInTheDocument();

        // To do tabs are hidden until loaded
        await expect(canvas.queryByRole('tab', { name: /All/ })).toBeNull();
        await expect(canvas.queryByRole('tab', { name: /To do/ })).toBeNull();
        await expect(canvas.queryByRole('tab', { name: /Done/ })).toBeNull();

        // Skeletons are drawn across cards
        const skeletons = canvasElement.querySelectorAll('.plus-skeleton');
        await expect(skeletons.length).toBeGreaterThan(0);
    },
};

/**
 * The tutor Home error state when sessions do not load.
 * The session card keeps its frame, hugs a warning message with the board's copy
 * and Try again (no icon), while every other card stays loaded and usable.
 */
export const TutorError = {
    name: 'Tutor error',
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    args: {
        sessionsStatus: 'error',
    },
    render: (args) => <HomeThatRetries {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        // Real page heading and date line stay
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
        await expect(canvas.getByText('Thursday, Nov 19')).toBeInTheDocument();

        // Next session card keeps its frame and hugs warning message
        const sessionCard = canvas.getByTestId('next-session-card');
        await expect(sessionCard).toBeInTheDocument();

        // Wait for warning message to settle
        await waitFor(async () => {
            const alert = within(sessionCard).getByRole('alert');
            await expect(alert).toBeInTheDocument();
            await expect(alert).toHaveClass('warning');
            await expect(alert).not.toHaveClass('danger');
        });
        await expect(within(sessionCard).getByText((_, el) => el?.textContent?.trim() === "Sessions didn't load. Your Zoom link is also in Slack.")).toBeInTheDocument();
        await expect(within(sessionCard).getByText("Sessions didn't load.").tagName).toBe('STRONG');

        // Try again action with no icon
        const tryAgainBtn = within(sessionCard).getByRole('button', { name: 'Try again' });
        await expect(tryAgainBtn).toBeInTheDocument();
        await expect(tryAgainBtn.querySelector('svg, .plus-icon')).toBeNull();

        // Other cards stay loaded and usable as drawn
        // Next 5 days
        await expect(canvas.getByRole('heading', { level: 2, name: 'Next 5 days' })).toBeInTheDocument();
        await expectNext5DaysTitleStyle(canvas);
        await expect(canvas.getByText('As of 2:40 PM')).toBeInTheDocument();
        const todayTile = canvas.getByTestId('day-tile-today');
        await expect(todayTile).toHaveTextContent('Thu 19');
        await expect(todayTile).toHaveTextContent('3:30 PM');

        // To do
        await expect(canvas.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
        await expect(canvas.getByRole('tab', { name: /All/ })).toBeInTheDocument();
        await expect(canvas.getByText('Tuesday’s reflection')).toBeInTheDocument();
        const writeReflectionBtn = canvas.getByRole('button', { name: 'Write Tuesday’s reflection' });
        await expect(writeReflectionBtn).not.toHaveClass('plus-btn--primary');

        // Students card
        const studentsCard = canvas.getByTestId('students-card');
        await expect(within(studentsCard).getByRole('heading', { level: 2, name: '6 students in your group' })).toBeInTheDocument();

        // Semester map
        await expect(canvas.getByRole('heading', { level: 2, name: '58 sessions tutored so far' })).toBeInTheDocument();

        // Clips
        await expect(canvas.getByRole('heading', { level: 2, name: 'Clips' })).toBeInTheDocument();
    },
};

/**
 * Test story: Try again on a failed session card loads the card.
 */
export const TestTryAgainLoadsCard = {
    tags: ['!dev'],
    name: 'Test › Try again loads the card',
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    args: {
        sessionsStatus: 'error',
        onRetry: fn(),
    },
    render: (args) => <HomeThatRetries {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);

        // Starts in error state
        const sessionCard = canvas.getByTestId('next-session-card');
        await expect(within(sessionCard).getByRole('alert')).toBeInTheDocument();
        await expect(within(sessionCard).getByText((_, el) => el?.textContent?.trim() === "Sessions didn't load. Your Zoom link is also in Slack.")).toBeInTheDocument();

        const retryBtn = within(sessionCard).getByRole('button', { name: 'Try again' });
        await expect(retryBtn).toBeInTheDocument();

        // Click Try again
        await userEvent.click(retryBtn);

        // Sessions card reloads: Next session, in 35 min, Open session are back
        await expect(await within(sessionCard).findByText('Next session')).toBeInTheDocument();
        await expect(within(sessionCard).getByTestId('countdown')).toHaveTextContent('in 35 min');
        await expect(within(sessionCard).getByRole('button', { name: 'Open session' })).toHaveFocus();
        await expect(within(sessionCard).queryByRole('alert')).toBeNull();

        // onRetry callback was called
        await expect(args.onRetry).toHaveBeenCalled();
    },
};

/** Test story: Try again keeps the message until the sessions are in: while it waits, after a second failure, and until the one that loads. */
export const TestTryAgainFailsAgain = {
    tags: ['!dev'],
    name: 'Test › Try again that fails keeps the message',
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    args: {
        sessionsStatus: 'error',
        onRetry: fn(),
        onReply: fn(),
    },
    render: (args) => <HomeThatRetries {...args} outcomes={['error', 'ready']} />,
    play: async ({ canvasElement, args }) => {
        const card = within(within(canvasElement).getByTestId('next-session-card'));
        const expectNotLoaded = async () => {
            await expect(card.getByText("Sessions didn't load.")).toBeInTheDocument();
            await expect(card.queryByTestId('countdown')).toBeNull();
            await expect(card.queryByRole('button', { name: 'Open session' })).toBeNull();
        };

        card.getByRole('button', { name: 'Try again' }).focus();
        await userEvent.keyboard('{Enter}');
        await expectNotLoaded();
        await waitFor(() => expect(args.onReply).toHaveBeenNthCalledWith(1, 'error'));
        await expectNotLoaded();
        await expect(card.getByRole('button', { name: 'Try again' })).toHaveFocus();

        await userEvent.keyboard('{Enter}');
        await expectNotLoaded();
        await waitFor(() => expect(args.onReply).toHaveBeenNthCalledWith(2, 'ready'));
        await expect(await card.findByRole('button', { name: 'Open session' })).toHaveFocus();
        await expect(card.getByTestId('countdown')).toHaveTextContent('in 35 min');
        await expect(args.onRetry).toHaveBeenCalledTimes(2);
    },
};

/**
 * Test story: Write reflection drills from Home into the form, and climbing back
 * lands on Home with focus on the opener row's button.
 */
export const TestWriteReflectionClimbBack = {
    tags: ['!dev'],
    name: 'Test › Write reflection from Home climbs back with focus',
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    render: () => (
        <MotionPreferenceContext.Provider value={true}>
            <AppFlow
                role="tutor"
                initialSignedIn={true}
                initialArea="home"
                account={TUTOR}
                lessons={JOURNEY_LESSONS}
                assigned={JOURNEY_ASSIGNED}
                lessonContent={JOURNEY_LESSON_CONTENT}
            />
        </MotionPreferenceContext.Provider>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const homeH1 = await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
        expect(homeH1).toBeInTheDocument();

        // Find the "Write reflection" button on Tuesday's row
        const writeBtn = canvas.getByRole('button', { name: 'Write Tuesday’s reflection' });
        await userEvent.click(writeBtn);

        // Drilled into reflection form: find heading Session information
        const formHeading = await canvas.findByRole('heading', { level: 1, name: 'Session information' });
        await waitFor(() => expect(formHeading).toBeInTheDocument(), { timeout: 10000 });

        // Climb back: click Save and exit
        const saveAndExitBtn = await canvas.findByText('Save and exit');
        await userEvent.click(saveAndExitBtn);

        // Restores Home and focuses opener button
        const returnedHomeH1 = await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
        await waitFor(() => expect(returnedHomeH1).toBeInTheDocument(), { timeout: 10000 });
        const restoredBtn = canvas.getByRole('link', { name: 'Tuesday’s reflection' });
        await waitFor(() => expect(restoredBtn).toHaveFocus(), { timeout: 10000 });
        // The Sidebar fades back from its inner mode; the story ends at rest, not mid-fade.
        await settleAnimations(canvasElement);
    },
};

/**
 * Test story: Start lesson on the Certified Tutor row drills into the lesson, and
 * climbing back lands on Home with focus on the opener row's button.
 */
export const TestStartLessonClimbBack = {
    tags: ['!dev'],
    name: 'Test › Start lesson from Home climbs back with focus',
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    render: () => (
        <MotionPreferenceContext.Provider value={true}>
            <AppFlow
                role="tutor"
                initialSignedIn={true}
                initialArea="home"
                account={TUTOR}
                lessons={JOURNEY_LESSONS}
                assigned={JOURNEY_ASSIGNED}
                lessonContent={JOURNEY_LESSON_CONTENT}
            />
        </MotionPreferenceContext.Provider>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const homeH1 = await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
        expect(homeH1).toBeInTheDocument();

        // Find the Certified Tutor row's Start lesson button
        const certRow = canvasElement.querySelector('[data-drill-row="certified-tutor-progress"]');
        expect(certRow).not.toBeNull();
        const startLessonBtn = within(certRow).getByRole('button', { name: 'Start lesson: Using Motivational Strategies' });
        await userEvent.click(startLessonBtn);

        // Drilled into lesson: find heading "Using Motivational Strategies"
        const lessonH1 = await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });
        await waitFor(() => expect(lessonH1).toBeInTheDocument(), { timeout: 10000 });

        // Climb back: click Save and exit
        const saveAndExitBtn = await canvas.findByText('Save and exit');
        await userEvent.click(saveAndExitBtn);

        // Restores Home and focuses opener button
        const returnedHomeH1 = await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
        await waitFor(() => expect(returnedHomeH1).toBeInTheDocument(), { timeout: 10000 });
        const restoredRow = canvasElement.querySelector('[data-drill-row="certified-tutor-progress"]');
        const restoredBtn = within(restoredRow).getByRole('link');
        await waitFor(() => expect(restoredBtn).toHaveFocus(), { timeout: 10000 });
        // The Sidebar fades back from its inner mode; the story ends at rest, not mid-fade.
        await settleAnimations(canvasElement);
    },
};

/**
 * New tutor stage.
 * Shows what is left before signing up for sessions, with Toolkit rows locked in the Sidebar.
 */
export const NewTutor = {
    name: 'New tutor',
    args: {
        stage: 'new',
        now: NOW_NEW_TUTOR,
        account: ANA_SOTO,
        inboxCount: 1,
        modulesLeft: 6,
        lessonsLeft: 3,
        onContinueModule: fn(),
        onStartLesson: fn(),
        onEditProfile: fn(),
        onOpenSlack: fn(),
        onSelectSidebarItem: fn(),
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good morning, Ana' })).toBeInTheDocument();
        await expect(canvas.getByText('Monday, Nov 16')).toBeInTheDocument();

        // To do section
        await expect(canvas.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
        await expect(canvas.getByText('9 left before you can sign up for sessions')).toBeInTheDocument();

        // Onboarding modules
        await expect(canvas.getByText('Onboarding modules')).toBeInTheDocument();
        await expect(canvas.getByText('4 of 10 done')).toBeInTheDocument();
        await expect(canvas.getByText('Module 5: Helping Students')).toBeInTheDocument();
        await expect(canvas.getByText('Reflection next')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Continue' })).toBeInTheDocument();

        // Assigned lessons
        await expect(canvas.getByText('Assigned lessons')).toBeInTheDocument();
        await expect(canvas.getByText('2 of 5 done')).toBeInTheDocument();
        await expect(canvas.getByText('Using Motivational Strategies')).toBeInTheDocument();
        await expect(canvas.getByText('14 min')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Start lesson: Using Motivational Strategies' })).toBeInTheDocument();

        // Certified tutor row
        await expect(canvas.getByText('Certified Tutor')).toBeInTheDocument();
        await expect(canvas.getByText('Finish all 27 lessons to earn it')).toBeInTheDocument();

        // Optional card
        await expect(canvas.getByText('Optional')).toBeInTheDocument();
        await expect(canvas.getByText('Profile')).toBeInTheDocument();
        await expect(canvas.getByText('Graduation year, languages')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Edit profile' })).toBeInTheDocument();
        await expect(canvas.getByText('Tutor Slack')).toBeInTheDocument();
        await expect(canvas.getByText('Invite is in your email')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Open Tutor Slack' })).toBeInTheDocument();

        // Locked Toolkit rows in Sidebar
        const nav = canvas.getByRole('navigation', { name: 'Main' });
        const sessionsRow = within(nav).getByRole('button', { name: /^Sessions/ });
        await expect(sessionsRow).toHaveAttribute('aria-disabled', 'true');

        // Omits established sections
        expect(canvas.queryByText('Next session')).toBeNull();
        expect(canvas.queryByText('Next 5 days')).toBeNull();
        expect(canvas.queryByText(/students in your group/)).toBeNull();
        expect(canvas.queryByText(/sessions tutored so far/)).toBeNull();
        expect(canvas.queryByRole('heading', { level: 2, name: 'Clips' })).toBeNull();
    },
};

/**
 * Onboarded stage.
 * Onboarding done: the Sign up for sessions card as drawn.
 */
export const Onboarded = {
    name: 'Onboarded',
    args: {
        stage: 'onboarded',
        now: NOW_ONBOARDED,
        account: ANA_SOTO,
        inboxCount: 1,
        modulesLeft: 0,
        lessonsLeft: 0,
        onSignUpSessions: fn(),
        onStartLesson: fn(),
        onTakeFillIn: fn(),
        onSelectSidebarItem: fn(),
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good morning, Ana' })).toBeInTheDocument();
        await expect(canvas.getByText('Monday, Nov 23')).toBeInTheDocument();

        // To do
        await expect(canvas.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
        await expect(canvas.getByText('Pick your weekly sessions')).toBeInTheDocument();
        await expect(canvas.getByText('One slot a week, all semester')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Sign up for sessions' })).toBeInTheDocument();
        await expect(canvas.getByText('Certified Tutor · 5 of 27 lessons')).toBeInTheDocument();
        await expect(canvas.getByText('Next: Supporting a Growth Mindset · 13 min')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Start lesson: Supporting a Growth Mindset' })).toBeInTheDocument();

        // Fill-in
        await expect(canvas.getByText('Or start with a fill-in')).toBeInTheDocument();
        await expect(canvas.getByText('Wed Nov 25, 10:00–11:00 AM')).toBeInTheDocument();
        await expect(canvas.getByText('Roosevelt Middle')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Take session' })).toBeInTheDocument();

        // Omits established sections
        expect(canvas.queryByText('Next session')).toBeNull();
        expect(canvas.queryByText('Next 5 days')).toBeNull();
        expect(canvas.queryByText(/students in your group/)).toBeNull();
        expect(canvas.queryByText(/sessions tutored so far/)).toBeNull();
        expect(canvas.queryByRole('heading', { level: 2, name: 'Clips' })).toBeNull();
    },
};

/**
 * Waiting stage.
 * Signed up, waiting for the first session: first session line, Zoom line, and fill-in card, nothing else.
 */
export const Waiting = {
    name: 'Waiting',
    args: {
        stage: 'waiting',
        now: NOW_WAITING,
        account: ANA_SOTO,
        inboxCount: 1,
        modulesLeft: 0,
        lessonsLeft: 0,
        onSeeInSessions: fn(),
        onTakeFillIn: fn(),
        onSelectSidebarItem: fn(),
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Ana' })).toBeInTheDocument();
        await expect(canvas.getByText('Tuesday, Nov 24')).toBeInTheDocument();

        // First session line and Zoom line
        await expect(canvas.getByText('Your first session is Tue Dec 1 at 3:30 PM')).toBeInTheDocument();
        await expect(canvas.getByText('Lincoln Middle, Ms. Whitaker. Its Zoom link shows here on the day.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'See it in Sessions' })).toBeInTheDocument();

        // Fill-in card
        await expect(canvas.getByText('Before then: a fill-in')).toBeInTheDocument();
        await expect(canvas.getByText('Wed Nov 25, 10:00–11:00 AM')).toBeInTheDocument();
        await expect(canvas.getByText('Roosevelt Middle')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Take session' })).toBeInTheDocument();

        // Omits To do and established sections
        expect(canvas.queryByRole('heading', { level: 2, name: 'To do' })).toBeNull();
        expect(canvas.queryByText('Next session')).toBeNull();
        expect(canvas.queryByText('Next 5 days')).toBeNull();
        expect(canvas.queryByText(/students in your group/)).toBeNull();
        expect(canvas.queryByText(/sessions tutored so far/)).toBeNull();
        expect(canvas.queryByRole('heading', { level: 2, name: 'Clips' })).toBeNull();
    },
};

/**
 * New tutor state showing the locked Toolkit row in the Sidebar before onboarding is done.
 */
export const LockedToolkitRow = {
    name: 'Locked Toolkit row',
    args: {
        stage: 'new',
        now: NOW_NEW_TUTOR,
        account: ANA_SOTO,
        inboxCount: 1,
        modulesLeft: 6,
        lessonsLeft: 3,
        onSelectSidebarItem: fn(),
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const nav = canvas.getByRole('navigation', { name: 'Main' });
        const sessionsRow = within(nav).getByRole('button', { name: /^Sessions/ });
        await expect(sessionsRow).toHaveAttribute('aria-disabled', 'true');
    },
};

/**
 * Test story: A locked Toolkit row cannot be selected by click or keyboard.
 */
export const TestLockedToolkitRow = {
    tags: ['!dev'],
    name: 'Test › Locked Toolkit row cannot be selected',
    args: {
        stage: 'new',
        now: NOW_NEW_TUTOR,
        account: ANA_SOTO,
        inboxCount: 1,
        modulesLeft: 6,
        lessonsLeft: 3,
        onSelectSidebarItem: fn(),
    },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        const nav = canvas.getByRole('navigation', { name: 'Main' });
        const sessionsRow = within(nav).getByRole('button', { name: /^Sessions/ });
        await expect(sessionsRow).toBeDefined();
        await expect(sessionsRow).toHaveAttribute('aria-disabled', 'true');

        // Click does not call onSelectSidebarItem
        await userEvent.click(sessionsRow);
        expect(args.onSelectSidebarItem).not.toHaveBeenCalled();

        // Keyboard does not call onSelectSidebarItem
        sessionsRow.focus();
        await userEvent.keyboard('{Enter}');
        expect(args.onSelectSidebarItem).not.toHaveBeenCalled();
        await userEvent.keyboard(' ');
        expect(args.onSelectSidebarItem).not.toHaveBeenCalled();

        // Unhover sessionsRow and blur so any tooltip settles before play ends
        await userEvent.unhover(sessionsRow);
        sessionsRow.blur();
    },
};

/**
 * Lead tutor Home at rest.
 * Shows greeting "Good afternoon, Maya", Next session card tagged "You lead"
 * with countdown "in 50 min", Next 5 days, To do (2 lessons, no tabs),
 * 37 sessions tutored so far, Clips, 5 students in your group, and Tutor roster.
 */
export const Lead = {
    name: 'Lead',
    args: {
        isLead: true,
        now: LEAD_DEFAULT_NOW,
        account: LEAD_ACCOUNT,
        session: LEAD_HOME_SESSION,
        lessonsLeft: 0,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        // Greeting and date line
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Maya' })).toBeInTheDocument();
        await expect(canvas.getByText('Thursday, Nov 19')).toBeInTheDocument();

        // Next session card tagged "You lead"
        const sessionCard = canvas.getByTestId('next-session-card');
        await expect(within(sessionCard).getByRole('heading', { level: 2, name: 'Next session' })).toBeInTheDocument();
        await expect(within(sessionCard).getByTestId('countdown')).toHaveTextContent('in 50 min');
        await expect(within(sessionCard).getByText('Lincoln Middle, Ms. Whitaker')).toBeInTheDocument();
        await expect(within(sessionCard).getByText('3:30–4:30 PM')).toBeInTheDocument();
        await expect(within(sessionCard).getByTestId('you-lead-tag')).toHaveTextContent('You lead');

        // Primary action
        const openBtn = within(sessionCard).getByRole('button', { name: 'Open session' });
        await expect(openBtn).toHaveClass('plus-btn--primary');

        // Next 5 days (no As of at rest)
        await expect(canvas.getByRole('heading', { level: 2, name: 'Next 5 days' })).toBeInTheDocument();
        await expectNext5DaysTitleStyle(canvas);
        await expect(canvas.queryByText('As of 2:35 PM')).toBeNull();
        const todayTile = canvas.getByTestId('day-tile-today');
        await expect(todayTile).toHaveTextContent('Thu 19');
        await expect(todayTile).toHaveTextContent('3:30 PM');

        // To do (2 items, no tabs)
        await expect(canvas.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
        await expect(canvas.queryByRole('tab', { name: /All/ })).toBeNull();
        await expect(canvas.getByText('Checking for Understanding')).toBeInTheDocument();
        await expect(canvas.getByText('Certified Tutor · 18 of 27 lessons')).toBeInTheDocument();

        // Semester map
        await expect(canvas.getByRole('heading', { level: 2, name: '37 sessions tutored so far' })).toBeInTheDocument();

        // Clips
        await expect(canvas.getByRole('heading', { level: 2, name: 'Clips' })).toBeInTheDocument();
        await expect(canvas.getByText('Greeting students by name')).toBeInTheDocument();
        await expect(canvas.getByText('Closing with one win')).toBeInTheDocument();
        await expect(canvas.getByText('Praising effort')).toBeInTheDocument();

        // Students card
        const studentsCard = canvas.getByTestId('students-card');
        await expect(within(studentsCard).getByRole('heading', { level: 2, name: '5 students in your group' })).toBeInTheDocument();
        await expect(within(studentsCard).getByText('Rio Okoye')).toBeInTheDocument();
        await expect(within(studentsCard).getByText('Tariq Aziz')).toBeInTheDocument();
        await expect(within(studentsCard).getByText('Milo Thorne')).toBeInTheDocument();
        await expect(within(studentsCard).getByText('Noor Haddad')).toBeInTheDocument();
        await expect(within(studentsCard).getByRole('link', { name: '+1 more in this group' })).toBeInTheDocument();

        // Tutor roster card
        const rosterCard = canvas.getByTestId('tutor-roster-card');
        await expect(within(rosterCard).getByRole('heading', { level: 2, name: 'Tutor roster' })).toBeInTheDocument();
        await expect(within(rosterCard).getByTestId('roster-seats-meter')).toHaveAttribute('aria-label', '2 of 3 tutors');
        await expect(within(rosterCard).getByText('2 of 3')).toBeInTheDocument();

        // Roster members: Leah Park with Fill-in, Hannah Brown
        const leahRow = within(rosterCard).getByTestId('tutor-row-leah-park');
        await expect(within(leahRow).getByText('Leah Park')).toBeInTheDocument();
        await expect(within(leahRow).getByText('Fill-in')).toBeInTheDocument();

        const hannahRow = within(rosterCard).getByTestId('tutor-row-hannah-brown');
        await expect(within(hannahRow).getByText('Hannah Brown')).toBeInTheDocument();

        // Sidebar Lessons row shows no count
        const nav = canvas.getByRole('navigation', { name: 'Main' });
        const lessonsRow = within(nav).getByRole('button', { name: /^Lessons/ });
        await expect(lessonsRow.querySelector('.plus-count')).toBeNull();
    },
};

/** Lead tutor Home, scrolled to the Tutor roster and its seat count. */
export const LeadRoster = {
    name: 'Lead: the tutor roster',
    args: Lead.args,
    play: async ({ canvasElement }) => {
        const card = await within(canvasElement).findByTestId('tutor-roster-card');
        card.scrollIntoView({ block: 'nearest' });
    },
};

/**
 * Lead tutor Home error state.
 * Sessions fail to load: warning SectionMessage with Try again button (no icon),
 * Next 5 days with "As of 2:35", while all other cards stay live and interactive.
 */
export const LeadError = {
    name: 'Lead error',
    args: {
        isLead: true,
        now: LEAD_DEFAULT_NOW,
        account: LEAD_ACCOUNT,
        session: LEAD_HOME_SESSION,
        sessionsStatus: 'error',
        asOf: LEAD_AS_OF,
        lessonsLeft: 0,
    },
    render: (args) => <HomeThatRetries {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        // Heading and date line stay
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Maya' })).toBeInTheDocument();
        await expect(canvas.getByText('Thursday, Nov 19')).toBeInTheDocument();

        // Next session card keeps its frame and hugs warning message
        const sessionCard = canvas.getByTestId('next-session-card');
        await expect(sessionCard).toBeInTheDocument();

        await waitFor(async () => {
            const alert = within(sessionCard).getByRole('alert');
            await expect(alert).toBeInTheDocument();
            await expect(alert).toHaveClass('warning');
            await expect(alert).not.toHaveClass('danger');
        });
        await expect(within(sessionCard).getByText((_, el) => el?.textContent?.trim() === "Sessions didn't load. Your Zoom link is also in Slack.")).toBeInTheDocument();
        await expect(within(sessionCard).getByText("Sessions didn't load.").tagName).toBe('STRONG');

        // Try again action with no icon
        const tryAgainBtn = within(sessionCard).getByRole('button', { name: 'Try again' });
        await expect(tryAgainBtn).toBeInTheDocument();
        await expect(tryAgainBtn.querySelector('svg, .plus-icon')).toBeNull();

        // Next 5 days shows As of 2:35 PM
        await expect(canvas.getByRole('heading', { level: 2, name: 'Next 5 days' })).toBeInTheDocument();
        await expectNext5DaysTitleStyle(canvas);
        await expect(canvas.getByText('As of 2:35 PM')).toBeInTheDocument();

        // Other cards stay loaded and usable as drawn
        // To do
        await expect(canvas.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
        await expect(canvas.getByText('Checking for Understanding')).toBeInTheDocument();
        await expect(canvas.getByText('Certified Tutor · 18 of 27 lessons')).toBeInTheDocument();

        // Students card
        const studentsCard = canvas.getByTestId('students-card');
        await expect(within(studentsCard).getByRole('heading', { level: 2, name: '5 students in your group' })).toBeInTheDocument();

        // Tutor roster card stays live
        const rosterCard = canvas.getByTestId('tutor-roster-card');
        await expect(within(rosterCard).getByRole('heading', { level: 2, name: 'Tutor roster' })).toBeInTheDocument();
        await expect(within(rosterCard).getByText('Leah Park')).toBeInTheDocument();
        await expect(within(rosterCard).getByText('Fill-in')).toBeInTheDocument();
        await expect(within(rosterCard).getByText('Hannah Brown')).toBeInTheDocument();

        // Semester map & Clips
        await expect(canvas.getByRole('heading', { level: 2, name: '37 sessions tutored so far' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Clips' })).toBeInTheDocument();

        // Sidebar Lessons row shows no count
        const nav = canvas.getByRole('navigation', { name: 'Main' });
        const lessonsRow = within(nav).getByRole('button', { name: /^Lessons/ });
        await expect(lessonsRow.querySelector('.plus-count')).toBeNull();
    },
};

/**
 * The tutor Home screen resting with Inbox open.
 */
export const TutorInbox = {
    name: 'Tutor inbox',
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();

        const bell = canvas.getByRole('button', { name: /^Inbox/i });
        await userEvent.click(bell);

        const panel = await canvas.findByRole('complementary', { name: 'Inbox' });
        await waitFor(() => {
            expect(panel).toBeVisible();
            const running = (panel.getAnimations?.({ subtree: true }) ?? []).filter((a) => a.playState === 'running');
            expect(running).toHaveLength(0);
        });

        const allTab = within(panel).getByRole('tab', { name: 'All' });
        expect(allTab).toHaveAttribute('aria-selected', 'true');
        await waitFor(() => expect(panel.contains(document.activeElement)).toBe(true));

        const inboxH2 = within(panel).getByRole('heading', { level: 2, name: 'Inbox' });
        expect(inboxH2).toBeInTheDocument();
        expect(within(panel).getByRole('tab', { name: /Unread/ })).toBeInTheDocument();
        expect(allTab).toBeInTheDocument();
        expect(canvas.getByText('A fill-in is open: Wed Nov 25 at Roosevelt Middle')).toBeInTheDocument();
    },
};

/**
 * Certificate earned: every Certified Tutor lesson is done, so the To do row
 * reads 27 of 27 with Claim as the row's word. Claiming
 * opens the certificate Modal over Home, with Copy link, Download and
 * Add to LinkedIn (the one primary), and focus on Close. The story ends once the Modal has settled.
 */
export const CertificateEarned = {
    name: 'Certificate earned',
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    args: {
        lessonsLeft: 0,
        todoItems: CERTIFICATE_EARNED_TODO_ITEMS,
        onClaimCertificate: fn(),
        onCopyCertificateLink: fn(),
        onDownloadCertificate: fn(),
        onAddCertificateToLinkedIn: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();

        await expect(canvas.getByRole('tab', { name: /All.*5/ })).toBeInTheDocument();
        await expect(canvas.getByRole('tab', { name: /To do.*2/ })).toBeInTheDocument();
        await expect(canvas.getByRole('tab', { name: /Done.*3/ })).toBeInTheDocument();

        const list = canvas.getByTestId('home-todo-list');
        await expect(within(list).getByText('Certified Tutor · 27 of 27 lessons')).toBeInTheDocument();
        await expect(within(list).getByText('All 27 lessons done')).toBeInTheDocument();
        const claim = within(list).getByRole('button', { name: 'Claim certificate' });
        await expect(claim).toHaveTextContent(/^Claim$/);
        await userEvent.click(claim);
        await expect(args.onClaimCertificate).toHaveBeenCalledTimes(1);

        const dialog = await canvas.findByRole('dialog', { name: 'You earned your certificate' });
        await waitFor(() => {
            expect(dialog).toBeVisible();
            const running = (canvasElement.getAnimations?.({ subtree: true }) ?? []).filter((a) => a.playState === 'running');
            expect(running).toHaveLength(0);
        });

        await expect(within(dialog).getByText('Share it on LinkedIn or download a copy.')).toBeInTheDocument();
        await expect(within(dialog).getByText('Certified Tutor')).toBeInTheDocument();
        await expect(within(dialog).getByText('Jordan Diaz')).toBeInTheDocument();
        await expect(within(dialog).getByText('Issued through Accredible · Nov 19, 2026')).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Copy link' })).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Download' })).toBeInTheDocument();
        const linkedIn = within(dialog).getByRole('button', { name: 'Add to LinkedIn' });
        await expect(linkedIn).toHaveClass('plus-btn--primary');
        await expect(within(dialog).getByRole('button', { name: 'Close' })).toHaveFocus();
        await expect(dialog.querySelectorAll('.plus-btn--primary')).toHaveLength(1);
        // The link sits under the certificate; the Modal's body scrolls to it.
        within(dialog).getByRole('button', { name: 'Copy link' }).scrollIntoView({ block: 'nearest' });
    },
};

/**
 * The lead tutor Home screen resting with Inbox open.
 */
export const LeadInbox = {
    name: 'Lead inbox',
    args: {
        isLead: true,
        now: LEAD_DEFAULT_NOW,
        account: LEAD_ACCOUNT,
        session: LEAD_HOME_SESSION,
        lessonsLeft: 0,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Maya' })).toBeInTheDocument();

        const bell = canvas.getByRole('button', { name: /^Inbox/i });
        await userEvent.click(bell);

        const panel = await canvas.findByRole('complementary', { name: 'Inbox' });
        await waitFor(() => {
            expect(panel).toBeVisible();
            const running = (panel.getAnimations?.({ subtree: true }) ?? []).filter((a) => a.playState === 'running');
            expect(running).toHaveLength(0);
        });

        const allTab = within(panel).getByRole('tab', { name: 'All' });
        expect(allTab).toHaveAttribute('aria-selected', 'true');
        await waitFor(() => expect(panel.contains(document.activeElement)).toBe(true));

        const inboxH2 = within(panel).getByRole('heading', { level: 2, name: 'Inbox' });
        expect(inboxH2).toBeInTheDocument();
        expect(canvas.getByText("Leah Park took Nina Becker's fill-in, Ms. Whitaker 3:30 PM")).toBeInTheDocument();
    },
};

/**
 * The tutor Home screen resting with the profile menu open.
 */
export const TutorMenu = {
    name: 'Tutor menu',
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();

        const accountBtn = canvas.getByRole('button', { name: /account menu/i });
        await userEvent.click(accountBtn);

        const profileItem = await within(document.body).findByRole('menuitem', { name: /Profile/i });
        const menu = profileItem.closest('.plus-dropdown-menu');
        await waitFor(() => {
            expect(menu).toBeVisible();
            const running = (menu.getAnimations?.({ subtree: true }) ?? []).filter((a) => a.playState === 'running');
            expect(running).toHaveLength(0);
        });

        expect(profileItem).toBeInTheDocument();
        expect(within(menu).getByText(/Jordan Diaz · Tutor/)).toBeInTheDocument();
        expect(within(menu).getByRole('menuitem', { name: /Log out/i })).toBeInTheDocument();
        await expectSidebarInView(canvasElement);
    },
};

/**
 * The lead tutor Home screen resting with the profile menu open.
 */
export const LeadMenu = {
    name: 'Lead menu',
    args: {
        isLead: true,
        now: LEAD_DEFAULT_NOW,
        account: LEAD_ACCOUNT,
        session: LEAD_HOME_SESSION,
        lessonsLeft: 0,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Maya' })).toBeInTheDocument();

        const accountBtn = canvas.getByRole('button', { name: /account menu/i });
        await userEvent.click(accountBtn);

        const profileItem = await within(document.body).findByRole('menuitem', { name: /Profile/i });
        const menu = profileItem.closest('.plus-dropdown-menu');
        await waitFor(() => {
            expect(menu).toBeVisible();
            const running = (menu.getAnimations?.({ subtree: true }) ?? []).filter((a) => a.playState === 'running');
            expect(running).toHaveLength(0);
        });

        expect(profileItem).toBeInTheDocument();
        expect(within(menu).getByText(/Maya R. · Lead tutor/)).toBeInTheDocument();
        expect(within(menu).getByRole('menuitem', { name: /Log out/i })).toBeInTheDocument();
        await expectSidebarInView(canvasElement);
    },
};

/**
 * The supervisor's landing page after logging in. Shows today's sessions, fill-ins needed today,
 * the To do list, and the "Are tutors keeping up?" metrics. These stories draw SupervisorHomePage
 * with the args below.
 */
const SUPERVISOR_ARGS = {
    now: SUPERVISOR_DEFAULT_NOW,
    account: SUPERVISOR_ACCOUNT,
    todayHero: SUPERVISOR_TODAY_HERO,
    fillIns: SUPERVISOR_FILL_INS,
    todoItems: DEFAULT_SUPERVISOR_TODO_ITEMS,
    keepingUp: SUPERVISOR_KEEPING_UP,
    status: 'ready',
    callOffsStatus: 'ready',
    onInbox: fn(),
    onInboxOpenChange: fn(),
    onMarkAllRead: fn(),
    onOpenSchedule: fn(),
    onCoaching: fn(),
    onAction: fn(),
    onKindChange: fn(),
    onRetry: fn(),
    onSelectSidebar: fn(),
    onFilterOpenChange: fn(),
};

const SUPERVISOR_ARG_TYPES = {
    session: { table: { disable: true } },
    lessonsLeft: { table: { disable: true } },
    onOpenSession: { table: { disable: true } },
    onJoinZoom: { table: { disable: true } },
    onBackToSession: { table: { disable: true } },
    onSelectSession: { table: { disable: true } },
    status: { control: 'select', options: ['ready', 'loading'] },
    callOffsStatus: { control: 'select', options: ['ready', 'failed'] },
    defaultFilterOpen: { control: 'boolean' },
    todayHero: { control: 'object' },
    fillIns: { control: 'object' },
    todoItems: { control: 'object' },
    keepingUp: { control: 'object' },
    onOpenSchedule: { action: 'onOpenSchedule' },
    onCoaching: { action: 'onCoaching' },
    onAction: { action: 'onAction' },
    onKindChange: { action: 'onKindChange' },
    onRetry: { action: 'onRetry' },
    onSelectSidebar: { action: 'onSelectSidebar' },
    onFilterOpenChange: { action: 'onFilterOpenChange' },
};

const renderSupervisor = (args) => <SupervisorHomePage {...args} />;

/**
 * The supervisor Home screen at rest.
 * Shows greeting and date line, today session hero with live count, timeline and needs-a-fix tags,
 * fill-ins needed today, To do list with Kind: All, and "Are tutors keeping up?" metrics.
 */
export const Supervisor = {
    name: 'Supervisor',
    parameters: { homeRole: 'supervisor' },
    render: renderSupervisor,
    args: SUPERVISOR_ARGS,
    argTypes: SUPERVISOR_ARG_TYPES,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();
        await expect(canvas.getByText(/Thursday, Nov 19, 1:52 PM · Your 28 tutors: CMU, surnames A to K/)).toBeInTheDocument();

        // Today session hero
        await expect(canvas.getByText('Today · 16 sessions at 11 schools')).toBeInTheDocument();
        await expect(canvas.getByText((_, el) => el?.textContent === '2 live now')).toBeInTheDocument();
        await expect(canvas.getByText(/Hawthorne 1:40 PM and Lincoln 1:40 PM/)).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Open schedule' })).toBeInTheDocument();
        await expect(canvas.getByTestId('day-timeline')).toBeInTheDocument();
        await expect(canvas.getByTestId('now-marker')).toBeInTheDocument();
        await expect(canvas.getByText('Needs a fix')).toBeInTheDocument();
        await expect(canvas.getByText('Garfield 2:10 PM')).toBeInTheDocument();
        await expect(canvas.getByText('Lincoln 3:30 PM')).toBeInTheDocument();

        // Fill-ins needed today
        await expect(canvas.getByRole('heading', { level: 2, name: 'Fill-ins needed today' })).toBeInTheDocument();
        await expect(within(canvas.getByTestId('fill-ins-card')).getByText('1')).toBeInTheDocument();
        await expect(within(canvas.getByTestId('fill-ins-card')).getByText('Needs a lead')).toBeInTheDocument();
        await expect(canvas.getByText("of today's 16 sessions still looking")).toBeInTheDocument();
        await expect(canvas.getByText('Garfield Middle, 2:10 PM')).toBeInTheDocument();

        // To do
        await expect(canvas.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: /Kind: All/ })).toBeInTheDocument();
        await expect(canvas.getByText('Amelia Blue called off')).toBeInTheDocument();
        await expect(canvas.getByText('Thursday’s lead debrief')).toBeInTheDocument();
        await expect(canvas.getByText('Nina Becker called off')).toBeInTheDocument();
        await expect(canvas.getByText('Diego Alvarez asked to leave Fridays')).toBeInTheDocument();
        await expect(canvas.getByText('2 tutors still onboarding')).toBeInTheDocument();
        await expect(canvas.getByText('3 tutors owe reflections')).toBeInTheDocument();
        await expect(canvas.getByText('Flags and follow-ups')).toBeInTheDocument();

        // Are tutors keeping up?
        await expect(canvas.getByRole('heading', { level: 2, name: 'Are tutors keeping up?' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Coaching' })).toBeInTheDocument();
        await expect(canvas.getByText('Sessions attended')).toBeInTheDocument();
        await expect(canvas.getByText('90% · goal 95%')).toBeInTheDocument();
        await expect(canvas.getByText('Reflections on time')).toBeInTheDocument();
        await expect(canvas.getByText('86% · goal 90%')).toBeInTheDocument();
        await expect(canvas.getByText('Since Aug 15 · on time is within 24 h')).toBeInTheDocument();
    },
};

/**
 * The supervisor Home screen resting with the Kind filter open.
 */
export const SupervisorFilter = {
    name: 'Supervisor filter',
    parameters: { homeRole: 'supervisor' },
    render: renderSupervisor,
    args: {
        ...SUPERVISOR_ARGS,
        defaultFilterOpen: true,
    },
    argTypes: SUPERVISOR_ARG_TYPES,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();

        // Look in document body for the floating menu items
        await expect(await within(document.body).findByRole('menuitem', { name: /All/ })).toBeInTheDocument();
        await expect(within(document.body).getByRole('menuitem', { name: /Coaching/ })).toBeInTheDocument();
        await expect(within(document.body).getByRole('menuitem', { name: /Training/ })).toBeInTheDocument();
        await expect(within(document.body).getByRole('menuitem', { name: /Session management/ })).toBeInTheDocument();
        await expect(within(document.body).getByRole('menuitem', { name: /Tutors/ })).toBeInTheDocument();
    },
};

/** A missed session open in its Panel, waiting for Excused or Unexcused. */
export const SupervisorMissedSession = {
    name: 'Supervisor missed session',
    parameters: { homeRole: 'supervisor' },
    render: renderSupervisor,
    args: SUPERVISOR_ARGS,
    argTypes: SUPERVISOR_ARG_TYPES,
    play: async ({ canvasElement }) => {
        await userEvent.click(await within(canvasElement).findByRole('button', { name: 'Decide Ben Carter’s missed session, Thu, Nov 5' }));
        const panel = within(await within(canvasElement.ownerDocument.body).findByRole('complementary', { name: 'Missed session' }));
        await expect(panel.getByRole('radio', { name: 'Excused' })).toHaveAccessibleDescription('Count stays at 2');
        await expect(panel.getByRole('radio', { name: 'Unexcused' })).toHaveAccessibleDescription('Count goes to 3');
    },
};

/** The supervisor side column holds no five days, so it keeps the To do rows' facts on one line. */
export const TestSupervisorFactsOneLine = {
    name: 'Test: supervisor row facts stay on one line at 1280',
    tags: ['!dev'],
    parameters: { homeRole: 'supervisor' },
    render: renderSupervisor,
    args: SUPERVISOR_ARGS,
    argTypes: SUPERVISOR_ARG_TYPES,
    play: async ({ canvasElement }) => {
        // Widths are only real in a browser: jsdom lays nothing out, so the unit run skips it.
        if (navigator.userAgent.includes('jsdom')) return;
        const canvas = within(canvasElement);
        const fact = await canvas.findByText('Carver · from Nov 27');
        const lines = () => {
            const range = document.createRange();
            range.selectNodeContents(fact);
            return new Set([...range.getClientRects()].map((box) => Math.round(box.top))).size;
        };
        await withTestViewport(1280, 800, async () => {
            await waitFor(() => expect(lines()).toBe(1));
        });
    },
};

/**
 * The supervisor Home screen in loading state.
 * Section headings stay; card contents are skeleton placeholders; Kind filter is hidden.
 */
export const SupervisorLoading = {
    name: 'Supervisor loading',
    parameters: { homeRole: 'supervisor' },
    render: renderSupervisor,
    args: {
        ...SUPERVISOR_ARGS,
        status: 'loading',
    },
    argTypes: SUPERVISOR_ARG_TYPES,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();
        await expect(canvas.getByText(/Thursday, Nov 19, 1:52 PM · Your 28 tutors: CMU, surnames A to K/)).toBeInTheDocument();

        // Real headings stay
        await expect(canvas.getByRole('heading', { level: 2, name: 'Fill-ins needed today' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Are tutors keeping up?' })).toBeInTheDocument();

        // Kind filter is hidden
        expect(canvas.queryByRole('button', { name: /Kind:/ })).toBeNull();
    },
};

/**
 * Call-offs failed to load.
 * An inline warning sits above the rows that did load with Try again.
 */
export const SupervisorError = {
    name: 'Supervisor error',
    parameters: { homeRole: 'supervisor' },
    render: renderSupervisor,
    args: {
        ...SUPERVISOR_ARGS,
        callOffsStatus: 'failed',
    },
    argTypes: SUPERVISOR_ARG_TYPES,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();

        // Warning message
        const alert = await canvas.findByRole('alert');
        await expect(alert).toHaveTextContent("Call-offs didn't load. Nothing was decided. Tutors still see their request as pending.");
        await expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();

        // Loaded rows stay
        await expect(canvas.getByText('Thursday’s lead debrief')).toBeInTheDocument();
        await expect(canvas.getByText('2 tutors still onboarding')).toBeInTheDocument();
        await expect(canvas.getByText('3 tutors owe reflections')).toBeInTheDocument();
        await expect(canvas.getByText('Flags and follow-ups')).toBeInTheDocument();

        // Failed call-off rows are excluded
        expect(canvas.queryByText('Amelia Blue called off')).toBeNull();
        expect(canvas.queryByText('Nina Becker called off')).toBeNull();
        expect(canvas.queryByText('Diego Alvarez asked to leave Fridays')).toBeNull();
    },
};

/**
 * Interactive test story: Kind filter narrows To do and shows a count per kind.
 */
export const TestKindFilterNarrowsAndCounts = {
    name: 'Test › Kind filter narrows and counts',
    render: renderSupervisor,
    args: SUPERVISOR_ARGS,
    argTypes: SUPERVISOR_ARG_TYPES,
    tags: ['!dev'],
    parameters: { homeRole: 'supervisor' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();

        // Initially all 7 items are present
        const todoList = canvas.getByTestId('supervisor-todo-list');
        expect(within(todoList).getAllByRole('listitem')).toHaveLength(9);

        // Open Kind filter menu
        const filterBtn = canvas.getByRole('button', { name: /Kind: All/ });
        await userEvent.click(filterBtn);

        // Menu is open
        const coachingItem = await within(document.body).findByRole('menuitem', { name: /Coaching/ });
        await waitFor(() => expect(window.getComputedStyle(coachingItem).pointerEvents).not.toBe('none'));
        await userEvent.click(coachingItem);

        // Filter is applied: button text updates, count text is shown
        await waitFor(() => {
            expect(canvas.getByRole('button', { name: /Kind: Coaching/ })).toBeInTheDocument();
        });
        expect(canvas.getByText('2 of 9 items')).toBeInTheDocument();

        // Only 2 items shown
        expect(within(todoList).getAllByRole('listitem')).toHaveLength(2);
        expect(within(todoList).getByText('Thursday’s lead debrief')).toBeInTheDocument();
        expect(within(todoList).getByText('Flags and follow-ups')).toBeInTheDocument();

        // Reset filter to All. A row found while the last menu is still leaving can be gone by the click (docs/engineering/coding.md § Stories and tests).
        await waitFor(() => {
            expect(within(document.body).queryByRole('menuitem', { name: /Coaching/ })).toBeNull();
        });
        const coachingFilterBtn = canvas.getByRole('button', { name: /Kind: Coaching/ });
        await userEvent.click(coachingFilterBtn);
        const allItem = await within(document.body).findByRole('menuitem', { name: /All/ });
        await waitFor(() => expect(window.getComputedStyle(allItem).pointerEvents).not.toBe('none'));
        await userEvent.click(allItem);

        await waitFor(() => {
            expect(canvas.getByRole('button', { name: /Kind: All/ })).toBeInTheDocument();
        });
        expect(within(todoList).getAllByRole('listitem')).toHaveLength(9);
    },
};

/**
 * The supervisor Home screen resting with Inbox open.
 */
export const SupervisorInbox = {
    name: 'Supervisor inbox',
    parameters: { homeRole: 'supervisor' },
    render: renderSupervisor,
    args: SUPERVISOR_ARGS,
    argTypes: SUPERVISOR_ARG_TYPES,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();

        const bell = canvas.getByRole('button', { name: /^Inbox/i });
        await userEvent.click(bell);

        const panel = await canvas.findByRole('complementary', { name: 'Inbox' });
        await waitFor(() => {
            expect(panel).toBeVisible();
            const running = (panel.getAnimations?.({ subtree: true }) ?? []).filter((a) => a.playState === 'running');
            expect(running).toHaveLength(0);
        });

        const allTab = within(panel).getByRole('tab', { name: 'All' });
        expect(allTab).toHaveAttribute('aria-selected', 'true');
        await waitFor(() => expect(panel.contains(document.activeElement)).toBe(true));

        const inboxH2 = within(panel).getByRole('heading', { level: 2, name: 'Inbox' });
        expect(inboxH2).toBeInTheDocument();
        expect(canvas.getByText('Nina Becker called off Thu 3:30 PM at Lincoln, 6 hours before')).toBeInTheDocument();
    },
};

/**
 * The supervisor Home screen resting with the profile menu open.
 */
export const SupervisorMenu = {
    name: 'Supervisor menu',
    parameters: { homeRole: 'supervisor' },
    render: renderSupervisor,
    args: SUPERVISOR_ARGS,
    argTypes: SUPERVISOR_ARG_TYPES,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();

        const accountBtn = canvas.getByRole('button', { name: /account menu/i });
        await userEvent.click(accountBtn);

        const profileItem = await within(document.body).findByRole('menuitem', { name: /Profile/i });
        const menu = profileItem.closest('.plus-dropdown-menu');
        await waitFor(() => {
            expect(menu).toBeVisible();
            const running = (menu.getAnimations?.({ subtree: true }) ?? []).filter((a) => a.playState === 'running');
            expect(running).toHaveLength(0);
        });

        expect(profileItem).toBeInTheDocument();
        expect(within(menu).getByText(/Sam Rivera · Supervisor/)).toBeInTheDocument();
        expect(within(menu).getByRole('menuitem', { name: /Log out/i })).toBeInTheDocument();
        await expectSidebarInView(canvasElement);
    },
};

/** On a phone, nothing scrolls sideways and Open session is in view. */
export const TestFitsPhone = {
    name: 'Test: fits a phone',
    tags: ['!dev'],
    parameters: Tutor.parameters,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectFitsPhone(canvasElement, () => [
            canvas.getByRole('button', { name: /^Open session/ }),
            canvas.getAllByRole('button', { name: /^Write .*reflection/ })[0],
        ]);
        if (!window.__vitest_browser__) return;
        for (const width of [375, 320]) {
            await withTestViewport(width, 812, async () => {
                await settleAnimations(canvasElement.querySelector('.plus-frame'));
                await waitFor(() => {
                    expect(canvasElement.querySelector('.plus-frame__surface').clientWidth).toBeLessThanOrEqual(width);
                    for (const day of canvas.getAllByTestId(/^day-tile-/)) {
                        const tile = day.querySelector('.plus-home-day-tile');
                        const time = tile.firstElementChild;
                        const words = document.createRange();
                        words.selectNodeContents(time);
                        const lines = new Set([...words.getClientRects()].map((box) => Math.round(box.top)));
                        expect(lines.size, `"${time.textContent}" stays on one line at ${width}`).toBe(1);
                        expect(time.getBoundingClientRect().width, `"${time.textContent}" fits its tile at ${width}`).toBeLessThanOrEqual(tile.clientWidth);
                    }
                });
            });
        }
        await withTestViewport(320, 812, async () => {
            const days = canvas.getAllByTestId(/^day-tile-/);
            await expect(days, 'five days').toHaveLength(5);
            const card = days[0].closest('.plus-container-card').getBoundingClientRect();
            for (const day of days) {
                await expect(day.getBoundingClientRect().right, `"${day.getAttribute('aria-label')}" is inside its card`).toBeLessThanOrEqual(card.right);
            }
        });
    },
};

/** On a phone, a new tutor's Continue is in view. */
export const TestNewTutorFitsPhone = {
    name: 'Test: a new tutor fits a phone',
    tags: ['!dev'],
    args: NewTutor.args,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectFitsPhone(canvasElement, () => [canvas.getByRole('button', { name: /^Continue/ })]);
    },
};

/** On a phone, Sign up for sessions is in view once onboarding is done. */
export const TestOnboardedFitsPhone = {
    name: 'Test: onboarded fits a phone',
    tags: ['!dev'],
    args: Onboarded.args,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectFitsPhone(canvasElement, () => [canvas.getByRole('button', { name: /^Sign up for sessions/ })]);
    },
};

/** On a phone, a supervisor's decisions are in view, and the words beside them have room. */
export const TestSupervisorFitsPhone = {
    ...Supervisor,
    name: 'Test: a supervisor fits a phone',
    tags: ['!dev'],
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const words = () => canvas.getAllByRole('button', { name: /^(Prep|Decide) / });
        await expectFitsPhone(canvasElement, words);
        if (!window.__vitest_browser__) return;
        await withTestViewport(375, 812, async () => {
            await waitFor(() => words().forEach((word) => {
                const title = word.closest('li').querySelector('.plus-todo-row__title');
                expect(title.getBoundingClientRect().right, 'the word sits beside the title, not over it').toBeLessThanOrEqual(word.getBoundingClientRect().left);
            }));
        });
    },
};

/** Test: Take session that fails is told on Home, with Try again. */
export const TestTakeFillInFails = {
    ...Onboarded,
    name: 'Test: a fill-in that fails is told',
    tags: ['!dev'],
    args: { ...Onboarded.args, onTakeFillIn: fn() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        args.onTakeFillIn.mockImplementationOnce(() => Promise.reject(new Error('offline')));
        args.onTakeFillIn.mockImplementation(() => Promise.resolve());
        await userEvent.click(await canvas.findByRole('button', { name: 'Take session' }));
        const flag = (await canvas.findByText('Fill-in wasn’t taken')).closest('.plus-flag');
        await expect(flag).toHaveTextContent('Check your connection, then Try again.');
        await userEvent.click(within(flag).getByRole('button', { name: 'Try again' }));
        await expect(args.onTakeFillIn).toHaveBeenCalledTimes(2);
        await waitFor(() => expect(canvas.queryByText('Fill-in wasn’t taken')).toBeNull());
    },
};
