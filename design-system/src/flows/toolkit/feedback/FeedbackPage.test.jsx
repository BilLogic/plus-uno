import React from 'react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { heard } from '@/lib/heard';
import FeedbackPage, { FeedbackItem, FeedbackPageBody, FeedbackStreak } from './FeedbackPage.jsx';
import { FEEDBACK_ITEMS } from './fixtures.js';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

const group = (name) => screen.getByRole('region', { name });

/** An item's row: the button inside its heading, named by everything the closed row says. */
const itemRow = (text) => screen.getByRole('button', { name: new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) });

const SELF_TALK = 'Next time a student says “I’m bad at this,” ask what they already got right before you move on.';
const FIRST_STEP = 'Plan one step to name when a student says “I can’t do this.”';
const GREETED = 'You greeted Kiera by name, as we suggested last time.';

describe('FeedbackStreak', () => {
    it('current period headlines: N, 1, 0 on-time reflections', () => {
        const { rerender } = render(<FeedbackStreak count={6} sessions={[true, false, true, true, true, true, true, true]} />);
        expect(screen.getByRole('heading', { level: 2, name: 'You have 6 on-time reflections in a row' })).toBeInTheDocument();

        rerender(<FeedbackStreak count={1} sessions={[false, true]} />);
        expect(screen.getByRole('heading', { level: 2, name: 'Your latest reflection was on time' })).toBeInTheDocument();

        rerender(<FeedbackStreak count={0} sessions={[false, false]} />);
        expect(screen.getByRole('heading', { level: 2, name: 'No on-time reflections in a row yet' })).toBeInTheDocument();
    });

    it('earlier period headlines: N, 1, 0 on-time reflections', () => {
        const { rerender } = render(<FeedbackStreak isEarlier count={4} sessions={[true, true, false, true, true, true, true]} />);
        expect(screen.getByRole('heading', { level: 2, name: 'You ended with 4 on-time reflections in a row' })).toBeInTheDocument();

        rerender(<FeedbackStreak isEarlier count={1} sessions={[false, true]} />);
        expect(screen.getByRole('heading', { level: 2, name: 'Your last reflection was on time' })).toBeInTheDocument();

        rerender(<FeedbackStreak isEarlier count={0} sessions={[false, false]} />);
        expect(screen.getByRole('heading', { level: 2, name: 'You ended without an on-time reflection' })).toBeInTheDocument();
    });
});

describe('FeedbackItem', () => {
    it('mounting with an item already rated does not move focus', () => {
        render(<FeedbackItem item={FEEDBACK_ITEMS.selfTalk} ratedAs="helpful" />);
        expect(document.body).toHaveFocus();
    });
});

