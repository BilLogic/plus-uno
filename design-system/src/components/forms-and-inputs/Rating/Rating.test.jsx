import React, { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import Rating from './Rating';
import Fieldset from '../Fieldset';

/**
 * Rating is a radio group of five: one tab stop, the arrow keys move the
 * value, and the value goes out with its form.
 */
const Controlled = (props) => {
    const [score, setScore] = useState(props.value ?? 0);
    return (
        <>
            <Rating label="Confidence" {...props} value={score} onValueChange={setScore} />
            <output data-testid="score">{score}</output>
        </>
    );
};

/** The drawn star under a radio. */
const star = (n) => screen.getByRole('radio', { name: `Rate ${n}` }).closest('.plus-rating-item');
const score = () => screen.getByTestId('score').textContent;

describe('Rating', () => {
    it('is a named radio group of five radios, the chosen one checked', () => {
        render(<Controlled value={3} />);
        const group = screen.getByRole('radiogroup', { name: 'Confidence' });
        const radios = screen.getAllByRole('radio');
        expect(group).toBeInTheDocument();
        expect(radios).toHaveLength(5);
        expect(screen.getByRole('radio', { name: 'Rate 3' })).toHaveAttribute('aria-checked', 'true');
    });

    it('submits its value with its form under `name`', () => {
        const { container } = render(
            <form>
                <Rating name="confidence" label="Confidence" value={4} onValueChange={() => {}} />
            </form>,
        );
        expect(new FormData(container.querySelector('form')).get('confidence')).toBe('4');
    });

    it('sets the value on a click', async () => {
        const user = userEvent.setup();
        render(<Controlled />);
        await user.click(screen.getByRole('radio', { name: 'Rate 2' }));
        expect(score()).toBe('2');
    });

    it('has one tab stop, and the arrow keys move the value', async () => {
        const user = userEvent.setup();
        render(<Controlled value={3} />);
        await user.tab();
        expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Rate 3' }));
        await user.keyboard('{ArrowRight}');
        expect(score()).toBe('4');
        await user.keyboard('{ArrowLeft}{ArrowLeft}');
        expect(score()).toBe('2');
    });

    it('stops at 1 and 5: a score has ends', async () => {
        const user = userEvent.setup();
        render(<Controlled value={4} />);
        await user.tab();
        await user.keyboard('{ArrowRight}{ArrowRight}');
        expect(score()).toBe('5');
        await user.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}');
        expect(score()).toBe('1');
    });

    it('does not change when disabled, and stays announced', async () => {
        const user = userEvent.setup();
        render(<Controlled value={4} disabled />);
        const radios = screen.getAllByRole('radio');
        expect(radios).toHaveLength(5);
        await user.click(screen.getByRole('radio', { name: 'Rate 2' }));
        expect(score()).toBe('4');
        radios.forEach((radio) => expect(radio).toHaveAttribute('aria-disabled', 'true'));
    });

    it('bases stagger delay on distance from the previous value', async () => {
        const user = userEvent.setup();
        render(<Controlled value={0} />);

        await user.click(screen.getByRole('radio', { name: 'Rate 4' }));
        expect(star(1).style.getPropertyValue('--plus-rating-stagger')).toBe('0ms');
        expect(star(2).style.getPropertyValue('--plus-rating-stagger')).toBe('20ms');
        expect(star(3).style.getPropertyValue('--plus-rating-stagger')).toBe('40ms');
        expect(star(4).style.getPropertyValue('--plus-rating-stagger')).toBe('60ms');

        await user.click(screen.getByRole('radio', { name: 'Rate 5' }));
        expect(star(5).style.getPropertyValue('--plus-rating-stagger')).toBe('0ms');
    });

    it('drops the stagger once the select has settled, so hover-out returns at once', async () => {
        const user = userEvent.setup();
        render(<Controlled value={0} />);
        await user.click(screen.getByRole('radio', { name: 'Rate 3' }));
        expect(star(3).style.getPropertyValue('--plus-rating-stagger')).toBe('40ms');
        await waitFor(() => expect(star(3).style.getPropertyValue('--plus-rating-stagger')).toBe(''), { timeout: 2000 });
    });

    it('`type` picks the content: numbers above each item for numeric, a caption below for comments', () => {
        const { container, rerender } = render(<Rating label="Confidence" type="numeric" value={2} onValueChange={() => {}} />);
        expect(container.querySelectorAll('.plus-rating-item-label')).toHaveLength(5);
        expect(screen.queryByText('Comments')).toBeNull();
        rerender(<Rating label="Confidence" type="comments" value={2} onValueChange={() => {}} />);
        expect(container.querySelectorAll('.plus-rating-item-label')).toHaveLength(0);
        expect(screen.getByText('Comments')).toBeInTheDocument();
    });

    it('has no `variant` prop: the old name no longer picks the content', () => {
        const { container } = render(<Rating label="Confidence" variant="numeric" value={2} onValueChange={() => {}} />);
        expect(container.querySelectorAll('.plus-rating-item-label')).toHaveLength(0);
        expect(screen.getByText('Comments')).toBeInTheDocument();
    });

    it('keeps the score the page holds when the form is reset, and sends that one', async () => {
        const user = userEvent.setup();
        const { container } = render(
            <form>
                <Controlled name="confidence" value={4} />
                <button type="reset">Reset</button>
            </form>,
        );
        await user.click(screen.getByRole('radio', { name: 'Rate 2' }));
        expect(score()).toBe('2');
        await user.click(screen.getByRole('button', { name: 'Reset' }));
        expect(screen.getByRole('radio', { name: 'Rate 2' })).toHaveAttribute('aria-checked', 'true');
        expect(new FormData(container.querySelector('form')).get('confidence')).toBe('2');
    });

    it('is drawn and treated as disabled inside a native disabled fieldset', async () => {
        const user = userEvent.setup();
        render(<fieldset disabled><Controlled value={4} /></fieldset>);
        await waitFor(() => expect(star(1)).toHaveClass('plus-rating-item-disabled'));
        await user.click(screen.getByRole('radio', { name: 'Rate 2' }));
        expect(score()).toBe('4');
    });

    it('is required when asked, and unnamed ratings are called "Rating"', () => {
        render(<Rating required value={0} onValueChange={() => {}} />);
        expect(screen.getByRole('radiogroup', { name: 'Rating' })).toHaveAttribute('aria-required', 'true');
    });

    it('is disabled, and left out of the form, inside a disabled Fieldset', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const { container } = render(
            <form>
                <Fieldset legend="Reflection" disabled>
                    <Rating name="confidence" label="Confidence" value={4} onValueChange={onValueChange} />
                </Fieldset>
            </form>,
        );
        await user.click(screen.getByRole('radio', { name: 'Rate 2' }));
        expect(onValueChange).not.toHaveBeenCalled();
        expect(new FormData(container.querySelector('form')).get('confidence')).toBeNull();
        expect(star(1)).toHaveClass('plus-rating-item-disabled');
    });

    it('reads disabled and required, and calls onValueChange with the number', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(
            <>
                <Rating label="Off" value={4} disabled onValueChange={onValueChange} />
                <Rating label="Confidence" value={0} required onValueChange={onValueChange} />
            </>,
        );
        await user.click(screen.getAllByRole('radio', { name: 'Rate 2' })[0]);
        expect(onValueChange).not.toHaveBeenCalled();
        expect(screen.getByRole('radiogroup', { name: 'Confidence' })).toHaveAttribute('aria-required', 'true');
        await user.click(screen.getAllByRole('radio', { name: 'Rate 2' })[1]);
        expect(onValueChange).toHaveBeenCalledWith(2, expect.anything());
    });

    it('shares its name and score with an agent, which can set it', async () => {
        const agent = createAgent();
        const offChange = vi.fn();
        render(
            <>
                <Controlled value={3} />
                <Rating label="Off" value={4} disabled onValueChange={offChange} />
            </>,
        );
        const shared = (label) => agent.snapshot().find((item) => item.label === label);
        expect(shared('Confidence')).toMatchObject({ component: 'rating', value: '3' });
        expect(shared('Off')).toMatchObject({ value: '4', disabled: true });
        await agent.act({ steps: [{ ref: 'Confidence', action: 'setValue', args: [5] }] });
        expect(score()).toBe('5');
        await agent.act({ steps: [{ ref: 'Off', action: 'setValue', args: [1] }] });
        expect(offChange).not.toHaveBeenCalled();
    });

    it('names the rating group from aria-labelledby when provided', () => {
        render(
            <div>
                <span id="question-id">How did it go?</span>
                <Rating aria-labelledby="question-id" value={3} />
            </div>,
        );
        expect(screen.getByRole('radiogroup', { name: 'How did it go?' })).toBeInTheDocument();
    });

    it('names the rating group from aria-label when provided', () => {
        render(<Rating aria-label="How was the session?" value={3} />);
        expect(screen.getByRole('radiogroup', { name: 'How was the session?' })).toBeInTheDocument();
    });
});
