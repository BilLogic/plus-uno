import React from 'react';
import { composeStories } from '@storybook/react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { TUTOR } from '../toolkit/fixtures.js';
import { OPEN_SESSION_TABS } from '../toolkit/sessions/SessionsPage.jsx';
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
    PROMPTING_SECTIONS,
} from '../training/lessons/lessonFixtures.js';
import AppFlow, { FLOW_PATTERNS } from './AppFlow.jsx';
import { answerSessionInformation } from '../toolkit/reflection/SessionInformationStep.play.js';
import { answerStudents } from '../toolkit/reflection/StudentsStep.play.js';
import { answerWrapUp } from '../toolkit/reflection/WrapUpStep.play.js';
import * as stories from './AppFlow.stories.jsx';
import { MotionPreferenceContext } from '@/lib/motionPreference';
import { MY_TUTORS, SUPERVISOR_ACCOUNT } from '../admin/tutors/fixtures.js';

const composed = composeStories(stories);

const defaultProps = {
    account: TUTOR,
    lessons: RETURNING_LESSONS,
    assigned: RETURNING_ASSIGNED,
    reflectionsState: 'owed',
    inboxCount: 3,
};

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open or closing popup leaves the page with it.
afterEach(async () => {
    cleanup();
    await composed.WholeApp.load();
    document.body.innerHTML = '';
});

/**
 * ui-sdk's hidden announcer keeps a Flag's words for 7 seconds after it reads them out, even when
 * the Flag has left. These options look for the Flag on screen only.
 */
const OUTSIDE_ANNOUNCER = { ignore: '[data-ui-sdk-announcer], script, style' };

