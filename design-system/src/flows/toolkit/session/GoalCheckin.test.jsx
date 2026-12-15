import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Button } from '@/components';

import { STUDENT_GOALS } from '../fixtures.js';
import GoalCheckin, { useGoalCheckin } from './GoalCheckin.jsx';

/**
 * The goal check-in on jsdom: its steps for each cycle, the number steps,
 * the read-only check steps and the Strategy step, driven through the same
 * hook the student pop-up uses, with its footer drawn as plain buttons.
 */
const Harness = ({ goals, firstName = 'Iris', onBack = () => {}, onFinish = () => {}, showShare = true, onHideShare = () => {} }) => {
    const checkin = useGoalCheckin({ goals, firstName, onBack, onFinish });
    return (
        <div>
            <GoalCheckin {...checkin.props} showShare={showShare} onHideShare={onHideShare} />
            <Button text={checkin.secondaryButton.text} onClick={checkin.secondaryButton.onClick} />
            <Button text={checkin.primaryButton.text} appearance="primary" onClick={checkin.primaryButton.onClick} />
        </div>
    );
};

const IRIS = STUDENT_GOALS['iris-calloway'];
const WREN = STUDENT_GOALS['wren-haddad'];
const TOBIAS = STUDENT_GOALS['tobias-kerr'];