describe('FeedbackPageBody', () => {
    describe('the current period', () => {
        it('opens on the period, the streak and the two lists, every item closed', () => {
            render(<FeedbackPageBody />);

            expect(screen.getByRole('heading', { level: 1, name: 'Feedback' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: /^Period: / })).toHaveTextContent('Period: Nov 2 to 13');

            expect(screen.getByRole('heading', { level: 2, name: 'You have 6 on-time reflections in a row' })).toBeInTheDocument();
            expect(screen.getByRole('img', { name: '7 of 8 sessions had a reflection on time' })).toBeInTheDocument();
            expect(screen.getByText(/sessions · /)).toHaveTextContent('8 sessions · 7 reflections on time · you tried last time’s tip with Kiera');

            const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
            expect(headings).toEqual(['You have 6 on-time reflections in a row', 'Doing well', 'Try next', 'Milestones']);

            const well = within(group('Doing well')).getAllByRole('button');
            expect(well).toHaveLength(1);
            const tryNext = within(group('Try next')).getAllByRole('button');
            expect(tryNext).toHaveLength(2);
            for (const row of [...well, ...tryNext]) expect(row).toHaveAttribute('aria-expanded', 'false');
        });

        it('says who wrote each item: AI with its meter and approval, the supervisor with neither', () => {
            render(<FeedbackPageBody />);

            const ai = itemRow(SELF_TALK);
            expect(ai.closest('h3')).not.toBeNull();
            expect(ai).toHaveTextContent('Seen in 3 of 8 sessions');
            expect(within(ai).getByRole('img', { name: 'Seen in 3 of 8 sessions this period' })).toBeInTheDocument();
            expect(ai).toHaveTextContent('AI');
            expect(ai.querySelector('.plus-tag .fa-robot'), 'the AI is an agent').toBeInTheDocument();
            expect(within(ai).getByRole('img', { name: 'Approved by Sam R.' })).toBeInTheDocument();

            const supervisor = itemRow(FIRST_STEP);
            expect(supervisor).toHaveTextContent('Sam R.');
            expect(supervisor).not.toHaveTextContent(/sessions/);
            expect(within(supervisor).queryByRole('img', { name: /Approved/ })).toBeNull();

            const greetedRow = itemRow(GREETED);
            expect(greetedRow).toHaveTextContent('Missed in 2 of 7 last period');
            expect(within(greetedRow).queryByTestId('feedback-item-meter-bar')).toBeNull();
            expect(within(ai).getByTestId('feedback-item-meter-bar')).toBeInTheDocument();
        });
    });

    describe('an AI item', () => {
        it('opens to why it matters, the excerpt, the rating and Learn more, with no Reply', async () => {
            const user = userEvent.setup();
            render(<FeedbackPageBody />);

            await user.click(itemRow(SELF_TALK));
            expect(itemRow(SELF_TALK)).toHaveAttribute('aria-expanded', 'true');

            const body = screen.getByRole('region', { name: new RegExp(`^${SELF_TALK.slice(0, 20)}`) });
            expect(within(body).getByText('Negative self-talk is easy to miss in the moment. Naming one thing that went right gives the student somewhere to start.')).toBeInTheDocument();
            expect(within(body).getByText('Omar · Mon, Nov 2 · 2:31 PM')).toBeInTheDocument();
            expect(within(body).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
                'Omar: “I got the first one.”',
                'Omar: Flagged: “I’m just bad at ratios.”',
                'You: Flagged: “It’s okay, let’s do the next one.”',
                'Omar: “Okay.”',
            ]);
            const rating = within(body).getByRole('group', { name: 'Rate this item' });
            expect(within(rating).getAllByRole('button')).toHaveLength(3);
            for (const name of ['Helpful', 'Not helpful', 'Inaccurate']) expect(within(rating).getByRole('button', { name })).toHaveAttribute('aria-pressed', 'false');
            expect(within(body).queryByRole('button', { name: 'Submit rating' })).toBeNull();
            expect(within(body).getByText('Learn more')).toBeInTheDocument();
            expect(within(body).getByRole('button', { name: 'Lesson · Responding to Negative Self-Talk · 15 min' })).toBeInTheDocument();
            expect(within(body).getByRole('button', { name: 'Clip · How Maya did it · 0:42' })).toBeInTheDocument();
            expect(within(body).queryByRole('button', { name: 'Reply' })).toBeNull();
        });

        it('folds to a Rated Helpful tag on Helpful, which asks nothing, and puts focus on the row', async () => {
            const user = userEvent.setup();
            const onRate = vi.fn();
            render(<FeedbackPageBody onRate={onRate} />);

            await user.click(itemRow(SELF_TALK));
            await user.click(screen.getByRole('button', { name: 'Helpful' }));

            expect(onRate).toHaveBeenCalledWith(expect.objectContaining({ id: 'self-talk' }), { rating: 'helpful' });
            expect(itemRow(SELF_TALK)).toHaveAttribute('aria-expanded', 'false');
            expect(itemRow(SELF_TALK)).toHaveTextContent('Rated Helpful');
            expect(itemRow(SELF_TALK)).toHaveFocus();
        });

        it('asks what would have helped after Not helpful, and folds to its tag on Send', async () => {
            const user = userEvent.setup();
            const onRate = vi.fn();
            render(<FeedbackPageBody onRate={onRate} />);

            await user.click(itemRow(SELF_TALK));
            await user.click(screen.getByRole('button', { name: 'Not helpful' }));
            const field = screen.getByRole('textbox', { name: /^What would have helped\?/ });
            expect(field).toHaveFocus();
            expect(onRate).not.toHaveBeenCalled();
            expect(itemRow(SELF_TALK)).toHaveAttribute('aria-expanded', 'true');

            await user.type(field, 'Show me the words to use');
            await user.click(screen.getByRole('button', { name: 'Send' }));
            expect(onRate).toHaveBeenCalledWith(expect.objectContaining({ id: 'self-talk' }), { rating: 'not-helpful', comment: 'Show me the words to use' });
            expect(itemRow(SELF_TALK)).toHaveAttribute('aria-expanded', 'false');
            expect(itemRow(SELF_TALK)).toHaveTextContent('Rated Not helpful');
            expect(itemRow(SELF_TALK)).toHaveFocus();
        });

        it('keeps the rating in the row until it has closed, so the row does not jump', async () => {
            const user = userEvent.setup();
            render(<FeedbackPageBody />);
            await user.click(itemRow(SELF_TALK));
            await user.click(screen.getByRole('button', { name: 'Helpful' }));
            expect(document.querySelector('.plus-feedback-rating')).not.toBeNull();
            await waitFor(() => expect(document.querySelector('.plus-feedback-rating')).toBeNull());
        });

        it('asks what is inaccurate after Inaccurate, and sends with the field left empty', async () => {
            const user = userEvent.setup();
            const onRate = vi.fn();
            render(<FeedbackPageBody onRate={onRate} />);

            await user.click(itemRow(SELF_TALK));
            await user.click(screen.getByRole('button', { name: 'Inaccurate' }));
            expect(screen.getByRole('textbox', { name: /^What is inaccurate\?/ })).toBeInTheDocument();
            await user.click(screen.getByRole('button', { name: 'Send' }));
            expect(onRate).toHaveBeenCalledWith(expect.objectContaining({ id: 'self-talk' }), { rating: 'inaccurate', comment: '' });
            expect(itemRow(SELF_TALK)).toHaveTextContent('Rated Inaccurate');
        });

        it('fills a Try next meter with the warning background', () => {
            render(<FeedbackPageBody />);
            const segments = within(itemRow(SELF_TALK)).getByTestId('feedback-item-meter-bar').children;
            expect(segments[0].style.background).toBe('var(--chart-warning)');
            expect(segments[7].style.background).toBe('var(--ds-background-neutral-hovered)');
        });

        it('keeps one item open at a time', async () => {
            const user = userEvent.setup();
            render(<FeedbackPageBody />);

            await user.click(itemRow(SELF_TALK));
            await user.click(itemRow(GREETED));
            expect(itemRow(GREETED)).toHaveAttribute('aria-expanded', 'true');
            expect(itemRow(SELF_TALK)).toHaveAttribute('aria-expanded', 'false');
        });
    });

    describe('a supervisor item', () => {
        it('opens to the note and a Reply, with no rating', async () => {
            const user = userEvent.setup();
            render(<FeedbackPageBody />);

            await user.click(itemRow(FIRST_STEP));
            const body = screen.getByRole('region', { name: /^Plan one step/ });
            expect(within(body).getByText('Naming a small first step gives the student something to start with. Get ready will remind you before your next session.')).toBeInTheDocument();
            const note = within(body).getByRole('article');
            expect(note).toHaveTextContent('Sam R.');
            expect(note).toHaveTextContent('Mon, Nov 16');
            expect(note).toHaveTextContent('Try this with Kiera first. You already know how she sounds when she is stuck.');
            expect(within(body).queryByRole('group', { name: 'Rate this item' })).toBeNull();
            expect(within(body).getByRole('button', { name: 'Reply' })).toBeInTheDocument();
        });

        it('sends a reply into the thread under the note, or cancels it, handing focus back to Reply', async () => {
            const user = userEvent.setup();
            const onReply = vi.fn();
            render(<FeedbackPageBody onReply={onReply} />);

            await user.click(itemRow(FIRST_STEP));
            await user.click(screen.getByRole('button', { name: 'Reply' }));
            const field = screen.getByRole('textbox', { name: 'Reply to Sam R.' });
            expect(field).toHaveFocus();
            expect(screen.getByText('Reply to Sam R.')).toBeVisible();
            await user.type(field, 'Not today');
            await user.click(screen.getByRole('button', { name: 'Cancel' }));
            expect(screen.queryByRole('textbox', { name: 'Reply to Sam R.' })).toBeNull();
            expect(onReply).not.toHaveBeenCalled();
            expect(screen.getByRole('button', { name: 'Reply' })).toHaveFocus();

            await user.click(screen.getByRole('button', { name: 'Reply' }));
            await user.type(screen.getByRole('textbox', { name: 'Reply to Sam R.' }), 'Will do. I have it on my Get ready list.');
            await user.click(screen.getByRole('button', { name: 'Send reply' }));

            expect(onReply).toHaveBeenCalledWith(expect.objectContaining({ id: 'first-step' }), 'Will do. I have it on my Get ready list.');
            const thread = screen.getAllByRole('article');
            expect(thread).toHaveLength(2);
            expect(thread[1]).toHaveTextContent('Jordan Diaz');
            expect(thread[1]).toHaveTextContent('Will do. I have it on my Get ready list.');
            expect(screen.queryByRole('textbox', { name: 'Reply to Sam R.' })).toBeNull();
            expect(screen.getByRole('button', { name: 'Reply' })).toHaveFocus();
        });

        it('keeps Send reply enabled; pressed empty, it marks the field, says what to do and moves focus there', async () => {
            const user = userEvent.setup();
            const onReply = vi.fn();
            render(<FeedbackPageBody onReply={onReply} />);

            await user.click(itemRow(FIRST_STEP));
            await user.click(screen.getByRole('button', { name: 'Reply' }));
            const send = screen.getByRole('button', { name: 'Send reply' });
            expect(send).toBeEnabled();
            await user.click(send);

            const field = screen.getByRole('textbox', { name: 'Reply to Sam R.' });
            expect(onReply).not.toHaveBeenCalled();
            expect(field).toHaveAttribute('aria-invalid', 'true');
            expect(field).toHaveAccessibleDescription('Enter a reply');
            expect(field).toHaveFocus();

            await user.type(field, 'On it');
            expect(field).not.toHaveAttribute('aria-invalid', 'true');
        });

        it('announces the reply sent, and the same reply again', async () => {
            const user = userEvent.setup();
            render(<FeedbackPageBody />);

            await user.click(itemRow(FIRST_STEP));
            const reply = async () => {
                await user.click(screen.getByRole('button', { name: 'Reply' }));
                await user.type(screen.getByRole('textbox', { name: 'Reply to Sam R.' }), 'Will do.');
                await user.click(screen.getByRole('button', { name: 'Send reply' }));
            };
            await reply();
            await waitFor(() => expect(heard()).toBe('Will do.'));
            const announced = vi.fn();
            const observer = new MutationObserver(() => announced(heard()));
            observer.observe(document.querySelector('[data-ui-sdk-announcer][aria-live="polite"]'), { childList: true });
            await reply();
            await waitFor(() => expect(announced).toHaveBeenLastCalledWith('Will do.'));
            observer.disconnect();
        });
    });

    describe('the Period select', () => {
        it('shows an earlier period when the tutor picks it', async () => {
            const user = userEvent.setup();
            const onPeriodChange = vi.fn();
            render(<FeedbackPageBody onPeriodChange={onPeriodChange} />);

            await user.click(screen.getByRole('button', { name: /^Period: / }));
            await user.click(await screen.findByRole('option', { name: 'Oct 19 to 30' }));

            expect(onPeriodChange).toHaveBeenCalledWith('oct-19');
            expect(screen.getByRole('button', { name: /^Period: / })).toHaveTextContent('Period: Oct 19 to 30');
            expect(screen.getByRole('heading', { level: 2, name: 'You ended with 4 on-time reflections in a row' })).toBeInTheDocument();
            expect(screen.getByText(/sessions · /)).toHaveTextContent('7 sessions · 6 reflections on time');
            expect(screen.getByText(/sessions · /)).not.toHaveTextContent('tip');
        });
    });

    describe('drawn states', () => {
        it('earlier: Oct 19 to 30 with one AI item to try and two from the supervisor', () => {
            render(<FeedbackPageBody state="earlier" />);
            expect(screen.getByRole('button', { name: /^Period: / })).toHaveTextContent('Period: Oct 19 to 30');
            expect(within(group('Try next')).getAllByRole('button').map((b) => b.textContent)).toEqual([
                expect.stringMatching(/^Greet each student by name when they join\.Seen in 2 of 7 sessionsAI/),
            ]);
            expect(within(group('Doing well')).getAllByRole('button').map((b) => b.textContent)).toEqual([
                expect.stringMatching(/^You asked students to explain their steps\.\s*SSam R\./),
                expect.stringMatching(/^You checked in with every student within 5 minutes\.\s*SSam R\./),
            ]);
        });

        it('new: explains when feedback arrives and shows example items, with no period, streak or rating', async () => {
            const user = userEvent.setup();
            render(<FeedbackPageBody state="new" />);
            expect(screen.getByRole('heading', { level: 2, name: 'Your first feedback arrives after your first two weeks of sessions' })).toBeInTheDocument();
            expect(screen.getByText('Here is an example of what it will look like.')).toBeInTheDocument();
            expect(screen.queryByRole('button', { name: /^Period: / })).toBeNull();
            expect(screen.queryByText(/streak/)).toBeNull();

            const example = itemRow('Next time, try asking the student to walk you through their work before you move on.');
            expect(example).toHaveTextContent('Seen in 3 of 8 sessions');
            expect(example).not.toHaveTextContent(', example');
            expect(example).toHaveTextContent('Example');
            expect(within(example).queryByRole('img', { name: /Approved/ })).toBeNull();

            const greetedExample = itemRow('You greeted students by name.');
            expect(greetedExample).toHaveTextContent('Seen in 6 of 8 sessions');
            expect(within(greetedExample).queryByTestId('feedback-item-meter-bar')).toBeNull();
            expect(within(example).getByTestId('feedback-item-meter-bar')).toBeInTheDocument();

            await user.click(example);
            expect(screen.getByText('This is an example, not about your sessions.')).toBeInTheDocument();
            expect(screen.queryByRole('group', { name: 'Rate this item' })).toBeNull();
        });

        it('no recordings: the supervisor’s items only, the first step open on its note, and no tip tried', () => {
            render(<FeedbackPageBody state="noRecordings" />);
            expect(screen.getByText(/sessions · /)).toHaveTextContent('8 sessions · 7 reflections on time');
            expect(screen.getByText(/sessions · /)).not.toHaveTextContent('tip');
            expect(screen.queryByText('AI')).toBeNull();
            expect(itemRow(FIRST_STEP)).toHaveAttribute('aria-expanded', 'true');
            expect(screen.getByRole('article')).toHaveTextContent('Try this with Kiera first.');
            expect(within(group('Doing well')).getAllByRole('button')).toHaveLength(2);
        });

        it('loading: says so and holds the shapes, with the period select kept', () => {
            render(<FeedbackPageBody state="loading" />);
            expect(screen.getByRole('status')).toHaveTextContent('Loading feedback…');
            expect(screen.getByRole('button', { name: /^Period: / })).toHaveTextContent('Period: Nov 2 to 13');
            expect(screen.queryByRole('region', { name: 'Doing well' })).toBeNull();
        });

        it('loading: row skeletons are full width (100%)', () => {
            const { container } = render(<FeedbackPageBody state="loading" />);
            const busy = container.querySelector('[aria-busy="true"]');
            const rowSkeletons = busy.querySelectorAll('.plus-skeleton--rect');
            expect(rowSkeletons).toHaveLength(3);
            for (const skeleton of rowSkeletons) {
                expect(skeleton.style.getPropertyValue('--plus-skeleton-width')).toBe('100%');
            }
        });

        it('works alone, holding its own ratings across period switches without moving focus on remount', async () => {
            const user = userEvent.setup();
            render(<FeedbackPageBody />);

            await user.click(itemRow(SELF_TALK));
            await user.click(screen.getByRole('button', { name: 'Helpful' }));
            expect(itemRow(SELF_TALK)).toHaveTextContent('Rated Helpful');
            expect(itemRow(SELF_TALK)).toHaveFocus();

            await user.click(screen.getByRole('button', { name: /^Period: / }));
            await user.click(await screen.findByRole('option', { name: 'Oct 19 to 30' }));

            await user.click(screen.getByRole('button', { name: /^Period: / }));
            await user.click(await screen.findByRole('option', { name: 'Nov 2 to 13' }));

            expect(itemRow(SELF_TALK)).toHaveTextContent('Rated Helpful');
            expect(itemRow(SELF_TALK)).not.toHaveFocus();
        });

        it('controlled ratings: does not update internal state when onRate fires without parent update', async () => {
            const user = userEvent.setup();
            const onRate = vi.fn();
            render(<FeedbackPageBody ratings={{}} onRate={onRate} />);

            await user.click(itemRow(SELF_TALK));
            await user.click(screen.getByRole('button', { name: 'Helpful' }));
            expect(onRate).toHaveBeenCalled();
            expect(itemRow(SELF_TALK)).not.toHaveTextContent('Rated Helpful');
        });

        it('error: says the feedback did not load and offers Try again', async () => {
            const user = userEvent.setup();
            const onRetry = vi.fn();
            render(<FeedbackPageBody state="error" onRetry={onRetry} />);
            const alert = screen.getByRole('alert');
            expect(within(alert).getByRole('heading', { level: 2, name: 'Your feedback didn’t load' })).toBeInTheDocument();
            expect(alert).toHaveTextContent('Check your connection, then try again.');
            await user.click(within(alert).getByRole('button', { name: 'Try again' }));
            expect(onRetry).toHaveBeenCalledTimes(1);
            expect(screen.queryByRole('region', { name: 'Doing well' })).toBeNull();
        });
    });
});

