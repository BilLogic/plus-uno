import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AiQuestionBlock, { AI_QUESTION_STATUSES, AI_QUESTION_TIMEOUT_MS } from '.';

const QUESTION = 'What helped Maya follow the fractions lesson today?';
const ready = (props) => (
    <AiQuestionBlock
        name="Maya"
        status="ready"
        acknowledgment="Thanks for the notes on Maya."
        question={QUESTION}
        {...props}
    />
);

describe('AiQuestionBlock', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('offers the question as a prompt Suggestion named for the student', () => {
        const onAccept = vi.fn();
        render(<AiQuestionBlock name="Maya" onAccept={onAccept} />);
        fireEvent.click(screen.getByRole('button', { name: 'Ask me about Maya, suggested' }));
        expect(onAccept).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('says what it is writing while generating, and marks the block busy', () => {
        render(<AiQuestionBlock name="Maya" status="generating" />);
        expect(screen.getByRole('status')).toHaveTextContent('Writing a question about Maya');
        expect(screen.getByText('This can take a few seconds.')).toBeInTheDocument();
        expect(screen.getByRole('status').closest('[aria-busy="true"]')).not.toBeNull();
        expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('shows the acknowledgment, the question and an optional answer when ready', () => {
        render(ready());
        expect(screen.getByText('Thanks for the notes on Maya.')).toBeInTheDocument();
        expect(screen.getByText(QUESTION)).toBeInTheDocument();
        const answer = screen.getByRole('textbox', { name: /Your answer/ });
        expect(answer).not.toBeRequired();
        expect(screen.getByText(/optional/i)).toBeInTheDocument();
    });

    it('reports what is typed and can hold the answer itself', () => {
        const onAnswerChange = vi.fn();
        render(ready({ onAnswerChange }));
        const answer = screen.getByRole('textbox', { name: /Your answer/ });
        fireEvent.change(answer, { target: { value: 'She liked the number line.' } });
        expect(onAnswerChange).toHaveBeenLastCalledWith('She liked the number line.');
        expect(answer).toHaveValue('She liked the number line.');
    });

    it('can be controlled by the page', () => {
        render(ready({ answer: 'Typed by the page', onAnswerChange: () => {} }));
        expect(screen.getByRole('textbox', { name: /Your answer/ })).toHaveValue('Typed by the page');
    });

    it('is a quiet empty state with no error role and no retry', () => {
        render(<AiQuestionBlock name="Maya" status="empty" />);
        expect(screen.getByText('No question for Maya')).toBeInTheDocument();
        expect(screen.getByText('A question shows up here when there is something worth asking.')).toBeInTheDocument();
        expect(screen.queryByRole('alert')).toBeNull();
        expect(screen.queryByRole('button')).toBeNull();
    });

    it('falls back to empty when it is ready with no question', () => {
        render(ready({ question: null }));
        expect(screen.getByText('No question for Maya')).toBeInTheDocument();
        expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('ends in the empty state when generating takes longer than 20 seconds', () => {
        const onTimeout = vi.fn();
        render(<AiQuestionBlock name="Maya" status="generating" onTimeout={onTimeout} />);
        expect(AI_QUESTION_TIMEOUT_MS).toBe(20000);
        act(() => { vi.advanceTimersByTime(19999); });
        expect(screen.getByRole('status')).toHaveTextContent('Writing a question about Maya');
        expect(onTimeout).not.toHaveBeenCalled();
        act(() => { vi.advanceTimersByTime(1); });
        expect(onTimeout).toHaveBeenCalledTimes(1);
        expect(screen.getByText('No question for Maya')).toBeInTheDocument();
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('shows the question when it arrives before the timeout, and never times out after', () => {
        const onTimeout = vi.fn();
        const { rerender } = render(<AiQuestionBlock name="Maya" status="generating" onTimeout={onTimeout} />);
        act(() => { vi.advanceTimersByTime(5000); });
        rerender(ready({ onTimeout }));
        act(() => { vi.advanceTimersByTime(60000); });
        expect(onTimeout).not.toHaveBeenCalled();
        expect(screen.getByText(QUESTION)).toBeInTheDocument();
    });

    it('never blocks Submit: a form around it submits with the answer empty', () => {
        const onSubmit = vi.fn((event) => event.preventDefault());
        render(
            <form onSubmit={onSubmit} aria-label="Reflection">
                {ready()}
                <button type="submit">Submit</button>
            </form>,
        );
        const form = screen.getByRole('form', { name: 'Reflection' });
        expect(form.checkValidity()).toBe(true);
        fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
        expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('exports its statuses', () => {
        expect(AI_QUESTION_STATUSES).toEqual(['offered', 'generating', 'ready', 'empty']);
    });
});
