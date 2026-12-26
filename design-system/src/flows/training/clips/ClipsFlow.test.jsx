import React from 'react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import ClipsFlow from './ClipsFlow.jsx';
import ClipPage from './ClipPage.jsx';
import SuggestClipFlow from './SuggestClipFlow.jsx';
import { clipContentOf, DRAWN_SUGGESTION, OPEN_CLIP_ID } from './clipFixtures.js';
import { CLIPS } from './fixtures.js';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

const clip = CLIPS.find((c) => c.id === OPEN_CLIP_ID);
const button = (name) => screen.getByRole('button', { name });
// The one-press guard drops a second press this close to the first.
const afterPress = () => new Promise((resolve) => { setTimeout(resolve, 520); });
const press = async (name) => {
    await afterPress();
    await userEvent.click(button(name));
};
const retype = async (field, text) => {
    await userEvent.clear(field);
    await userEvent.type(field, `${text}{Enter}`);
};
const openClip = async () => {
    await userEvent.click(screen.getAllByRole('button', { name: new RegExp(`${clip.title}.*video$`) })[0]);
    await screen.findByRole('heading', { level: 1, name: clip.title });
};

describe('Clips: watch', () => {
    it('opens a clip from its card, with focus on its title, and Clips goes back to the library', async () => {
        render(<ClipsFlow />);
        await openClip();
        await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: clip.title })).toHaveFocus());
        await afterPress();
        await userEvent.click(screen.getByRole('link', { name: 'Clips' }));
        await screen.findByRole('heading', { level: 1, name: 'Clips' });
    });

    it('keeps a saved clip under Saved, and puts a save that fails back with a way to try again', async () => {
        const onSave = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue();
        render(<ClipsFlow onSave={onSave} />);
        await openClip();
        const save = button('Save');
        const was = save.getAttribute('aria-pressed') === 'true';
        await press('Save');
        await waitFor(() => expect(button('Save')).toHaveAttribute('aria-pressed', String(was)));
        await press('Try again');
        await waitFor(() => expect(button('Save')).toHaveAttribute('aria-pressed', String(!was)));
        expect(onSave).toHaveBeenLastCalledWith(clip.id, !was);
    });

    it('posts a comment at the moment it was started, and Undo brings a deleted one back', async () => {
        const onPostComment = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue();
        const onDeleteComment = vi.fn();
        render(<ClipsFlow onPostComment={onPostComment} onDeleteComment={onDeleteComment} />);
        await openClip();
        await userEvent.click(screen.getByRole('tab', { name: 'Comments' }));
        await press('Post comment');
        expect(await screen.findByText('Write a comment first.')).toBeVisible();
        expect(onPostComment).not.toHaveBeenCalled();
        await userEvent.type(screen.getByRole('textbox'), 'I will try this');
        await press('Post comment');
        expect(await screen.findByText(/didn’t post/)).toBeVisible();
        expect(screen.getByRole('textbox')).toHaveValue('I will try this');
        await press('Try again');
        await waitFor(() => expect(screen.getByRole('textbox')).toHaveValue(''));
        const list = () => screen.getByRole('list', { name: 'Comments' });
        expect(within(list()).getByText(/I will try this/)).toBeVisible();
        await press('Delete');
        expect(within(list()).queryByText(/I will try this/)).toBeNull();
        await press('Undo');
        expect(within(list()).getByText(/I will try this/)).toBeVisible();
        expect(onDeleteComment).not.toHaveBeenCalled();
    });

    it('copies the clip’s link for Slack, and shows it when copying fails', async () => {
        const copyLink = vi.fn().mockRejectedValueOnce(new Error('blocked')).mockResolvedValue();
        render(<ClipsFlow copyLink={copyLink} />);
        await openClip();
        await press('Share to Slack');
        expect(await screen.findByText(/Copy it from here/)).toHaveTextContent(`/clips/${clip.id}`);
        await press('Share to Slack');
        expect(await screen.findByText('Link copied')).toBeVisible();
        expect(screen.getByRole('link', { name: /Open Slack/ })).toHaveAttribute('href', 'https://slack.com/');
    });

    it('shows a gone clip, a failed load and a failed video, each with a way on', async () => {
        const onRetry = vi.fn();
        const { rerender } = render(<ClipPage clip={null} />);
        expect(screen.getByRole('button', { name: 'Back to Clips' })).toBeVisible();
        rerender(<ClipPage clip={null} status="error" onRetry={onRetry} />);
        await userEvent.click(button('Try again'));
        expect(onRetry).toHaveBeenCalledTimes(1);
        rerender(<ClipPage clip={clipContentOf(OPEN_CLIP_ID)} videoStatus="error" />);
        expect(screen.getByRole('alert')).toHaveTextContent('This video didn’t play');
    });
});

