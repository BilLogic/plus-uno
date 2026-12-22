import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import AiMessage, { AiFeedback } from '.';

const up = () => screen.getByRole('button', { name: 'Good answer' });
const down = () => screen.getByRole('button', { name: 'Bad answer' });

describe('AiFeedback', () => {
    it('is a named group of two buttons, neither chosen at first', () => {
        render(<AiFeedback onFeedback={() => {}} />);
        expect(screen.getByRole('group', { name: 'Rate this answer' })).toBeInTheDocument();
        expect(up()).toHaveAttribute('aria-pressed', 'false');
        expect(down()).toHaveAttribute('aria-pressed', 'false');
    });

    it('keeps one selected at a time, reports it, and clears on a second press', () => {
        const onFeedback = vi.fn();
        render(<AiFeedback onFeedback={onFeedback} />);
        fireEvent.click(up());
        expect(onFeedback).toHaveBeenLastCalledWith({ rating: 'up' });
        expect(up()).toHaveAttribute('aria-pressed', 'true');
        fireEvent.click(down());
        expect(onFeedback).toHaveBeenLastCalledWith({ rating: 'down' });
        expect(up()).toHaveAttribute('aria-pressed', 'false');
        expect(down()).toHaveAttribute('aria-pressed', 'true');
        fireEvent.click(down());
        expect(onFeedback).toHaveBeenLastCalledWith({ rating: null });
        expect(down()).toHaveAttribute('aria-pressed', 'false');
    });

    it('is one tab stop, and arrow keys move between the thumbs without choosing one', async () => {
        const user = userEvent.setup();
        const onFeedback = vi.fn();
        render(<><AiFeedback onFeedback={onFeedback} /><button type="button">Next</button></>);
        await user.tab();
        expect(up()).toHaveFocus();
        await user.keyboard('{ArrowRight}');
        expect(down()).toHaveFocus();
        expect(onFeedback).not.toHaveBeenCalled();
        await user.tab();
        expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
        await user.tab({ shift: true });
        await user.keyboard('{ArrowLeft}{Enter}');
        expect(onFeedback).toHaveBeenLastCalledWith({ rating: 'up' });
    });

    it('leaves arrow keys and Home to the comment', async () => {
        const user = userEvent.setup();
        render(<AiFeedback onFeedback={() => {}} />);
        await user.click(down());
        const field = await screen.findByRole('textbox', { name: /What went wrong/ });
        await user.type(field, 'ong{Home}Too l{ArrowLeft}{ArrowRight}');
        expect(field).toHaveFocus();
        expect(field).toHaveValue('Too long');
    });

    it('announces a calm thanks once rated', () => {
        render(<AiFeedback onFeedback={() => {}} />);
        const status = screen.getByRole('status');
        expect(status).toHaveTextContent('');
        fireEvent.click(up());
        expect(status).toHaveTextContent('Thanks. Marked as a good answer.');
    });

    it('offers an optional comment on thumbs down and sends it', async () => {
        const onFeedback = vi.fn();
        render(<AiFeedback onFeedback={onFeedback} />);
        fireEvent.click(down());
        const field = await screen.findByRole('textbox', { name: /What went wrong/ });
        expect(down()).not.toHaveAttribute('aria-expanded');
        await waitFor(() => expect(screen.getByRole('dialog')).toContainElement(document.activeElement));
        fireEvent.change(field, { target: { value: 'Wrong student' } });
        fireEvent.click(screen.getByRole('button', { name: 'Send' }));
        expect(onFeedback).toHaveBeenLastCalledWith({ rating: 'down', comment: 'Wrong student' });
        await waitFor(() => expect(screen.queryByRole('textbox', { name: /What went wrong/ })).toBeNull());
    });

    it('lets the comment be skipped', async () => {
        const onFeedback = vi.fn();
        render(<AiFeedback onFeedback={onFeedback} />);
        fireEvent.click(down());
        fireEvent.click(await screen.findByRole('button', { name: 'Skip' }));
        await waitFor(() => expect(screen.queryByRole('textbox', { name: /What went wrong/ })).toBeNull());
        await waitFor(() => expect(down()).toHaveFocus());
        expect(onFeedback).toHaveBeenCalledTimes(1);
        expect(down()).toHaveAttribute('aria-pressed', 'true');
    });

    it('hands focus back on a press outside, also where the press on the thumb did not focus it, as in Safari', async () => {
        const user = userEvent.setup();
        render(<AiFeedback onFeedback={() => {}} />);
        fireEvent.click(down());
        await waitFor(() => expect(screen.getByRole('dialog')).toContainElement(document.activeElement));
        await user.click(document.body);
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        await waitFor(() => expect(down()).toHaveFocus());
    });

    it('follows a controlled value', () => {
        render(<AiFeedback value="up" onFeedback={() => {}} />);
        expect(up()).toHaveAttribute('aria-pressed', 'true');
    });
});

describe('AiFeedback for an agent', () => {
    it('reads the rating, needs a person to rate, and ignores a name that is not a rating', async () => {
        const onFeedback = vi.fn();
        render(<AiFeedback defaultValue="up" onFeedback={onFeedback} />);
        const rate = (agent, value) => {
            const entry = agent.snapshot().find((item) => item.label === 'Rate this answer');
            expect(entry.value).toEqual(['up']);
            return agent.act({ steps: [{ ref: entry.ref, action: 'setValue', args: [[value]] }] });
        };
        const refused = await rate(createAgent(), 'down');
        expect(JSON.stringify(refused)).toContain('Needs a person');
        await rate(createAgent({ allow: () => true }), 'a typo');
        expect(onFeedback).not.toHaveBeenCalled();
    });
});

describe('AiMessage feedback', () => {
    it('offers thumbs on a finished answer when onFeedback is given', () => {
        const { rerender } = render(<AiMessage text="Done." />);
        expect(screen.queryByRole('group', { name: 'Rate this answer' })).toBeNull();
        rerender(<AiMessage text="Done." onFeedback={() => {}} />);
        expect(screen.getByRole('group', { name: 'Rate this answer' })).toBeInTheDocument();
        rerender(<AiMessage status="streaming" text="Do" onFeedback={() => {}} />);
        expect(screen.queryByRole('group', { name: 'Rate this answer' })).toBeNull();
    });
});