const tracker = () => screen.getByRole('navigation', { name: 'Goal check-in steps' });
const labelOf = (li) => li.textContent.replace('Completed', '').trim();
const stepLabels = () => within(tracker()).getAllByRole('listitem').map(labelOf);
const current = () => labelOf(tracker().querySelector('[aria-current="step"]').closest('li'));
const press = (user, name) => user.click(screen.getByRole('button', { name }));

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Toolkit › Session view › Goal check-in', () => {
    it('steps an update cycle through Progress, Effort and Strategy', async () => {
        const user = userEvent.setup();
        render(<Harness goals={IRIS} />);
        expect(stepLabels()).toEqual(['Progress', 'Effort', 'Strategy']);
        expect(current()).toBe('Progress');
        expect(screen.getByRole('heading', { level: 2, name: 'How many skills will you finish each week?' })).toBeInTheDocument();
        await press(user, 'Next');
        expect(current()).toBe('Effort');
        expect(screen.getByRole('heading', { level: 2, name: 'How many minutes will you work each week?' })).toBeInTheDocument();
        await press(user, 'Next');
        expect(current()).toBe('Strategy');
        expect(screen.getByRole('heading', { level: 2, name: 'How will you reach your goals?' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Finish goal check-in' })).toBeInTheDocument();
    });

    it('asks a goal as a number with its unit, steppers and a slider that move together, its limits and last week', async () => {
        const user = userEvent.setup();
        render(<Harness goals={IRIS} />);
        const field = screen.getByRole('textbox', { name: 'Progress goal' });
        const slider = screen.getByRole('slider', { name: 'Progress goal' });
        expect(field).toHaveValue('2');
        expect(slider).toHaveValue('2');
        expect(screen.getByText('skills a week')).toBeInTheDocument();
        expect(screen.getByText('1 skill')).toBeInTheDocument();
        expect(screen.getByText('5 skills')).toBeInTheDocument();
        expect(screen.getByText('Last week: 2 of 3 skills')).toBeInTheDocument();

        await press(user, 'Increase Progress goal');
        expect(field).toHaveValue('3');
        expect(slider).toHaveValue('3');
        await press(user, 'Decrease Progress goal');
        await press(user, 'Decrease Progress goal');
        expect(field).toHaveValue('1');
        expect(screen.getByRole('button', { name: 'Decrease Progress goal' }), 'the lowest goal stops the stepper').toBeDisabled();

        await press(user, 'Next');
        expect(screen.getByRole('textbox', { name: 'Effort goal' })).toHaveValue('25');
        expect(screen.getByText('min a week')).toBeInTheDocument();
        expect(screen.getByText('10 min')).toBeInTheDocument();
        expect(screen.getByText('60 min')).toBeInTheDocument();
        expect(screen.getByText('Last week: 20 of 40 min')).toBeInTheDocument();
    });

    it('starts first goals from the set cycle’s values, with no last week', () => {
        render(<Harness goals={WREN} firstName="Wren" />);
        expect(stepLabels()).toEqual(['Progress', 'Effort', 'Strategy']);
        expect(screen.getByRole('textbox', { name: 'Progress goal' })).toHaveValue('2');
        expect(screen.queryByText(/Last week/)).toBeNull();
    });

    it('reads a check cycle’s goals back, with last week’s bar, in two steps', async () => {
        const user = userEvent.setup();
        const onFinish = vi.fn();
        render(<Harness goals={TOBIAS} firstName="Tobias" onFinish={onFinish} />);
        expect(stepLabels()).toEqual(['Progress', 'Effort']);
        expect(screen.getByRole('heading', { level: 2, name: 'Your progress goal' })).toBeInTheDocument();
        expect(screen.getByText("This week, you'll finish 3 skills")).toBeInTheDocument();
        expect(screen.getByRole('progressbar', { name: 'Progress goal, last week' })).toHaveAttribute('aria-valuenow', '100');
        expect(screen.getByText('Last week: 3 of 3 skills')).toBeInTheDocument();
        expect(screen.queryByRole('textbox')).toBeNull();
        expect(screen.queryByRole('slider')).toBeNull();

        await press(user, 'Next');
        expect(screen.getByRole('heading', { level: 2, name: 'Your effort goal' })).toBeInTheDocument();
        expect(screen.getByText("This week, you'll put in 40 min")).toBeInTheDocument();
        expect(screen.getByText('Last week: 42 of 40 min')).toBeInTheDocument();
        await press(user, 'Finish goal check-in');
        expect(onFinish).toHaveBeenCalledWith({ effort: 40, progress: 3, strategy: null });
    });

    describe('Strategy', () => {
        /** Opens a Select by its label and picks an option. */
        const choose = async (user, label, option) => {
            await user.click(screen.getByRole('combobox', { name: label }));
            await user.click(await screen.findByRole('option', { name: option }));
        };
        const toStrategy = async (user, props = {}) => {
            render(<Harness goals={IRIS} {...props} />);
            await press(user, 'Next');
            await press(user, 'Next');
        };

        it('offers the drawn obstacles and responses, Other last, with the caption under them', async () => {
            const user = userEvent.setup();
            await toStrategy(user);
            expect(screen.getByRole('combobox', { name: 'If I…' })).toHaveTextContent('Select one');
            expect(screen.getByRole('combobox', { name: 'Then I will…' })).toHaveTextContent('Select one');
            expect(screen.getByText('Pick one for each to finish')).toBeInTheDocument();
            await user.click(screen.getByRole('combobox', { name: 'If I…' }));
            const options = (await screen.findAllByRole('option')).map((o) => o.textContent);
            expect(options).toEqual([
                'get distracted by people or noise around me',
                'get distracted by videos, games, or other apps',
                "don't feel like doing math",
                'feel tired or low on energy',
                'start late or run low on time',
                'get stuck or the math feels too hard',
                'Other',
            ]);
        });

        it('turns the caption into an error on Finish with a choice missing, and marks what is missing', async () => {
            const user = userEvent.setup();
            const onFinish = vi.fn();
            await toStrategy(user, { onFinish });
            await press(user, 'Finish goal check-in');
            expect(onFinish).not.toHaveBeenCalled();
            expect(screen.getByRole('combobox', { name: 'If I…' })).toHaveAttribute('aria-invalid', 'true');
            expect(screen.getByRole('combobox', { name: 'Then I will…' })).toHaveAttribute('aria-invalid', 'true');
            expect(screen.getByText('Pick one for each to finish').closest('[role="alert"]')).not.toBeNull();
        });

        it('reads the plan back once both are chosen, and Finish sends the goals and the plan', async () => {
            const user = userEvent.setup();
            const onFinish = vi.fn();
            await toStrategy(user, { onFinish });
            await choose(user, 'If I…', 'get distracted by people or noise around me');
            expect(screen.queryByText(/^If I get distracted/)).toBeNull();
            await choose(user, 'Then I will…', 'move to a quieter spot or put on headphones');
            expect(screen.getByText('If I get distracted by people or noise around me, then I will move to a quieter spot or put on headphones.')).toBeInTheDocument();
            expect(screen.queryByText('Pick one for each to finish')).toBeNull();
            await press(user, 'Finish goal check-in');
            expect(onFinish).toHaveBeenCalledWith({
                effort: 25,
                progress: 2,
                strategy: { if: 'get distracted by people or noise around me', then: 'move to a quieter spot or put on headphones' },
            });
        });

        it('opens Write your own for Other, and Finish waits until it is written', async () => {
            const user = userEvent.setup();
            const onFinish = vi.fn();
            await toStrategy(user, { onFinish });
            await choose(user, 'If I…', 'Other');
            await choose(user, 'Then I will…', 'close everything except my math');
            const own = screen.getByRole('textbox', { name: 'If I, your own' });
            expect(own).toHaveAttribute('placeholder', 'Write your own');
            await press(user, 'Finish goal check-in');
            expect(onFinish).not.toHaveBeenCalled();
            expect(own).toHaveAttribute('aria-invalid', 'true');
            await user.type(own, 'lose my worksheet');
            expect(screen.getByText('If I lose my worksheet, then I will close everything except my math.')).toBeInTheDocument();
            await press(user, 'Finish goal check-in');
            expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({
                strategy: { if: 'lose my worksheet', then: 'close everything except my math' },
            }));
        });

        it('goes back a step, and a finished step opens again from the tracker', async () => {
            const user = userEvent.setup();
            await toStrategy(user);
            await press(user, 'Back');
            expect(current()).toBe('Effort');
            await user.click(within(tracker()).getByRole('button', { name: /Progress/ }));
            expect(current()).toBe('Progress');
            expect(screen.getByRole('heading', { level: 2, name: 'How many skills will you finish each week?' })).toHaveFocus();
            expect(within(tracker()).queryByRole('button', { name: /Strategy/ }), 'a step not reached yet is not a button').toBeNull();
        });
    });

    it('goes back from the first step with onBack', async () => {
        const user = userEvent.setup();
        const onBack = vi.fn();
        render(<Harness goals={IRIS} onBack={onBack} />);
        await press(user, 'Back');
        expect(onBack).toHaveBeenCalledTimes(1);
    });

    it('asks the tutor to share their screen, and Don’t show again hides the message', async () => {
        const user = userEvent.setup();
        const onHideShare = vi.fn();
        const { rerender } = render(<Harness goals={IRIS} onHideShare={onHideShare} />);
        expect(screen.getByText('Share your screen now. Iris can safely see this view.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Dismiss|Close/ }), 'the message has one way out').toBeNull();
        await press(user, "Don't show again");
        expect(onHideShare).toHaveBeenCalledTimes(1);
        rerender(<Harness goals={IRIS} onHideShare={onHideShare} showShare={false} />);
        expect(screen.queryByText(/Share your screen now/)).toBeNull();
        expect(screen.getByRole('heading', { level: 2, name: 'How many skills will you finish each week?' })).toHaveFocus();
    });
});