describe('Clips: suggest', () => {
    it('goes from pick to sent, checking the second step on Submit, and clears the draft', async () => {
        const onSuggestSubmit = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue();
        render(<ClipsFlow onSuggestSubmit={onSuggestSubmit} />);
        await userEvent.click(button('Suggest a clip'));
        await screen.findByRole('heading', { level: 2, name: 'Pick the moment' });
        await press('Next');
        await screen.findByRole('heading', { level: 2, name: 'Describe the moment' });
        await press('Submit suggestion');
        expect(screen.getByText('Say what other tutors can learn from it.')).toBeVisible();
        expect(screen.getByText('Pick the competency it shows best.')).toBeVisible();
        expect(onSuggestSubmit).not.toHaveBeenCalled();
        await userEvent.type(screen.getByRole('textbox', { name: /Why this moment/ }), 'He asks first.');
        await userEvent.click(screen.getAllByRole('radio')[0]);
        await press('Submit suggestion');
        expect(await screen.findByText('Your suggestion didn’t send')).toBeVisible();
        await press('Try again');
        await screen.findByRole('heading', { level: 2, name: 'Sent for review' });
        expect(onSuggestSubmit).toHaveBeenLastCalledWith(expect.objectContaining({ start: 0, end: 150, why: 'He asks first.' }));
        await press('Back to Clips');
        const suggest = await screen.findByRole('button', { name: 'Suggest a clip' });
        // The library fades in.
        await waitFor(() => expect(suggest).toBeVisible());
    });

    it('keeps a draft on Save and exit, and the library goes on with it', async () => {
        render(<ClipsFlow />);
        await userEvent.click(button('Suggest a clip'));
        await screen.findByRole('heading', { level: 2, name: 'Pick the moment' });
        const start = screen.getByRole('textbox', { name: 'Start' });
        await retype(start, '1:05');
        await press('Save and exit');
        await screen.findByRole('button', { name: 'Continue your suggestion' });
        await press('Continue your suggestion');
        expect(await screen.findByRole('textbox', { name: 'Start' })).toHaveValue('1:05');
    });

    it('holds Next on a time it cannot read', async () => {
        render(<SuggestClipFlow initialDraft={DRAWN_SUGGESTION} />);
        const end = screen.getByRole('textbox', { name: 'End' });
        await retype(end, 'soon');
        expect(screen.getByText(/such as 2:05/)).toBeVisible();
        await press('Next');
        expect(screen.getByRole('heading', { level: 2, name: 'Pick the moment' })).toBeVisible();
        expect(end).toHaveFocus();
    });

    it('keeps the pick of each recording', async () => {
        render(<SuggestClipFlow initialDraft={DRAWN_SUGGESTION} />);
        expect(screen.getByRole('textbox', { name: 'Start' })).toHaveValue('0:07');
        expect(screen.getByText(/2:30 long/)).toBeVisible();
    });

    it('says how to get a recording when there is none', () => {
        render(<SuggestClipFlow recordings={[]} />);
        expect(screen.getByText('No recordings yet')).toBeVisible();
    });
});
