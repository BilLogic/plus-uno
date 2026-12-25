import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { heard } from '@/lib/heard';
import FeedbackRating, { FEEDBACK_RATINGS } from '.';

const button = (name) => screen.getByRole('button', { name });

describe('FeedbackRating', () => {
    it('is a named group of three toggle buttons, none chosen at first', () => {
        render(<FeedbackRating onFeedback={() => {}} />);
        expect(screen.getByRole('group', { name: 'Rate this item' })).toBeInTheDocument();
        for (const name of ['Helpful', 'Not helpful', 'Inaccurate']) {
            expect(button(name)).toHaveAttribute('aria-pressed', 'false');
        }
        expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('keeps one chosen at a time, reports it, and clears on a second press', () => {
        const onFeedback = vi.fn();
        render(<FeedbackRating onFeedback={onFeedback} />);
        fireEvent.click(button('Helpful'));
        expect(onFeedback).toHaveBeenLastCalledWith({ rating: 'helpful' });
        expect(button('Helpful')).toHaveAttribute('aria-pressed', 'true');
        fireEvent.click(button('Inaccurate'));
        expect(onFeedback).toHaveBeenLastCalledWith({ rating: 'inaccurate' });
        expect(button('Helpful')).toHaveAttribute('aria-pressed', 'false');
        expect(button('Inaccurate')).toHaveAttribute('aria-pressed', 'true');
        fireEvent.click(button('Inaccurate'));
        expect(onFeedback).toHaveBeenLastCalledWith({ rating: null });
        expect(button('Inaccurate')).toHaveAttribute('aria-pressed', 'false');
    });

    it('is one tab stop, and arrow keys move between the ratings without choosing one', async () => {
        const user = userEvent.setup();
        const onFeedback = vi.fn();
        render(<><FeedbackRating onFeedback={onFeedback} /><button type="button">Next</button></>);
        await user.tab();
        expect(button('Helpful')).toHaveFocus();
        await user.keyboard('{ArrowRight}');
        expect(button('Not helpful')).toHaveFocus();
        await user.keyboard('{ArrowLeft}{ArrowLeft}');
        expect(button('Inaccurate')).toHaveFocus();
        expect(onFeedback).not.toHaveBeenCalled();
        await user.tab();
        expect(button('Next')).toHaveFocus();
        await user.tab({ shift: true });
        await user.keyboard(' ');
        expect(onFeedback).toHaveBeenCalledTimes(1);
        expect(onFeedback).toHaveBeenLastCalledWith({ rating: 'inaccurate' });
    });

    it('opens no follow-up for Helpful', () => {
        render(<FeedbackRating onFeedback={() => {}} />);
        fireEvent.click(button('Helpful'));
        expect(screen.queryByRole('textbox')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
    });

    it.each([
        ['Not helpful', 'What would have helped?', 'not-helpful'],
        ['Inaccurate', 'What is inaccurate?', 'inaccurate'],
    ])('%s opens an optional follow-up in place, asking "%s"', (name, question, rating) => {
        const onFeedback = vi.fn();
        render(<FeedbackRating onFeedback={onFeedback} />);
        fireEvent.click(button(name));
        const field = screen.getByRole('textbox', { name: new RegExp(question.replace('?', '\\?')) });
        expect(field).not.toBeRequired();
        expect(screen.getByText(/optional/i)).toBeInTheDocument();
        expect(field).toHaveFocus();
        fireEvent.change(field, { target: { value: 'The wrong student.' } });
        fireEvent.click(button('Send'));
        expect(onFeedback).toHaveBeenLastCalledWith({ rating, comment: 'The wrong student.' });
    });

    it('sends with no comment, and closes the follow-up', () => {
        const onFeedback = vi.fn();
        render(<FeedbackRating onFeedback={onFeedback} />);
        fireEvent.click(button('Not helpful'));
        fireEvent.click(button('Send'));
        expect(onFeedback).toHaveBeenLastCalledWith({ rating: 'not-helpful', comment: '' });
        expect(screen.queryByRole('textbox')).toBeNull();
        expect(button('Not helpful')).toHaveAttribute('aria-pressed', 'true');
        expect(button('Not helpful')).toHaveFocus();
    });

    it('switching rating swaps the follow-up question, and clearing closes it', () => {
        render(<FeedbackRating onFeedback={() => {}} />);
        fireEvent.click(button('Not helpful'));
        expect(screen.getByRole('textbox', { name: /What would have helped/ })).toBeInTheDocument();
        fireEvent.click(button('Inaccurate'));
        expect(screen.getByRole('textbox', { name: /What is inaccurate/ })).toBeInTheDocument();
        expect(screen.queryByRole('textbox', { name: /What would have helped/ })).toBeNull();
        fireEvent.click(button('Inaccurate'));
        expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('keeps the comment through a change of rating, with focus in the new question, until it is sent', () => {
        render(<FeedbackRating onFeedback={() => {}} />);
        fireEvent.click(button('Not helpful'));
        fireEvent.change(screen.getByRole('textbox'), { target: { value: 'She was absent.' } });
        button('Inaccurate').focus();
        fireEvent.click(button('Inaccurate'));
        const field = screen.getByRole('textbox', { name: /What is inaccurate/ });
        expect(field).toHaveValue('She was absent.');
        expect(field).toHaveFocus();
        fireEvent.click(button('Send'));
        fireEvent.click(button('Not helpful'));
        expect(screen.getByRole('textbox')).toHaveValue('');
    });

    it('leaves focus where it is when the page answers a press late', () => {
        const ui = (value) => <><input aria-label="Note" /><FeedbackRating value={value} /></>;
        const { rerender } = render(ui(null));
        button('Inaccurate').focus();
        fireEvent.click(button('Inaccurate'));
        screen.getByLabelText('Note').focus();
        rerender(ui('inaccurate'));
        expect(screen.getByRole('textbox', { name: /What is inaccurate/ })).toBeInTheDocument();
        expect(screen.getByLabelText('Note')).toHaveFocus();
    });

    it('can be controlled by the page', () => {
        const { rerender } = render(<FeedbackRating value="helpful" onFeedback={() => {}} />);
        expect(button('Helpful')).toHaveAttribute('aria-pressed', 'true');
        fireEvent.click(button('Inaccurate'));
        expect(button('Helpful')).toHaveAttribute('aria-pressed', 'true');
        rerender(<FeedbackRating value="inaccurate" onFeedback={() => {}} />);
        expect(button('Inaccurate')).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('textbox', { name: /What is inaccurate/ })).toBeInTheDocument();
    });

    it('starts again from a rating and comment the page kept, and leaves focus alone', () => {
        const onFeedback = vi.fn();
        const onCommentChange = vi.fn();
        render(<FeedbackRating defaultValue="not-helpful" defaultComment="Show me" onCommentChange={onCommentChange} onFeedback={onFeedback} />);
        const field = screen.getByRole('textbox', { name: /What would have helped/ });
        expect(field).toHaveValue('Show me');
        expect(field).not.toHaveFocus();
        fireEvent.change(field, { target: { value: 'Show me the words' } });
        expect(onCommentChange).toHaveBeenLastCalledWith('Show me the words');
        fireEvent.click(button('Send'));
        expect(onFeedback).toHaveBeenLastCalledWith({ rating: 'not-helpful', comment: 'Show me the words' });
    });

    it('announces the rating politely', async () => {
        const { container } = render(<FeedbackRating onFeedback={() => {}} />);
        fireEvent.click(button('Helpful'));
        await waitFor(() => expect(heard()).toBe('Marked as helpful.'));
        expect(container.querySelector('[role="status"]')).toBeNull();
    });

    it('exports its ratings', () => {
        expect(FEEDBACK_RATINGS).toEqual(['helpful', 'not-helpful', 'inaccurate']);
    });
});

describe('FeedbackRating for an agent', () => {
    it('reads the rating, and rating it needs a person', async () => {
        const agent = createAgent();
        const onFeedback = vi.fn();
        render(<FeedbackRating defaultValue="helpful" onFeedback={onFeedback} />);
        const [entry, ...others] = agent.snapshot().filter((item) => item.label === 'Rate this item');
        expect(others).toEqual([]);
        expect(entry).toMatchObject({ value: ['helpful'] });
        expect(entry.actions).toContain('setValue');
        expect(entry.confirm).toBe('Rates this item in your name\nReplaces any rating you gave it');

        const refused = await agent.act({ steps: [{ ref: entry.ref, action: 'setValue', args: [['inaccurate']] }] });
        expect(refused.ok).toBe(false);
        expect(JSON.stringify(refused)).toContain('Needs a person');
        expect(onFeedback).not.toHaveBeenCalled();
    });

    it('drafts the comment, and sending it needs a person', async () => {
        const agent = createAgent();
        const onFeedback = vi.fn();
        render(<FeedbackRating onFeedback={onFeedback} />);
        fireEvent.click(button('Not helpful'));
        onFeedback.mockClear();
        const find = (test) => agent.snapshot().find(test);
        expect(find((item) => item.component === 'textarea').confirm).toBeUndefined();
        const send = find((item) => item.label === 'Send');
        expect(send.confirm).toBe('Sends the comment\nAttaches your Not helpful rating');
        expect((await agent.act({ steps: [{ ref: send.ref, action: 'press', args: [] }] })).ok).toBe(false);
        expect(onFeedback).not.toHaveBeenCalled();
    });

    it('rates, clears and ignores a rating it already has, when the person allows it', async () => {
        const agent = createAgent({ allow: () => true });
        const onFeedback = vi.fn();
        render(<FeedbackRating onFeedback={onFeedback} />);
        const ref = () => agent.snapshot().find((item) => item.label === 'Rate this item').ref;
        const run = (value) => agent.act({ steps: [{ ref: ref(), action: 'setValue', args: [value] }] });

        expect((await run(['not-helpful'])).ok).toBe(true);
        expect(onFeedback).toHaveBeenLastCalledWith({ rating: 'not-helpful' });
        expect(button('Not helpful')).toHaveAttribute('aria-pressed', 'true');
        onFeedback.mockClear();
        await run(['not-helpful']);
        await run(['a typo']);
        expect(onFeedback).not.toHaveBeenCalled();
        await run([]);
        expect(onFeedback).toHaveBeenLastCalledWith({ rating: null });
        expect(button('Not helpful')).toHaveAttribute('aria-pressed', 'false');
    });
});