describe('FeedbackPage', () => {
    const feedbackRow = () => within(screen.getByRole('navigation', { name: 'Main' })).getAllByText('Feedback')[0].closest('a, button');

    it('sits in the Frame with the Feedback row selected, counting the AI items still to rate', () => {
        render(<FeedbackPage />);
        expect(feedbackRow()).toHaveAttribute('aria-current', 'page');
        expect(feedbackRow()).toHaveTextContent(/^Feedback, 2/);
    });

    it('shows the current period’s count whatever period the page shows: 2 for earlier, none with no recordings', () => {
        render(<FeedbackPage state="earlier" />);
        expect(feedbackRow()).toHaveTextContent(/^Feedback, 2/);
        expect(feedbackRow()).toHaveTextContent('2 unseen feedback items');
        cleanup();
        render(<FeedbackPage state="noRecordings" />);
        expect(feedbackRow()).not.toHaveTextContent(/\d/);
    });

    it('decreases the sidebar feedback count when an item is rated and removes it at 0', async () => {
        const user = userEvent.setup();
        render(<FeedbackPage />);
        expect(feedbackRow()).toHaveTextContent(/^Feedback, 2/);

        // Rate first item
        await user.click(itemRow(SELF_TALK));
        await user.click(screen.getByRole('button', { name: 'Helpful' }));
        expect(feedbackRow()).toHaveTextContent(/^Feedback, 1/);
        expect(feedbackRow()).toHaveTextContent('1 unseen feedback item');

        // Rate second item
        await user.click(itemRow(GREETED));
        await user.click(screen.getByRole('button', { name: 'Helpful' }));
        expect(feedbackRow()).not.toHaveTextContent(/\d/);
    });

    it('keeps ratings and agreement between sidebar count and rating tags across period switching', async () => {
        const user = userEvent.setup();
        render(<FeedbackPage />);
        expect(feedbackRow()).toHaveTextContent(/^Feedback, 2/);

        // Rate SELF_TALK in current period
        await user.click(itemRow(SELF_TALK));
        await user.click(screen.getByRole('button', { name: 'Helpful' }));
        expect(itemRow(SELF_TALK)).toHaveTextContent('Rated Helpful');
        expect(feedbackRow()).toHaveTextContent(/^Feedback, 1/);

        // Switch to earlier period
        await user.click(screen.getByRole('button', { name: /^Period: / }));
        await user.click(await screen.findByRole('option', { name: 'Oct 19 to 30' }));
        // Sidebar count is for the current period, whatever period the page shows
        expect(feedbackRow()).toHaveTextContent(/^Feedback, 1/);

        // Switch back to current period
        await user.click(screen.getByRole('button', { name: /^Period: / }));
        await user.click(await screen.findByRole('option', { name: 'Nov 2 to 13' }));

        // Item still shows its rating tag and is not ratable again
        const ratedItem = itemRow(SELF_TALK);
        expect(ratedItem).toHaveTextContent('Rated Helpful');
        await user.click(ratedItem);
        expect(screen.queryByRole('group', { name: 'Rate this item' })).toBeNull();
        expect(feedbackRow()).toHaveTextContent(/^Feedback, 1/);
    });

    it('drops the count for a new tutor, whose example items are not rated', () => {
        render(<FeedbackPage state="new" />);
        expect(feedbackRow()).not.toHaveTextContent(/\d/);
    });

    it('holds its own state and ignores any ratings prop passed to it', () => {
        render(<FeedbackPage ratings={{ 'self-talk': 'helpful' }} />);
        expect(feedbackRow()).toHaveTextContent(/^Feedback, 2/);
        expect(within(group('Try next')).getByRole('button', { name: new RegExp(`^${SELF_TALK.slice(0, 20)}`) })).not.toHaveTextContent('Rated Helpful');
    });
});
