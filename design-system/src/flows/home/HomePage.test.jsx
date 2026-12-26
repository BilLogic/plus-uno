import React, { useState } from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it, vi } from 'vitest';

import HomePage, { HomePageBody } from './HomePage.jsx';
import SupervisorHomePage from './SupervisorHomePage.jsx';
import TodayCard from './TodayCard.jsx';
import ToDoSection from './ToDoSection.jsx';
import {
    ANA_SOTO,
    BUSIEST_TODO_ITEMS,
    DEFAULT_NOW,
    HOME_SESSION_DEFAULT,
    HOME_SESSION_FREE_DAY,
    HOME_SESSION_TODAY_CANCELED,
    HOME_SESSION_TWO_SESSIONS,
    NOW_ENDED,
    NOW_ENDING_SOON,
    NOW_LIVE,
    NOW_NEW_TUTOR,
    NOW_ONBOARDED,
    NOW_STARTING_NOW,
    NOW_STARTS_SOON,
    NOW_WAITING,
    TUTOR,
} from './fixtures.js';

afterEach(() => {
    cleanup();
});

describe('HomePageBody', () => {
    it('renders the greeting and date line with fixed now', () => {
        render(
            <HomePageBody
                now={DEFAULT_NOW}
                session={HOME_SESSION_DEFAULT}
                account={TUTOR}
            />
        );

        expect(screen.getByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
        expect(screen.getByText('Thursday, Nov 19')).toBeInTheDocument();
    });

    describe('Primary action states based on fixed now', () => {
        it('renders Open session by default (> 10 min before session start)', () => {
            const onOpen = vi.fn();
            render(
                <HomePageBody
                    now={DEFAULT_NOW}
                    session={HOME_SESSION_DEFAULT}
                    onOpenSession={onOpen}
                />
            );

            expect(screen.getByText('Next session')).toBeInTheDocument();
            expect(screen.getByTestId('countdown')).toHaveTextContent('in 35 min');
            expect(screen.getByText('Lincoln Middle, Ms. Whitaker')).toBeInTheDocument();
            expect(screen.getByText('3:30–4:30 PM')).toBeInTheDocument();

            const openBtn = screen.getByRole('button', { name: 'Open session' });
            expect(openBtn).toBeInTheDocument();
            expect(openBtn).toHaveClass('plus-btn--primary');
            expect(screen.queryByRole('button', { name: 'Join Zoom' })).toBeNull();
        });

        it('puts the session label and Open session on one center line', () => {
            render(
                <HomePageBody
                    now={DEFAULT_NOW}
                    session={HOME_SESSION_DEFAULT}
                />
            );

            const header = screen.getByTestId('next-session-header');
            expect(header.style.alignItems).toBe('center');
            expect(within(header).getByRole('heading', { name: 'Next session' })).toBeInTheDocument();
            expect(within(header).getByRole('button', { name: 'Open session' })).toBeInTheDocument();
            expect(within(header).queryByTestId('countdown')).toBeNull();
        });

        it('renders Join Zoom as primary action from 10 minutes before start (Starts soon)', () => {
            const onJoin = vi.fn();
            render(
                <HomePageBody
                    now={NOW_STARTS_SOON}
                    session={HOME_SESSION_DEFAULT}
                    onJoinZoom={onJoin}
                />
            );

            expect(screen.getByTestId('countdown')).toHaveTextContent('in 8 min');

            const joinBtn = screen.getByRole('button', { name: 'Join Zoom' });
            expect(joinBtn).toBeInTheDocument();
            expect(joinBtn).toHaveClass('plus-btn--primary');

            const openBtn = screen.getByRole('button', { name: 'Open session' });
            expect(openBtn).toBeInTheDocument();
            expect(openBtn).toHaveClass('plus-btn--default');
        });

        it('renders Join Zoom as primary action when Starting now', () => {
            render(
                <HomePageBody
                    now={NOW_STARTING_NOW}
                    session={HOME_SESSION_DEFAULT}
                />
            );

            expect(screen.getByTestId('countdown')).toHaveTextContent('Starting now');

            const joinBtn = screen.getByRole('button', { name: 'Join Zoom' });
            expect(joinBtn).toBeInTheDocument();
            expect(joinBtn).toHaveClass('plus-btn--primary');

            const openBtn = screen.getByRole('button', { name: 'Open session' });
            expect(openBtn).toBeInTheDocument();
            expect(openBtn).toHaveClass('plus-btn--default');
        });

        it('renders Back to the session while session is live', () => {
            render(
                <HomePageBody
                    now={NOW_LIVE}
                    session={HOME_SESSION_DEFAULT}
                />
            );

            expect(screen.getByText('Live now')).toBeInTheDocument();
            expect(screen.getByTestId('countdown')).toHaveTextContent('34 min left');

            const backBtn = screen.getByRole('button', { name: 'Back to the session' });
            expect(backBtn).toBeInTheDocument();
            expect(backBtn).toHaveClass('plus-btn--primary');

            const joinBtn = screen.getByRole('button', { name: 'Join Zoom' });
            expect(joinBtn).toBeInTheDocument();
            expect(joinBtn).toHaveClass('plus-btn--default');
        });

        it('renders Ending soon during last minutes of session', () => {
            render(
                <HomePageBody
                    now={NOW_ENDING_SOON}
                    session={HOME_SESSION_DEFAULT}
                />
            );

            expect(screen.getByText('Ending soon')).toBeInTheDocument();
            expect(screen.getByTestId('countdown')).toHaveTextContent('4 min left');

            const backBtn = screen.getByRole('button', { name: 'Back to the session' });
            expect(backBtn).toBeInTheDocument();
            expect(backBtn).toHaveClass('plus-btn--primary');

            const joinBtn = screen.getByRole('button', { name: 'Join Zoom' });
            expect(joinBtn).toBeInTheDocument();
            expect(joinBtn).toHaveClass('plus-btn--default');
        });

        it('renders Done for today and Open session (default) after session ends', () => {
            render(
                <HomePageBody
                    now={NOW_ENDED}
                    session={HOME_SESSION_DEFAULT}
                />
            );

            expect(screen.getByText('Session ended')).toBeInTheDocument();
            expect(screen.getByTestId('countdown')).toHaveTextContent('Done for today');

            const openBtn = screen.getByRole('button', { name: 'Open session' });
            expect(openBtn).toBeInTheDocument();
            expect(openBtn).toHaveClass('plus-btn--default');
            expect(screen.queryByRole('button', { name: 'Join Zoom' })).toBeNull();
            expect(screen.getByTestId('session-bar').style.backgroundColor).toBe('var(--ds-background-accent-gray-subtler)');
        });

        it('labels free and canceled days with Next session and the date', () => {
            const { unmount } = render(<TodayCard now={DEFAULT_NOW} session={HOME_SESSION_FREE_DAY} />);
            expect(screen.getByRole('heading', { level: 2, name: 'Next session · Monday, Nov 23' })).toBeInTheDocument();
            unmount();

            render(<TodayCard now={DEFAULT_NOW} session={HOME_SESSION_TODAY_CANCELED} />);
            expect(screen.getByRole('heading', { level: 2, name: 'Next session · Friday, Nov 20' })).toBeInTheDocument();
        });

        it('draws no empty paragraph when semester is over without subtext', () => {
            const { container } = render(
                <TodayCard
                    now={DEFAULT_NOW}
                    session={{
                        isSemesterOver: true,
                        dateLabel: 'Friday, Dec 18',
                        countdown: 'No session',
                        days: [],
                    }}
                />
            );
            expect(container.querySelector('[data-testid="next-session-card"] p')).toBeNull();
        });
    });

    describe('Two sessions today', () => {
        it('renders timeline pills naming the teachers and allows selection (uncontrolled)', async () => {
            const user = userEvent.setup();
            const onSelect = vi.fn();

            render(
                <TodayCard
                    now={DEFAULT_NOW}
                    session={HOME_SESSION_TWO_SESSIONS}
                    onSelectSession={onSelect}
                />
            );

            // Initially Whitaker is selected
            expect(screen.getByText('Lincoln Middle, Ms. Whitaker')).toBeInTheDocument();
            expect(screen.getByText('3:30–4:30 PM')).toBeInTheDocument();

            // Click Alvarez pill
            const alvarezBtn = screen.getByRole('button', { name: 'Alvarez', pressed: false });
            expect(screen.getByRole('button', { name: 'Whitaker', pressed: true })).toBeInTheDocument();
            await user.click(alvarezBtn);
            expect(alvarezBtn).toHaveAttribute('aria-pressed', 'true');
            expect(screen.getByRole('button', { name: 'Whitaker', pressed: false })).toBeInTheDocument();

            expect(onSelect).toHaveBeenCalledWith('lincoln-middle-alvarez-nov-19', expect.objectContaining({ id: 'lincoln-middle-alvarez-nov-19', teacher: 'Alvarez' }));

            // Card details now follow Alvarez
            expect(screen.getByText('Lincoln Middle, Alvarez')).toBeInTheDocument();
            expect(screen.getByText('1:40–2:40 PM')).toBeInTheDocument();
        });

        it('lets an agent select a session', async () => {
            const agent = createAgent();
            const onSelect = vi.fn();
            render(<TodayCard now={DEFAULT_NOW} session={HOME_SESSION_TWO_SESSIONS} onSelectSession={onSelect} />);

            expect(await agent.act({ steps: [{ ref: 'Alvarez', action: 'setPressed', args: [true] }] })).toMatchObject({ ok: true });
            expect(onSelect).toHaveBeenCalledExactlyOnceWith('lincoln-middle-alvarez-nov-19', expect.objectContaining({ id: 'lincoln-middle-alvarez-nov-19' }));
            expect(screen.getByRole('button', { name: 'Alvarez', pressed: true })).toBeInTheDocument();
            expect(screen.getByText('Lincoln Middle, Alvarez')).toBeInTheDocument();
        });

        it('respects controlled selectedSessionId prop', async () => {
            const ControlledWrapper = () => {
                const [selectedId, setSelectedId] = useState('lincoln-middle-whitaker-nov-19');
                return (
                    <TodayCard
                        now={DEFAULT_NOW}
                        session={HOME_SESSION_TWO_SESSIONS}
                        selectedSessionId={selectedId}
                        onSelectSession={(id) => setSelectedId(id)}
                    />
                );
            };

            const user = userEvent.setup();
            render(<ControlledWrapper />);

            expect(screen.getByText('Lincoln Middle, Ms. Whitaker')).toBeInTheDocument();
            await user.click(screen.getByRole('button', { name: 'Alvarez' }));
            expect(screen.getByText('Lincoln Middle, Alvarez')).toBeInTheDocument();
        });

        it('every action names the session the card shows', async () => {
            const user = userEvent.setup();
            const onOpenSession = vi.fn();
            const onJoinZoom = vi.fn();
            const onBackToSession = vi.fn();
            const card = (now) => (
                <TodayCard
                    now={now}
                    session={HOME_SESSION_TWO_SESSIONS}
                    onOpenSession={onOpenSession}
                    onJoinZoom={onJoinZoom}
                    onBackToSession={onBackToSession}
                />
            );
            const press = (name) => user.click(screen.getByRole('button', { name }));
            const alvarez = expect.objectContaining({ id: 'lincoln-middle-alvarez-nov-19', school: 'Lincoln Middle', time: '1:40–2:40 PM' });
            const whitaker = expect.objectContaining({ id: 'lincoln-middle-whitaker-nov-19', school: 'Lincoln Middle', time: '3:30–4:30 PM' });

            const { rerender } = render(card('2026-11-19T13:30:00'));
            await press('Alvarez');
            await press('Open session');
            await press('Join Zoom');
            expect(onOpenSession).toHaveBeenLastCalledWith(alvarez);
            expect(onJoinZoom).toHaveBeenLastCalledWith(alvarez);

            rerender(card('2026-11-19T14:00:00'));
            await press('Back to the session');
            await press('Join Zoom');
            expect(onBackToSession).toHaveBeenLastCalledWith(alvarez);
            expect(onJoinZoom).toHaveBeenLastCalledWith(alvarez);

            await press('Whitaker');
            await press('Open session');
            expect(onOpenSession).toHaveBeenLastCalledWith(whitaker);
        });

        it.each([
            ['2026-11-19T13:30:00', 'Next session', 'in 10 min'],
            ['2026-11-19T13:40:00', 'Live now', 'Starting now'],
            ['2026-11-19T14:00:00', 'Live now', '40 min left'],
            ['2026-11-19T14:36:00', 'Ending soon', '4 min left'],
            ['2026-11-19T14:40:00', 'Today', 'Session ended'],
            ['2026-11-19T14:55:00', 'Today', 'Session ended'],
            ['2026-11-19T16:45:00', 'Session ended', 'Done for today'],
        ])('at %s the picked 1:40 session reads: %s, %s', async (now, label, countdown) => {
            const user = userEvent.setup();
            render(<TodayCard now={now} session={HOME_SESSION_TWO_SESSIONS} />);
            await user.click(screen.getByRole('button', { name: 'Alvarez' }));
            expect(screen.getByRole('heading', { level: 2, name: label })).toBeInTheDocument();
            expect(screen.getByTestId('countdown')).toHaveTextContent(countdown);
        });

        // What the card says of the session it opens on, before, during and after each.
        const cardAt = (time, sessions = HOME_SESSION_TWO_SESSIONS.sessions) => (
            <TodayCard now={`2026-11-19T${time}:00`} session={{ ...HOME_SESSION_TWO_SESSIONS, sessions }} />
        );
        const says = () => [
            screen.getByRole('button', { pressed: true }).textContent,
            within(screen.getByTestId('next-session-card')).getByRole('heading', { level: 2 }).textContent,
            screen.getByTestId('countdown').textContent,
        ].join(' · ');
        const [alvarez, whitaker] = HOME_SESSION_TWO_SESSIONS.sessions;

        it.each([
            ['13:20', 'Alvarez · Next session · in 20 min'],
            ['14:00', 'Alvarez · Live now · 40 min left'],
            ['14:39', 'Alvarez · Ending soon · 1 min left'],
            ['14:40', 'Whitaker · Next session · in 50 min'],
            ['14:55', 'Whitaker · Next session · in 35 min'],
            ['16:00', 'Whitaker · Live now · 30 min left'],
            ['16:30', 'Whitaker · Session ended · Done for today'],
        ])('opens on the session to act on at %s: %s', (time, said) => {
            render(cardAt(time));
            expect(says()).toBe(said);
            expect(screen.getByRole('button', { name: 'Alvarez' })).toBeInTheDocument();
        });

        it('stays with the session under way until it ends when the next overlaps or touches it', () => {
            const overlapping = [alvarez, { ...whitaker, startTime: '14:20', endTime: '15:20' }];
            const { rerender } = render(cardAt('14:30', overlapping));
            expect(says()).toBe('Alvarez · Live now · 10 min left');
            rerender(cardAt('14:40', overlapping));
            expect(says()).toBe('Whitaker · Live now · 40 min left');

            const touching = [alvarez, { ...whitaker, startTime: '14:40', endTime: '15:40' }];
            rerender(cardAt('14:39', touching));
            expect(says()).toBe('Alvarez · Ending soon · 1 min left');
            rerender(cardAt('14:40', touching));
            expect(says()).toBe('Whitaker · Live now · Starting now');
        });

        it('moves on when the host moves the time, and leaves focus where it is', () => {
            const { rerender } = render(cardAt('14:39'));
            expect(says()).toBe('Alvarez · Ending soon · 1 min left');
            screen.getByRole('button', { name: 'Alvarez' }).focus();
            rerender(cardAt('14:40'));
            expect(says()).toBe('Whitaker · Next session · in 50 min');
            expect(screen.getByRole('button', { name: 'Alvarez' })).toHaveFocus();
        });

        it('keeps the tutor\'s pick, and moves on from one that was still to end', async () => {
            const user = userEvent.setup();
            const { rerender } = render(cardAt('14:00'));
            await user.click(screen.getByRole('button', { name: 'Whitaker' }));
            rerender(cardAt('14:10'));
            expect(says()).toBe('Whitaker · Next session · in 80 min');
            await user.click(screen.getByRole('button', { name: 'Alvarez' }));
            rerender(cardAt('14:55'));
            expect(says()).toBe('Whitaker · Next session · in 35 min');

            await user.click(screen.getByRole('button', { name: 'Alvarez' }));
            rerender(cardAt('15:00'));
            expect(says()).toBe('Alvarez · Today · Session ended');
        });
    });

    describe('Next 5 days tiles', () => {
        it('draws the Next 5 days title in the Card title style', () => {
            render(
                <HomePageBody
                    now={DEFAULT_NOW}
                    session={HOME_SESSION_DEFAULT}
                    account={TUTOR}
                />
            );

            const next = screen.getByRole('heading', { level: 2, name: 'Next 5 days' });
            const students = screen.getByRole('heading', { level: 2, name: '6 students in your group' });
            expect(next).toHaveAttribute('data-size', 'xs');
            expect(students).toHaveAttribute('data-size', 'xs');
        });

        it("outlines today's tile", () => {
            render(
                <TodayCard
                    now={DEFAULT_NOW}
                    session={HOME_SESSION_DEFAULT}
                />
            );

            const todayTile = screen.getByTestId('day-tile-today');
            expect(todayTile).toBeInTheDocument();
            expect(todayTile).toHaveAttribute('data-today', 'true');
            expect(todayTile).toHaveTextContent('Thu 19');
            expect(todayTile).toHaveTextContent('3:30 PM');
            expect(todayTile).toHaveTextContent('Today');
        });

        it('renders Next 5 days tiles as non-focusable elements (not buttons, links, or tab-navigable)', () => {
            const { container } = render(
                <TodayCard
                    now={DEFAULT_NOW}
                    session={HOME_SESSION_DEFAULT}
                />
            );

            const nextDaysSection = container.querySelector('[data-testid="next-5-days"]');
            expect(nextDaysSection).toBeInTheDocument();

            // None of the tiles are buttons or links
            const buttons = nextDaysSection.querySelectorAll('button');
            const links = nextDaysSection.querySelectorAll('a');
            expect(buttons.length).toBe(0);
            expect(links.length).toBe(0);

            // None of the tiles have tabIndex or role="button"
            const focusables = nextDaysSection.querySelectorAll('[tabindex], [role="button"], [role="link"]');
            expect(focusables.length).toBe(0);
        });

        it('renders canceled and free days as drawn', () => {
            render(
                <TodayCard
                    now={DEFAULT_NOW}
                    session={HOME_SESSION_DEFAULT}
                />
            );

            expect(screen.getByText('Canceled')).toBeInTheDocument();
            expect(screen.getByText('Free')).toBeInTheDocument();
        });
    });

    describe('Day timeline', () => {
        it('renders the 8 AM to 5 PM timeline with Now marker and session block', () => {
            const { container } = render(
                <TodayCard
                    now={DEFAULT_NOW}
                    session={HOME_SESSION_DEFAULT}
                />
            );

            const timeline = container.querySelector('[data-testid="day-timeline"]');
            expect(timeline).toBeInTheDocument();

            // Hour labels
            for (const hour of ['8 AM', '9 AM', '10 AM', '11 AM', '12 PM', '1 PM', '2 PM', '3 PM', '4 PM', '5 PM']) {
                expect(screen.getByText(hour)).toBeInTheDocument();
            }

            // Now marker
            const nowMarker = container.querySelector('[data-testid="now-marker"]');
            expect(nowMarker).toBeInTheDocument();
            expect(nowMarker).toHaveTextContent('Now');

            // Session block
            const sessionBar = container.querySelector('[data-testid="session-bar"]');
            expect(sessionBar).toBeInTheDocument();
        });
    });

    describe('To do section', () => {
        it('renders open items first, then items done this week on All view', () => {
            render(<HomePageBody now={DEFAULT_NOW} />);

            expect(screen.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();

            // All 8 items present
            expect(screen.getByText('Tuesday’s reflection')).toBeInTheDocument();
            expect(screen.getByText('Responding to Negative Self-Talk')).toBeInTheDocument();
            expect(screen.getByText('Asking Questions to Guide Thinking')).toBeInTheDocument();
            expect(screen.getByText('Checking for Understanding')).toBeInTheDocument();
            expect(screen.getByText(/Certified Tutor · 18 of 27 lessons/)).toBeInTheDocument();
            expect(screen.getByText('Monday’s reflection')).toBeInTheDocument();
            expect(screen.getByText('Building Cultural Competence')).toBeInTheDocument();
            expect(screen.getByText('Giving Feedback')).toBeInTheDocument();

            // Open items sit above done items in DOM order
            const todoList = screen.getByTestId('home-todo-list');
            const items = within(todoList).getAllByRole('listitem');
            expect(items).toHaveLength(8);

            // First 5 are open items with actions
            expect(within(items[0]).getByText('Tuesday’s reflection')).toBeInTheDocument();
            expect(within(items[0]).getByRole('button', { name: 'Write Tuesday’s reflection' })).toBeInTheDocument();

            expect(within(items[1]).getByText('Responding to Negative Self-Talk')).toBeInTheDocument();
            expect(within(items[1]).getByRole('button', { name: 'Start lesson: Responding to Negative Self-Talk' })).toBeInTheDocument();

            expect(within(items[4]).getByText(/Certified Tutor · 18 of 27 lessons/)).toBeInTheDocument();
            expect(within(items[4]).getByRole('button', { name: 'Start lesson: Using Motivational Strategies' })).toBeInTheDocument();
            expect(within(items[4]).getByRole('progressbar', { name: '18 of 27 lessons' })).toBeInTheDocument();
            expect(items[4].querySelector('.plus-icon')).toBeNull();
            const certifiedTitle = within(items[4]).getByText(/Certified Tutor · 18 of 27 lessons/);
            const openTitle = within(items[0]).getByText('Tuesday’s reflection');
            // Both titles are their row's link, so they read in one weight.
            expect(certifiedTitle.closest('.plus-row-link')).not.toBeNull();
            expect(openTitle.closest('.plus-row-link')).not.toBeNull();

            // Last 3 are done items without action buttons
            expect(within(items[5]).getByText('Monday’s reflection')).toBeInTheDocument();
            expect(within(items[5]).queryByRole('button')).toBeNull();

            expect(within(items[6]).getByText('Building Cultural Competence')).toBeInTheDocument();
            expect(within(items[6]).queryByRole('button')).toBeNull();

            expect(within(items[7]).getByText('Giving Feedback')).toBeInTheDocument();
            expect(within(items[7]).queryByRole('button')).toBeNull();
        });

        it('filters to only open items when To do tab is selected', async () => {
            const user = userEvent.setup();
            render(<HomePageBody now={DEFAULT_NOW} />);

            // Click To do tab
            const todoTab = screen.getByRole('tab', { name: /To do/ });
            await user.click(todoTab);

            const todoList = screen.getByTestId('home-todo-list');
            const items = within(todoList).getAllByRole('listitem');
            expect(items).toHaveLength(5);

            expect(within(todoList).getByText('Tuesday’s reflection')).toBeInTheDocument();
            expect(within(todoList).getByText('Responding to Negative Self-Talk')).toBeInTheDocument();
            expect(within(todoList).getByText(/Certified Tutor · 18 of 27 lessons/)).toBeInTheDocument();

            // Done items are hidden
            expect(within(todoList).queryByText('Monday’s reflection')).toBeNull();
            expect(within(todoList).queryByText('Building Cultural Competence')).toBeNull();
            expect(within(todoList).queryByText('Giving Feedback')).toBeNull();
        });

        it('filters to only done items when Done tab is selected', async () => {
            const user = userEvent.setup();
            render(<HomePageBody now={DEFAULT_NOW} />);

            // Click Done tab
            const doneTab = screen.getByRole('tab', { name: /Done/ });
            await user.click(doneTab);

            const todoList = screen.getByTestId('home-todo-list');
            const items = within(todoList).getAllByRole('listitem');
            expect(items).toHaveLength(3);

            // Open items hidden
            expect(within(todoList).queryByText('Tuesday’s reflection')).toBeNull();
            expect(within(todoList).queryByText('Responding to Negative Self-Talk')).toBeNull();
            expect(within(todoList).queryByText(/Certified Tutor · 18 of 27 lessons/)).toBeNull();

            // Done items visible
            expect(within(todoList).getByText('Monday’s reflection')).toBeInTheDocument();
            expect(within(todoList).getByText('Building Cultural Competence')).toBeInTheDocument();
            expect(within(todoList).getByText('Giving Feedback')).toBeInTheDocument();
        });

        it('renders busiest state with All 28, To do 25, Done 3 tabs and more reflections note', () => {
            render(
                <ToDoSection
                    items={BUSIEST_TODO_ITEMS}
                    moreCount={17}
                />
            );

            expect(screen.getByRole('tab', { name: /All.*28/ })).toBeInTheDocument();
            expect(screen.getByRole('tab', { name: /To do.*25/ })).toBeInTheDocument();
            expect(screen.getByRole('tab', { name: /Done.*3/ })).toBeInTheDocument();
            expect(screen.getByText('17 more reflections, oldest first')).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'See all in Sessions' })).toBeInTheDocument();
        });

        it('asserts every direct child of the list has the listitem role, including in the Busiest fixture', () => {
            const { unmount } = render(<ToDoSection />);
            const defaultList = screen.getByTestId('home-todo-list');
            expect(defaultList.children.length).toBeGreaterThan(0);
            for (const child of defaultList.children) {
                expect(child).toHaveAttribute('role', 'listitem');
            }
            unmount();

            render(
                <ToDoSection
                    items={BUSIEST_TODO_ITEMS}
                    moreCount={17}
                />
            );
            const busiestList = screen.getByTestId('home-todo-list');
            expect(busiestList.children.length).toBeGreaterThan(0);
            for (const child of busiestList.children) {
                expect(child).toHaveAttribute('role', 'listitem');
            }
        });
    });

    describe('Notice section', () => {
        it('renders no notice at rest on the tutor board', () => {
            render(<HomePageBody now={DEFAULT_NOW} />);
            expect(screen.queryByTestId('home-notice')).toBeNull();
        });

        it('dismissing a notice removes it', async () => {
            const user = userEvent.setup();
            render(
                <HomePageBody
                    now={DEFAULT_NOW}
                    notice="fillin"
                />
            );

            const noticeEl = screen.getByTestId('home-notice');
            expect(noticeEl).toBeInTheDocument();
            expect(screen.getByText('A fill-in is open')).toBeInTheDocument();
            expect(screen.getByText('Roosevelt Middle · Wed Nov 25, 10:00–11:00 AM')).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Take session' })).toBeInTheDocument();

            // Click close/dismiss button
            const dismissBtn = within(noticeEl).getByRole('button', { name: /close|dismiss/i });
            await user.click(dismissBtn);

            expect(screen.queryByTestId('home-notice')).toBeNull();
        });

        it('states what happened in filltaken and fillgone notice titles', () => {
            const { unmount } = render(<HomePageBody now={DEFAULT_NOW} notice="filltaken" />);
            expect(screen.getByText("You're on Roosevelt Middle, Wed Nov 25")).toBeInTheDocument();
            unmount();

            render(<HomePageBody now={DEFAULT_NOW} notice="fillgone" />);
            expect(screen.getByText('Tutors picked up 14 fill-ins this week')).toBeInTheDocument();
        });
    });

    describe('Semester map', () => {
        it('renders 58 sessions tutored so far and switches map on semester select', async () => {
            const user = userEvent.setup();
            render(<HomePageBody now={DEFAULT_NOW} />);

            expect(screen.getByRole('heading', { level: 2, name: '58 sessions tutored so far' })).toBeInTheDocument();
            expect(screen.getByText('Aug')).toBeInTheDocument();
            expect(screen.getByText('Sep')).toBeInTheDocument();
            expect(screen.getByText('Oct')).toBeInTheDocument();
            expect(screen.getByText('Nov')).toBeInTheDocument();
            expect(screen.getByText('Dec')).toBeInTheDocument();

            // Today's cell is outlined
            const todayCell = screen.getByTestId('semester-map-today');
            expect(todayCell).toBeInTheDocument();

            // Accessible map grid and semester select
            expect(screen.getByRole('img', { name: /58 sessions tutored so far/ })).toBeInTheDocument();

            // Switch semester to Spring
            const selectCombobox = screen.getByRole('combobox', { name: 'Semester' });
            await user.click(selectCombobox);
            const springOption = await screen.findByRole('option', { name: /2026 Spring/i });
            await user.click(springOption);

            expect(screen.getByRole('heading', { level: 2, name: '42 sessions tutored so far' })).toBeInTheDocument();
            expect(screen.getByText('Jan')).toBeInTheDocument();
            expect(screen.getByText('Feb')).toBeInTheDocument();
            expect(screen.getByText('Mar')).toBeInTheDocument();
            expect(screen.getByText('Apr')).toBeInTheDocument();
            expect(screen.getByText('May')).toBeInTheDocument();
        });
    });

    describe('Students card', () => {
        it('renders 6 students in your group, student rows, and progress meters', () => {
            render(<HomePageBody now={DEFAULT_NOW} />);

            const studentsCard = screen.getByTestId('students-card');
            expect(within(studentsCard).getByRole('heading', { level: 2, name: '6 students in your group' })).toBeInTheDocument();
            expect(within(studentsCard).getByText(/Next session/)).toBeInTheDocument();
            expect(within(studentsCard).getByText('Likely')).toBeInTheDocument();
            expect(within(studentsCard).getByRole('link', { name: 'All students' })).toBeInTheDocument();

            // 4 student rows
            expect(within(studentsCard).getByText('Kiera Wintervale')).toBeInTheDocument();
            expect(within(studentsCard).getByText('Warming up. Asked for a hint herself.')).toBeInTheDocument();
            expect(within(studentsCard).getByText('· Priya S.'), 'a shared note names its author').toBeInTheDocument();
            expect(within(studentsCard).getByText('35 of 60 min')).toBeInTheDocument();
            expect(within(studentsCard).getByText('3 of 5 skills')).toBeInTheDocument();

            expect(within(studentsCard).getByText('Baxter Ellington')).toBeInTheDocument();
            expect(within(studentsCard).getByText('Milo Thorne')).toBeInTheDocument();
            expect(within(studentsCard).getByText('Noor Haddad')).toBeInTheDocument();

            expect(within(studentsCard).getByRole('link', { name: '+2 more in this group' })).toBeInTheDocument();
        });
    });

    describe('Clips section', () => {
        it('renders Clips heading, See all link, and 3 clip cards', () => {
            render(<HomePageBody now={DEFAULT_NOW} />);

            expect(screen.getByRole('heading', { level: 2, name: 'Clips' })).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'See all' })).toBeInTheDocument();

            expect(screen.getByText('Greeting students by name')).toBeInTheDocument();
            expect(screen.getByText('0:47')).toBeInTheDocument();

            expect(screen.getByText('Closing with one win')).toBeInTheDocument();
            expect(screen.getByText('0:38')).toBeInTheDocument();

            expect(screen.getByText('Praising effort')).toBeInTheDocument();
            expect(screen.getByText('0:52')).toBeInTheDocument();

            // Not clickable or focusable without onSelectClip
            const clipCard = screen.getByTestId('clip-card-clip-1');
            expect(clipCard).not.toHaveAttribute('role');
            expect(clipCard).not.toHaveAttribute('tabindex');
            expect(clipCard.querySelector('[aria-hidden="true"]').style.backgroundColor).toBe('var(--ds-background-accent-gray-bolder)');
        });

        it('uses page-stack-md between Home sections and removes extra margin under the greeting', () => {
            const { unmount } = render(<HomePageBody now={DEFAULT_NOW} />);
            const columns = screen.getByTestId('home-columns');
            expect(columns.children[0].style.gap).toBe('var(--page-stack-md)');
            expect(columns.children[1].style.gap).toBe('var(--page-stack-md)');
            expect(screen.getByRole('heading', { level: 1, name: 'Good afternoon, Jordan' }).style.margin).toBe('0px');
            const seeAllWrap = screen.getByRole('link', { name: 'See all' }).parentElement;
            expect(seeAllWrap.style.marginInlineEnd).toBe('calc(-1 * (var(--pad-x-md) + var(--border-width-default)))');
            unmount();

            render(<SupervisorHomePage />);
            const supColumns = screen.getByTestId('home-columns');
            expect(supColumns.children[0].style.gap).toBe('var(--page-stack-md)');
            expect(supColumns.children[1].style.gap).toBe('var(--page-stack-md)');
            expect(screen.getByRole('heading', { level: 1, name: 'Good afternoon, Sam' }).style.margin).toBe('0px');
        });

        it('clip cards are native buttons and respond to Enter and Space when onSelectClip is passed', async () => {
            const user = userEvent.setup();
            const onSelectClip = vi.fn();
            render(<HomePageBody now={DEFAULT_NOW} onSelectClip={onSelectClip} />);

            const clipCards = screen.getAllByRole('button', { name: /0:\d\d/ });
            expect(clipCards).toHaveLength(3);
            expect(clipCards[0].tagName).toBe('BUTTON');

            // Click
            await user.click(clipCards[0]);
            expect(onSelectClip).toHaveBeenCalledTimes(1);

            // Space
            clipCards[1].focus();
            await user.keyboard(' ');
            expect(onSelectClip).toHaveBeenCalledTimes(2);

            // Enter
            clipCards[2].focus();
            await user.keyboard('{Enter}');
            expect(onSelectClip).toHaveBeenCalledTimes(3);
        });
    });

    describe('Loading and failure states (HM-Tutor__loading and HM-Tutor__error)', () => {
        it('draws the loading Next 5 days title in the Card title style', () => {
            render(
                <HomePageBody
                    now={DEFAULT_NOW}
                    session={HOME_SESSION_DEFAULT}
                    account={TUTOR}
                    status="loading"
                />
            );

            expect(screen.getByRole('heading', { level: 2, name: 'Next 5 days' })).toHaveAttribute('data-size', 'xs');
        });

        it('TodayCard renders skeleton when status="loading"', () => {
            const { container } = render(
                <TodayCard
                    now={DEFAULT_NOW}
                    session={HOME_SESSION_DEFAULT}
                    status="loading"
                    showNextDays={false}
                />
            );

            expect(container.querySelector('[data-testid="next-session-card"][aria-busy="true"]')).toBeInTheDocument();
            const skeletons = container.querySelectorAll('.plus-skeleton');
            expect(skeletons.length).toBeGreaterThan(0);
            expect(screen.queryByText('Next session')).toBeNull();
        });

        it('Next 5 days skeleton draws a day label and tile at the loaded height', () => {
            render(
                <TodayCard
                    now={DEFAULT_NOW}
                    session={HOME_SESSION_DEFAULT}
                    status="loading"
                />
            );

            const firstDay = screen.getByTestId('day-tile-skeleton-0');
            const skeletons = firstDay.querySelectorAll('.plus-skeleton');
            expect(skeletons).toHaveLength(2);
            expect(skeletons[0].style.getPropertyValue('--plus-skeleton-height')).toBe('var(--height-100)');
            expect(skeletons[1].style.getPropertyValue('--plus-skeleton-height')).toBe('var(--height-750)');
        });

        it('TodayCard renders warning SectionMessage with Try again button when status="error"', async () => {
            const user = userEvent.setup();
            const onRetry = vi.fn();
            render(
                <TodayCard
                    now={DEFAULT_NOW}
                    session={HOME_SESSION_DEFAULT}
                    status="error"
                    onRetry={onRetry}
                    showNextDays={false}
                />
            );

            const card = screen.getByTestId('next-session-card');
            expect(card).toBeInTheDocument();
            const alert = within(card).getByRole('alert');
            expect(alert).toHaveClass('warning');
            expect(alert).not.toHaveClass('danger');
            expect(within(card).getByText((_, el) => el?.textContent?.trim() === "Sessions didn't load. Your Zoom link is also in Slack.")).toBeInTheDocument();
            expect(within(card).getByText("Sessions didn't load.").tagName).toBe('STRONG');

            const retryBtn = within(card).getByRole('button', { name: 'Try again' });
            expect(retryBtn).toBeInTheDocument();
            expect(retryBtn.querySelector('svg, .plus-icon')).toBeNull();

            await user.click(retryBtn);
            expect(onRetry).toHaveBeenCalledTimes(1);
        });

        it('ToDo hides tabs and renders skeletons when status="loading"', () => {
            const { container } = render(<ToDoSection status="loading" />);

            expect(screen.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
            expect(screen.queryByRole('tab', { name: /All/ })).toBeNull();
            expect(screen.queryByRole('tab', { name: /To do/ })).toBeNull();
            expect(screen.queryByRole('tab', { name: /Done/ })).toBeNull();

            const skeletons = container.querySelectorAll('.plus-skeleton');
            expect(skeletons.length).toBeGreaterThan(0);
        });

        it('HomePageBody loading shows headings, skeletons, no To do tabs, and screen reader text', () => {
            const { container } = render(
                <HomePageBody
                    now={DEFAULT_NOW}
                    session={HOME_SESSION_DEFAULT}
                    account={TUTOR}
                    status="loading"
                />
            );

            expect(screen.getByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
            expect(screen.getByText('Thursday, Nov 19')).toBeInTheDocument();
            expect(screen.getByText('Loading Home…')).toBeInTheDocument();

            expect(screen.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
            expect(screen.getByRole('heading', { level: 2, name: 'Next 5 days' })).toBeInTheDocument();
            expect(screen.getByRole('heading', { level: 2, name: 'Clips' })).toBeInTheDocument();

            expect(screen.queryByRole('tab', { name: /All/ })).toBeNull();

            const skeletons = container.querySelectorAll('.plus-skeleton');
            expect(skeletons.length).toBeGreaterThan(0);
        });

        it('HomePageBody failed session card shows warning and Try again while other cards stay loaded', () => {
            render(
                <HomePageBody
                    now={DEFAULT_NOW}
                    session={HOME_SESSION_DEFAULT}
                    account={TUTOR}
                    sessionsStatus="error"
                />
            );

            // Warning on session card with bold lead and neutral button
            const sessionCard = screen.getByTestId('next-session-card');
            const alert = within(sessionCard).getByRole('alert');
            expect(alert).toHaveClass('warning');
            expect(within(sessionCard).getByText("Sessions didn't load.")).toBeInTheDocument();
            expect(within(sessionCard).getByText("Sessions didn't load.").tagName).toBe('STRONG');
            expect(within(sessionCard).getByText(/Your Zoom link is also in Slack\./)).toBeInTheDocument();

            const retryBtn = within(sessionCard).getByRole('button', { name: 'Try again' });
            expect(retryBtn).toBeInTheDocument();
            expect(retryBtn).toHaveClass('plus-btn--default');
            expect(retryBtn.querySelector('svg, .plus-icon')).toBeNull();

            // Next 5 days shows As of 2:40 PM
            expect(screen.getByRole('heading', { level: 2, name: 'Next 5 days' })).toBeInTheDocument();
            expect(screen.getByText('As of 2:40 PM')).toBeInTheDocument();
            expect(screen.getByTestId('day-tile-today')).toHaveTextContent('Thu 19');

            // To do has primary button on first action in error state
            expect(screen.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
            expect(screen.getByRole('tab', { name: /All/ })).toBeInTheDocument();
            const writeBtn = screen.getByRole('button', { name: 'Write Tuesday’s reflection' });
            expect(writeBtn).not.toHaveClass('plus-btn--primary');

            const studentsCard = screen.getByTestId('students-card');
            expect(within(studentsCard).getByRole('heading', { level: 2, name: '6 students in your group' })).toBeInTheDocument();

            expect(screen.getByRole('heading', { level: 2, name: '58 sessions tutored so far' })).toBeInTheDocument();
            expect(screen.getByRole('heading', { level: 2, name: 'Clips' })).toBeInTheDocument();
        });

        it('Try again keeps the message until the host has loaded, through a second failure', async () => {
            const user = userEvent.setup();
            const onRetry = vi.fn();
            const home = (sessionsStatus) => (
                <HomePageBody now={DEFAULT_NOW} session={HOME_SESSION_DEFAULT} account={TUTOR} sessionsStatus={sessionsStatus} onRetry={onRetry} />
            );
            const { rerender } = render(home('error'));
            const card = () => within(screen.getByTestId('next-session-card'));
            const expectFailed = () => {
                expect(card().getByText("Sessions didn't load.")).toBeInTheDocument();
                expect(card().queryByRole('button', { name: 'Open session' })).toBeNull();
            };

            await user.click(card().getByRole('button', { name: 'Try again' }));
            expect(onRetry).toHaveBeenCalledExactlyOnceWith('sessions');
            expectFailed();

            rerender(home('loading'));
            expect(card().queryByRole('button')).toBeNull();
            expect(screen.getByText('Loading Home…')).toBeInTheDocument();

            rerender(home('error'));
            expectFailed();

            rerender(home('ready'));
            expect(card().getByRole('button', { name: 'Open session' })).toBeInTheDocument();
        });

        it('Try again loads the session card and moves focus to primary action', async () => {
            const user = userEvent.setup();
            const onRetry = vi.fn();
            const Host = () => {
                const [sessionsStatus, setSessionsStatus] = useState('error');
                return (
                    <HomePageBody
                        now={DEFAULT_NOW}
                        session={HOME_SESSION_DEFAULT}
                        account={TUTOR}
                        sessionsStatus={sessionsStatus}
                        onRetry={(part) => { onRetry(part); setSessionsStatus('ready'); }}
                    />
                );
            };
            render(<Host />);

            const sessionCard = screen.getByTestId('next-session-card');
            expect(within(sessionCard).getByRole('alert')).toBeInTheDocument();

            // Status live region stays mounted
            const statusRegion = document.querySelector('.plus-container-page-header [role="status"]');
            expect(statusRegion).toBeInTheDocument();
            expect(statusRegion).toHaveTextContent('');

            const retryBtn = within(sessionCard).getByRole('button', { name: 'Try again' });
            await user.click(retryBtn);

            expect(within(sessionCard).getByText('Next session')).toBeInTheDocument();
            expect(within(sessionCard).getByTestId('countdown')).toHaveTextContent('in 35 min');
            const openBtn = within(sessionCard).getByRole('button', { name: 'Open session' });
            expect(openBtn).toBeInTheDocument();
            expect(within(sessionCard).queryByRole('alert')).toBeNull();
            expect(onRetry).toHaveBeenCalledWith('sessions');

            // Focus moves into reloaded session card's primary action
            expect(document.activeElement).toBe(openBtn);

            // Status region remains mounted
            expect(statusRegion).toBeInTheDocument();
            expect(statusRegion).toHaveTextContent('');
        }, 15000);

        it('status going loading to ready after mount shows content and clears announcement', () => {
            const { rerender } = render(
                <HomePageBody
                    now={DEFAULT_NOW}
                    session={HOME_SESSION_DEFAULT}
                    account={TUTOR}
                    status="loading"
                />
            );

            const statusRegion = document.querySelector('.plus-container-page-header [role="status"]');
            expect(statusRegion).toBeInTheDocument();
            expect(statusRegion).toHaveTextContent('Loading Home…');
            expect(screen.queryByRole('tab', { name: /All/ })).toBeNull();

            // Rerender with ready
            rerender(
                <HomePageBody
                    now={DEFAULT_NOW}
                    session={HOME_SESSION_DEFAULT}
                    account={TUTOR}
                    status="ready"
                />
            );

            // Status region stays mounted and its text clears
            expect(statusRegion).toBeInTheDocument();
            expect(statusRegion).toHaveTextContent('');

            // Content is shown
            expect(screen.getByRole('tab', { name: /All/ })).toBeInTheDocument();
            expect(screen.getByText('Next session')).toBeInTheDocument();
        });

        it('TodayCard and ToDo rerender through ready, loading, and error states without throwing hooks errors', () => {
            // Test TodayCard
            const { rerender: rerenderToday } = render(
                <TodayCard
                    now={DEFAULT_NOW}
                    session={HOME_SESSION_DEFAULT}
                    status="ready"
                />
            );
            expect(screen.getByText('Next session')).toBeInTheDocument();

            expect(() => {
                rerenderToday(
                    <TodayCard
                        now={DEFAULT_NOW}
                        session={HOME_SESSION_DEFAULT}
                        status="loading"
                    />
                );
            }).not.toThrow();

            expect(() => {
                rerenderToday(
                    <TodayCard
                        now={DEFAULT_NOW}
                        session={HOME_SESSION_DEFAULT}
                        status="error"
                    />
                );
            }).not.toThrow();

            expect(() => {
                rerenderToday(
                    <TodayCard
                        now={DEFAULT_NOW}
                        session={HOME_SESSION_DEFAULT}
                        status="ready"
                    />
                );
            }).not.toThrow();

            // Test ToDo
            const { rerender: rerenderTodo } = render(
                <ToDoSection status="ready" />
            );
            expect(screen.getByRole('tab', { name: /All/ })).toBeInTheDocument();

            expect(() => {
                rerenderTodo(<ToDoSection status="loading" />);
            }).not.toThrow();

            expect(() => {
                rerenderTodo(<ToDoSection status="ready" />);
            }).not.toThrow();
        }, 15000);
    });

    describe('Tutor stages', () => {
        it('New tutor renders key strings and omits established sections', () => {
            render(<HomePage stage="new" />);

            // Key strings for new tutor stage
            expect(screen.getByRole('heading', { level: 1, name: 'Good morning, Ana' })).toBeInTheDocument();
            expect(screen.getByText('Monday, Nov 16')).toBeInTheDocument();
            expect(screen.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
            expect(screen.getByText('9 left before you can sign up for sessions')).toBeInTheDocument();
            expect(screen.getByText('Onboarding modules')).toBeInTheDocument();
            expect(screen.getByText('4 of 10 done')).toBeInTheDocument();
            const moduleBar = screen.getByRole('progressbar', { name: 'Onboarding modules' });
            expect(moduleBar).toHaveClass('plus-progressbar');
            expect(moduleBar).toHaveAttribute('aria-valuenow', '4');
            expect(moduleBar).toHaveAttribute('aria-valuemax', '10');
            expect(moduleBar).toHaveAttribute('aria-valuetext', '4 of 10 done');

            expect(screen.getByText('Module 5: Helping Students')).toBeInTheDocument();
            expect(screen.getByText('Reflection next')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument();
            expect(screen.getByText('Assigned lessons')).toBeInTheDocument();
            expect(screen.getByText('2 of 5 done')).toBeInTheDocument();
            const lessonBar = screen.getByRole('progressbar', { name: 'Assigned lessons' });
            expect(lessonBar).toHaveClass('plus-progressbar');
            expect(lessonBar).toHaveAttribute('aria-valuenow', '2');
            expect(lessonBar).toHaveAttribute('aria-valuemax', '5');
            expect(lessonBar).toHaveAttribute('aria-valuetext', '2 of 5 done');
            expect(screen.getByText('Using Motivational Strategies')).toBeInTheDocument();
            expect(screen.getByText('14 min')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Start lesson: Using Motivational Strategies' })).toBeInTheDocument();
            expect(screen.getByText('Certified Tutor')).toBeInTheDocument();
            expect(screen.getByText('Finish all 27 lessons to earn it')).toBeInTheDocument();
            expect(screen.getByText('Optional')).toBeInTheDocument();
            expect(screen.getByText('Profile')).toBeInTheDocument();
            expect(screen.getByText('Graduation year, languages')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Edit profile' })).toBeInTheDocument();
            expect(screen.getByText('Tutor Slack')).toBeInTheDocument();
            expect(screen.getByText('Invite is in your email')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Open Tutor Slack' })).toBeInTheDocument();

            // Omits established sections
            expect(screen.queryByText('Next session')).toBeNull();
            expect(screen.queryByText('Next 5 days')).toBeNull();
            expect(screen.queryByText(/students in your group/)).toBeNull();
            expect(screen.queryByText(/sessions tutored so far/)).toBeNull();
            expect(screen.queryByRole('heading', { level: 2, name: 'Clips' })).toBeNull();
            expect(screen.queryByRole('tab', { name: /All/ })).toBeNull();
        }, 15000);

        it('Onboarded renders key strings and omits established sections', () => {
            render(<HomePage stage="onboarded" />);

            // Key strings for onboarded tutor stage
            expect(screen.getByRole('heading', { level: 1, name: 'Good morning, Ana' })).toBeInTheDocument();
            expect(screen.getByText('Monday, Nov 23')).toBeInTheDocument();
            expect(screen.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
            expect(screen.getByText('Pick your weekly sessions')).toBeInTheDocument();
            expect(screen.getByText('One slot a week, all semester')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Sign up for sessions' })).toBeInTheDocument();
            expect(screen.getByText('Certified Tutor · 5 of 27 lessons')).toBeInTheDocument();
            expect(screen.getByText('Next: Supporting a Growth Mindset · 13 min')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Start lesson: Supporting a Growth Mindset' })).toBeInTheDocument();
            expect(screen.getByText('Or start with a fill-in')).toBeInTheDocument();
            expect(screen.getByText('Wed Nov 25, 10:00–11:00 AM')).toBeInTheDocument();
            expect(screen.getByText('Roosevelt Middle')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Take session' })).toBeInTheDocument();

            // Omits established sections
            expect(screen.queryByText('Next session')).toBeNull();
            expect(screen.queryByText('Next 5 days')).toBeNull();
            expect(screen.queryByText(/students in your group/)).toBeNull();
            expect(screen.queryByText(/sessions tutored so far/)).toBeNull();
            expect(screen.queryByRole('heading', { level: 2, name: 'Clips' })).toBeNull();
            expect(screen.queryByRole('tab', { name: /All/ })).toBeNull();
        }, 15000);

        it('Waiting renders key strings, omits established sections, and lacks To do heading', () => {
            render(<HomePage stage="waiting" />);

            // Key strings for waiting tutor stage
            expect(screen.getByRole('heading', { level: 1, name: 'Good afternoon, Ana' })).toBeInTheDocument();
            expect(screen.getByText('Tuesday, Nov 24')).toBeInTheDocument();
            expect(screen.getByText('Your first session is Tue Dec 1 at 3:30 PM')).toBeInTheDocument();
            expect(screen.getByText('Lincoln Middle, Ms. Whitaker. Its Zoom link shows here on the day.')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'See it in Sessions' })).toBeInTheDocument();
            expect(screen.getByText('Before then: a fill-in')).toBeInTheDocument();
            expect(screen.getByText('Wed Nov 25, 10:00–11:00 AM')).toBeInTheDocument();
            expect(screen.getByText('Roosevelt Middle')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Take session' })).toBeInTheDocument();

            // Omits To do and established sections
            expect(screen.queryByRole('heading', { level: 2, name: 'To do' })).toBeNull();
            expect(screen.queryByText('Next session')).toBeNull();
            expect(screen.queryByText('Next 5 days')).toBeNull();
            expect(screen.queryByText(/students in your group/)).toBeNull();
            expect(screen.queryByText(/sessions tutored so far/)).toBeNull();
            expect(screen.queryByRole('heading', { level: 2, name: 'Clips' })).toBeNull();
        }, 15000);

        it('locked Toolkit rows cannot be selected by click or keyboard on New tutor stage', async () => {
            const user = userEvent.setup();
            const onSelect = vi.fn();
            render(<HomePage stage="new" onSelectSidebarItem={onSelect} />);

            const nav = screen.getByRole('navigation', { name: 'Main' });
            const sessionsRow = within(nav).getByRole('button', { name: /^Sessions/ });
            expect(sessionsRow).toBeDefined();
            expect(sessionsRow).toHaveAttribute('aria-disabled', 'true');

            // Click does not trigger selection
            await user.click(sessionsRow);
            expect(onSelect).not.toHaveBeenCalled();

            // Keyboard (Enter and Space) does not trigger selection
            sessionsRow.focus();
            await user.keyboard('{Enter}');
            expect(onSelect).not.toHaveBeenCalled();
            await user.keyboard(' ');
            expect(onSelect).not.toHaveBeenCalled();
        }, 15000);

        it('inert actions do not throw without handlers, and call handlers when provided', async () => {
            const user = userEvent.setup();

            // Without handlers
            const { unmount } = render(<HomePage stage="new" />);
            await expect(user.click(screen.getByRole('button', { name: 'Continue' }))).resolves.not.toThrow();
            await expect(user.click(screen.getByRole('button', { name: 'Start lesson: Using Motivational Strategies' }))).resolves.not.toThrow();
            await expect(user.click(screen.getByRole('button', { name: 'Edit profile' }))).resolves.not.toThrow();
            await expect(user.click(screen.getByRole('button', { name: 'Open Tutor Slack' }))).resolves.not.toThrow();
            unmount();

            // With handlers
            const onContinueModule = vi.fn();
            const onStartLesson = vi.fn();
            const onEditProfile = vi.fn();
            const onOpenSlack = vi.fn();

            render(
                <HomePage
                    stage="new"
                    onContinueModule={onContinueModule}
                    onStartLesson={onStartLesson}
                    onEditProfile={onEditProfile}
                    onOpenSlack={onOpenSlack}
                />
            );

            await user.click(screen.getByRole('button', { name: 'Continue' }));
            expect(onContinueModule).toHaveBeenCalledTimes(1);

            await user.click(screen.getByRole('button', { name: 'Start lesson: Using Motivational Strategies' }));
            expect(onStartLesson).toHaveBeenCalledTimes(1);

            await user.click(screen.getByRole('button', { name: 'Edit profile' }));
            expect(onEditProfile).toHaveBeenCalledTimes(1);

            await user.click(screen.getByRole('button', { name: 'Open Tutor Slack' }));
            expect(onOpenSlack).toHaveBeenCalledTimes(1);
        }, 15000);

        it('onboarded inert actions do not throw without handlers, and call handlers when provided', async () => {
            const user = userEvent.setup();

            // Without handlers
            const { unmount } = render(<HomePage stage="onboarded" />);
            await expect(user.click(screen.getByRole('button', { name: 'Sign up for sessions' }))).resolves.not.toThrow();
            await expect(user.click(screen.getByRole('button', { name: 'Take session' }))).resolves.not.toThrow();
            unmount();

            // With handlers
            const onSignUpSessions = vi.fn();
            const onTakeFillIn = vi.fn();

            render(
                <HomePage
                    stage="onboarded"
                    onSignUpSessions={onSignUpSessions}
                    onTakeFillIn={onTakeFillIn}
                />
            );

            await user.click(screen.getByRole('button', { name: 'Sign up for sessions' }));
            expect(onSignUpSessions).toHaveBeenCalledTimes(1);

            await user.click(screen.getByRole('button', { name: 'Take session' }));
            expect(onTakeFillIn).toHaveBeenCalledTimes(1);
        }, 15000);

        it('waiting inert actions do not throw without handlers, and call handlers when provided', async () => {
            const user = userEvent.setup();

            // Without handlers
            const { unmount } = render(<HomePage stage="waiting" />);
            await expect(user.click(screen.getByRole('button', { name: 'See it in Sessions' }))).resolves.not.toThrow();
            await expect(user.click(screen.getByRole('button', { name: 'Take session' }))).resolves.not.toThrow();
            unmount();

            // With handlers
            const onSeeInSessions = vi.fn();
            const onTakeFillIn = vi.fn();

            render(
                <HomePage
                    stage="waiting"
                    onSeeInSessions={onSeeInSessions}
                    onTakeFillIn={onTakeFillIn}
                />
            );

            await user.click(screen.getByRole('button', { name: 'See it in Sessions' }));
            expect(onSeeInSessions).toHaveBeenCalledTimes(1);

            await user.click(screen.getByRole('button', { name: 'Take session' }));
            expect(onTakeFillIn).toHaveBeenCalledTimes(1);
        }, 15000);
    });

    describe('Lead tutor variant', () => {
        it('the lead card shows "You lead", Next 5 days, To do without tabs, semester map, clips', async () => {
            render(<HomePage isLead />);

            // Greeting and date line
            expect(screen.getByRole('heading', { level: 1, name: 'Good afternoon, Maya' })).toBeInTheDocument();
            expect(screen.getByText('Thursday, Nov 19')).toBeInTheDocument();

            // Next session card shows You lead
            const sessionCard = screen.getByTestId('next-session-card');
            expect(within(sessionCard).getByRole('heading', { level: 2, name: 'Next session' })).toBeInTheDocument();
            expect(within(sessionCard).getByTestId('countdown')).toHaveTextContent('in 50 min');
            expect(within(sessionCard).getByText('Lincoln Middle, Ms. Whitaker')).toBeInTheDocument();
            expect(within(sessionCard).getByText('3:30–4:30 PM')).toBeInTheDocument();
            const youLeadTag = within(sessionCard).getByTestId('you-lead-tag');
            expect(youLeadTag).toHaveTextContent('You lead');

            // Open session is primary
            const openBtn = within(sessionCard).getByRole('button', { name: 'Open session' });
            expect(openBtn).toHaveClass('plus-btn--primary');

            // Next 5 days (no As of at rest)
            expect(screen.getByRole('heading', { level: 2, name: 'Next 5 days' })).toBeInTheDocument();
            expect(screen.getByRole('heading', { level: 2, name: 'Next 5 days' })).toHaveAttribute('data-size', 'xs');
            expect(screen.getByRole('heading', { level: 2, name: '5 students in your group' })).toHaveAttribute('data-size', 'xs');
            expect(screen.queryByText('As of 2:35 PM')).toBeNull();
            const todayTile = screen.getByTestId('day-tile-today');
            expect(todayTile).toHaveTextContent('Thu 19');
            expect(todayTile).toHaveTextContent('3:30 PM');

            // Sidebar: no count on Lessons and none on Feedback
            const lessonsRow = screen.getByRole('button', { name: /^Lessons/ });
            expect(lessonsRow.textContent.trim()).toBe('Lessons');
            const feedbackRow = screen.getByRole('button', { name: /^Feedback/ });
            expect(feedbackRow.textContent.trim()).toBe('Feedback');

            // To do (2 items, no tabs)
            expect(screen.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
            expect(screen.queryByRole('tab', { name: /All/ })).toBeNull();
            expect(screen.getByText('Checking for Understanding')).toBeInTheDocument();
            expect(screen.getByText('Certified Tutor · 18 of 27 lessons')).toBeInTheDocument();

            // Semester map
            expect(screen.getByRole('heading', { level: 2, name: '37 sessions tutored so far' })).toBeInTheDocument();

            // Clips
            expect(screen.getByRole('heading', { level: 2, name: 'Clips' })).toBeInTheDocument();

            // Students card
            const studentsCard = screen.getByTestId('students-card');
            expect(within(studentsCard).getByRole('heading', { level: 2, name: '5 students in your group' })).toBeInTheDocument();
            expect(within(studentsCard).getByText('Rio Okoye')).toBeInTheDocument();
            expect(within(studentsCard).getByText('Tariq Aziz')).toBeInTheDocument();
            expect(within(studentsCard).getByText('Milo Thorne')).toBeInTheDocument();
            expect(within(studentsCard).getByText('Noor Haddad')).toBeInTheDocument();
            expect(within(studentsCard).getByRole('link', { name: '+1 more in this group' })).toBeInTheDocument();
        }, 15000);

        it('the roster shows "2 of 3" with person icons and the "Fill-in" tag', async () => {
            render(<HomePage isLead />);

            const rosterCard = screen.getByTestId('tutor-roster-card');
            expect(within(rosterCard).getByRole('heading', { level: 2, name: 'Tutor roster' })).toBeInTheDocument();
            const meter = within(rosterCard).getByTestId('roster-seats-meter');
            expect(meter).toHaveAttribute('aria-label', '2 of 3 tutors');
            expect(within(rosterCard).getByText('2 of 3')).toBeInTheDocument();

            const leahRow = within(rosterCard).getByTestId('tutor-row-leah-park');
            expect(within(leahRow).getByText('Leah Park')).toBeInTheDocument();
            expect(within(leahRow).getByText('Fill-in')).toBeInTheDocument();

            const hannahRow = within(rosterCard).getByTestId('tutor-row-hannah-brown');
            expect(within(hannahRow).getByText('Hannah Brown')).toBeInTheDocument();
        }, 15000);

        it('sessions failure shows board copy, warning tone, Try again calls onRetry, and other cards still render', async () => {
            const user = userEvent.setup();
            const onRetry = vi.fn();

            render(<HomePage isLead sessionsStatus="error" onRetry={onRetry} />);

            expect(screen.getByRole('heading', { level: 1, name: 'Good afternoon, Maya' })).toBeInTheDocument();
            expect(screen.getByText('Thursday, Nov 19')).toBeInTheDocument();

            const sessionCard = screen.getByTestId('next-session-card');
            const alert = within(sessionCard).getByRole('alert');
            expect(alert).toHaveClass('warning');
            expect(alert).not.toHaveClass('danger');

            expect(within(sessionCard).getByText((_, el) => el?.textContent?.trim() === "Sessions didn't load. Your Zoom link is also in Slack.")).toBeInTheDocument();

            // Next 5 days shows As of 2:35 PM
            expect(screen.getByRole('heading', { level: 2, name: 'Next 5 days' })).toBeInTheDocument();
            expect(screen.getByText('As of 2:35 PM')).toBeInTheDocument();

            // Other cards stay loaded and usable
            expect(screen.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
            expect(screen.getByTestId('students-card')).toBeInTheDocument();
            expect(screen.getByTestId('tutor-roster-card')).toBeInTheDocument();
            expect(screen.getByRole('heading', { level: 2, name: '37 sessions tutored so far' })).toBeInTheDocument();

            // Try again action with no icon
            const tryAgainBtn = within(sessionCard).getByRole('button', { name: 'Try again' });
            expect(tryAgainBtn).toBeInTheDocument();
            expect(tryAgainBtn.querySelector('svg, .plus-icon')).toBeNull();

            await user.click(tryAgainBtn);
            expect(onRetry).toHaveBeenCalledWith('sessions');
        }, 15000);

        it('the plain tutor still shows no lead pieces', async () => {
            render(<HomePage />);

            expect(screen.getByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();

            // Plain tutor session card has no "You lead"
            const sessionCard = screen.getByTestId('next-session-card');
            expect(within(sessionCard).queryByTestId('you-lead-tag')).toBeNull();
            expect(within(sessionCard).queryByText('You lead')).toBeNull();

            // Plain tutor has no Tutor roster card
            expect(screen.queryByTestId('tutor-roster-card')).toBeNull();
            expect(screen.queryByRole('heading', { level: 2, name: 'Tutor roster' })).toBeNull();
        }, 15000);

        it('an account with role "Lead" and no isLead renders the plain tutor Home', async () => {
            render(<HomePage account={{ id: 'maya-lead', name: 'Maya R.', role: 'Lead' }} />);

            // Plain tutor session card has no "You lead"
            const sessionCard = screen.getByTestId('next-session-card');
            expect(within(sessionCard).queryByTestId('you-lead-tag')).toBeNull();
            expect(within(sessionCard).queryByText('You lead')).toBeNull();

            // Plain tutor has no Tutor roster card
            expect(screen.queryByTestId('tutor-roster-card')).toBeNull();
            expect(screen.queryByRole('heading', { level: 2, name: 'Tutor roster' })).toBeNull();

            // Plain tutor has To do tabs
            expect(screen.getByRole('tab', { name: /All/ })).toBeInTheDocument();
        }, 15000);

        it('an account with role "Lead tutor" and no isLead renders the plain tutor Home', async () => {
            render(<HomePage account={{ id: 'maya-lead', name: 'Maya R.', role: 'Lead tutor' }} />);

            const sessionCard = screen.getByTestId('next-session-card');
            expect(within(sessionCard).queryByTestId('you-lead-tag')).toBeNull();
            expect(screen.queryByTestId('tutor-roster-card')).toBeNull();
            expect(screen.getByRole('tab', { name: /All/ })).toBeInTheDocument();
        }, 15000);

        it('derives countdown from injected now in lead mode', async () => {
            render(<HomePage isLead now={NOW_LIVE} />);
            const sessionCard = screen.getByTestId('next-session-card');
            expect(within(sessionCard).getByTestId('countdown')).toHaveTextContent('34 min left');
            expect(within(sessionCard).getByTestId('you-lead-tag')).toHaveTextContent('You lead');
        }, 15000);

        it('ToDo with hasTabs={false} ignores any activeFilter and shows all items', () => {
            const items = [
                { id: 'item-1', title: 'Open Lesson', status: 'todo' },
                { id: 'item-2', title: 'Done Lesson', status: 'done' },
            ];
            render(<ToDoSection items={items} hasTabs={false} activeFilter="todo" />);
            expect(screen.getByText('Open Lesson')).toBeInTheDocument();
            expect(screen.getByText('Done Lesson')).toBeInTheDocument();
        });
    });
});
