import React from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { MATCH_RECORDS } from '../fixtures.js';
import RosterChangesSection, {
    EMPTY_REPORT,
    outcomeText,
    PreferredNameEdit,
    reportChangeText,
    reportErrors,
    reportToSend,
    rosterTagOf,
    shownAs,
} from './RosterChangesSection.jsx';
import * as stories from '@/screens/toolkit/session-view/RosterChangesSection.stories.jsx';

/**
 * Toolkit › Parts › Roster changes: what a report is missing and how the
 * wrap-up words it, a student shown by a preferred name, the roster tags,
 * the name editor's keys, and each drawn state's story on jsdom.
 */
const composed = composeStories(stories);

// A story run stays mounted until the next one starts, so it is unmounted first (loading a story runs the last
// run's cleanups), and its open menu's portal leaves with it.
afterEach(async () => {
    cleanup();
    await composed.ReportMoved.load();
    document.body.innerHTML = '';
});

const IRIS = { id: 'iris-calloway', name: 'Iris Calloway', firstName: 'Iris' };

describe('Flows › Toolkit › Parts › Roster changes', () => {
    it('asks for what changed first, then the class for a move or the record for the same student', () => {
        expect(reportErrors(EMPTY_REPORT)).toEqual({ change: 'Pick what changed' });
        expect(reportErrors({ ...EMPTY_REPORT, change: 'moved', detail: '  ' })).toEqual({ detail: 'Add the class' });
        expect(reportErrors({ ...EMPTY_REPORT, change: 'same' })).toEqual({ match: 'Pick the record' });
        expect(reportErrors({ ...EMPTY_REPORT, change: 'left' })).toEqual({});
        expect(reportErrors({ ...EMPTY_REPORT, change: 'other' })).toEqual({});
    });

    it('words each sent report as the wrap-up lists it', () => {
        const at = '3:52 PM';
        expect(reportChangeText({ change: 'moved', detail: "Mr. Osei's class", at })).toBe("Move to Mr. Osei's class · sent 3:52 PM");
        expect(reportChangeText({ change: 'left', at })).toBe('Left the school · sent 3:52 PM');
        expect(reportChangeText({ change: 'same', match: MATCH_RECORDS[1].id, at }, MATCH_RECORDS)).toBe('Same student as Lena Ortiz · sent 3:52 PM');
        expect(reportChangeText({ change: 'other', at })).toBe('Something else · sent 3:52 PM');
    });

    it('shows a student by the preferred name, keeping the legal name', () => {
        expect(shownAs(IRIS)).toEqual({ ...IRIS, legalName: 'Iris Calloway' });
        expect(shownAs(IRIS, { name: 'Izzy' })).toEqual({ ...IRIS, name: 'Izzy Calloway', firstName: 'Izzy', legalName: 'Iris Calloway' });
    });

    it('tags a student Move pending once a change is sent, else Added today for a walk-in', () => {
        const walkIn = { addedBy: 'Jordan', at: '3:41 PM' };
        expect(rosterTagOf(IRIS, { supervisor: 'Sam R.' })).toBeUndefined();
        expect(rosterTagOf(IRIS, { walkIn, supervisor: 'Sam R.' })).toEqual({
            text: 'Added today', appearance: 'info', tip: 'Jordan added Iris at 3:41 PM. Iris stays on this roster.',
        });
        expect(rosterTagOf(IRIS, { walkIn, report: { at: '3:52 PM' }, supervisor: 'Sam R.' })).toEqual({
            text: 'Move pending', appearance: 'warning', tip: "Sent to Sam R. at 3:52 PM. Iris stays here until it's approved.",
        });
    });

    it('sends only the answers that belong to the change picked', () => {
        const filled = { change: 'left', detail: "Mr. Osei's class", match: 'lena-ortiz', note: 'Moved away.' };
        expect(reportToSend(filled)).toEqual({ change: 'left', detail: '', match: null, note: 'Moved away.' });
        expect(reportToSend({ ...filled, change: 'moved', detail: '  Room 12 ' })).toEqual({ change: 'moved', detail: 'Room 12', match: null, note: 'Moved away.' });
        expect(reportToSend({ ...filled, change: 'same' })).toEqual({ change: 'same', detail: '', match: 'lena-ortiz', note: 'Moved away.' });
    });

    it('words the supervisor’s decisions', () => {
        expect(outcomeText({ decision: 'approved', student: 'Lena Duarte', toClass: "Mr. Osei's class" }, 'Sam R.')).toBe("Sam R. approved: Lena Duarte moved to Mr. Osei's class.");
        expect(outcomeText({ decision: 'declined', student: 'Wren Haddad', reason: 'Not this term.' }, 'Sam R.')).toBe('Sam R. declined your request for Wren Haddad: "Not this term."');
    });

    it('saves the trimmed name on Enter and cancels on Escape without the key reaching the pop-up', async () => {
        const user = userEvent.setup();
        const onSave = vi.fn();
        const onCancel = vi.fn();
        const outside = vi.fn();
        render(
            <div onKeyDown={(event) => { if (event.key === 'Escape') outside(); }}>
                <PreferredNameEdit legalName="Iris Calloway" defaultValue="Iris" onSave={onSave} onCancel={onCancel} />
            </div>
        );
        const field = screen.getByRole('textbox', { name: 'Preferred name' });
        await user.clear(field);
        await user.type(field, '  Izzy {Enter}');
        expect(onSave).toHaveBeenCalledWith('Izzy');
        await user.keyboard('{Escape}');
        expect(onCancel).toHaveBeenCalledTimes(1);
        expect(outside).not.toHaveBeenCalled();
    });

    it('treats Save with the name emptied or unchanged as Cancel', async () => {
        const user = userEvent.setup();
        const onSave = vi.fn();
        const onCancel = vi.fn();
        render(<PreferredNameEdit legalName="Iris Calloway" defaultValue="Iris" onSave={onSave} onCancel={onCancel} />);
        await user.click(screen.getByRole('button', { name: 'Save' }));
        const field = screen.getByRole('textbox', { name: 'Preferred name' });
        await user.clear(field);
        await user.type(field, '   {Enter}');
        expect(onCancel).toHaveBeenCalledTimes(2);
        expect(onSave).not.toHaveBeenCalled();
    });

    it('shows failure message and offers Try again when save fails, keeping typed value', async () => {
        const user = userEvent.setup();
        const onSave = vi.fn()
            .mockImplementationOnce(() => Promise.reject(new Error('offline')))
            .mockImplementation(() => Promise.resolve());
        render(<PreferredNameEdit legalName="Iris Calloway" defaultValue="Iris" onSave={onSave} />);
        const field = screen.getByRole('textbox', { name: 'Preferred name' });
        await user.clear(field);
        await user.type(field, 'Izzy');
        await user.click(screen.getByRole('button', { name: 'Save' }));
        expect(screen.getByText('Preferred name didn’t save')).toBeInTheDocument();
        expect(screen.getByText('The name you typed is kept. Check your connection, then Try again.')).toBeInTheDocument();
        expect(field).toHaveValue('Izzy');
        expect(field).not.toHaveAttribute('aria-invalid', 'true');
        const retry = screen.getByRole('button', { name: 'Try again' });
        await user.click(retry);
        expect(onSave).toHaveBeenCalledTimes(2);
        expect(screen.queryByText('Preferred name didn’t save')).toBeNull();
    });

    it('puts the failure message under the field row, announced as an alert, and Try again is described by it', async () => {
        const user = userEvent.setup();
        const onSave = vi.fn(() => Promise.reject(new Error('offline')));
        render(<PreferredNameEdit legalName="Iris Calloway" defaultValue="Iris" onSave={onSave} />);
        const field = screen.getByRole('textbox', { name: 'Preferred name' });
        await user.clear(field);
        await user.type(field, 'Izzy');
        expect(screen.queryByRole('alert')).toBeNull();
        await user.click(screen.getByRole('button', { name: 'Save' }));
        const message = await screen.findByRole('alert');
        const retry = screen.getByRole('button', { name: 'Try again' });
        // In reading order the message follows the field and its buttons.
        expect(field.compareDocumentPosition(message) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(retry.compareDocumentPosition(message) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(retry).toHaveAccessibleDescription(/Preferred name didn’t save/);
        // The field keeps the legal name as its description.
        expect(field).toHaveAccessibleDescription('Legal name stays Iris Calloway.');
    });

    it('ignores second press on Try again while save is in flight', async () => {
        const user = userEvent.setup();
        let finishSave;
        const onSave = vi.fn()
            .mockImplementationOnce(() => Promise.reject(new Error('offline')))
            .mockImplementation(() => new Promise((resolve) => { finishSave = resolve; }));
        render(<PreferredNameEdit legalName="Iris Calloway" defaultValue="Iris" onSave={onSave} />);
        const field = screen.getByRole('textbox', { name: 'Preferred name' });
        await user.clear(field);
        await user.type(field, 'Izzy');
        await user.click(screen.getByRole('button', { name: 'Save' }));
        expect(screen.getByText('Preferred name didn’t save')).toBeInTheDocument();
        const retry = screen.getByRole('button', { name: 'Try again' });
        await user.click(retry);
        await user.click(retry);
        expect(onSave).toHaveBeenCalledTimes(2);
        finishSave();
    });

    it('marks the field to fix and shows the follow-up the choice asks for', () => {
        const { rerender } = render(<RosterChangesSection report={EMPTY_REPORT} errors={{ change: 'Pick what changed' }} />);
        expect(screen.getByText('Pick what changed')).toBeInTheDocument();
        expect(screen.queryByRole('textbox', { name: 'Which class now?' })).toBeNull();
        rerender(<RosterChangesSection report={{ ...EMPTY_REPORT, change: 'moved' }} errors={{ detail: 'Add the class' }} />);
        const group = screen.getByRole('radiogroup', { name: 'What changed?' });
        expect(within(group).getByRole('textbox', { name: 'Which class now?' })).toHaveAttribute('aria-invalid', 'true');
        rerender(<RosterChangesSection report={{ ...EMPTY_REPORT, change: 'same' }} records={MATCH_RECORDS} />);
        expect(within(group).getByRole('radiogroup', { name: 'Which record?' })).toBeInTheDocument();
        expect(screen.queryByRole('textbox', { name: 'Which class now?' })).toBeNull();
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (!Story.play || key === 'PartPageStory') continue;
        it(`draws ${Story.storyName ?? key}`, async () => { await Story.run(); }, 20000);
    }
});
