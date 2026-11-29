import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CODE } from './AiSuggestionsCases.jsx';
import { ProvenanceIndicator } from '@/components';
import { AcceptEditDismiss } from './aiSuggestionsDemo.jsx';

const SOURCE = 'Suggested by AI';

describe('AI suggestions: the Accept, Edit and Dismiss example', () => {
    it('offers the three choices in the same order, with the same words', () => {
        render(<AcceptEditDismiss />);
        const names = screen.getAllByRole('button').map((b) => b.textContent.trim()).filter((t) => ['Dismiss', 'Edit', 'Accept'].includes(t));
        expect(names).toEqual(['Dismiss', 'Edit', 'Accept']); // Accept, the Primary, sits last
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

    it('offers no way back: once decided, the choices are gone and nothing is reversible', async () => {
        const user = userEvent.setup();
        render(<AcceptEditDismiss />);
        await user.click(screen.getByRole('button', { name: 'Dismiss' }));
        expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
        expect(screen.queryByRole('group', { name: 'Decision' })).toBeNull();
    });

    it('shows the confidence band on the flag, beside the source', () => {
        render(<AcceptEditDismiss />);
        expect(screen.getByText('High confidence')).toBeInTheDocument();
    });
});

describe('AI suggestions: who suggested it', () => {
    it.each([
        ['ai', 'Suggested by AI'],
        ['research-team', 'Suggested by the Research team'],
        ['supervisor', 'Suggested by your supervisor'],
    ])('the %s source reads %s and carries no confidence band of its own', (source, words) => {
        render(<ProvenanceIndicator source={source} />);
        expect(screen.getByText(words)).toBeInTheDocument();
        expect(screen.queryByText(/confidence/)).toBeNull();
    });

    it('an AI item a supervisor decided keeps the AI source beside the note', () => {
        render(<ProvenanceIndicator source="ai" decision="approved" />);
        expect(screen.getByText('Suggested by AI')).toBeInTheDocument();
        expect(screen.getByText('Supervisor approved')).toBeInTheDocument();
    });
});

describe('AI suggestions do and don\'t examples', () => {
    it('print each example from its own source', () => {
        expect(Object.keys(CODE)).toEqual(['SourceKept', 'SourceLost', 'DismissedRecorded', 'DismissedCounted', 'BandShown', 'RawNumber']);
        expect(CODE.DismissedRecorded).toContain('Not a violation');
    });
});
