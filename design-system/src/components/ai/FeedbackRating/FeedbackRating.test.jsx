import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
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

    it('can be controlled by the page', () => {
        const { rerender } = render(<FeedbackRating value="helpful" onFeedback={() => {}} />);
        expect(button('Helpful')).toHaveAttribute('aria-pressed', 'true');
        fireEvent.click(button('Inaccurate'));
        expect(button('Helpful')).toHaveAttribute('aria-pressed', 'true');
        rerender(<FeedbackRating value="inaccurate" onFeedback={() => {}} />);
        expect(button('Inaccurate')).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('textbox', { name: /What is inaccurate/ })).toBeInTheDocument();
    });

    it('announces the rating politely', () => {
        render(<FeedbackRating onFeedback={() => {}} />);
        expect(screen.getByRole('status')).toHaveTextContent('');
        fireEvent.click(button('Helpful'));
        expect(screen.getByRole('status')).toHaveTextContent('Marked as helpful.');
    });

    it('exports its ratings', () => {
        expect(FEEDBACK_RATINGS).toEqual(['helpful', 'not-helpful', 'inaccurate']);
    });
});
