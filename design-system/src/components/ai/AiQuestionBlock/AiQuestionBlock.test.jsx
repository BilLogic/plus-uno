import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import AiQuestionBlock, { AI_QUESTION_STATUSES, AI_QUESTION_STEP_MS, AI_QUESTION_TIMEOUT_MS } from '.';

const QUESTION = 'What helped Maya follow the fractions lesson today?';
const SOURCES = [
    { key: 'notes', icon: 'note-sticky', label: 'Your notes on Maya', status: 'Reading your notes', lines: [{ when: 'Today', text: 'quiet during word problems', hit: true }], finding: 'Today she went quiet.' },
    { key: 'past', icon: 'file-lines', label: 'Her past reflections', status: 'Reading 6 reflections', lines: [{ when: 'Mar 2', text: 'Warmed up fast.' }], finding: 'Quiet has meant working it out.' },
];
const ready = (props) => <AiQuestionBlock name="Maya" status="ready" question={QUESTION} {...props} />;
const tick = (ms = AI_QUESTION_STEP_MS) => act(() => { vi.advanceTimersByTime(ms); });
const line = () => document.querySelector('.plus-ai-question__status').textContent;
const announcer = () => document.querySelector('.plus-ai-question [role="status"].visually-hidden'); // the Tag carries its own, empty, status
const THIRD = { key: 'transcript', icon: 'video', label: 'Past transcript', status: 'Reading a past transcript' };
const EMPTY = 'No question for Maya';

describe('AiQuestionBlock — agent layer', () => {
    it('exposes the Thought through sources disclosure to an agent', async () => {
        const agent = createAgent();
        render(ready({ sources: SOURCES }));
        const snap = agent.snapshot();
        const entry = snap.find((c) => c.component === 'collapsible' && c.label === 'Thought through 2 sources');
        expect(entry).toBeDefined();
        expect(entry.open).toBe(false);

        await agent.act({ steps: [{ ref: entry.ref, action: 'open' }] });
        expect(screen.getByText('Today she went quiet.')).toBeInTheDocument();
        expect(agent.snapshot().find((c) => c.ref === entry.ref).open).toBe(true);
    });
});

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
        expect(screen.getByRole('textbox', { name: `${QUESTION} (optional)` })).toBeInTheDocument();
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
        const answer = screen.getByRole('textbox', { name: `${QUESTION} (optional)` });
        expect(answer).not.toBeRequired();
        fireEvent.change(answer, { target: { value: 'The number line.' } });
        expect(onAnswerChange).toHaveBeenLastCalledWith('The number line.');
        expect(answer).toHaveValue('The number line.');
        unmount();
        render(ready({ answer: 'Typed by the page', onAnswerChange: () => {} }));
        expect(screen.getByRole('textbox', { name: `${QUESTION} (optional)` })).toHaveValue('Typed by the page');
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

    it('advances a finished source once it has had its step, however often the work reports', () => {
        const sources = [...SOURCES, THIRD];
        const block = (read) => <AiQuestionBlock name="Maya" sources={sources} read={read} />;
        const { rerender } = render(block(0));
        tick(1000);
        rerender(block(1));
        tick(800);
        expect(line(), '1.8 s after the first appeared').toBe('Reading 6 reflections');
        tick(200);
        rerender(block(2));
        tick(1000);
        rerender(block(3));
        tick(600);
        expect(line(), '1.8 s after the second appeared').toBe('Reading a past transcript');
        tick();
        expect(line()).toBe('Writing a question about Maya');
    });

    it('never carries one person\'s answer over to another', () => {
        const { rerender } = render(ready());
        fireEvent.change(screen.getByRole('textbox'), { target: { value: 'She was quiet.' } });
        rerender(<AiQuestionBlock name="Leo" status="ready" question="What helped Leo today?" />);
        expect(screen.getByRole('textbox')).toHaveValue('');
    });

    it('starts the trail over when it is asked to generate again', () => {
        const { rerender } = render(<AiQuestionBlock name="Maya" sources={SOURCES} read={2} />);
        tick();
        tick();
        rerender(ready({ sources: SOURCES }));
        tick(140);
        expect(screen.getByRole('textbox')).toBeInTheDocument();
        rerender(<AiQuestionBlock name="Maya" sources={SOURCES} />);
        expect(line()).toBe('Reading your notes');
    });

    it('starts the trail and the clock over for another name', () => {
        const onTimeout = vi.fn();
        const { rerender } = render(<AiQuestionBlock name="Maya" sources={SOURCES} read={2} onTimeout={onTimeout} />);
        tick();
        expect(line()).toBe('Reading 6 reflections');
        tick(15000);
        rerender(<AiQuestionBlock name="Leo" sources={SOURCES} onTimeout={onTimeout} />);
        expect(line()).toBe('Reading your notes');
        tick(19999);
        expect(onTimeout).not.toHaveBeenCalled();
    });

    it('stays empty when the question comes after the timeout, until it generates again', () => {
        const { rerender } = render(<AiQuestionBlock name="Maya" />);
        tick(AI_QUESTION_TIMEOUT_MS);
        rerender(ready());
        expect(screen.getByText(EMPTY)).toBeInTheDocument();
        expect(screen.queryByRole('textbox')).toBeNull();
        rerender(<AiQuestionBlock name="Maya" />);
        expect(line()).toBe('Writing a question about Maya');
        rerender(ready());
        tick();
        expect(screen.getByRole('textbox')).toBeInTheDocument();
    });

    it('announces the work and the question from one region outside anything busy', () => {
        const { rerender } = render(<AiQuestionBlock name="Maya" />);
        const region = announcer();
        expect(region).toHaveTextContent('Writing a question about Maya');
        expect(region.closest('[aria-busy]')).toBeNull();
        expect(document.querySelector('.plus-ai-question__status')).not.toHaveAttribute('role');
        rerender(ready());
        expect(announcer()).toBe(region);
        expect(region).toHaveTextContent('A question about Maya is ready');
    });

    it('announces the empty state from the same region', () => {
        const { rerender } = render(<AiQuestionBlock name="Maya" />);
        const region = announcer();
        rerender(<AiQuestionBlock name="Maya" status="empty" />);
        expect(announcer()).toBe(region);
        expect(region).toHaveTextContent('There is no question for Maya');
    });

    it('says nothing for a question that was already there', () => {
        render(ready());
        expect(announcer()).toHaveTextContent('');
    });

    it('labels the answer field with the visible question', () => {
        const { rerender } = render(<AiQuestionBlock name="Maya" />);
        rerender(ready());
        const answer = screen.getByRole('textbox', { name: `${QUESTION} (optional)` });
        const label = document.getElementById(answer.getAttribute('aria-labelledby'));
        expect(label).toHaveClass('plus-ai-question__question');
        expect(label).not.toHaveClass('visually-hidden');
    });
});
