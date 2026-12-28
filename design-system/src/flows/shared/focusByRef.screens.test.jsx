import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import Transcript from '../admin/coaching/Transcript.jsx';
import { reviewOf } from '../admin/coaching/reviewFixtures.js';
import ToDoSectionSupervisor from '../home/ToDoSectionSupervisor.jsx';
import { SuggestClipBody } from '../training/clips/SuggestClipFlow.jsx';

describe('focus and scroll that screens move by ref', () => {
    afterEach(() => vi.restoreAllMocks());

    it('To do: closing a call-off Panel puts focus on the row link that opened it', async () => {
        const user = userEvent.setup();
        render(<ToDoSectionSupervisor />);
        const link = within(document.querySelector('[data-call-off]')).getByRole('link');
        await user.click(link);
        await user.click(screen.getByRole('button', { name: /^Close/ }));
        await waitFor(() => expect(link).toHaveFocus());
    });

    it('To do: Undo brings a decided call-off back with focus on its row link', async () => {
        const user = userEvent.setup();
        render(<ToDoSectionSupervisor />);
        await user.click(screen.getByRole('button', { name: /^Decide Nina Becker/ }));
        const panel = within(screen.getByRole('complementary', { name: 'Decide a call-off' }));
        await user.click(panel.getByRole('radio', { name: 'Excused' }));
        await user.click(panel.getByRole('button', { name: 'Save and next' }));
        await user.click(screen.getByRole('button', { name: 'Undo' }));
        await waitFor(() => expect(within(screen.getByTestId('supervisor-todo-row-calloff-nina-becker')).getByRole('link')).toHaveFocus());
    });

    it('Coaching transcript: the flag being decided scrolls into the transcript’s own box', async () => {
        const scrolled = [];
        Element.prototype.scrollTo = function scrollTo() { scrolled.push(this); };
        const review = reviewOf({ id: 'm1', tutor: 'Lucas', session: '2026-10-01', flags: 1 });
        render(<Transcript recording={review} flags={review.flags} activeFlagId={review.flags[0].id} />);
        await waitFor(() => expect(scrolled).toContain(screen.getByLabelText('Transcript', { selector: '[aria-label]:not(section)' })), { timeout: 2000 });
        delete Element.prototype.scrollTo;
    });

    it('Suggest a clip: the line being said is kept in view in the transcript’s box', () => {
        const moved = [];
        vi.spyOn(Element.prototype, 'scrollTop', 'set').mockImplementation(function set() { moved.push(this); });
        // Every line sits below the box that holds it.
        vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function rect() {
            return this.tagName === 'LI' ? { top: 500, bottom: 540 } : { top: 0, bottom: 100 };
        });
        render(<SuggestClipBody />);
        expect(moved).toContain(screen.getByLabelText('Transcript of the recording'));
    });
});
