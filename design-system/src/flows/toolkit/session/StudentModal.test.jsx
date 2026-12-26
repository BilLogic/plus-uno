import React, { useState } from 'react';
import { act, cleanup, fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { heard } from '@/lib/heard';
import { GOAL_WEEKS, PEAK_ROSTER, PRE_SESSION_ROSTER, SESSIONS_LEFT, STUDENT_GOALS, STUDENT_NOTES, STUDENT_TIPS, TODAYS_SESSIONS } from '../fixtures.js';
import StudentModal, { NOTE_MAX, NOTE_SAVE_AFTER_MS, NOTE_SAVED_FOR_MS, goalChartOf, goalHistoryOf } from './StudentModal.jsx';

/**
 * The student pop-up on jsdom: one Modal with Tips and notes and Goals, the
 * All notes view in the same Modal, and Today's note saving as the tutor
 * types, on fake timers.
 */
const student = (id) => PRE_SESSION_ROSTER.find((s) => s.id === id);
const IRIS = student('iris-calloway');
const WREN = student('wren-haddad');

/**
 * The pop-up open on a student, holding the note, the finished goal check-in
 * and the share message's Don't show again as its host does.
 */
const Harness = ({ who = IRIS, initialNote = '', onFinishCheckin, goals: givenGoals, ...props }) => {
    const [note, setNote] = useState(initialNote);
    const [checked, setChecked] = useState(null);
    const [shareHidden, setShareHidden] = useState(false);
    const goals = givenGoals ?? STUDENT_GOALS[who.id];
    return (
        <div style={{ position: 'relative', blockSize: '100vh' }}>
            <StudentModal
                show
                student={checked ? { ...who, goalStatus: 'Checked' } : who}
                sessionsLeft={SESSIONS_LEFT[who.id]}
                tips={STUDENT_TIPS[who.id] ?? []}
                notes={STUDENT_NOTES[who.id] ?? []}
                goals={goals && checked ? { ...goals, ...checked } : goals}
                note={note}
                onNoteChange={setNote}
                shareHidden={shareHidden}
                onHideShare={() => setShareHidden(true)}
                onFinishCheckin={async (id, result) => {
                    await onFinishCheckin?.(id, result);
                    setChecked(result);
                }}
                {...props}
            />
        </div>
    );
};

const field = () => screen.getByRole('textbox', { name: 'Today’s note' });
/** Lets the save's promise settle under fake timers. */
const settle = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Toolkit › Session view › Student pop-up', () => {
    it('refuses an agent Finish goal check-in, and leaves the steps before it free', async () => {
        const onFinishCheckin = vi.fn();
        render(<Harness who={student('tobias-lindqvist') ?? IRIS} onFinishCheckin={onFinishCheckin} />);
        const agent = createAgent();
        const press = (text) => agent.act({ steps: [{ ref: text, action: 'press' }] });
        fireEvent.click(screen.getByRole('tab', { name: 'Goals' }));
        fireEvent.click(screen.getByRole('button', { name: 'Start goal check-in' }));
        for (let step = 0; step < 3 && screen.queryByRole('button', { name: 'Next' }); step += 1) {
            expect((await press('Next')).ok).toBe(true);
        }
        const result = await press('Finish goal check-in');
        expect(JSON.stringify(result)).toContain('Needs a person: \\"Saves goals for');
        expect(onFinishCheckin).not.toHaveBeenCalled();
    });

    it('opens on Tips and notes with the student\'s name, goal status and sessions left', () => {
        render(<Harness />);
        const dialog = screen.getByRole('dialog', { name: 'Iris Calloway' });
        // Named through the Modal's own ariaLabel, which a custom header needs.
        expect(dialog).toHaveAttribute('aria-label', 'Iris Calloway');
        expect(within(dialog).getByRole('heading', { level: 1, name: 'Iris Calloway' })).toBeInTheDocument();
        expect(within(dialog).getByText('Update due').closest('.plus-status')).toHaveClass('plus-status--warning');
        expect(within(dialog).getByText('3 sessions left')).toBeInTheDocument();
        expect(within(dialog).getByRole('tab', { name: 'Tips and notes' })).toHaveAttribute('aria-selected', 'true');
        expect(within(dialog).getByRole('tab', { name: 'Goals' })).toHaveAttribute('aria-selected', 'false');
        expect(within(dialog).getByRole('button', { name: 'Close' })).toBeInTheDocument();
        expect(within(dialog).getByRole('button', { name: 'More' })).toHaveAttribute('aria-haspopup', 'menu');
        expect(within(dialog).getByRole('button', { name: 'Start goal check-in' })).toBeInTheDocument();
    });

    it('focuses Today’s note on open, empty, with its placeholder and caption', async () => {
        render(<Harness />);
        await waitFor(() => expect(field()).toHaveFocus());
        expect(field()).toHaveValue('');
        expect(field()).toHaveAttribute('placeholder', 'Add notes about this student. They show up in your session reflection.');
        expect(field()).toHaveAttribute('rows', '3');
        expect(screen.getByText('Rough is fine. Fellow tutors and supervisors see it, with your name, once you submit your reflection.'), 'who reads it, before anything is typed').toBeInTheDocument();
        expect(screen.getByText('Notes save as you type')).toBeInTheDocument();
    });

    it('sums up the tips, says who sees them in a tooltip, and groups them Try, Watch, Avoid', () => {
        render(<Harness />);
        expect(screen.getByText('AI summary of 14 notes from 5 tutors · Updated Nov 12')).toBeInTheDocument();
        const who = screen.getByRole('button', { name: 'Who sees this' });
        expect(who).toHaveAccessibleDescription('Fellow tutors and supervisors can read tips and notes.');
        expect(screen.queryByText(/Only tutors/)).toBeNull();
        const tipsSection = screen.getByTestId('student-popup-tips');
        const rows = within(tipsSection).getAllByRole('button', { expanded: false }).filter((b) => b.closest('.plus-accordion'));
        expect(rows.map((b) => b.textContent)).toEqual([
            'TryHave her explain 3×2 as adding 2 three times',
            'WatchCheck in when she starts filming',
            'AvoidLooking it up before she tries',
        ]);
        expect(screen.queryByText('Was this tip helpful?')).toBeNull();
    });

    it('opens a tip to its reason and a confidence tag whose tooltip names the evidence', async () => {
        const user = userEvent.setup();
        render(<Harness />);
        await user.click(screen.getByRole('button', { name: /^Avoid\s?Looking it up/ }));
        expect(screen.getByText(/When she looks an answer up first/)).toBeInTheDocument();
        const tag = screen.getByText('High confidence');
        expect(tag.closest('[tabindex="0"]')).toHaveAccessibleDescription('4 tutors, 8 sessions · last seen Nov 9');
    });

    it('reads confidence from tutors and sessions: High at 3 and 5, Medium at 2 and 3, else Low', async () => {
        const user = userEvent.setup();
        render(<Harness who={student('mateo-brandt')} initialOpenTips={['0', '1', '2']} />);
        await user.click(screen.getByRole('tab', { name: 'Tips and notes' }));
        expect(screen.getByText('High confidence')).toBeInTheDocument();
        expect(screen.getByText('Low confidence')).toBeInTheDocument();
        expect(screen.getByText('Medium confidence')).toBeInTheDocument();
    });

    it('shows topics for a first conversation and hides See all notes for a student with no notes yet', () => {
        render(<Harness who={WREN} />);
        expect(screen.getByRole('heading', { name: 'First time with Wren' })).toBeInTheDocument();
        expect(screen.queryByText('No tips yet')).toBeNull();
        expect(screen.getByRole('button', { name: 'Who sees this' })).toBeInTheDocument();
        expect(screen.queryByText(/AI summary/)).toBeNull();
        expect(screen.queryByRole('button', { name: 'See all notes' })).toBeNull();
    });

    it('switches the same Modal to All notes, newest first, and Back returns', async () => {
        const user = userEvent.setup();
        render(<Harness />);
        await user.click(screen.getByRole('button', { name: 'See all notes' }));
        expect(screen.getAllByRole('dialog')).toHaveLength(1);
        expect(screen.getByRole('heading', { name: 'All notes' })).toBeInTheDocument();
        expect(screen.getByText('Every tutor’s notes about Iris, newest first. Fellow tutors and supervisors can read these notes and see who wrote them.')).toBeInTheDocument();
        expect(screen.queryByRole('tab')).toBeNull();
        const notes = screen.getAllByRole('article');
        expect(notes).toHaveLength(STUDENT_NOTES['iris-calloway'].length);
        expect(notes[0]).toHaveTextContent('YouNov 12Gets distracted at the start');
        expect(notes.at(-1)).toHaveTextContent('Oct 8');
        expect(screen.getByRole('button', { name: 'Back' })).toHaveFocus();

        await user.click(screen.getByRole('button', { name: 'Back' }));
        expect(screen.getByRole('tab', { name: 'Tips and notes' })).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByRole('button', { name: 'See all notes' })).toHaveFocus();
    });

    describe('Goals', () => {
        const goalsTab = async (user) => {
            await user.click(screen.getByRole('tab', { name: 'Goals' }));
            return screen.getByRole('tabpanel');
        };
        const section = (panel, name) => within(panel).getByRole('heading', { level: 2, name }).closest('section');

        it('shows this week’s effort and progress goals, the weekly history in a table, and no reward tag', async () => {
            const user = userEvent.setup();
            render(<Harness />);
            const panel = await goalsTab(user);
            expect(section(panel, 'Effort')).toHaveTextContent('Goal this week: 25 min');
            expect(section(panel, 'Progress')).toHaveTextContent('Goal this week: 2 skills');
            const table = within(panel).getByRole('table', { name: 'Goal history: achieved and target each week' });
            const rows = within(table).getAllByRole('row').map((row) => [...row.children].map((cell) => cell.textContent));
            expect(rows).toEqual([
                ['Week', 'Effort', 'Progress'],
                ['Nov 3–9', '15 of 40 min', '3 of 3 skills'],
                ['Nov 10–16', '20 of 40 min', '2 of 3 skills'],
                ['Nov 17–23 (so far)', '14 of 25 min', '1 of 2 skills'],
            ]);
            expect(within(panel).queryByText('Eligible for reward')).toBeNull();
        });

        it('says "No strategy set yet" for a student prompted for one who has none', async () => {
            const user = userEvent.setup();
            render(<Harness />);
            const panel = await goalsTab(user);
            expect(section(panel, 'Strategy')).toHaveTextContent('No strategy set yet');
        });

        it('has no Strategy section for a student not prompted for one', async () => {
            const user = userEvent.setup();
            render(<Harness who={student('tobias-kerr')} />);
            const panel = await goalsTab(user);
            expect(within(panel).queryByRole('heading', { name: 'Strategy' })).toBeNull();
            expect(section(panel, 'Effort')).toHaveTextContent('Goal this week: 40 min');
        });

        it('shows the empty state before a student’s first goals', async () => {
            const user = userEvent.setup();
            render(<Harness who={WREN} />);
            const panel = await goalsTab(user);
            expect(within(panel).getByText('No goals yet')).toBeInTheDocument();
            expect(within(panel).getByText('Goals show up here after Wren’s first goal check-in.')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Start goal check-in' })).toBeInTheDocument();
        });

        it('names each chart, so Effort and Progress can be told apart', async () => {
            const user = userEvent.setup();
            render(<Harness />);
            const panel = await goalsTab(user);
            expect(within(panel).getByRole('group', { name: 'Effort goal, each week' })).toBeInTheDocument();
            expect(within(panel).getByRole('group', { name: 'Progress goal, each week' })).toBeInTheDocument();
        });

        it('charts each week in its own units, upright, with "x of y" under it and a week over target above its line', () => {
            const tobias = goalChartOf('effort', goalHistoryOf(STUDENT_GOALS['tobias-kerr']));
            expect(tobias.data).toEqual([{ y: 40, target: 40 }, { y: 42, target: 40 }, { y: 31, target: 40 }]);
            expect(tobias.max, 'the scale reaches the largest value, so 42 of 40 stands over its line').toBe(42);
            expect(tobias.categories).toEqual(['Nov 3–9<br>40 of 40 min', 'Nov 10–16<br>42 of 40 min', 'Nov 17–23<br>so far<br>31 of 40 min']);
            expect(tobias.unit).toBe('min');
            const iris = goalChartOf('progress', goalHistoryOf(STUDENT_GOALS['iris-calloway']));
            expect(iris.max).toBe(3);
            expect(iris.unit).toBe('skills');
            expect(iris.categories.at(-1)).toBe('Nov 17–23<br>so far<br>1 of 2 skills');
        });

        it('labels only the known weeks when a history runs longer', () => {
            const long = { ...STUDENT_GOALS['iris-calloway'], past: { effort: [[1, 2], [3, 4], [5, 6], [15, 40], [20, 40]], progress: [[1, 1], [1, 1], [1, 1], [3, 3], [2, 3]] } };
            const weeks = goalHistoryOf(long);
            expect(weeks.map((w) => w.label)).toEqual(GOAL_WEEKS);
            expect(weeks[0].effort).toEqual([15, 40]);
        });

        it('quotes a plan the student wrote in their own words, as written', async () => {
            const user = userEvent.setup();
            const goals = { ...STUDENT_GOALS['iris-calloway'], strategy: { if: 'lose my worksheet', then: 'close everything except my math' } };
            render(<Harness goals={goals} />);
            const panel = await goalsTab(user);
            expect(section(panel, 'Strategy')).toHaveTextContent('“If I lose my worksheet, then I will close everything except my math.”');
        });

        it('gives every student whose row shows a goal status other than To set their goals', () => {
            for (const { id, name, goalStatus } of PEAK_ROSTER) {
                if (!['Check due', 'Update due', 'Checked'].includes(goalStatus)) continue;
                expect(STUDENT_GOALS[id]?.effort, `${name} (${goalStatus}) has goals`).toEqual(expect.any(Number));
            }
        });

        it('offers Edit goals, not Start goal check-in, once the student is checked', () => {
            render(<Harness who={student('mateo-brandt')} />);
            expect(screen.getByRole('button', { name: 'Edit goals' })).toBeInTheDocument();
            expect(screen.queryByRole('button', { name: 'Start goal check-in' })).toBeNull();
        });
    });

    describe('Goal check-in', () => {
        it('switches the same Modal to the check-in, named by the short name, with the share message', async () => {
            const user = userEvent.setup();
            render(<Harness />);
            await user.click(screen.getByRole('button', { name: 'Start goal check-in' }));
            expect(screen.getAllByRole('dialog')).toHaveLength(1);
            const dialog = screen.getByRole('dialog', { name: 'Iris C.' });
            expect(within(dialog).getByRole('heading', { level: 1, name: 'Iris C.' })).toBeInTheDocument();
            expect(within(dialog).queryByRole('tab')).toBeNull();
            expect(within(dialog).queryByText('Update due'), 'the student-safe view has no status tags').toBeNull();
            expect(within(dialog).getByText('Share your screen now. Iris can safely see this view.')).toBeInTheDocument();
            expect(within(dialog).getByRole('heading', { level: 2, name: 'How many skills will you finish each week?' })).toHaveFocus();
            expect(within(dialog).getByRole('button', { name: 'Back' })).toBeInTheDocument();
            expect(within(dialog).getByRole('button', { name: 'Next' })).toBeInTheDocument();
        });

        it('opens Edit goals as an editable update for a checked student whose goals were read back', async () => {
            const user = userEvent.setup();
            render(<Harness who={student('mateo-brandt')} />);
            await user.click(screen.getByRole('button', { name: 'Edit goals' }));
            const dialog = screen.getByRole('dialog', { name: 'Mateo B.' });
            expect(within(dialog).getByRole('textbox', { name: 'Progress goal, skills a week' })).toHaveValue('3');
            expect(within(dialog).getByRole('slider', { name: 'Progress goal' })).toBeInTheDocument();
        });

        it('turns a finished check cycle into an editable update on Edit goals', async () => {
            const user = userEvent.setup();
            render(<Harness who={student('tobias-kerr')} />);
            await user.click(screen.getByRole('button', { name: 'Start goal check-in' }));
            expect(screen.queryByRole('textbox')).toBeNull();
            await user.click(screen.getByRole('button', { name: 'Next' }));
            await user.click(screen.getByRole('button', { name: 'Finish goal check-in' }));
            await user.click(screen.getByRole('button', { name: 'Edit goals' }));
            expect(screen.getByRole('textbox', { name: 'Progress goal, skills a week' })).toHaveValue('3');
        });

        it('hides the share message for the pop-up with no host handler', async () => {
            const user = userEvent.setup();
            render(
                <div style={{ position: 'relative', blockSize: '100vh' }}>
                    <StudentModal show student={IRIS} goals={STUDENT_GOALS['iris-calloway']} onNoteChange={() => {}} />
                </div>,
            );
            await user.click(screen.getByRole('button', { name: 'Start goal check-in' }));
            await user.click(screen.getByRole('button', { name: "Don't show again" }));
            await user.click(screen.getByRole('button', { name: 'Back' }));
            await user.click(screen.getByRole('button', { name: 'Start goal check-in' }));
            expect(screen.queryByText(/Share your screen now/)).toBeNull();
        });

        it('returns to the pop-up from Back on the first step', async () => {
            const user = userEvent.setup();
            render(<Harness />);
            await user.click(screen.getByRole('button', { name: 'Start goal check-in' }));
            await user.click(screen.getByRole('button', { name: 'Back' }));
            expect(screen.getByRole('dialog', { name: 'Iris Calloway' })).toBeInTheDocument();
            expect(screen.getByRole('tab', { name: 'Tips and notes' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Start goal check-in' })).toHaveFocus();
        });

        it('leaves the check-in for the Goals tab on Close, without closing the pop-up', async () => {
            const user = userEvent.setup();
            const onClose = vi.fn();
            render(<Harness onClose={onClose} />);
            await user.click(screen.getByRole('button', { name: 'Start goal check-in' }));
            expect(screen.getByRole('dialog', { name: 'Iris C.' })).toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'Close check-in' }));

            const dialog = screen.getByRole('dialog', { name: 'Iris Calloway' });
            expect(dialog).toBeInTheDocument();
            expect(within(dialog).getByRole('tab', { name: 'Goals' })).toHaveAttribute('aria-selected', 'true');
            expect(within(dialog).getByRole('button', { name: 'Start goal check-in' })).toHaveFocus();
            expect(onClose).not.toHaveBeenCalled();
        });

        it('leaves the check-in on Escape, and closes the pop-up on the next', async () => {
            const user = userEvent.setup();
            const onClose = vi.fn();
            render(<Harness onClose={onClose} />);
            await user.click(screen.getByRole('button', { name: 'Start goal check-in' }));
            await user.click(screen.getByRole('button', { name: 'Next' }));

            await user.keyboard('{Escape}');

            const dialog = screen.getByRole('dialog', { name: 'Iris Calloway' });
            expect(within(dialog).getByRole('tab', { name: 'Goals' })).toHaveAttribute('aria-selected', 'true');
            expect(within(dialog).getByRole('button', { name: 'Start goal check-in' })).toHaveFocus();
            expect(onClose).not.toHaveBeenCalled();

            await user.keyboard('{Escape}');
            expect(onClose).toHaveBeenCalledTimes(1);
        });

        it('keeps a check-in open through a press outside the pop-up', async () => {
            const user = userEvent.setup();
            const onClose = vi.fn();
            const { container } = render(<Harness onClose={onClose} />);
            await user.click(screen.getByRole('button', { name: 'Start goal check-in' }));

            await user.click(container.querySelector('.plus-modal-blanket'));
            expect(screen.getByRole('dialog', { name: 'Iris C.' })).toBeInTheDocument();
            expect(onClose).not.toHaveBeenCalled();

            await user.click(screen.getByRole('button', { name: 'Close check-in' }));
            await user.click(container.querySelector('.plus-modal-blanket'));
            expect(onClose).toHaveBeenCalledTimes(1);
        });

        it('starts the check-in over after it was left partway', async () => {
            const user = userEvent.setup();
            render(<Harness />);
            await user.click(screen.getByRole('button', { name: 'Start goal check-in' }));
            const first = within(screen.getByRole('dialog', { name: 'Iris C.' })).getByRole('heading', { level: 2 }).textContent;
            await user.click(screen.getByRole('button', { name: 'Next' }));
            await user.click(screen.getByRole('button', { name: 'Close check-in' }));

            await user.click(screen.getByRole('button', { name: 'Start goal check-in' }));
            expect(within(screen.getByRole('dialog', { name: 'Iris C.' })).getByRole('heading', { level: 2 })).toHaveTextContent(first);
        });

        it('keeps the share message hidden once Don’t show again is pressed', async () => {
            const user = userEvent.setup();
            render(<Harness />);
            await user.click(screen.getByRole('button', { name: 'Start goal check-in' }));
            await user.click(screen.getByRole('button', { name: "Don't show again" }));
            expect(screen.queryByText(/Share your screen now/)).toBeNull();
            await user.click(screen.getByRole('button', { name: 'Back' }));
            await user.click(screen.getByRole('button', { name: 'Start goal check-in' }));
            expect(screen.queryByText(/Share your screen now/)).toBeNull();
        });

        it('finishes back on Goals with the student Checked, the new goals and the plan, and Edit goals', async () => {
            const user = userEvent.setup();
            const onFinishCheckin = vi.fn();
            render(<Harness onFinishCheckin={onFinishCheckin} />);
            await user.click(screen.getByRole('button', { name: 'Start goal check-in' }));
            await user.click(screen.getByRole('button', { name: 'Increase Progress goal, skills a week' }));
            await user.click(screen.getByRole('button', { name: 'Next' }));
            await user.click(screen.getByRole('button', { name: 'Next' }));
            await user.click(screen.getByRole('combobox', { name: 'If I…' }));
            await user.click(await screen.findByRole('option', { name: 'get distracted by people or noise around me' }));
            await user.click(screen.getByRole('combobox', { name: 'Then I will…' }));
            await user.click(await screen.findByRole('option', { name: 'move to a quieter spot or put on headphones' }));
            await user.click(screen.getByRole('button', { name: 'Finish goal check-in' }));

            expect(onFinishCheckin).toHaveBeenCalledWith('iris-calloway', {
                effort: 25,
                progress: 3,
                strategy: { if: 'get distracted by people or noise around me', then: 'move to a quieter spot or put on headphones' },
            });
            const dialog = screen.getByRole('dialog', { name: 'Iris Calloway' });
            expect(within(dialog).getByRole('tab', { name: 'Goals' })).toHaveAttribute('aria-selected', 'true');
            expect(within(dialog).getByText('Checked').closest('.plus-status')).toHaveClass('plus-status--success');
            expect(within(dialog).getByText('Goal this week: 3 skills')).toBeInTheDocument();
            expect(within(dialog).getByText('If Iris gets distracted by people or noise around them, then Iris will move to a quieter spot or put on headphones.')).toBeInTheDocument();
            expect(within(dialog).getByRole('button', { name: 'Edit goals' })).toHaveFocus();
        });
    });

    it('closes from Close and Escape', async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();
        render(<Harness onClose={onClose} />);
        await user.click(screen.getByRole('button', { name: 'Close' }));
        await user.keyboard('{Escape}');
        expect(onClose).toHaveBeenCalledTimes(2);
    });

    it('has a sessions-left count for every student in today’s sessions, so every header shows the tag', () => {
        const missing = TODAYS_SESSIONS.flatMap((session) => session.students).filter((s) => SESSIONS_LEFT[s.id] == null).map((s) => s.name);
        expect(missing).toEqual([]);
    });

    it('shows a failure message when preferred name save fails, and Try again saves', async () => {
        const user = userEvent.setup();
        const onSavePreferredName = vi.fn()
            .mockImplementationOnce(() => Promise.reject(new Error('offline')))
            .mockImplementation(() => Promise.resolve());
        render(<Harness initialNameEdit onSavePreferredName={onSavePreferredName} />);
        const input = screen.getByRole('textbox', { name: 'Preferred name' });
        await user.clear(input);
        await user.type(input, 'Izzy');
        await user.click(screen.getByRole('button', { name: 'Save' }));
        expect(screen.getByText('Preferred name didn’t save')).toBeInTheDocument();
        expect(screen.getByText('The name you typed is kept. Check your connection, then Try again.')).toBeInTheDocument();
        expect(input).toHaveValue('Izzy');
        expect(input).not.toHaveAttribute('aria-invalid', 'true');
        const retry = screen.getByRole('button', { name: 'Try again' });
        await user.click(retry);
        expect(onSavePreferredName).toHaveBeenCalledTimes(2);
        expect(screen.queryByText('Preferred name didn’t save')).toBeNull();
    });

    it('shows a failure message when roster report send fails, and Try again sends', async () => {
        const user = userEvent.setup();
        const onSendReport = vi.fn()
            .mockImplementationOnce(() => Promise.reject(new Error('offline')))
            .mockImplementation(() => Promise.resolve());
        render(<Harness initialView="report" onSendReport={onSendReport} />);
        await user.click(screen.getByRole('radio', { name: 'Left the school' }));
        await user.click(screen.getByRole('button', { name: /Send to/ }));
        expect(screen.getByText('Report wasn’t sent')).toBeInTheDocument();
        expect(screen.getByText('Your entries are kept. Check your connection, then Try again.')).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: 'Left the school' })).toHaveAttribute('aria-checked', 'true');
        const retry = screen.getByRole('button', { name: 'Try again' });
        await user.click(retry);
        expect(onSendReport).toHaveBeenCalledTimes(2);
        expect(screen.queryByText('Report wasn’t sent')).toBeNull();
    });

    it('clears stale report failure when leaving with Not now and starting the report again', async () => {
        const user = userEvent.setup();
        const onSendReport = vi.fn().mockImplementationOnce(() => Promise.reject(new Error('offline')));
        render(<Harness initialView="report" onSendReport={onSendReport} />);
        await user.click(screen.getByRole('radio', { name: 'Left the school' }));
        await user.click(screen.getByRole('button', { name: /Send to/ }));
        expect(screen.getByText('Report wasn’t sent')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Not now' }));
        expect(screen.queryByText('Report wasn’t sent')).toBeNull();

        await user.click(screen.getByRole('button', { name: 'More' }));
        await user.click(await screen.findByRole('menuitem', { name: 'Report a roster change' }));
        expect(screen.getByRole('dialog', { name: /Report a roster change/ })).toBeInTheDocument();
        expect(screen.queryByText('Report wasn’t sent')).toBeNull();
    });

    it('shows a failure message when goal check-in fails, and Try again finishes', async () => {
        const user = userEvent.setup();
        const onFinishCheckin = vi.fn()
            .mockImplementationOnce(() => Promise.reject(new Error('offline')))
            .mockImplementation(() => Promise.resolve());
        render(<Harness onFinishCheckin={onFinishCheckin} />);
        await user.click(screen.getByRole('button', { name: 'Start goal check-in' }));
        await user.click(screen.getByRole('button', { name: 'Next' }));
        await user.click(screen.getByRole('button', { name: 'Next' }));
        await user.click(screen.getByRole('combobox', { name: 'If I…' }));
        await user.click(await screen.findByRole('option', { name: 'get distracted by people or noise around me' }));
        await user.click(screen.getByRole('combobox', { name: 'Then I will…' }));
        await user.click(await screen.findByRole('option', { name: 'move to a quieter spot or put on headphones' }));
        await user.click(screen.getByRole('button', { name: 'Finish goal check-in' }));

        expect(screen.getByText('Goal check-in didn’t save')).toBeInTheDocument();
        expect(screen.getByText('Your choices are kept. Check your connection, then Try again.')).toBeInTheDocument();
        const retry = screen.getByRole('button', { name: 'Try again' });
        await user.click(retry);
        expect(onFinishCheckin).toHaveBeenCalledTimes(2);
        expect(screen.queryByText('Goal check-in didn’t save')).toBeNull();
    });

    describe('Today’s note', () => {
        beforeEach(() => { vi.useFakeTimers(); });
        afterEach(() => { vi.useRealTimers(); });
        // Typed with fireEvent: user-event waits on a timer of its own, which fake timers hold.
        const type = (text) => fireEvent.change(field(), { target: { value: text } });

        it('saves 800 ms after typing stops, then says Saved for 2 s', async () => {
            const onSaveNote = vi.fn(() => Promise.resolve());
            render(<Harness onSaveNote={onSaveNote} />);
            type('Quiet');
            expect(screen.getByText('Notes save as you type'), 'the line stays, so nothing moves').toBeInTheDocument();
            act(() => { vi.advanceTimersByTime(NOTE_SAVE_AFTER_MS - 1); });
            expect(onSaveNote).not.toHaveBeenCalled();
            act(() => { vi.advanceTimersByTime(1); });
            expect(onSaveNote).toHaveBeenCalledWith('iris-calloway', 'Quiet');
            await settle();
            expect(screen.getByText('Saved')).toBeInTheDocument();
            act(() => { vi.advanceTimersByTime(100); });
            expect(heard()).toBe('Note saved');

            act(() => { vi.advanceTimersByTime(NOTE_SAVED_FOR_MS - 101); });
            expect(screen.getByText('Saved')).toBeInTheDocument();
            act(() => { vi.advanceTimersByTime(1); });
            expect(screen.queryByText('Saved')).toBeNull();
            expect(onSaveNote).toHaveBeenCalledTimes(1);
        });

        it('waits for typing to stop: each keystroke restarts the wait', async () => {
            const onSaveNote = vi.fn(() => Promise.resolve());
            render(<Harness onSaveNote={onSaveNote} />);
            type('Qu');
            act(() => { vi.advanceTimersByTime(NOTE_SAVE_AFTER_MS - 100); });
            type('Quiet');
            act(() => { vi.advanceTimersByTime(NOTE_SAVE_AFTER_MS - 100); });
            expect(onSaveNote).not.toHaveBeenCalled();
            act(() => { vi.advanceTimersByTime(100); });
            expect(onSaveNote).toHaveBeenCalledTimes(1);
            expect(onSaveNote).toHaveBeenCalledWith('iris-calloway', 'Quiet');
        });

        it('keeps the note when a save fails, and Try again saves it', async () => {
            const onSaveNote = vi.fn()
                .mockImplementationOnce(() => Promise.reject(new Error('offline')))
                .mockImplementation(() => Promise.resolve());
            render(<Harness onSaveNote={onSaveNote} />);
            type('Quiet during word problems.');
            act(() => { vi.advanceTimersByTime(NOTE_SAVE_AFTER_MS); });
            await settle();
            expect(screen.getByText('Didn’t save. Your note is safe here.')).toBeInTheDocument();
            expect(field()).toHaveValue('Quiet during word problems.');
            expect(field()).toHaveAttribute('aria-invalid', 'true');

            fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
            await settle();
            expect(onSaveNote).toHaveBeenCalledTimes(2);
            expect(onSaveNote).toHaveBeenLastCalledWith('iris-calloway', 'Quiet during word problems.');
            expect(screen.queryByText('Didn’t save. Your note is safe here.')).toBeNull();
            expect(screen.getByText('Saved')).toBeInTheDocument();
            expect(field()).not.toHaveAttribute('aria-invalid', 'true');
        });

        it('blocks the save past 500 characters, and saves once shortened', async () => {
            const onSaveNote = vi.fn(() => Promise.resolve());
            render(<Harness onSaveNote={onSaveNote} />);
            fireEvent.change(field(), { target: { value: 'a'.repeat(NOTE_MAX + 1) } });
            expect(screen.getByText('Shorten to 500 characters to save')).toBeInTheDocument();
            expect(field()).toHaveAttribute('aria-invalid', 'true');
            act(() => { vi.advanceTimersByTime(NOTE_SAVE_AFTER_MS * 2); });
            expect(onSaveNote).not.toHaveBeenCalled();

            fireEvent.change(field(), { target: { value: 'a'.repeat(NOTE_MAX) } });
            expect(screen.queryByText('Shorten to 500 characters to save')).toBeNull();
            act(() => { vi.advanceTimersByTime(NOTE_SAVE_AFTER_MS); });
            expect(onSaveNote).toHaveBeenCalledWith('iris-calloway', 'a'.repeat(NOTE_MAX));
        });

        it('saves a note still waiting when the pop-up closes', () => {
            const onSaveNote = vi.fn(() => Promise.resolve());
            const { rerender } = render(<Harness onSaveNote={onSaveNote} />);
            fireEvent.change(field(), { target: { value: 'Left early.' } });
            rerender(<Harness onSaveNote={onSaveNote} show={false} />);
            expect(onSaveNote).toHaveBeenCalledWith('iris-calloway', 'Left early.');
        });

        /** A save the test settles by hand: `resolve` or `reject` each call in turn. */
        const handSaves = () => {
            const calls = [];
            const onSaveNote = vi.fn(() => new Promise((resolve, reject) => { calls.push({ resolve, reject }); }));
            return { onSaveNote, calls };
        };
        const failedMessage = () => screen.queryByText('Didn’t save. Your note is safe here.');

        it('keeps text typed after a failed save waiting, and closing sends it', async () => {
            const { onSaveNote, calls } = handSaves();
            const { rerender } = render(<Harness onSaveNote={onSaveNote} />);
            type('Quiet');
            act(() => { vi.advanceTimersByTime(NOTE_SAVE_AFTER_MS); });
            calls[0].reject(new Error('offline'));
            await settle();
            expect(failedMessage()).toBeInTheDocument();

            type('Quiet during word problems.');
            act(() => { vi.advanceTimersByTime(NOTE_SAVE_AFTER_MS * 2); });
            expect(onSaveNote, 'a failed note waits for Try again').toHaveBeenCalledTimes(1);
            rerender(<Harness onSaveNote={onSaveNote} show={false} />);
            expect(onSaveNote).toHaveBeenCalledTimes(2);
            expect(onSaveNote).toHaveBeenLastCalledWith('iris-calloway', 'Quiet during word problems.');
        });

        it('sends text typed after a failed save when the pop-up goes away', async () => {
            const { onSaveNote, calls } = handSaves();
            const { unmount } = render(<Harness onSaveNote={onSaveNote} />);
            type('Quiet');
            act(() => { vi.advanceTimersByTime(NOTE_SAVE_AFTER_MS); });
            calls[0].reject(new Error('offline'));
            await settle();
            type('Quiet, then fine.');
            unmount();
            expect(onSaveNote).toHaveBeenLastCalledWith('iris-calloway', 'Quiet, then fine.');
        });

        it('saves text typed while a save is in flight after it, and Saved speaks for the newest', async () => {
            const { onSaveNote, calls } = handSaves();
            render(<Harness onSaveNote={onSaveNote} />);
            type('Quiet');
            act(() => { vi.advanceTimersByTime(NOTE_SAVE_AFTER_MS); });
            expect(onSaveNote).toHaveBeenCalledTimes(1);
            type('Quiet during word problems.');
            act(() => { vi.advanceTimersByTime(NOTE_SAVE_AFTER_MS); });
            expect(onSaveNote, 'the newer save waits for the one in flight').toHaveBeenCalledTimes(1);

            calls[0].resolve();
            await settle();
            expect(screen.queryByText('Saved'), 'the older save does not say Saved for newer text').toBeNull();
            expect(onSaveNote).toHaveBeenCalledTimes(2);
            expect(onSaveNote).toHaveBeenLastCalledWith('iris-calloway', 'Quiet during word problems.');
            calls[1].resolve();
            await settle();
            expect(screen.getByText('Saved')).toBeInTheDocument();
        });

        it('lets a late failure for older text neither flag nor block the newer text', async () => {
            const { onSaveNote, calls } = handSaves();
            render(<Harness onSaveNote={onSaveNote} />);
            type('Quiet');
            act(() => { vi.advanceTimersByTime(NOTE_SAVE_AFTER_MS); });
            type('Quiet during word problems.');
            calls[0].reject(new Error('offline'));
            await settle();
            expect(failedMessage()).toBeNull();
            expect(field()).not.toHaveAttribute('aria-invalid', 'true');
            expect(field()).toHaveValue('Quiet during word problems.');

            act(() => { vi.advanceTimersByTime(NOTE_SAVE_AFTER_MS); });
            expect(onSaveNote).toHaveBeenLastCalledWith('iris-calloway', 'Quiet during word problems.');
            calls[1].resolve();
            await settle();
            expect(screen.getByText('Saved')).toBeInTheDocument();
        });
    });
});

describe('StudentModal counts', () => {
    it('writes one of a thing in the singular', async () => {
        render(<Harness sessionsLeft={1} tips={[{ ...STUDENT_TIPS['iris-calloway'][0], tutors: 1, sessions: 1 }]} />);
        await screen.findByRole('dialog', { name: 'Iris Calloway' });
        expect(document.body.textContent).toContain('1 session left');
        expect(document.body.textContent).not.toMatch(/\b1 (sessions|tutors|notes)\b/);
    });
});
