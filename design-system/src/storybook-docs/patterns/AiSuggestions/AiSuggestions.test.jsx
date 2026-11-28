import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CODE } from './AiSuggestionsCases.jsx';
import { AcceptEditDismiss } from './aiSuggestionsDemo.jsx';

const SOURCE = 'Suggested by AI';

describe('AI suggestions: the Accept, Edit and Dismiss example', () => {
    it('offers the three choices in the same order, with the same words', () => {
        render(<AcceptEditDismiss />);
        const names = screen.getAllByRole('button').map((b) => b.textContent.trim()).filter((t) => ['Dismiss', 'Edit', 'Accept'].includes(t));
        expect(names).toEqual(['Dismiss', 'Edit', 'Accept']);
        expect(screen.getByText(SOURCE)).toBeInTheDocument();
    });

    it('Accept keeps the source and adds the approval note', async () => {
        const user = userEvent.setup();
        render(<AcceptEditDismiss />);
        await user.click(screen.getByRole('button', { name: 'Accept' }));
        expect(screen.getByText(SOURCE)).toBeInTheDocument();
        expect(screen.getByText('Supervisor approved')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Accept' })).toBeNull();
    });

    it('Edit opens the reason for changing and, once saved, keeps the source and adds the edited note', async () => {
        const user = userEvent.setup();
        render(<AcceptEditDismiss />);
        await user.click(screen.getByRole('button', { name: 'Edit' }));
        const reason = screen.getByRole('textbox', { name: 'Reason' });
        await user.clear(reason);
        await user.type(reason, 'The first message is at 4:09.');
        await user.click(screen.getByRole('button', { name: 'Save' }));
        expect(screen.getByText(SOURCE)).toBeInTheDocument();
        expect(screen.getByText('Supervisor edited')).toBeInTheDocument();
        expect(screen.getByText('The first message is at 4:09.')).toBeInTheDocument();
        expect(screen.queryByText('Supervisor approved')).toBeNull();
    });

    it('Cancel in Edit changes nothing', async () => {
        const user = userEvent.setup();
        render(<AcceptEditDismiss />);
        await user.click(screen.getByRole('button', { name: 'Edit' }));
        await user.click(screen.getByRole('button', { name: 'Cancel' }));
        expect(screen.queryByText('Supervisor edited')).toBeNull();
        expect(screen.getByRole('button', { name: 'Accept' })).toBeInTheDocument();
    });

    it('Dismiss records a flag as Not a violation and keeps the source', async () => {
        const user = userEvent.setup();
        render(<AcceptEditDismiss />);
        await user.click(screen.getByRole('button', { name: 'Dismiss' }));
        expect(screen.getByText('Not a violation')).toBeInTheDocument();
        expect(screen.getByText(SOURCE)).toBeInTheDocument();
        expect(screen.queryByText('Unexcused')).toBeNull();
    });

    it('Undo returns an undecided proposal', async () => {
        const user = userEvent.setup();
        render(<AcceptEditDismiss />);
        await user.click(screen.getByRole('button', { name: 'Accept' }));
        await user.click(screen.getByRole('button', { name: 'Undo' }));
        const choices = within(screen.getByRole('group', { name: 'Decision' }));
        expect(choices.getByRole('button', { name: 'Accept' })).toBeInTheDocument();
    });
});

describe('AI suggestions do and don\'t examples', () => {
    it('print each example from its own source', () => {
        expect(Object.keys(CODE)).toEqual(['SourceKept', 'SourceLost', 'DismissedRecorded', 'DismissedCounted']);
        expect(CODE.DismissedRecorded).toContain('Not a violation');
    });
});
