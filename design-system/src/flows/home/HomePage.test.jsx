import React, { useState } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { HomePageBody } from './HomePage.jsx';
import TodayCard from './TodayCard.jsx';
import {
    DEFAULT_NOW,
    HOME_SESSION_DEFAULT,
    HOME_SESSION_TWO_SESSIONS,
    NOW_ENDED,
    NOW_ENDING_SOON,
    NOW_LIVE,
    NOW_STARTING_NOW,
    NOW_STARTS_SOON,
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
        it('renders Open session by default (> 15 min before session start)', () => {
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
            expect(screen.getByText('3:30 to 4:30')).toBeInTheDocument();

            const openBtn = screen.getByRole('button', { name: 'Open session' });
            expect(openBtn).toBeInTheDocument();
            expect(openBtn).toHaveClass('plus-btn--primary');
            expect(screen.queryByRole('button', { name: 'Join Zoom' })).toBeNull();
        });

        it('renders Join Zoom as primary action from 15 minutes before start (Starts soon)', () => {
            const onJoin = vi.fn();
            render(
                <HomePageBody
                    now={NOW_STARTS_SOON}
                    session={HOME_SESSION_DEFAULT}
                    onJoinZoom={onJoin}
                />
            );

            expect(screen.getByTestId('countdown')).toHaveTextContent('in 12 min');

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
            expect(screen.getByText('3:30 to 4:30')).toBeInTheDocument();

            // Click Alvarez pill
            const alvarezBtn = screen.getByRole('button', { name: 'Alvarez' });
            await user.click(alvarezBtn);

            expect(onSelect).toHaveBeenCalledWith('alvarez', expect.objectContaining({ id: 'alvarez', teacher: 'Alvarez' }));

            // Card details now follow Alvarez
            expect(screen.getByText('Lincoln Middle, Alvarez')).toBeInTheDocument();
            expect(screen.getByText('1:40 to 2:40')).toBeInTheDocument();
        });

        it('respects controlled selectedSessionId prop', async () => {
            const ControlledWrapper = () => {
                const [selectedId, setSelectedId] = useState('whitaker');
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
    });

    describe('Next 5 days tiles', () => {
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
            expect(todayTile).toHaveTextContent('3:30');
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
        it('renders the 8 am to 5 pm timeline with Now marker and session block', () => {
            const { container } = render(
                <TodayCard
                    now={DEFAULT_NOW}
                    session={HOME_SESSION_DEFAULT}
                />
            );

            const timeline = container.querySelector('[data-testid="day-timeline"]');
            expect(timeline).toBeInTheDocument();

            // Hour labels
            for (const hour of ['8 am', '9 am', '10 am', '11 am', '12 pm', '1 pm', '2 pm', '3 pm', '4 pm', '5 pm']) {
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
});