describe('Flows › App › App journey (AppFlow)', () => {
    describe('Constants and exports', () => {
        it('exports FLOW_PATTERNS containing Navigation', () => {
            expect(FLOW_PATTERNS).toContain('Navigation');
        });
    });

    describe('Layout and DOM structure', () => {
        it('renders the page heading inside the main landmark', () => {
            render(<AppFlow {...defaultProps} initialSignedIn={true} />);
            const main = screen.getByRole('main');
            const h1 = within(main).getByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            expect(h1).toBeInTheDocument();
        });

        it('does not focus h1 on the first mount of the story at Log in', () => {
            render(<AppFlow {...defaultProps} initialSignedIn={false} />);
            const h1 = screen.getByRole('heading', { level: 1, name: 'Log in to PLUS' });
            expect(h1).toBeInTheDocument();
            expect(h1).not.toHaveFocus();
        });

        it('does not focus h1 on the first mount when starting signed in', () => {
            render(<AppFlow {...defaultProps} initialSignedIn={true} />);
            const h1 = screen.getByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            expect(h1).toBeInTheDocument();
            expect(h1).not.toHaveFocus();
        });
    });

    describe('Props and customization', () => {
        it('accepts account, lessons, assigned, reflectionsState, and inboxCount as props', () => {
            const customAccount = { id: 'custom-tutor', name: 'Alex Rivera', role: 'Tutor' };
            render(
                <AppFlow
                    initialSignedIn={true}
                    initialArea="reflections"
                    account={customAccount}
                    lessons={[]}
                    assigned={[]}
                    reflectionsState="caughtUp"
                    inboxCount={7}
                />
            );
            expect(screen.getByRole('button', { name: /Alex Rivera, Tutor: account menu/i })).toBeInTheDocument();
            expect(screen.getByRole('heading', { level: 2, name: "You're caught up" })).toBeInTheDocument();
        });
    });

    describe('Navigation state', () => {
        it('first-time tutor sees Before you start first before landing on Home', async () => {
            const user = userEvent.setup();
            const onDone = vi.fn();
            render(<AppFlow {...defaultProps} role="tutor" hasAccepted={false} onDone={onDone} />);

            expect(screen.getByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'Continue with Google' }));

            const beforeH1 = await screen.findByRole('heading', { level: 1, name: 'Before you start' });
            expect(beforeH1).toBeInTheDocument();
            await waitFor(() => expect(beforeH1).toHaveFocus());
            expect(screen.getByText(/Welcome, Jordan\./)).toBeInTheDocument();

            const checkbox = screen.getByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
            await user.click(checkbox);
            await user.click(screen.getByRole('button', { name: 'Continue to PLUS' }));

            const homeH1 = await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            expect(homeH1).toBeInTheDocument();
            await waitFor(() => expect(homeH1).toHaveFocus());
            expect(onDone).toHaveBeenCalled();
        });

        it('returning tutor lands directly on Home after Log in', async () => {
            const user = userEvent.setup();
            const onDone = vi.fn();
            render(<AppFlow {...defaultProps} role="tutor" hasAccepted={true} onDone={onDone} />);

            expect(screen.getByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'Continue with Google' }));

            const homeH1 = await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            expect(homeH1).toBeInTheDocument();
            await waitFor(() => expect(homeH1).toHaveFocus());
            expect(onDone).toHaveBeenCalled();
        });

        it('Sidebar click moves between Home, Reflections and Lessons with focus on h1', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} />);

            const homeH1 = await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            expect(homeH1).toBeInTheDocument();
            expect(homeH1).not.toHaveFocus();

            const nav = screen.getByRole('navigation', { name: 'Main' });
            await user.click(within(nav).getByRole('button', { name: 'Reflections' }));

            const reflectionsH1 = await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            expect(reflectionsH1).toBeInTheDocument();
            await waitFor(() => expect(reflectionsH1).toHaveFocus());
            expect(within(nav).getByRole('button', { name: 'Reflections' })).toHaveAttribute('aria-current', 'page');

            await user.click(within(nav).getByRole('button', { name: /Lessons/ }));

            const lessonsH1 = await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            expect(lessonsH1).toBeInTheDocument();
            await waitFor(() => expect(lessonsH1).toHaveFocus());
            expect(within(nav).getByRole('button', { name: /Lessons/ })).toHaveAttribute('aria-current', 'page');

            await user.click(within(nav).getByRole('button', { name: 'Home' }));

            const backHomeH1 = await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            expect(backHomeH1).toBeInTheDocument();
            await waitFor(() => expect(backHomeH1).toHaveFocus());
            expect(within(nav).getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
        }, 30_000);

        it('Sidebar Home row selects Home from Reflections and Lessons; Log out resets Home state', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="reflections" hasAccepted={true} />);

            const reflectionsH1 = await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            expect(reflectionsH1).toBeInTheDocument();

            const nav = screen.getByRole('navigation', { name: 'Main' });

            // Return to Home from Reflections via Sidebar Home row
            await user.click(within(nav).getByRole('button', { name: 'Home' }));
            const homeH1 = await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            expect(homeH1).toBeInTheDocument();
            await waitFor(() => expect(homeH1).toHaveFocus());
            expect(within(nav).getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');

            // Move to Lessons via Sidebar
            await user.click(within(nav).getByRole('button', { name: /Lessons/ }));
            const lessonsH1 = await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            expect(lessonsH1).toBeInTheDocument();
            await waitFor(() => expect(lessonsH1).toHaveFocus());
            expect(within(nav).getByRole('button', { name: /Lessons/ })).toHaveAttribute('aria-current', 'page');

            // Return to Home from Lessons via Sidebar Home row
            await user.click(within(nav).getByRole('button', { name: 'Home' }));
            const homeH1Again = await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            expect(homeH1Again).toBeInTheDocument();
            await waitFor(() => expect(homeH1Again).toHaveFocus());
            expect(within(nav).getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');

            // Log out
            await user.click(screen.getByRole('button', { name: /account menu/i }));
            const signOut = await screen.findByRole('menuitem', { name: 'Log out' });
            await user.click(signOut);

            const loginH1 = await screen.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
            expect(loginH1).toBeInTheDocument();

            // Log back in with Google -> lands on Home again
            await user.click(screen.getByRole('button', { name: 'Continue with Google' }));
            const landHomeH1 = await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            expect(landHomeH1).toBeInTheDocument();
            await waitFor(() => expect(landHomeH1).toHaveFocus());
            const navAfterLogin = screen.getByRole('navigation', { name: 'Main' });
            expect(within(navAfterLogin).getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
        }, 30_000);

        it('renders inside React.StrictMode without focusing h1 on mount, and focuses h1 after an area change', async () => {
            const user = userEvent.setup();
            render(
                <React.StrictMode>
                    <AppFlow {...defaultProps} initialSignedIn={true} />
                </React.StrictMode>
            );

            const homeH1 = screen.getByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            expect(homeH1).toBeInTheDocument();
            expect(homeH1).not.toHaveFocus();

            const nav = screen.getByRole('navigation', { name: 'Main' });
            await user.click(within(nav).getByRole('button', { name: /Lessons/ }));

            const lessonsH1 = await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            expect(lessonsH1).toBeInTheDocument();
            await waitFor(() => expect(lessonsH1).toHaveFocus());
        });

        it('rows for unbuilt areas do nothing and draw no placeholder page', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} />);

            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });

            const nav = screen.getByRole('navigation', { name: 'Main' });

            // Click unbuilt areas (today's session tab opens the session view: 'The session view in the app')
            await user.click(within(nav).getByRole('button', { name: 'Students' }));
            expect(screen.getByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
            expect(within(nav).getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');

            await user.click(within(nav).getByRole('button', { name: /Feedback/ }));
            expect(screen.getByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
            expect(within(nav).getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');

        });

        it('Clips opens from its row and from Home, and keeps its own Sidebar on an open clip', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} />);
            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            const nav = screen.getByRole('navigation', { name: 'Main' });

            await user.click(within(screen.getByTestId('home-clips-section')).getByRole('button', { name: /Asking before showing/ }));
            const title = await screen.findByRole('heading', { level: 1, name: 'Asking before showing' });
            await waitFor(() => expect(title).toHaveFocus());
            expect(within(nav).getByRole('button', { name: 'Clips' })).toHaveAttribute('aria-current', 'page');

            await user.click(within(nav).getByRole('button', { name: 'Clips' }));
            expect(await screen.findByRole('heading', { level: 1, name: 'Clips' })).toBeInTheDocument();

            await new Promise((resolve) => { setTimeout(resolve, 520); });
            await user.click(screen.getByRole('button', { name: 'Suggest a clip' }));
            await screen.findByRole('heading', { level: 1, name: 'Suggest a clip' });
            expect(await screen.findByRole('button', { name: /Describe the moment/ })).toBeInTheDocument();
        });

        it('Clips of this skill opens Clips on that skill, at its title', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="lessons" />);
            await user.click(await screen.findByRole('button', { name: 'Clips of this skill, Understand Content' }));
            const title = await screen.findByRole('heading', { level: 1, name: 'Clips' });
            await waitFor(() => expect(title).toHaveFocus());
            expect(screen.getByRole('heading', { name: /Understand Content/ })).toBeInTheDocument();
            expect(screen.queryByRole('heading', { name: /Motivation to Learn/ })).toBeNull();
        });

        it('the Reflections row returns from Lessons', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="lessons" />);

            const lessonsH1 = screen.getByRole('heading', { level: 1, name: 'Lessons' });
            expect(lessonsH1).toBeInTheDocument();
            expect(lessonsH1).not.toHaveFocus();

            const nav = screen.getByRole('navigation', { name: 'Main' });
            const reflectionsBtn = within(nav).getByRole('button', { name: 'Reflections' });
            // In the app, Reflections row has id 'toolkit-reflections' which successfully navigates
            await user.click(reflectionsBtn);

            const reflectionsH1 = await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            expect(reflectionsH1).toBeInTheDocument();
            await waitFor(() => expect(reflectionsH1).toHaveFocus());
        });

        it('Log out returns to Log in with focus on Log in h1', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} />);

            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });

            // Open account menu
            await user.click(screen.getByRole('button', { name: /account menu/i }));

            // Click Log out
            const signOut = await screen.findByRole('menuitem', { name: 'Log out' });
            await user.click(signOut);

            // Returns to Log in
            const loginH1 = await screen.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
            expect(loginH1).toBeInTheDocument();
            await waitFor(() => expect(loginH1).toHaveFocus());
            await waitFor(() => expect(screen.getByText('You have been logged out.')).toBeInTheDocument());
        });

        it('starts on another screen, enters, logs out and lands on Log in', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={false} initialScreen="before-you-start" />);

            const beforeH1 = screen.getByRole('heading', { level: 1, name: 'Before you start' });
            expect(beforeH1).toBeInTheDocument();

            const checkbox = screen.getByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
            await user.click(checkbox);
            await user.click(screen.getByRole('button', { name: 'Continue to PLUS' }));

            const homeH1 = await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            expect(homeH1).toBeInTheDocument();

            // Open account menu and Log out
            await user.click(screen.getByRole('button', { name: /account menu/i }));
            const signOut = await screen.findByRole('menuitem', { name: 'Log out' });
            await user.click(signOut);

            // Must land on Log in to PLUS, not before-you-start
            const loginH1 = await screen.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
            expect(loginH1).toBeInTheDocument();
            await waitFor(() => expect(loginH1).toHaveFocus());
            await waitFor(() => expect(screen.getByText('You have been logged out.')).toBeInTheDocument());
        });

        it('Lessons filter and completed lesson progress persist while signed in when moving between areas', async () => {
            const user = userEvent.setup();
            render(
                <AppFlow
                    {...defaultProps}
                    lessons={JOURNEY_LESSONS}
                    assigned={JOURNEY_ASSIGNED}
                    lessonContent={JOURNEY_LESSON_CONTENT}
                    defaultAnswer={DRAWN_ANSWER}
                    getFeedback={vi.fn(async () => DRAWN_FEEDBACK_1)}
                    initialSignedIn={true}
                    initialArea="lessons"
                />
            );
            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            expect(screen.getByText('18 of 27 done')).toBeInTheDocument();

            // Complete a lesson to increment progress and mark it Done
            const resumeBtn = screen.getByRole('button', { name: 'Resume' });
            await user.click(resumeBtn);
            await screen.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

            const getFeedbackBtn = screen.getByRole('button', { name: 'Get feedback' });
            await user.click(getFeedbackBtn);
            await screen.findByText('Feedback 1 of 3');

            const helpfulBtn = screen.getByRole('button', { name: 'Helpful' });
            await user.click(helpfulBtn);

            const nextBtn = screen.getByRole('button', { name: 'Next' });
            await user.click(nextBtn);

            await screen.findByRole('heading', { level: 2, name: 'Try it: a student who gives up' });
            const nextBtn2 = screen.getByRole('button', { name: 'Next' });
            await user.click(nextBtn2);

            await screen.findByRole('heading', { level: 2, name: 'Wrap-up' });
            const finishBtn = screen.getByRole('button', { name: 'Finish' });
            await user.click(finishBtn);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            expect(screen.getByText('19 of 27 done')).toBeInTheDocument();

            // Change Lessons filter to Done
            const doneTab = screen.getByRole('tab', { name: /Done/i });
            await user.click(doneTab);
            expect(doneTab).toHaveAttribute('aria-selected', 'true');

            // Move to Reflections via Sidebar
            const nav = screen.getByRole('navigation', { name: 'Main' });
            await user.click(within(nav).getByRole('button', { name: 'Reflections' }));
            await screen.findByRole('heading', { level: 1, name: 'Reflections' });

            // Move back to Lessons via Sidebar
            await user.click(within(nav).getByRole('button', { name: /Lessons/ }));
            await screen.findByRole('heading', { level: 1, name: 'Lessons' });

            // Assert Lessons filter persisted
            expect(screen.getByRole('tab', { name: /Done/i })).toHaveAttribute('aria-selected', 'true');

            // Assert completed lesson progress persisted
            expect(screen.getByText('19 of 27 done')).toBeInTheDocument();
            const finishedCard = screen.getByRole('button', { name: /Using Motivational Strategies/ });
            expect(within(finishedCard).getByText('Done')).toBeInTheDocument();
        }, 30_000);
    });

    describe('Drill into forms from Reflections and return', () => {
        it('lays out the page body directly in the Frame content grid without extra containers', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="reflections" />);
            const page = await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            const pageRoot = page.closest('.plus-container-page');
            expect(pageRoot).not.toBeNull();

            const content = document.querySelector('.plus-frame__content');
            expect(content).not.toBeNull();
            expect(content.contains(pageRoot)).toBe(true);

            let curr = pageRoot.parentElement;
            const chain = [];
            while (curr && curr !== content) {
                chain.push(curr);
                curr = curr.parentElement;
            }
            for (const el of chain) {
                const isTransitionPart = el.hasAttribute('data-drill-content') || el.hasAttribute('data-drill-stage');
                expect(isTransitionPart).toBe(true);
                expect(el.style.display).not.toBe('contents');
            }

            // Drill into a form and assert parent chain for drilled form body
            const writeBtn = screen.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' });
            await user.click(writeBtn);

            const formH1 = await screen.findByRole('heading', { level: 1, name: 'Session information' });
            const formRoot = formH1.closest('[data-reflection-flow]');
            expect(formRoot).not.toBeNull();
            expect(content.contains(formRoot)).toBe(true);

            let formCurr = formRoot.parentElement;
            const formChain = [];
            while (formCurr && formCurr !== content) {
                formChain.push(formCurr);
                formCurr = formCurr.parentElement;
            }
            for (const el of formChain) {
                const isTransitionPart = el.hasAttribute('data-drill-content') || el.hasAttribute('data-drill-stage');
                expect(isTransitionPart).toBe(true);
                expect(el.style.display).not.toBe('contents');
            }
        });

        it('keeps the selected filter pill after drill into form and return', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="reflections" />);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });

            const submittedTab = screen.getByRole('tab', { name: 'Submitted' });
            await user.click(submittedTab);
            expect(submittedTab).toHaveAttribute('aria-selected', 'true');

            const viewBtn = screen.getByRole('link', { name: /^Tue, Nov 17(,|$)/ });
            await user.click(viewBtn);

            await screen.findByRole('heading', { level: 1, name: 'How did each student do?' });

            const sidebar = screen.getByRole('navigation', { name: 'Main' });
            const backBtn = within(sidebar).getByRole('button', { name: 'Reflections' });
            await user.click(backBtn);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });

            const restoredSubmittedTab = screen.getByRole('tab', { name: 'Submitted' });
            expect(restoredSubmittedTab).toHaveAttribute('aria-selected', 'true');
        });

        it('shows exactly one Sidebar toggle on a drilled form when the Sidebar is collapsed', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="reflections" />);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });

            const writeBtn = screen.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' });
            await user.click(writeBtn);
            await screen.findByRole('heading', { level: 1, name: 'Session information' });

            const closeSidebarBtn = screen.getByRole('button', { name: /Close sidebar/i });
            await user.click(closeSidebarBtn);

            const openToggles = screen.getAllByRole('button', { name: /Open sidebar/i });
            expect(openToggles).toHaveLength(1);
        });

        it('a row Write button opens Reflection form with Drill and Sidebar back returns with focus on opener', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="reflections" />);

            const h1 = await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            expect(h1).toBeInTheDocument();

            const writeBtn = screen.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' });
            await user.click(writeBtn);

            const formH1 = await screen.findByRole('heading', { level: 1, name: 'Session information' });
            expect(formH1).toBeInTheDocument();
            await waitFor(() => expect(formH1).toHaveFocus(), { timeout: 4000 });

            const sidebar = screen.getByRole('navigation', { name: 'Main' });
            const backBtn = within(sidebar).getByRole('button', { name: 'Reflections' });
            await user.click(backBtn);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            const restoredBtn = screen.getByRole('link', { name: /^Wed, Nov 18(,|$)/ });
            await waitFor(() => expect(restoredBtn).toHaveFocus());
        });

        it('a row Write button opens Reflection form, Save and exit returns with focus on opener', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="reflections" />);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });

            const writeBtn = screen.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' });
            await user.click(writeBtn);

            await screen.findByRole('heading', { level: 1, name: 'Session information' });

            const saveAndExit = screen.getByRole('button', { name: 'Save and exit' });
            await user.click(saveAndExit);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            const restoredBtn = screen.getByRole('link', { name: /^Wed, Nov 18(,|$)/ });
            await waitFor(() => expect(restoredBtn).toHaveFocus());
        });

        it('Due banner Write reflection opens form and Save and exit returns focus to the banner button', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="reflections" />);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });

            const bannerBtn = screen.getByRole('button', { name: 'Write reflection' });
            await user.click(bannerBtn);

            await screen.findByRole('heading', { level: 1, name: 'Session information' });

            const saveAndExit = screen.getByRole('button', { name: 'Save and exit' });
            await user.click(saveAndExit);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            const restoredBtn = screen.getByRole('button', { name: 'Write reflection' });
            await waitFor(() => expect(restoredBtn).toHaveFocus());
        });

        it('preserves the single Sidebar instance throughout drill and return', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="reflections" />);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            const sidebarBefore = screen.getByRole('navigation', { name: 'Main' });

            const writeBtn = screen.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' });
            await user.click(writeBtn);

            await screen.findByRole('heading', { level: 1, name: 'Session information' });
            const sidebarDuring = screen.getByRole('navigation', { name: 'Main' });
            expect(sidebarDuring).toBe(sidebarBefore);

            const saveAndExit = screen.getByRole('button', { name: 'Save and exit' });
            await user.click(saveAndExit);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            const sidebarAfter = screen.getByRole('navigation', { name: 'Main' });
            expect(sidebarAfter).toBe(sidebarBefore);
        });

        it('area change to Lessons still works after returning from a drill', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="reflections" />);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });

            const writeBtn = screen.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' });
            await user.click(writeBtn);

            await screen.findByRole('heading', { level: 1, name: 'Session information' });

            const saveAndExit = screen.getByRole('button', { name: 'Save and exit' });
            await user.click(saveAndExit);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });

            const nav = screen.getByRole('navigation', { name: 'Main' });
            await user.click(within(nav).getByRole('button', { name: /Lessons/ }));

            const lessonsH1 = await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            expect(lessonsH1).toBeInTheDocument();
            await waitFor(() => expect(lessonsH1).toHaveFocus());
        });
    });

    describe('Drill into lessons from Lessons and return', () => {
        const journeyProps = {
            ...defaultProps,
            initialSignedIn: true,
            initialArea: 'lessons',
            lessons: JOURNEY_LESSONS,
            assigned: JOURNEY_ASSIGNED,
            lessonContent: JOURNEY_LESSON_CONTENT,
            defaultAnswer: DRAWN_ANSWER,
            getFeedback: vi.fn(async () => DRAWN_FEEDBACK_1),
        };

        it('opens a drawn lesson with Drill and climbs back on Save and exit with focus on opener', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...journeyProps} />);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            const resumeBtn = screen.getByRole('button', { name: 'Resume' });
            await user.click(resumeBtn);

            const lessonH1 = await screen.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });
            expect(lessonH1).toBeInTheDocument();
            await waitFor(() => expect(lessonH1).toHaveFocus());

            const saveAndExit = screen.getByRole('button', { name: 'Save and exit' });
            await user.click(saveAndExit);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            const restoredResumeBtn = screen.getByRole('button', { name: 'Resume' });
            await waitFor(() => expect(restoredResumeBtn).toHaveFocus());
        });

        it('opens a drawn lesson with Drill and climbs back via Sidebar back arrow with focus on opener', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...journeyProps} />);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            const resumeBtn = screen.getByRole('button', { name: 'Resume' });
            await user.click(resumeBtn);

            const lessonH1 = await screen.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });
            expect(lessonH1).toBeInTheDocument();

            const sidebar = screen.getByRole('navigation', { name: 'Main' });
            const backBtn = within(sidebar).getByRole('button', { name: 'Lessons' });
            await user.click(backBtn);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            const restoredResumeBtn = screen.getByRole('button', { name: 'Resume' });
            await waitFor(() => expect(restoredResumeBtn).toHaveFocus());
        });

        it('completes a lesson to Finish, marks it done, shows Lesson complete flag, and focus lands on Lessons h1', async () => {
            const user = userEvent.setup();
            const onLessonDone = vi.fn();
            render(<AppFlow {...journeyProps} onLessonDone={onLessonDone} />);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            expect(screen.getByText('18 of 27 done')).toBeInTheDocument();

            const resumeBtn = screen.getByRole('button', { name: 'Resume' });
            await user.click(resumeBtn);

            await screen.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

            // Request feedback
            const getFeedbackBtn = screen.getByRole('button', { name: 'Get feedback' });
            await user.click(getFeedbackBtn);
            await screen.findByText('Feedback 1 of 3');

            // Rate feedback
            const helpfulBtn = screen.getByRole('button', { name: 'Helpful' });
            await user.click(helpfulBtn);

            // Advance through sections
            const nextBtn = screen.getByRole('button', { name: 'Next' });
            await user.click(nextBtn);

            await screen.findByRole('heading', { level: 2, name: 'Try it: a student who gives up' });
            const nextBtn2 = screen.getByRole('button', { name: 'Next' });
            await user.click(nextBtn2);

            await screen.findByRole('heading', { level: 2, name: 'Wrap-up' });
            const finishBtn = screen.getByRole('button', { name: 'Finish' });
            await user.click(finishBtn);

            // Focus returns to Lessons h1
            const lessonsH1 = await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            await waitFor(() => expect(lessonsH1).toHaveFocus());

            // Completed count increments
            expect(screen.getByText('19 of 27 done')).toBeInTheDocument();

            // Flag shown
            expect(screen.getByText('Lesson complete', OUTSIDE_ANNOUNCER)).toBeInTheDocument();

            // Done tag in catalog
            const finishedCard = screen.getByRole('button', { name: /Using Motivational Strategies/ });
            expect(within(finishedCard).getByText('Done')).toBeInTheDocument();

            expect(onLessonDone).toHaveBeenCalledWith('using-motivational-strategies');
        });

        it('opens a Done lesson read-only with Drill, Back to lessons on the last section returns with focus on the Done card', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...journeyProps} lessons={JOURNEY_DONE_LESSONS} />);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            const doneCard = screen.getByRole('button', { name: /Using Motivational Strategies/ });
            await user.click(doneCard);

            await screen.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

            // Read-only state
            expect(screen.queryByRole('textbox')).toBeNull();
            expect(screen.queryByRole('button', { name: 'Get feedback' })).toBeNull();
            expect(screen.queryByRole('button', { name: 'Save and exit' })).toBeNull();
            expect(screen.getByText('Rating submitted: Helpful')).toBeInTheDocument();

            // Next through sections
            const nextBtn = screen.getByRole('button', { name: 'Next' });
            await user.click(nextBtn);

            await screen.findByRole('heading', { level: 2, name: 'Try it: a student who gives up' });
            const nextBtn2 = screen.getByRole('button', { name: 'Next' });
            await user.click(nextBtn2);

            await screen.findByRole('heading', { level: 2, name: 'Wrap-up' });
            const lastNextBtn = screen.getByRole('button', { name: 'Back to lessons' });
            expect(screen.queryByRole('button', { name: 'Finish' })).toBeNull();
            await user.click(lastNextBtn);

            // Returns to Lessons with focus on opener card
            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            const restoredDoneCard = screen.getByRole('button', { name: /Using Motivational Strategies/ });
            await waitFor(() => expect(restoredDoneCard).toHaveFocus());
            expect(screen.queryByText('Lesson complete')).toBeNull();
        });

        it('unmapped lesson identifier does not open and calls onLessonUnavailable', async () => {
            const user = userEvent.setup();
            const onLessonUnavailable = vi.fn();
            render(<AppFlow {...journeyProps} onLessonUnavailable={onLessonUnavailable} />);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });

            // An unmapped lesson card in catalog
            const unmappedCard = screen.getByRole('button', { name: /Responding to Negative Self-Talk/ });
            await user.click(unmappedCard);

            expect(onLessonUnavailable).toHaveBeenCalledWith('responding-to-negative-self-talk');
            // Remained on Lessons
            expect(screen.getByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();
        });

        it('preserves the single Sidebar instance throughout lesson drill and return', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...journeyProps} />);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            const sidebarBefore = screen.getByRole('navigation', { name: 'Main' });

            const resumeBtn = screen.getByRole('button', { name: 'Resume' });
            await user.click(resumeBtn);

            await screen.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });
            const sidebarDuring = screen.getByRole('navigation', { name: 'Main' });
            expect(sidebarDuring).toBe(sidebarBefore);

            const saveAndExit = screen.getByRole('button', { name: 'Save and exit' });
            await user.click(saveAndExit);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            const sidebarAfter = screen.getByRole('navigation', { name: 'Main' });
            expect(sidebarAfter).toBe(sidebarBefore);
        });

        it('area change to Reflections still works after returning from a lesson drill', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...journeyProps} />);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });

            const resumeBtn = screen.getByRole('button', { name: 'Resume' });
            await user.click(resumeBtn);

            await screen.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

            const saveAndExit = screen.getByRole('button', { name: 'Save and exit' });
            await user.click(saveAndExit);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });

            const nav = screen.getByRole('navigation', { name: 'Main' });
            await user.click(within(nav).getByRole('button', { name: 'Reflections' }));

            const reflectionsH1 = await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            expect(reflectionsH1).toBeInTheDocument();
            await waitFor(() => expect(reflectionsH1).toHaveFocus());
        });

        it('opens a drawn lesson inside the Drill stage and steps between sections inside the Step stage', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...journeyProps} />);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            const resumeBtn = screen.getByRole('button', { name: 'Resume' });
            await user.click(resumeBtn);

            // Lesson opens inside Drill stage
            const drillStage = document.querySelector('[data-drill-stage]');
            expect(drillStage).toBeInTheDocument();
            const drillContent = drillStage.querySelector('[data-drill-content]');
            expect(drillContent).toBeInTheDocument();
            const lessonH1 = within(drillContent).getByRole('heading', { level: 1, name: 'Using Motivational Strategies' });
            expect(lessonH1).toBeInTheDocument();

            // Section change happens inside Step stage (in-progress lesson starts on section index 2)
            const stepStage = drillContent.querySelector('[data-step-stage]');
            expect(stepStage).toBeInTheDocument();
            expect(stepStage.querySelector('[data-step-role="current"][data-step-index="2"]')).toBeInTheDocument();

            const nextBtn = within(drillContent).getByRole('button', { name: 'Next' });
            await user.click(nextBtn);

            await within(stepStage).findByRole('heading', { level: 2, name: 'Try it: a student who gives up' });
            expect(stepStage.querySelector('[data-step-role="current"][data-step-index="3"]')).toBeInTheDocument();
        });

        it('grows drill from Also assigned row and returns focus to the row on Save and exit', async () => {
            const user = userEvent.setup();
            const contentWithAssigned = {
                ...JOURNEY_LESSON_CONTENT,
                'asking-questions-to-guide-thinking': JOURNEY_LESSON_CONTENT['using-motivational-strategies'],
            };
            render(<AppFlow {...journeyProps} lessonContent={contentWithAssigned} />);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            const tableRow = document.querySelector('[data-drill-row="asking-questions-to-guide-thinking"]');
            expect(tableRow).toBeInTheDocument();
            const startBtn = within(tableRow).getByRole('link', { name: 'Asking Questions to Guide Thinking' });
            await user.click(startBtn);

            await screen.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

            const saveAndExit = screen.getByRole('button', { name: 'Save and exit' });
            await user.click(saveAndExit);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            const restoredRow = document.querySelector('[data-drill-row="asking-questions-to-guide-thinking"]');
            const restoredBtn = within(restoredRow).getByRole('link', { name: 'Asking Questions to Guide Thinking' });
            await waitFor(() => expect(restoredBtn).toHaveFocus());
        });

        it('shows completion Flag once per completion: clears when dismissed', async () => {
            vi.useFakeTimers({ shouldAdvanceTime: true });
            try {
                const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
                render(<AppFlow {...journeyProps} />);

                await screen.findByRole('heading', { level: 1, name: 'Lessons' });
                const resumeBtn = screen.getByRole('button', { name: 'Resume' });
                await user.click(resumeBtn);

                // Advance to finish
                const getFeedbackBtn = screen.getByRole('button', { name: 'Get feedback' });
                await user.click(getFeedbackBtn);
                await screen.findByText('Feedback 1 of 3');

                const helpfulBtn = screen.getByRole('button', { name: 'Helpful' });
                await user.click(helpfulBtn);

                const nextBtn = screen.getByRole('button', { name: 'Next' });
                await user.click(nextBtn);
                await screen.findByRole('heading', { level: 2, name: 'Try it: a student who gives up' });

                const nextBtn2 = screen.getByRole('button', { name: 'Next' });
                await user.click(nextBtn2);
                await screen.findByRole('heading', { level: 2, name: 'Wrap-up' });

                const finishBtn = screen.getByRole('button', { name: 'Finish' });
                await user.click(finishBtn);

                await screen.findByRole('heading', { level: 1, name: 'Lessons' });
                expect(screen.getByText('Lesson complete', OUTSIDE_ANNOUNCER)).toBeInTheDocument();

                // Advance timer past auto-dismiss
                act(() => {
                    vi.advanceTimersByTime(9000);
                });

                expect(screen.queryByText('Lesson complete')).toBeNull();

                // Switch to Reflections and back
                const nav = screen.getByRole('navigation', { name: 'Main' });
                await user.click(within(nav).getByRole('button', { name: 'Reflections' }));
                await screen.findByRole('heading', { level: 1, name: 'Reflections' });

                await user.click(within(nav).getByRole('button', { name: /Lessons/ }));
                await screen.findByRole('heading', { level: 1, name: 'Lessons' });

                // Flag is NOT shown again
                expect(screen.queryByText('Lesson complete')).toBeNull();
            } finally {
                vi.useRealTimers();
            }
        });

        it('shows completion Flag once per completion: clears when area changes', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...journeyProps} />);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            const resumeBtn = screen.getByRole('button', { name: 'Resume' });
            await user.click(resumeBtn);

            // Advance to finish
            const getFeedbackBtn = screen.getByRole('button', { name: 'Get feedback' });
            await user.click(getFeedbackBtn);
            await screen.findByText('Feedback 1 of 3');

            const helpfulBtn = screen.getByRole('button', { name: 'Helpful' });
            await user.click(helpfulBtn);

            const nextBtn = screen.getByRole('button', { name: 'Next' });
            await user.click(nextBtn);
            await screen.findByRole('heading', { level: 2, name: 'Try it: a student who gives up' });

            const nextBtn2 = screen.getByRole('button', { name: 'Next' });
            await user.click(nextBtn2);
            await screen.findByRole('heading', { level: 2, name: 'Wrap-up' });

            const finishBtn = screen.getByRole('button', { name: 'Finish' });
            await user.click(finishBtn);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            expect(screen.getByText('Lesson complete', OUTSIDE_ANNOUNCER)).toBeInTheDocument();

            // Switch to Reflections without dismissing the flag
            const nav = screen.getByRole('navigation', { name: 'Main' });
            await user.click(within(nav).getByRole('button', { name: 'Reflections' }));
            await screen.findByRole('heading', { level: 1, name: 'Reflections' });

            await user.click(within(nav).getByRole('button', { name: /Lessons/ }));
            await screen.findByRole('heading', { level: 1, name: 'Lessons' });

            // Flag is cleared and NOT shown again
            expect(screen.queryByText('Lesson complete', OUTSIDE_ANNOUNCER)).toBeNull();
        });

        it('marks feedback failed and calls onFeedbackError when no getFeedback is passed', async () => {
            const user = userEvent.setup();
            const onFeedbackError = vi.fn();
            const { getFeedback: _omitted, ...noFeedbackProps } = journeyProps;
            render(<AppFlow {...noFeedbackProps} onFeedbackError={onFeedbackError} />);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            const resumeBtn = screen.getByRole('button', { name: 'Resume' });
            await user.click(resumeBtn);

            await screen.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });
            const getFeedbackBtn = screen.getByRole('button', { name: 'Get feedback' });
            await user.click(getFeedbackBtn);

            expect(screen.getByText('Feedback didn’t come through.')).toBeInTheDocument();
            expect(screen.getByText('Your answer is saved.')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
            expect(onFeedbackError).toHaveBeenCalled();
        });

        it('Sidebar back arrow inside a lesson leaves the lesson the way Save and exit does', async () => {
            const user = userEvent.setup();
            const onLessonExit = vi.fn();
            render(<AppFlow {...journeyProps} onLessonExit={onLessonExit} />);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            const resumeBtn = screen.getByRole('button', { name: 'Resume' });
            await user.click(resumeBtn);

            await screen.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

            const sidebar = screen.getByRole('navigation', { name: 'Main' });
            const backBtn = within(sidebar).getByRole('button', { name: 'Lessons' });
            await user.click(backBtn);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            expect(onLessonExit).toHaveBeenCalled();
        });
    });

    describe('Supervisor role and Tutors journey', { timeout: 20_000 }, () => {
        it('accepts role supervisor, renders supervisor Sidebar and lands on Home', async () => {
            render(<AppFlow role="supervisor" initialSignedIn={true} account={SUPERVISOR_ACCOUNT} tutors={MY_TUTORS} />);
            const main = screen.getByRole('main');
            const h1 = within(main).getByRole('heading', { level: 1, name: 'Good afternoon, Sam' });
            expect(h1).toBeInTheDocument();

            const nav = screen.getByRole('navigation', { name: 'Main' });
            expect(within(nav).getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
            expect(screen.getByRole('button', { name: /Sam Rivera.*account menu/i })).toBeInTheDocument();
        });

        it('supervisor log in lands on Home and calls onDone with Home as a supervisor', async () => {
            const user = userEvent.setup();
            const onDone = vi.fn();
            render(<AppFlow role="supervisor" initialSignedIn={false} onDone={onDone} tutors={MY_TUTORS} />);

            expect(screen.getByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();
            const googleBtn = screen.getByRole('button', { name: 'Continue with Google' });
            await user.click(googleBtn);

            const h1 = await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' });
            expect(h1).toBeInTheDocument();
            expect(onDone).toHaveBeenCalledWith('Home as a supervisor');

            const nav = screen.getByRole('navigation', { name: 'Main' });
            expect(within(nav).getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
        });

        it('a row opens Tutor record with Drill, tabs move with SlideViews, Breadcrumb climbs back with focus on row, and tab lifecycle works', async () => {
            const user = userEvent.setup();
            const onBackToList = vi.fn();
            render(<AppFlow role="supervisor" initialSignedIn={true} initialArea="tutors" onBackToList={onBackToList} tutors={MY_TUTORS} />);

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            const nav = screen.getByRole('navigation', { name: 'Main' });
            const main = screen.getByRole('main');
            const benBtn = within(main).getByRole('link', { name: 'Ben Carter' });
            await user.click(benBtn);

            const drillStage = document.querySelector('[data-drill-stage]');
            expect(drillStage).toBeInTheDocument();
            expect(drillStage).toHaveAttribute('data-drill-mode', 'grow');

            const recordH1 = await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });
            expect(recordH1).toBeInTheDocument();

            // Session tab appears in Sidebar
            const sessionTab = within(nav).getByRole('button', { name: 'Ben Carter' });
            expect(sessionTab).toBeInTheDocument();
            expect(sessionTab).toHaveAttribute('aria-current', 'page');

            // Tabs move with SlideViews
            const statusTab = screen.getByRole('tab', { name: 'Status' });
            await user.click(statusTab);

            const slideStage = document.querySelector('[data-slide-views]');
            expect(slideStage).toBeInTheDocument();
            await waitFor(() => expect(slideStage).toHaveAttribute('data-view-phase', 'settled'));
            expect(statusTab).toHaveAttribute('aria-selected', 'true');
            expect(await screen.findByText('Clearances')).toBeInTheDocument();

            // Breadcrumb climbs back
            const breadcrumbBack = screen.getByRole('link', { name: 'Tutors' });
            await user.click(breadcrumbBack);

            await waitFor(() => expect(document.querySelector('[data-drill-stage]')).toHaveAttribute('data-drill-phase', 'settled'));
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            const restoredBtn = within(screen.getByRole('main')).getByRole('link', { name: 'Ben Carter' });
            await waitFor(() => expect(restoredBtn).toHaveFocus());
            expect(onBackToList).toHaveBeenCalled();

            // Session tab remains under Tutors in Sidebar
            const persistentTab = within(nav).getByRole('button', { name: 'Ben Carter' });
            expect(persistentTab).toBeInTheDocument();
            expect(within(nav).getByRole('button', { name: 'Tutors' })).toHaveAttribute('aria-current', 'page');

            // Selecting session tab returns to record
            await user.click(persistentTab);
            await waitFor(() => expect(document.querySelector('[data-drill-stage]')).toHaveAttribute('data-drill-phase', 'settled'));
            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });
            expect(persistentTab).toHaveAttribute('aria-current', 'page');

            // Closing session tab removes it and returns to list
            const closeBtn = within(nav).getByRole('button', { name: 'Close Ben Carter' });
            await user.click(closeBtn);

            await waitFor(() => expect(document.querySelector('[data-drill-stage]')).toHaveAttribute('data-drill-phase', 'settled'));
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            expect(within(nav).queryByRole('button', { name: 'Ben Carter' })).toBeNull();
            expect(within(nav).getByRole('button', { name: 'Tutors' })).toHaveAttribute('aria-current', 'page');
        });

        it('supervisor log out or navigating to Home with unsaved tutor record edits asks in confirm Modal', async () => {
            const user = userEvent.setup();
            render(<AppFlow role="supervisor" initialSignedIn={true} initialArea="tutors" tutors={MY_TUTORS} />);

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            const main = screen.getByRole('main');
            const benBtn = within(main).getByRole('link', { name: 'Ben Carter' });
            await user.click(benBtn);
            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });

            // Start editing and type
            await user.click(screen.getByRole('button', { name: 'Edit' }));
            const preferredInput = screen.getByLabelText('Preferred name');
            await user.clear(preferredInput);
            await user.type(preferredInput, 'Benny');

            // 1. Try to navigate to Home via sidebar
            const nav = screen.getByRole('navigation', { name: 'Main' });
            await user.click(within(nav).getByRole('button', { name: 'Home' }));

            // Confirm modal appears
            const dialog = await screen.findByRole('alertdialog', { name: 'Discard edits?' });
            expect(dialog).toBeInTheDocument();

            // Click Back stays on record with edits
            await user.click(within(dialog).getByRole('button', { name: 'Back' }));
            expect(screen.queryByRole('alertdialog', { name: 'Discard edits?' })).toBeNull();
            expect(screen.getByLabelText('Preferred name')).toHaveValue('Benny');

            // 2. Try to log out
            await user.click(screen.getByRole('button', { name: /Sam Rivera.*account menu/i }));
            const logoutItem = await screen.findByRole('menuitem', { name: 'Log out' });
            await user.click(logoutItem);

            // Confirm modal appears
            const logoutDialog = await screen.findByRole('alertdialog', { name: 'Discard edits?' });
            expect(logoutDialog).toBeInTheDocument();

            // Click Discard logs out
            await user.click(within(logoutDialog).getByRole('button', { name: 'Discard' }));
            expect(await screen.findByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();
        });

        it('navigating to Tutors in the sidebar with unsaved tutor record edits asks in confirm Modal and Discard returns to list', async () => {
            const user = userEvent.setup();
            render(<AppFlow role="supervisor" initialSignedIn={true} initialArea="tutors" tutors={MY_TUTORS} />);

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            const main = screen.getByRole('main');
            const benBtn = within(main).getByRole('link', { name: 'Ben Carter' });
            await user.click(benBtn);
            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });

            // Start editing and type
            await user.click(screen.getByRole('button', { name: 'Edit' }));
            const preferredInput = screen.getByLabelText('Preferred name');
            await user.clear(preferredInput);
            await user.type(preferredInput, 'Benny');

            // Click Tutors in sidebar navigation
            const nav = screen.getByRole('navigation', { name: 'Main' });
            await user.click(within(nav).getByRole('button', { name: 'Tutors' }));

            // Confirm modal appears
            const dialog = await screen.findByRole('alertdialog', { name: 'Discard edits?' });
            expect(dialog).toBeInTheDocument();

            // Click Back stays on record with edits
            await user.click(within(dialog).getByRole('button', { name: 'Back' }));
            expect(screen.queryByRole('alertdialog', { name: 'Discard edits?' })).toBeNull();
            expect(screen.getByLabelText('Preferred name')).toHaveValue('Benny');

            // Click Tutors again and confirm Discard
            await user.click(within(nav).getByRole('button', { name: 'Tutors' }));
            const dialogAgain = await screen.findByRole('alertdialog', { name: 'Discard edits?' });
            await user.click(within(dialogAgain).getByRole('button', { name: 'Discard' }));

            // Should successfully return to Tutors list and modal should be gone
            expect(await screen.findByRole('heading', { level: 1, name: 'Tutors' })).toBeInTheDocument();
            expect(screen.queryByRole('alertdialog', { name: 'Discard edits?' })).toBeNull();
        });

        it('under reduced motion nothing travels during drill, tab switch and climb back', async () => {
            const user = userEvent.setup();
            render(
                <MotionPreferenceContext.Provider value={true}>
                    <AppFlow role="supervisor" initialSignedIn={true} initialArea="tutors" tutors={MY_TUTORS} />
                </MotionPreferenceContext.Provider>
            );

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            const main = screen.getByRole('main');
            const benBtn = within(main).getByRole('link', { name: 'Ben Carter' });
            await user.click(benBtn);

            const drillStage = document.querySelector('[data-drill-stage]');
            expect(drillStage).toHaveAttribute('data-drill-mode', 'fade');
            expect(drillStage.querySelector('[data-drill-shell]')).toBeNull();

            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });

            const statusTab = screen.getByRole('tab', { name: 'Status' });
            await user.click(statusTab);

            const slideStage = document.querySelector('[data-slide-views]');
            expect(slideStage.querySelector('[data-view-role="previous"]')).toBeNull();
            await waitFor(() => expect(slideStage).toHaveAttribute('data-view-phase', 'settled'));
            expect(slideStage.querySelector('[data-view-role="current"]')).toHaveAttribute('data-view-key', 'status');
            expect(statusTab).toHaveAttribute('aria-selected', 'true');

            const breadcrumb = screen.getByRole('link', { name: 'Tutors' });
            await user.click(breadcrumb);

            expect(drillStage).toHaveAttribute('data-drill-mode', 'fade');
            expect(drillStage.querySelector('[data-drill-shell]')).toBeNull();
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            await waitFor(() => expect(within(screen.getByRole('main')).getByRole('link', { name: 'Ben Carter' })).toHaveFocus());
        });

        it('Try a demo as each role lands in the right area', async () => {
            const user = userEvent.setup();
            const { unmount } = render(<AppFlow initialSignedIn={false} initialScreen="demo" />);

            const tutorRadio = screen.getByRole('radio', { name: 'Tutor' });
            tutorRadio.focus();
            await user.keyboard(' ');
            expect(tutorRadio).toBeChecked();
            await user.click(screen.getByRole('button', { name: 'Continue' }));

            expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
            unmount();

            render(<AppFlow initialSignedIn={false} initialScreen="demo" />);
            const supervisorRadio = screen.getByRole('radio', { name: 'Supervisor' });
            supervisorRadio.focus();
            await user.keyboard(' ');
            expect(supervisorRadio).toBeChecked();
            await user.click(screen.getByRole('button', { name: 'Continue' }));

            expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();
        });

        it('log out then log in as the other role', async () => {
            const user = userEvent.setup();
            render(<AppFlow initialSignedIn={false} initialScreen="demo" />);

            const supervisorRadio = screen.getByRole('radio', { name: 'Supervisor' });
            supervisorRadio.focus();
            await user.keyboard(' ');
            expect(supervisorRadio).toBeChecked();
            await user.click(screen.getByRole('button', { name: 'Continue' }));

            expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();

            const accountBtn = screen.getByRole('button', { name: /account menu/i });
            await user.click(accountBtn);
            const signOutBtn = await screen.findByRole('menuitem', { name: /Log out/i });
            await user.click(signOutBtn);

            expect(await screen.findByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();
            await user.click(screen.getByRole('button', { name: 'Try a demo' }));

            expect(await screen.findByRole('heading', { level: 1, name: 'Try a demo' })).toBeInTheDocument();
            const tutorRadio = screen.getByRole('radio', { name: 'Tutor' });
            tutorRadio.focus();
            await user.keyboard(' ');
            expect(tutorRadio).toBeChecked();
            await user.click(screen.getByRole('button', { name: 'Continue' }));

            expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
            const nav = screen.getByRole('navigation', { name: 'Main' });
            expect(within(nav).getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
        });

        it('list state (search text, a filter, a selected row) intact after climbing back', async () => {
            const user = userEvent.setup();
            render(<AppFlow role="supervisor" initialSignedIn={true} initialArea="tutors" tutors={MY_TUTORS} />);

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            const searchInput = screen.getByRole('searchbox');
            await user.type(searchInput, 'Ben');

            const statusBtn = screen.getByRole('button', { name: 'Status: All' });
            await user.click(statusBtn);
            const activeOpt = screen.getByRole('option', { name: 'Active' });
            await user.click(activeOpt);
            expect(screen.getByRole('button', { name: 'Status: Active' })).toBeInTheDocument();

            const benCheckbox = screen.getByRole('checkbox', { name: 'Select row 1' });
            await user.click(benCheckbox);
            expect(benCheckbox).toBeChecked();

            const main = screen.getByRole('main');
            const benBtn = within(main).getByRole('link', { name: 'Ben Carter' });
            await user.click(benBtn);
            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });

            const breadcrumb = screen.getByRole('link', { name: 'Tutors' });
            await user.click(breadcrumb);
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            expect(screen.getByRole('searchbox')).toHaveValue('Ben');
            expect(screen.getByRole('button', { name: 'Status: Active' })).toBeInTheDocument();
            expect(screen.getByRole('checkbox', { name: 'Select row 1' })).toBeChecked();
        });

        it('supervisor clicking an unbuilt Sidebar row does nothing', async () => {
            const user = userEvent.setup();
            render(<AppFlow role="supervisor" initialSignedIn={true} initialArea="tutors" tutors={MY_TUTORS} />);

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            const nav = screen.getByRole('navigation', { name: 'Main' });

            const unbuiltBtn = within(nav).getByRole('button', { name: 'Onboarding' });
            await user.click(unbuiltBtn);

            expect(screen.getByRole('heading', { level: 1, name: 'Tutors' })).toBeInTheDocument();
            expect(within(nav).getByRole('button', { name: 'Tutors' })).toHaveAttribute('aria-current', 'page');
        });

        it('Tutors view persists while signed in across drill and climb back', async () => {
            const user = userEvent.setup();
            render(<AppFlow role="supervisor" initialSignedIn={true} initialArea="tutors" tutors={MY_TUTORS} />);
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            await user.click(screen.getByRole('button', { name: 'View: My tutors' }));
            const allOption = await screen.findByRole('option', { name: 'All tutors' });
            await user.click(allOption);
            expect(await screen.findByRole('button', { name: 'View: All tutors' })).toBeInTheDocument();

            // Drill into a tutor record
            const main = screen.getByRole('main');
            await user.click(within(main).getByRole('link', { name: 'Ben Carter' }));
            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });

            // Climb back via breadcrumb
            await user.click(screen.getByRole('link', { name: 'Tutors' }));
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            // Assert view persisted
            expect(screen.getByRole('button', { name: 'View: All tutors' })).toBeInTheDocument();
        });
    });

    describe('Log out resets the session', { timeout: 30_000 }, () => {
        it('session tabs and filters gone after log out and log in again', async () => {
            const user = userEvent.setup();
            render(<AppFlow role="supervisor" initialSignedIn={true} initialArea="tutors" tutors={MY_TUTORS} />);

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            const main = screen.getByRole('main');
            await user.click(within(main).getByRole('link', { name: 'Ben Carter' }));
            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });

            await user.click(screen.getByRole('link', { name: 'Tutors' }));
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            await user.type(screen.getByRole('searchbox'), 'Dev');

            const nav = screen.getByRole('navigation', { name: 'Main' });
            expect(within(nav).getByRole('button', { name: 'Ben Carter' })).toBeInTheDocument();

            const accountBtn = screen.getByRole('button', { name: /account menu/i });
            await user.click(accountBtn);
            const signOutBtn = await screen.findByRole('menuitem', { name: /Log out/i });
            await user.click(signOutBtn);

            expect(await screen.findByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();
            await user.click(screen.getByRole('button', { name: 'Try a demo' }));

            expect(await screen.findByRole('heading', { level: 1, name: 'Try a demo' })).toBeInTheDocument();
            const supervisorRadio = screen.getByRole('radio', { name: 'Supervisor' });
            supervisorRadio.focus();
            await user.keyboard(' ');
            expect(supervisorRadio).toBeChecked();
            await user.click(screen.getByRole('button', { name: 'Continue' }));

            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' });
            const navAfter = screen.getByRole('navigation', { name: 'Main' });
            await user.click(within(navAfter).getByRole('button', { name: 'Tutors' }));
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            expect(within(navAfter).queryByRole('button', { name: 'Ben Carter' })).toBeNull();
            expect(screen.getByRole('searchbox')).toHaveValue('');
        });

        it('tutors list reset after removing a tutor and logging out and in again', async () => {
            const user = userEvent.setup();
            render(<AppFlow role="supervisor" initialSignedIn={true} initialArea="tutors" tutors={MY_TUTORS} />);

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            const main = screen.getByRole('main');
            expect(within(main).getByRole('link', { name: 'Ben Carter' })).toBeInTheDocument();

            await user.click(within(main).getByRole('link', { name: 'Ben Carter' }));
            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });

            const moreBtn = screen.getByRole('button', { name: /More actions/i });
            await user.click(moreBtn);

            const removeMenuItem = await screen.findByRole('menuitem', { name: 'Remove from PLUS' });
            await user.click(removeMenuItem);

            const dialog = await screen.findByRole('alertdialog', { name: 'Remove Ben Carter from PLUS?' });
            const confirmBtn = within(dialog).getByRole('button', { name: 'Remove tutor' });
            await user.click(confirmBtn);

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            expect(screen.queryByRole('link', { name: 'Ben Carter' })).not.toBeInTheDocument();

            const accountBtn = screen.getByRole('button', { name: /account menu/i });
            await user.click(accountBtn);
            const signOutBtn = await screen.findByRole('menuitem', { name: /Log out/i });
            await user.click(signOutBtn);

            expect(await screen.findByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();
            await user.click(screen.getByRole('button', { name: 'Try a demo' }));

            expect(await screen.findByRole('heading', { level: 1, name: 'Try a demo' })).toBeInTheDocument();
            const supervisorRadio = screen.getByRole('radio', { name: 'Supervisor' });
            supervisorRadio.focus();
            await user.keyboard(' ');
            expect(supervisorRadio).toBeChecked();
            await user.click(screen.getByRole('button', { name: 'Continue' }));

            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' });
            const navAfter = screen.getByRole('navigation', { name: 'Main' });
            await user.click(within(navAfter).getByRole('button', { name: 'Tutors' }));
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            const mainAfter = screen.getByRole('main');
            expect(within(mainAfter).getByRole('link', { name: 'Ben Carter' })).toBeInTheDocument();
        });

        it('Tutors view reset to default after log out and log in again', async () => {
            const user = userEvent.setup();
            render(<AppFlow role="supervisor" initialSignedIn={true} initialArea="tutors" tutors={MY_TUTORS} />);

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            expect(screen.getByRole('button', { name: 'View: My tutors' })).toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'View: My tutors' }));
            const allOption = await screen.findByRole('option', { name: 'All tutors' });
            await user.click(allOption);
            expect(await screen.findByRole('button', { name: 'View: All tutors' })).toBeInTheDocument();

            const accountBtn = screen.getByRole('button', { name: /account menu/i });
            await user.click(accountBtn);
            const signOutBtn = await screen.findByRole('menuitem', { name: /Log out/i });
            await user.click(signOutBtn);

            expect(await screen.findByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();
            await user.click(screen.getByRole('button', { name: 'Try a demo' }));

            expect(await screen.findByRole('heading', { level: 1, name: 'Try a demo' })).toBeInTheDocument();
            const supervisorRadio = screen.getByRole('radio', { name: 'Supervisor' });
            supervisorRadio.focus();
            await user.keyboard(' ');
            expect(supervisorRadio).toBeChecked();
            await user.click(screen.getByRole('button', { name: 'Continue' }));

            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' });
            const navAfter = screen.getByRole('navigation', { name: 'Main' });
            await user.click(within(navAfter).getByRole('button', { name: 'Tutors' }));
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            expect(screen.getByRole('button', { name: 'View: My tutors' })).toBeInTheDocument();
        });

        it('Lessons filter reset to default after log out and log in again', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} lessons={JOURNEY_LESSONS} assigned={JOURNEY_ASSIGNED} initialSignedIn={true} initialArea="lessons" />);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });

            const doneTab = screen.getByRole('tab', { name: /Done/i });
            await user.click(doneTab);
            expect(doneTab).toHaveAttribute('aria-selected', 'true');
            expect(screen.queryByText('Reacting to Errors')).not.toBeInTheDocument();

            const accountBtn = screen.getByRole('button', { name: /account menu/i });
            await user.click(accountBtn);
            const signOutBtn = await screen.findByRole('menuitem', { name: /Log out/i });
            await user.click(signOutBtn);

            expect(await screen.findByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();
            await user.click(screen.getByRole('button', { name: 'Try a demo' }));

            expect(await screen.findByRole('heading', { level: 1, name: 'Try a demo' })).toBeInTheDocument();
            const tutorRadio = screen.getByRole('radio', { name: 'Tutor' });
            tutorRadio.focus();
            await user.keyboard(' ');
            expect(tutorRadio).toBeChecked();
            await user.click(screen.getByRole('button', { name: 'Continue' }));

            expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
            const nav = screen.getByRole('navigation', { name: 'Main' });
            await user.click(within(nav).getByRole('button', { name: /Lessons/ }));

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            const allTab = screen.getByRole('tab', { name: /All/i });
            expect(allTab).toHaveAttribute('aria-selected', 'true');
            expect(screen.getByText('Reacting to Errors')).toBeInTheDocument();
        });

        it('completed lesson progress reset to default after log out and log in again', async () => {
            const user = userEvent.setup();
            render(
                <AppFlow
                    {...defaultProps}
                    lessons={JOURNEY_LESSONS}
                    assigned={JOURNEY_ASSIGNED}
                    lessonContent={JOURNEY_LESSON_CONTENT}
                    defaultAnswer={DRAWN_ANSWER}
                    getFeedback={vi.fn(async () => DRAWN_FEEDBACK_1)}
                    initialSignedIn={true}
                    initialArea="lessons"
                />
            );

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            expect(screen.getByText('18 of 27 done')).toBeInTheDocument();

            const resumeBtn = screen.getByRole('button', { name: 'Resume' });
            await user.click(resumeBtn);
            await screen.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

            const getFeedbackBtn = screen.getByRole('button', { name: 'Get feedback' });
            await user.click(getFeedbackBtn);
            await screen.findByText('Feedback 1 of 3');

            const helpfulBtn = screen.getByRole('button', { name: 'Helpful' });
            await user.click(helpfulBtn);

            const nextBtn = screen.getByRole('button', { name: 'Next' });
            await user.click(nextBtn);

            await screen.findByRole('heading', { level: 2, name: 'Try it: a student who gives up' });
            const nextBtn2 = screen.getByRole('button', { name: 'Next' });
            await user.click(nextBtn2);

            await screen.findByRole('heading', { level: 2, name: 'Wrap-up' });
            const finishBtn = screen.getByRole('button', { name: 'Finish' });
            await user.click(finishBtn);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            expect(screen.getByText('19 of 27 done')).toBeInTheDocument();
            const finishedCard = screen.getByRole('button', { name: /Using Motivational Strategies/ });
            expect(within(finishedCard).getByText('Done')).toBeInTheDocument();

            const accountBtn = screen.getByRole('button', { name: /account menu/i });
            await user.click(accountBtn);
            const signOutBtn = await screen.findByRole('menuitem', { name: /Log out/i });
            await user.click(signOutBtn);

            expect(await screen.findByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();
            await user.click(screen.getByRole('button', { name: 'Try a demo' }));

            expect(await screen.findByRole('heading', { level: 1, name: 'Try a demo' })).toBeInTheDocument();
            const tutorRadio = screen.getByRole('radio', { name: 'Tutor' });
            tutorRadio.focus();
            await user.keyboard(' ');
            expect(tutorRadio).toBeChecked();
            await user.click(screen.getByRole('button', { name: 'Continue' }));

            expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
            const nav = screen.getByRole('navigation', { name: 'Main' });
            await user.click(within(nav).getByRole('button', { name: /Lessons/ }));

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            expect(screen.getByText('18 of 27 done')).toBeInTheDocument();
            expect(screen.queryByText('19 of 27 done')).not.toBeInTheDocument();
            const restoredCard = screen.getByRole('button', { name: /Using Motivational Strategies/ });
            expect(within(restoredCard).queryByText('Done')).toBeNull();
            expect(screen.getByRole('button', { name: 'Resume' })).toBeInTheDocument();
        });
    });

    describe('Sessions in the app', { timeout: 30_000 }, () => {
        const nav = () => screen.getByRole('navigation', { name: 'Main' });
        const sessionsRow = () => within(nav()).getByRole('button', { name: 'Sessions' });
        // The Schedule opens on Calendar; most of these tests read its list, so they turn it to List. The area
        // holds its arrival frame until its motion settles, so the switch shows the pick once it does.
        const showFormat = async (user, name) => {
            const button = () => within(screen.getByTestId('sessions-schedule')).getByRole('radio', { name });
            if (button().getAttribute('aria-checked') !== 'true') await user.click(button());
            await waitFor(() => expect(button()).toHaveAttribute('aria-checked', 'true'));
        };
        const openSessions = async (user, { format = 'List' } = {}) => {
            await user.click(sessionsRow());
            const h1 = await screen.findByRole('heading', { level: 1, name: 'Sessions' });
            await waitFor(() => expect(h1).toHaveFocus());
            if (format) await showFormat(user, format);
            return h1;
        };
        // A listbox that closed may stay mounted until its exit motion ends, so the open one is the last.
        const chooseRange = async (user, name) => {
            await user.click(screen.getByRole('button', { name: /^Show: / }));
            await waitFor(() => expect(screen.getAllByRole('option', { name }).length).toBeGreaterThan(0));
            await user.click(screen.getAllByRole('option', { name }).at(-1));
            await waitFor(() => expect(screen.getByRole('button', { name: /^Show: / })).toHaveTextContent(`Show: ${name}`));
        };
        const signOutAndIn = async (user) => {
            await user.click(screen.getByRole('button', { name: /account menu/i }));
            await user.click(await screen.findByRole('menuitem', { name: 'Log out' }));
            await screen.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
            await user.click(screen.getByRole('button', { name: 'Continue with Google' }));
            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
        };

        it('the Sidebar Sessions row selects Sessions with focus on its title, and Home brings the tutor back', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} />);
            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            const sidebarBefore = nav();

            await openSessions(user);
            expect(sessionsRow()).toHaveAttribute('aria-current', 'page');
            expect(nav()).toBe(sidebarBefore);
            expect(screen.getByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('7');

            await user.click(within(nav()).getByRole('button', { name: 'Home' }));
            const home = await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            await waitFor(() => expect(home).toHaveFocus());
            expect(nav()).toBe(sidebarBefore);
        });

        it('starts on Sessions when asked', () => {
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="sessions" />);
            expect(screen.getByRole('heading', { level: 1, name: 'Sessions' })).toBeInTheDocument();
            expect(sessionsRow()).toHaveAttribute('aria-current', 'page');
        });

        it('Take session works in the app and what was taken stays while the tutor moves between areas', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="sessions" />);
            await user.click(screen.getByRole('button', { name: 'Take session, Lincoln Middle, Fri, Nov 20' }));
            await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('6'));

            await user.click(within(nav()).getByRole('button', { name: 'Home' }));
            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            await openSessions(user);
            expect(screen.getByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('6');
            expect(screen.queryByRole('button', { name: 'Take session, Lincoln Middle, Fri, Nov 20' })).toBeNull();
        });

        it('Start reflection drills into the Reflection Flow and the Sidebar back returns focus to the row', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="sessions" sessionsState="earlier" />);
            await showFormat(user, 'List');
            const sidebarBefore = nav();

            await user.click(screen.getByRole('button', { name: 'Write reflection, Lincoln Middle, Tue, Nov 17' }));
            const formH1 = await screen.findByRole('heading', { level: 1, name: 'Session information' });
            await waitFor(() => expect(formH1).toHaveFocus(), { timeout: 4000 });
            expect(nav()).toBe(sidebarBefore);

            await user.click(within(nav()).getByRole('button', { name: 'Sessions' }));
            await screen.findByRole('heading', { level: 1, name: 'Sessions' });
            await waitFor(() => expect(screen.getByRole('link', { name: /^Tue, Nov 17(,|$)/ })).toHaveFocus());
        });

        it('Upload opens the reflection at its recording, and Save and exit returns focus to the row', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="sessions" sessionsState="uploadStopped" />);
            await showFormat(user, 'List');

            await user.click(screen.getByRole('button', { name: 'Upload, Lincoln Middle, Thu, Nov 12' }));
            await screen.findByRole('heading', { level: 1, name: 'Session information' });
            expect(screen.getByText('Upload failed')).toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'Save and exit' }));
            await screen.findByRole('heading', { level: 1, name: 'Sessions' });
            await waitFor(() => expect(screen.getByRole('link', { name: /^Thu, Nov 12(,|$)/ })).toHaveFocus());
        });

        it('a reflected session opens its reflection read-only and the Sidebar back returns focus to the row', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="sessions" sessionsState="earlier" />);
            await showFormat(user, 'List');

            await user.click(screen.getByRole('link', { name: /^Thu, Nov 12(,|$)/ }));
            await screen.findByRole('heading', { level: 1, name: 'How did each student do?' });
            expect(screen.getByRole('button', { name: 'Edit reflection' })).toBeInTheDocument();

            await user.click(within(nav()).getByRole('button', { name: 'Sessions' }));
            await screen.findByRole('heading', { level: 1, name: 'Sessions' });
            await waitFor(() => expect(screen.getByRole('link', { name: /^Thu, Nov 12(,|$)/ })).toHaveFocus());
        });

        it('keeps today\'s session as a tab under Sessions; Close takes it away', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} />);
            const tabs = within(nav()).getByRole('list', { name: 'Open Sessions' });
            expect(within(tabs).getByRole('button', { name: '3:30 PM · Ms. Whitaker' })).toBeInTheDocument();

            await user.click(within(tabs).getByRole('button', { name: 'Close 3:30 PM · Ms. Whitaker' }));
            expect(within(nav()).queryByRole('list', { name: 'Open Sessions' })).toBeNull();
            expect(within(nav()).queryByRole('button', { name: '3:30 PM · Ms. Whitaker' })).toBeNull();
        });

        it('Close all takes every session tab away', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="sessions" sessionTabs={OPEN_SESSION_TABS} />);
            const tabs = within(nav()).getByRole('list', { name: 'Open Sessions' });
            expect(within(tabs).getAllByRole('button', { name: /^(3:30 PM · Ms\. Whitaker|Mon · Mr\. Okafor)$/ })).toHaveLength(2);

            await user.click(within(nav()).getByRole('button', { name: 'Close all 2 sessions tabs' }));
            expect(within(nav()).queryByRole('list', { name: 'Open Sessions' })).toBeNull();
            expect(screen.getByRole('heading', { level: 1, name: 'Sessions' })).toBeInTheDocument();
        });

        it('the Reflections row counts the reflections owed in the Earlier group', () => {
            render(<AppFlow {...defaultProps} initialSignedIn={true} sessionsState="earlier" />);
            expect(within(within(nav()).getByRole('button', { name: /^Reflections/ })).getByText('1 reflection to file')).toBeInTheDocument();
            cleanup();

            render(<AppFlow {...defaultProps} initialSignedIn={true} sessionsState="uploadStopped" />);
            expect(within(nav()).getByText('1 reflection to file')).toBeInTheDocument();
            cleanup();

            render(<AppFlow {...defaultProps} initialSignedIn={true} />);
            expect(within(nav()).getByRole('button', { name: 'Reflections' })).toBeInTheDocument();
            expect(within(nav()).queryByText(/reflections? to file/)).toBeNull();
        });

        it('a reflection submitted from Sessions marks its row Reflected and drops the Reflections count; Log out restores both', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} hasAccepted={true} sessionsState="earlier" />);
            await openSessions(user);
            expect(within(nav()).getByText('1 reflection to file')).toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'Write reflection, Lincoln Middle, Tue, Nov 17' }));
            await screen.findByRole('heading', { level: 1, name: 'Session information' });
            const canvas = within(document.body);
            await answerSessionInformation(canvas);
            await user.click(screen.getByRole('button', { name: 'Next: Students' }));
            await screen.findByRole('heading', { level: 1, name: 'How did each student do?' });
            await answerStudents(canvas);
            await user.click(screen.getByRole('button', { name: 'Next: Wrap-up' }));
            await screen.findByRole('heading', { level: 1, name: 'Wrap-up' });
            await answerWrapUp(canvas);
            await user.click(screen.getByRole('button', { name: 'Submit' }));
            const confirmation = await screen.findByRole('dialog', { name: 'Reflection submitted' });
            await user.click(within(confirmation).getByRole('button', { name: 'Back to sessions' }));

            await screen.findByRole('heading', { level: 1, name: 'Sessions' });
            await waitFor(() => expect(screen.getByRole('link', { name: /^Tue, Nov 17(,|$)/ })).toBeInTheDocument());
            expect(screen.queryByRole('button', { name: 'Write reflection, Lincoln Middle, Tue, Nov 17' })).toBeNull();
            expect(within(nav()).queryByText(/reflections? to file/)).toBeNull();
            expect(within(nav()).getByRole('button', { name: 'Reflections' })).toBeInTheDocument();

            await signOutAndIn(user);
            expect(within(nav()).getByText('1 reflection to file')).toBeInTheDocument();
            await openSessions(user);
            expect(screen.getByRole('button', { name: 'Write reflection, Lincoln Middle, Tue, Nov 17' })).toBeInTheDocument();
        });

        it('a new drawn state starts the app\'s Sessions afresh', async () => {
            const user = userEvent.setup();
            const { rerender } = render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="sessions" />);
            await user.click(screen.getByRole('button', { name: 'Take session, Lincoln Middle, Fri, Nov 20' }));
            await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('6'));

            rerender(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="sessions" sessionsState="earlier" />);
            rerender(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="sessions" sessionsState="open" />);
            await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('7'));
            expect(screen.getByRole('button', { name: 'Take session, Lincoln Middle, Fri, Nov 20' })).toBeInTheDocument();
        });

        it('Log out resets what was taken, signed up for, called off, the view, the range, the search and the closed tabs', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} hasAccepted={true} />);
            await openSessions(user);

            await user.click(screen.getByRole('button', { name: 'Take session, Lincoln Middle, Fri, Nov 20' }));
            await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('6'));

            await user.click(await screen.findByRole('button', { name: 'Sign up, Westview K-8, Tue from Dec 1' }));
            const signUp = await screen.findByRole('alertdialog', { name: 'Sign up for Tuesdays?' });
            await user.click(within(signUp).getByRole('button', { name: 'Sign up' }));
            await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull(), { timeout: 5000 });
            await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('5'));

            await user.click(screen.getByRole('tab', { name: 'All sessions' }));
            expect(screen.getByRole('tab', { name: 'All sessions' })).toHaveAttribute('aria-selected', 'true');
            await user.click(screen.getByRole('tab', { name: 'Mine' }));
            await chooseRange(user, 'Next week');
            await user.click(screen.getByRole('button', { name: 'More actions, Westview K-8, Mon, Nov 23' }));
            await user.click(await screen.findByRole('menuitem', { name: 'Call off this session' }));
            const dialog = await screen.findByRole('dialog', { name: 'Can’t make it?' });
            await user.click(within(dialog).getByRole('combobox', { name: /^Reason/ }));
            await user.click(await screen.findByRole('option', { name: 'Illness' }));
            await user.click(within(dialog).getByRole('button', { name: 'Call off session' }));
            await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
            await user.type(screen.getByRole('searchbox', { name: 'Search sessions' }), 'Westview');
            await user.click(within(nav()).getByRole('button', { name: 'Close 3:30 PM · Ms. Whitaker' }));
            await user.click(screen.getByRole('tab', { name: 'All sessions' }));

            await signOutAndIn(user);
            expect(within(nav()).getByRole('button', { name: '3:30 PM · Ms. Whitaker' })).toBeInTheDocument();
            await openSessions(user);
            expect(screen.getByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('7');
            expect(screen.getByRole('button', { name: 'Take session, Lincoln Middle, Fri, Nov 20' })).toBeInTheDocument();
            expect(await screen.findByRole('button', { name: 'Sign up, Westview K-8, Tue from Dec 1' })).toBeInTheDocument();
            expect(screen.getByRole('tab', { name: 'Mine' })).toHaveAttribute('aria-selected', 'true');
            expect(screen.getByRole('button', { name: /^Show: / })).toHaveTextContent('Show: This week');
            expect(screen.getByRole('searchbox', { name: 'Search sessions' })).toHaveValue('');

            await chooseRange(user, 'Next week');
            await user.click(screen.getByRole('button', { name: 'More actions, Westview K-8, Mon, Nov 23' }));
            expect(await screen.findByRole('menuitem', { name: 'Call off this session' })).toBeInTheDocument();
            expect(screen.queryByRole('menuitem', { name: 'Withdraw call-off' })).toBeNull();
        });

        it('opens the Schedule on Calendar, keeps List or Calendar and the week across areas, and Log out turns it back to Calendar', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} hasAccepted={true} />);
            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            await openSessions(user, { format: null });
            expect(screen.getByRole('radio', { name: 'Calendar' })).toHaveAttribute('aria-checked', 'true');
            await user.click(screen.getByRole('button', { name: 'Next week' }));
            expect(await screen.findByText('Nov 23 to 27')).toBeInTheDocument();

            await user.click(within(nav()).getByRole('button', { name: 'Home' }));
            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            await openSessions(user, { format: null });
            expect(screen.getByRole('radio', { name: 'Calendar' })).toHaveAttribute('aria-checked', 'true');
            expect(screen.getByText('Nov 23 to 27')).toBeInTheDocument();

            await showFormat(user, 'List');
            await user.click(within(nav()).getByRole('button', { name: 'Home' }));
            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            await openSessions(user, { format: null });
            expect(screen.getByRole('radio', { name: 'List' })).toHaveAttribute('aria-checked', 'true');

            await signOutAndIn(user);
            await openSessions(user, { format: null });
            expect(screen.getByRole('radio', { name: 'Calendar' })).toHaveAttribute('aria-checked', 'true');
            expect(await screen.findByText('Nov 16 to 20')).toBeInTheDocument();
        });
    });

    describe('The session view in the app', { timeout: 30_000 }, () => {
        const nav = () => screen.getByRole('navigation', { name: 'Main' });
        const stage = (name) => within(within(nav()).getByRole('list', { name: 'Session stages' })).getByRole('button', { name: new RegExp(`^${name}`) });
        const footer = () => screen.getByRole('group', { name: 'Session stages' });
        const openList = async (user) => {
            const button = () => within(screen.getByTestId('sessions-schedule')).getByRole('radio', { name: 'List' });
            if (button().getAttribute('aria-checked') !== 'true') await user.click(button());
            await waitFor(() => expect(button()).toHaveAttribute('aria-checked', 'true'));
        };
        const getReady = async () => {
            const h1 = await screen.findByRole('heading', { level: 1, name: 'Get ready' });
            await waitFor(() => expect(h1).toHaveFocus(), { timeout: 4000 });
            return h1;
        };
        const sessionsTitle = async () => {
            const h1 = await screen.findByRole('heading', { level: 1, name: 'Sessions' });
            await waitFor(() => expect(screen.queryByRole('heading', { level: 1, name: /^(Get ready|Work with students)$/ })).toBeNull());
            return h1;
        };
        const openTab = async (user) => {
            await user.click(within(within(nav()).getByRole('list', { name: 'Open Sessions' })).getByRole('button', { name: '3:30 PM · Ms. Whitaker' }));
        };

        it('Open session on Sessions opens the session on Get ready, and the Sidebar Back returns focus to it', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="sessions" />);
            await openList(user);
            const sidebarBefore = nav();

            await user.click(screen.getByRole('button', { name: 'Open session, Lincoln Middle, Thu, Nov 19' }));
            await getReady();
            expect(nav()).toBe(sidebarBefore);
            expect(within(nav()).getByRole('button', { name: 'Switch session: 3:30 PM · Ms. Whitaker' })).toBeInTheDocument();
            expect(stage('Get ready')).toHaveAttribute('aria-current', 'page');

            await user.click(within(nav()).getByRole('button', { name: 'Sessions' }));
            await sessionsTitle();
            await waitFor(() => expect(screen.getByRole('link', { name: /^Thu, Nov 19 Today(,|$)/ })).toHaveFocus());
        });

        it('the date link opens the same session, and Save and exit returns to Sessions', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="sessions" />);
            await openList(user);

            const today = within(screen.getByRole('table', { name: 'Your sessions' })).getAllByRole('row').find((r) => within(r).queryByText('Thu, Nov 19'));
            await user.click(within(today).getByRole('link', { name: /^Thu, Nov 19 Today(,|$)/ }));
            await getReady();
            expect(within(nav()).getByRole('button', { name: 'Switch session: 3:30 PM · Ms. Whitaker' })).toBeInTheDocument();

            await user.click(within(footer()).getByRole('button', { name: 'Save and exit' }));
            await sessionsTitle();
        });

        it('Home\'s Today card opens the session, and Back lands on Sessions', async () => {
            const user = userEvent.setup();
            const onOpenSession = vi.fn();
            render(<AppFlow {...defaultProps} initialSignedIn={true} onOpenSession={onOpenSession} />);
            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });

            await user.click(screen.getByRole('button', { name: 'Open session' }));
            await getReady();
            expect(onOpenSession).toHaveBeenCalledTimes(1);
            expect(within(nav()).getByRole('button', { name: 'Switch session: 3:30 PM · Ms. Whitaker' })).toBeInTheDocument();

            await user.click(within(nav()).getByRole('button', { name: 'Sessions' }));
            const h1 = await sessionsTitle();
            await waitFor(() => expect(h1).toHaveFocus());
            expect(within(nav()).getByRole('button', { name: 'Sessions' })).toHaveAttribute('aria-current', 'page');
        });

        it('with two sessions at one school, Home opens the one it shows, and the switcher lists both', async () => {
            const user = userEvent.setup();
            const onOpenSession = vi.fn();
            const onJoinZoom = vi.fn();
            render(<AppFlow {...defaultProps} initialSignedIn={true} sessionsState="twoToday" now="2026-11-19T13:30:00" onOpenSession={onOpenSession} onJoinZoom={onJoinZoom} />);
            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            const alvarez = expect.objectContaining({ id: 'lincoln-middle-alvarez-nov-19' });

            await user.click(screen.getByRole('button', { name: 'Join Zoom' }));
            expect(onJoinZoom).toHaveBeenCalledExactlyOnceWith(alvarez);
            await user.click(screen.getByRole('button', { name: 'Open session' }));
            await getReady();
            expect(onOpenSession).toHaveBeenCalledExactlyOnceWith(alvarez);
            await user.click(within(nav()).getByRole('button', { name: 'Switch session: 1:40 PM · Alvarez' }));
            expect(await screen.findByRole('menuitem', { name: '3:30 PM · Ms. Whitaker' })).toBeInTheDocument();
        });

        it('Back to the session opens the live session Home shows', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} sessionsState="twoToday" now="2026-11-19T14:00:00" />);
            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            await user.click(screen.getByRole('button', { name: 'Back to the session' }));
            await getReady();
            expect(within(nav()).getByRole('button', { name: 'Switch session: 1:40 PM · Alvarez' })).toBeInTheDocument();
        });

        it('a session tab opens its session; what the tutor did stays when they leave and come back, and Log out resets it', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} hasAccepted={true} />);
            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });

            await openTab(user);
            await getReady();
            await user.click(within(footer()).getByRole('button', { name: 'Next: Work with students' }));
            await screen.findByRole('heading', { level: 1, name: 'Work with students' });
            expect(stage('Work with students')).toHaveAttribute('aria-current', 'page');
            await user.click(screen.getByRole('button', { name: 'Need help?' }));
            await user.click(within(await screen.findByRole('dialog', { name: 'Need help?' })).getByRole('button', { name: 'Request lead tutor' }));
            await screen.findByText('Lead tutor requested · 3:58 PM');

            await user.click(within(footer()).getByRole('button', { name: 'Save and exit' }));
            await sessionsTitle();
            await openTab(user);
            await screen.findByRole('heading', { level: 1, name: 'Work with students' });
            expect(stage('Get ready')).toHaveTextContent('Done');
            expect(screen.getByText('Lead tutor requested · 3:58 PM')).toBeInTheDocument();
            await user.click(within(nav()).getByRole('button', { name: 'Sessions' }));
            await sessionsTitle();

            await user.click(screen.getByRole('button', { name: /account menu/i }));
            await user.click(await screen.findByRole('menuitem', { name: 'Log out' }));
            await screen.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
            await user.click(screen.getByRole('button', { name: 'Continue with Google' }));
            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            await openTab(user);
            await getReady();
            expect(stage('Get ready')).not.toHaveTextContent('Done');
            expect(screen.queryByText(/Lead tutor requested/)).toBeNull();
        });

        it('Reflect opens the reflection at Session information inside the session view; Save and exit returns to Sessions and keeps the draft', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="sessions" />);
            await openList(user);
            await user.click(screen.getByRole('button', { name: 'Open session, Lincoln Middle, Thu, Nov 19' }));
            await getReady();

            await user.click(stage('Reflect'));
            const h1 = await screen.findByRole('heading', { level: 1, name: 'Session information' });
            await waitFor(() => expect(h1).toHaveFocus());
            expect(stage('Reflect')).toHaveAttribute('aria-current', 'page');
            expect(stage('Get ready')).toHaveTextContent('Done');
            const noRecording = () => screen.getByRole('switch', { name: 'I did not record this session' });
            await user.click(noRecording());

            await user.click(screen.getByRole('button', { name: 'Save and exit' }));
            await sessionsTitle();

            await user.click(screen.getByRole('button', { name: 'Open session, Lincoln Middle, Thu, Nov 19' }));
            await screen.findByRole('heading', { level: 1, name: 'Session information' });
            expect(noRecording()).toBeChecked();
        });

        it('Learn more on the Get ready tip opens its lesson in the connected app and Back returns to Get ready with the step checked', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="sessions" />);
            await openList(user);
            await user.click(screen.getByRole('button', { name: 'Open session, Lincoln Middle, Thu, Nov 19' }));
            await getReady();

            const step = screen.getByRole('checkbox', { name: "Join the room in Zoom and tell your lead tutor you've joined" });
            await user.click(step);
            expect(step).toBeChecked();

            await user.click(screen.getByRole('button', { name: 'Learn more' }));

            await screen.findByRole('heading', { level: 1, name: 'Prompting Students to Explain' });
            const sectionsList = within(nav()).getByRole('list', { name: 'Lesson sections' });
            for (const section of PROMPTING_SECTIONS) {
                within(sectionsList).getByRole('button', { name: section.title });
            }

            const backBtn = await within(nav()).findByRole('button', { name: 'Lessons' });
            await user.click(backBtn);

            await screen.findByRole('heading', { level: 1, name: 'Get ready' });
            const stagesList = within(nav()).getByRole('list', { name: 'Session stages' });
            expect(within(stagesList).getAllByRole('button').length).toBeGreaterThan(0);
            expect(stage('Get ready')).toHaveAttribute('aria-current', 'page');
            const restoredStep = screen.getByRole('checkbox', { name: "Join the room in Zoom and tell your lead tutor you've joined" });
            expect(restoredStep).toBeChecked();
            expect(screen.getByRole('button', { name: 'Learn more' })).toHaveFocus();
        });
    });

    describe('An agent in the app', { timeout: 30_000 }, () => {
        // No styles load here, so the row's Hide and Close all count as shown, as they do under a pointer.
        const press = async (agent, ref) => {
            let result;
            await act(async () => { result = await agent.act({ steps: [{ ref, action: 'press' }] }); });
            expect(result.error?.message).toBeUndefined();
        };
        const inNav = (name) => within(screen.getByRole('navigation', { name: 'Main' })).getByRole('button', { name });

        it('opens a tutor\'s session tab by its name', async () => {
            const agent = createAgent();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="sessions" sessionTabs={OPEN_SESSION_TABS} />);
            await press(agent, '3:30 PM · Ms. Whitaker');
            expect(await screen.findByRole('heading', { level: 1, name: 'Get ready' })).toBeInTheDocument();
        });

        it('opens a supervisor\'s tutor tab by its name', async () => {
            const user = userEvent.setup();
            const agent = createAgent();
            render(<AppFlow role="supervisor" initialSignedIn={true} initialArea="tutors" tutors={MY_TUTORS} />);
            await user.click(await within(screen.getByRole('main')).findByRole('link', { name: 'Ben Carter' }));
            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });
            await user.click(inNav('Home'));
            await waitFor(() => expect(inNav('Home')).toHaveAttribute('aria-current', 'page'));
            await waitFor(() => expect(within(screen.getByRole('main')).queryByText('Ben Carter')).toBeNull());
            // Home's to-do list names Ben Carter too (a report to read), so the tab is named with its section.
            await press(agent, 'Admin > Ben Carter');
            await waitFor(() => expect(inNav('Ben Carter')).toHaveAttribute('aria-current', 'page'));
        });
    });

    describe('A session that did not happen, on a supervisor\'s Home', { timeout: 30_000 }, () => {
        const row = () => screen.queryByRole('button', { name: /Read Ben Carter’s report/ });

        it('opens the report, then the tutor\'s page', async () => {
            const user = userEvent.setup();
            render(<AppFlow role="supervisor" initialSignedIn />);
            await user.click(await screen.findByRole('button', { name: /Read Ben Carter’s report/ }));
            await user.click(await screen.findByRole('button', { name: "Open Ben's page" }));
            expect(await screen.findByRole('heading', { level: 1, name: 'Ben Carter' }, { timeout: 5000 })).toBeInTheDocument();
        });

        it('drops the row once it is marked as read', async () => {
            const user = userEvent.setup();
            render(<AppFlow role="supervisor" initialSignedIn />);
            await user.click(await screen.findByRole('button', { name: /Read Ben Carter’s report/ }));
            await user.click(await screen.findByRole('button', { name: 'Mark as read' }));
            await waitFor(() => expect(row()).toBeNull());
        });
    });

    describe('A report sent from Reflections, seen in Sessions', { timeout: 30_000 }, () => {
        it('reads Didn’t happen on the session’s Earlier row too', async () => {
            const user = userEvent.setup();
            const title = (name) => screen.findByRole('heading', { level: 1, name });
            const nav = () => within(screen.getByRole('navigation', { name: 'Main' }));
            const row = () => screen.getByRole('link', { name: /^Mon, Nov 9(,|$)/ }).closest('tr');
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="reflections" sessionsState="earlier" />);
            await user.click(await screen.findByRole('button', { name: 'Write the reflection for Mon, Nov 9' }));
            await title('Session information');
            await user.click(screen.getByRole('checkbox', { name: 'Session did not happen' }));
            await user.click(screen.getByRole('checkbox', { name: 'Technical difficulties' }));
            fireEvent.change(screen.getByRole('textbox', { name: 'What happened?' }), { target: { value: 'No Zoom.' } });
            await user.click(within(screen.getByRole('radiogroup', { name: 'Is there a recording?' })).getByRole('radio', { name: 'No' }));
            await user.click(screen.getByRole('button', { name: 'Submit' }));
            await user.click(await screen.findByRole('button', { name: 'Back to reflections' }));
            await title('Reflections');
            await user.click(nav().getByRole('button', { name: 'Sessions' }));
            await title('Sessions');
            await user.click(screen.getByRole('radio', { name: 'List' }));
            await waitFor(() => expect(row()).toHaveTextContent('Didn’t happen'), { timeout: 4000 });
        });
    });

    describe('What a tutor wrote about a session', { timeout: 30_000 }, () => {
        const nav = () => within(screen.getByRole('navigation', { name: 'Main' }));
        const title = (name) => screen.findByRole('heading', { level: 1, name });
        // A view that is leaving stays mounted until its motion ends.
        const settled = () => waitFor(() => expect(document.querySelector('[data-drill-record]')).toBeNull(), { timeout: 4000 });
        const saveAndExit = async (user, list) => {
            await user.click(screen.getByRole('button', { name: 'Save and exit' }));
            await title(list);
            await settled();
        };
        const noRecording = () => screen.getByRole('switch', { name: 'I did not record this session' });
        const rowIn = (id) => document.querySelector(`[data-drill-row="${id}"]`).querySelector('a[href], button');

        it('stays when a reflection opened from Home is left, and Log out takes it away', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} hasAccepted={true} />);
            const open = async () => {
                await user.click(screen.getByRole('button', { name: /^Write .*reflection/ }));
                await title('Session information');
            };
            await open();
            await user.click(noRecording());
            await saveAndExit(user, 'Good afternoon, Jordan');
            await open();
            expect(noRecording()).toBeChecked();
            await saveAndExit(user, 'Good afternoon, Jordan');

            await user.click(screen.getByRole('button', { name: /account menu/i }));
            await user.click(await screen.findByRole('menuitem', { name: 'Log out' }));
            await title('Log in to PLUS');
            await user.click(screen.getByRole('button', { name: 'Continue with Google' }));
            await title('Good afternoon, Jordan');
            await open();
            expect(noRecording()).not.toBeChecked();
        });

        it('stays when a reflection opened from Sessions is left, and the row reads what was sent', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="sessions" sessionsState="earlier" />);
            const showList = async () => {
                const list = () => within(screen.getByTestId('sessions-schedule')).getByRole('radio', { name: 'List' });
                if (list().getAttribute('aria-checked') !== 'true') await user.click(list());
                await waitFor(() => expect(list()).toHaveAttribute('aria-checked', 'true'));
            };
            await showList();
            const start = { name: 'Write reflection, Lincoln Middle, Tue, Nov 17' };
            await user.click(screen.getByRole('button', start));
            await title('Session information');
            await user.click(noRecording());
            await user.click(screen.getByRole('button', { name: 'Next: Students' }));
            await title('How did each student do?');
            await saveAndExit(user, 'Sessions');

            await user.click(screen.getByRole('button', start));
            await title('How did each student do?');
            const canvas = within(document.body);
            await answerStudents(canvas);
            await user.click(screen.getByRole('button', { name: 'Next: Wrap-up' }));
            await title('Wrap-up');
            await answerWrapUp(canvas);
            await user.click(screen.getByRole('button', { name: 'Submit' }));
            const sent = within(await screen.findByRole('dialog', { name: 'Reflection submitted' }));
            await user.click(sent.getByRole('button', { name: 'Back to sessions' }));
            await title('Sessions');
            await settled();

            await user.click(await screen.findByRole('link', { name: /^Tue, Nov 17(,|$)/ }));
            await title('How did each student do?');
            const iris = await screen.findByRole('region', { name: /^Iris Calloway/ });
            expect(iris, 'the answer that was sent, not the sample').toHaveTextContent('On track');
            expect(screen.getByRole('button', { name: 'Edit reflection' })).toBeInTheDocument();
        });

        it('stays in Reflections through another area, with the list as it was left', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="reflections" />);
            const dateHead = () => screen.getByRole('columnheader', { name: /^Date/ });
            await title('Reflections');
            await user.click(screen.getByRole('tab', { name: 'To write' }));
            await user.click(within(dateHead()).getByRole('button'));
            await user.click(rowIn('westview-k-8-2026-11-09'));
            await title('Session information');
            await user.click(screen.getByRole('checkbox', { name: 'Session did not happen' }));
            // The play helpers above type with Storybook's copy of user-event, and a field takes typing from one copy only.
            fireEvent.change(screen.getByRole('textbox', { name: 'What happened?' }), { target: { value: 'No one came.' } });
            await saveAndExit(user, 'Reflections');
            expect(screen.getByRole('tab', { name: 'To write' })).toHaveAttribute('aria-selected', 'true');
            expect(dateHead()).toHaveAttribute('aria-sort', 'ascending');

            await user.click(nav().getByRole('button', { name: 'Home' }));
            await title('Good afternoon, Jordan');
            await user.click(nav().getByRole('button', { name: /^Reflections/ }));
            await title('Reflections');
            expect(dateHead()).toHaveAttribute('aria-sort', 'ascending');
            await user.click(rowIn('westview-k-8-2026-11-09'));
            await title('Session information');
            expect(screen.getByRole('textbox', { name: 'What happened?' })).toHaveValue('No one came.');
        });
    });

    describe('Story play loop', () => {
        for (const [key, Story] of Object.entries(composed)) {
            // These resize the window and press real keys, which only the browser run of the stories can.
            if (/ThroughAResize$/.test(key)) continue;
            if (Story.play) {
                const isWalk = /walk/i.test(Story.storyName ?? key);
                it(Story.storyName ?? key, async () => {
                    await Story.run();
                }, isWalk ? 40000 : 20000);
            }
        }
    });
});
