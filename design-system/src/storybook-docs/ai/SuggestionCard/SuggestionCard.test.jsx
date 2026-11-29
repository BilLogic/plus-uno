import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import SuggestionCard from './SuggestionCard.jsx';

const ITEM = { id: 'flag-1' };
const TITLE = "Maya joined Leo's session late";
const REASON = "The session started at 4:00 and the tutor's first message is at 4:09.";

const card = (props) => (
    <SuggestionCard item={ITEM} title={TITLE} reason={REASON} kind="flag" confidence="High" {...props} />
);
const root = () => screen.getByRole('group', { name: TITLE });
const choices = () => screen.getByRole('group', { name: 'Decision' });

describe('SuggestionCard', () => {
    it('offers Dismiss, Edit and Accept in that order, Accept last', () => {
        render(card());
        const names = [...choices().querySelectorAll('button')].map((b) => b.textContent.trim());
        expect(names).toEqual(['Dismiss', 'Edit', 'Accept']);
        expect(screen.getByText(REASON)).toBeInTheDocument();
    });

    it('shows the source, then a confidence band for an AI flag only', () => {
        const { rerender } = render(card());
        expect(screen.getByText('Suggested by AI')).toBeInTheDocument();
        expect(screen.getByText('High confidence')).toBeInTheDocument();
        rerender(card({ kind: 'suggestion' }));
        expect(screen.queryByText(/confidence/)).toBeNull();
        rerender(card({ source: 'supervisor' }));
        expect(screen.queryByText(/confidence/)).toBeNull();
        expect(screen.getByText('Suggested by your supervisor')).toBeInTheDocument();
    });

    it('renders the evidence slot', () => {
        render(card({ evidence: <p>Maya, 4:09: Sorry, my link was slow today.</p> }));
        expect(screen.getByText('Maya, 4:09: Sorry, my link was slow today.')).toBeInTheDocument();
    });

    it('Accept calls back with the item, keeps the source, notes the approval and drops the footer', async () => {
        const user = userEvent.setup();
        const onAccept = vi.fn();
        render(card({ onAccept }));
        await user.click(screen.getByRole('button', { name: 'Accept' }));
        expect(onAccept).toHaveBeenCalledWith(ITEM);
        expect(screen.getByText('Suggested by AI')).toBeInTheDocument();
        expect(screen.getByText('Supervisor approved')).toBeInTheDocument();
        expect(screen.queryByRole('group', { name: 'Decision' })).toBeNull();
        expect(root()).toHaveFocus();
    });

    it('Edit opens a Reason field with focus, hides the reason line and calls back with the item', async () => {
        const user = userEvent.setup();
        const onEdit = vi.fn();
        render(card({ onEdit }));
        await user.click(screen.getByRole('button', { name: 'Edit' }));
        expect(onEdit).toHaveBeenCalledWith(ITEM);
        const field = screen.getByRole('textbox', { name: 'Reason' });
        expect(field).toHaveFocus();
        expect(field).toHaveValue(REASON);
        expect(screen.queryByText(REASON)).toBeNull();
        expect(screen.getByRole('group', { name: 'Edit' })).toBeInTheDocument();
    });

    it('Save calls back with the item and the new reason, shows it, notes the edit and drops the footer', async () => {
        const user = userEvent.setup();
        const onSave = vi.fn();
        render(card({ onSave }));
        await user.click(screen.getByRole('button', { name: 'Edit' }));
        const field = screen.getByRole('textbox', { name: 'Reason' });
        await user.clear(field);
        await user.type(field, 'The first message is at 4:09.');
        await user.click(screen.getByRole('button', { name: 'Save' }));
        expect(onSave).toHaveBeenCalledWith(ITEM, 'The first message is at 4:09.');
        expect(screen.getByText('The first message is at 4:09.')).toBeInTheDocument();
        expect(screen.getByText('Suggested by AI')).toBeInTheDocument();
        expect(screen.getByText('Supervisor edited')).toBeInTheDocument();
        expect(screen.queryByRole('button')).toBeNull();
        expect(root()).toHaveFocus();
    });

    it('will not save an empty reason', async () => {
        const user = userEvent.setup();
        render(card());
        await user.click(screen.getByRole('button', { name: 'Edit' }));
        await user.clear(screen.getByRole('textbox', { name: 'Reason' }));
        expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    });

    it('Cancel changes nothing and hands focus back to Edit', async () => {
        const user = userEvent.setup();
        render(card());
        await user.click(screen.getByRole('button', { name: 'Edit' }));
        await user.type(screen.getByRole('textbox', { name: 'Reason' }), ' More.');
        await user.click(screen.getByRole('button', { name: 'Cancel' }));
        expect(screen.getByText(REASON)).toBeInTheDocument();
        expect(screen.queryByText('Supervisor edited')).toBeNull();
        expect(screen.getByRole('button', { name: 'Edit' })).toHaveFocus();
    });

    it('Dismiss calls back with the item, records a flag as Not a violation and keeps the source', async () => {
        const user = userEvent.setup();
        const onDismiss = vi.fn();
        render(card({ onDismiss }));
        await user.click(screen.getByRole('button', { name: 'Dismiss' }));
        expect(onDismiss).toHaveBeenCalledWith(ITEM);
        expect(screen.getByText('Not a violation')).toBeInTheDocument();
        expect(screen.getByText('Suggested by AI')).toBeInTheDocument();
        expect(screen.queryByRole('button')).toBeNull();
        expect(root()).toHaveFocus();
    });

    it('a dismissed suggestion that is not a flag records nothing', async () => {
        const user = userEvent.setup();
        render(card({ kind: 'suggestion' }));
        await user.click(screen.getByRole('button', { name: 'Dismiss' }));
        expect(screen.queryByText('Not a violation')).toBeNull();
        expect(screen.queryByRole('button')).toBeNull();
    });

    it('announces the decision politely', async () => {
        const user = userEvent.setup();
        render(card());
        expect(screen.getByRole('status')).toHaveTextContent('');
        await user.click(screen.getByRole('button', { name: 'Accept' }));
        expect(screen.getByRole('status')).toHaveTextContent('Accepted.');
    });

    it('is controlled by `state`: the page decides what the card shows', () => {
        const { rerender } = render(card({ state: 'open' }));
        expect(screen.getByRole('button', { name: 'Accept' })).toBeInTheDocument();
        rerender(card({ state: 'accepted' }));
        expect(screen.getByText('Supervisor approved')).toBeInTheDocument();
        rerender(card({ state: 'editing' }));
        expect(screen.getByRole('textbox', { name: 'Reason' })).toBeInTheDocument();
    });

    it('a supervisor suggestion carries no decision note even once accepted', () => {
        render(card({ source: 'supervisor', state: 'accepted' }));
        expect(screen.queryByText('Supervisor approved')).toBeNull();
    });
});
