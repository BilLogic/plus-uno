import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AiQuestionBlock, { AI_QUESTION_STATUSES, AI_QUESTION_STEP_MS, AI_QUESTION_TIMEOUT_MS } from '.';

const QUESTION = 'What helped Maya follow the fractions lesson today?';
const SOURCES = [
    { key: 'notes', icon: 'note-sticky', label: 'Your notes on Maya', status: 'Reading your notes', lines: [{ when: 'Today', text: 'quiet during word problems', hit: true }], finding: 'Today she went quiet.' },
    { key: 'past', icon: 'file-lines', label: 'Her past reflections', status: 'Reading 6 reflections', lines: [{ when: 'Mar 2', text: 'Warmed up fast.' }], finding: 'Quiet has meant working it out.' },
];
const ready = (props) => <AiQuestionBlock name="Maya" status="ready" question={QUESTION} {...props} />;
const tick = (ms = AI_QUESTION_STEP_MS) => act(() => { vi.advanceTimersByTime(ms); });
const line = () => document.querySelector('.plus-ai-question__status').textContent; // the Tag carries its own, empty, status

describe('AiQuestionBlock', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('says what it is writing when it has no sources to show', () => {
        render(<AiQuestionBlock name="Maya" />);
        expect(line()).toBe('Writing a question about Maya');
        expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('names the source being read and follows the work, one step at a time', () => {
        const { rerender } = render(<AiQuestionBlock name="Maya" sources={SOURCES} />);
        expect(line()).toBe('Reading your notes');
        tick();
        expect(line(), 'nothing is finished, so it stays').toBe('Reading your notes');
        rerender(<AiQuestionBlock name="Maya" sources={SOURCES} read={2} />);
        tick();
        expect(line()).toBe('Reading 6 reflections');
        tick();
        expect(line()).toBe('Writing a question about Maya');
    });

    it('holds a question that arrives early until every source has had its step', () => {
        const { rerender } = render(<AiQuestionBlock name="Maya" sources={SOURCES} />);
        rerender(ready({ sources: SOURCES }));
        expect(screen.queryByRole('textbox')).toBeNull();
        tick();
        expect(screen.queryByRole('textbox')).toBeNull();
        tick();
        expect(screen.queryByRole('textbox'), 'the finished trail fades first').toBeNull();
        tick(140);
        expect(screen.getByRole('textbox', { name: /Your answer/ })).toBeInTheDocument();
        expect(screen.getAllByText(QUESTION).length).toBeGreaterThan(0);
    });

    it('shows a question that was already there with no trail, and keeps what it read behind a toggle', () => {
        render(ready({ sources: SOURCES }));
        expect(screen.getByText(QUESTION)).toBeInTheDocument();
        expect(screen.queryByText('Today she went quiet.')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: /Thought through 2 sources/ }));
        expect(screen.getByText('Today she went quiet.')).toBeInTheDocument();
    });

    it('never takes focus', () => {
        const { rerender } = render(<><button type="button">Effort</button><AiQuestionBlock name="Maya" /></>);
        screen.getByRole('button', { name: 'Effort' }).focus();
        rerender(<><button type="button">Effort</button>{ready()}</>);
        expect(screen.getByRole('button', { name: 'Effort' })).toHaveFocus();
    });

    it('takes an optional answer, held by itself or by the page', () => {
        const onAnswerChange = vi.fn();
        const { unmount } = render(ready({ onAnswerChange }));
        const answer = screen.getByRole('textbox', { name: /Your answer/ });
        expect(answer).not.toBeRequired();
        fireEvent.change(answer, { target: { value: 'The number line.' } });
        expect(onAnswerChange).toHaveBeenLastCalledWith('The number line.');
        expect(answer).toHaveValue('The number line.');
        unmount();
        render(ready({ answer: 'Typed by the page', onAnswerChange: () => {} }));
        expect(screen.getByRole('textbox', { name: /Your answer/ })).toHaveValue('Typed by the page');
    });

    it('is a quiet empty state, also when it is ready with no question', () => {
        render(<AiQuestionBlock name="Maya" status="ready" question={null} />);
        expect(screen.getByText('No question for Maya')).toBeInTheDocument();
        expect(screen.queryByRole('alert')).toBeNull();
        expect(screen.queryByRole('button')).toBeNull();
    });

    it('ends in the empty state when generating takes longer than 20 seconds', () => {
        const onTimeout = vi.fn();
        render(<AiQuestionBlock name="Maya" onTimeout={onTimeout} />);
        expect(AI_QUESTION_TIMEOUT_MS).toBe(20000);
        tick(19999);
        expect(onTimeout).not.toHaveBeenCalled();
        tick(1);
        expect(onTimeout).toHaveBeenCalledTimes(1);
        expect(screen.getByText('No question for Maya')).toBeInTheDocument();
    });

    it('never blocks Submit', () => {
        const onSubmit = vi.fn((event) => event.preventDefault());
        render(<form onSubmit={onSubmit} aria-label="Reflection">{ready()}<button type="submit">Submit</button></form>);
        fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
        expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('exports its statuses', () => {
        expect(AI_QUESTION_STATUSES).toEqual(['generating', 'ready', 'empty']);
    });
});
