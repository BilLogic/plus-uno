import React, { useState } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import AiNoteCleanup from '.';

const SEGMENTS = [{ id: 'a', from: 'hermione', to: 'Hermione' }, ' went ', { id: 'b', from: 'quit', to: 'quiet' }, '.'];

/** A page that owns the status, the way the docs use it. */
const Page = ({ initial = 'idle' }) => {
    const [status, setStatus] = useState(initial);
    const [note, setNote] = useState('hermione went quit.');
    return (
        <>
            <button type="button">Elsewhere</button>
            <AiNoteCleanup value={note} onValueChange={setNote} status={status} segments={SEGMENTS} onTidy={() => setStatus('working')} onResolve={() => setStatus('idle')} />
            <button type="button" onClick={() => setStatus('review')}>Changes arrive</button>
        </>
    );
};
const field = () => screen.getByRole('textbox', { name: 'Session note' });
const button = (name) => screen.getByRole('button', { name });
const press = (name) => {
    act(() => { button(name).focus(); });
    fireEvent.click(button(name));
};
/** The page's answer arriving: `fireEvent` leaves focus where it is. */
const arrive = () => fireEvent.click(button('Changes arrive'));

describe('AiNoteCleanup', () => {
    it('offers Tidy up only once something is written', () => {
        const onTidy = vi.fn();
        render(<AiNoteCleanup onTidy={onTidy} />);
        expect(screen.queryByRole('button', { name: /Tidy up/ })).toBeNull();
        fireEvent.change(screen.getByRole('textbox', { name: 'Session note' }), { target: { value: 'hermione went quit.' } });
        fireEvent.click(screen.getByRole('button', { name: /Tidy up/ }));
        expect(onTidy).toHaveBeenCalledTimes(1);
    });

    it('names the step while working and locks the note', () => {
        render(<AiNoteCleanup status="working" step={1} value="hermione went quit." onValueChange={() => {}} />);
        expect(screen.getByRole('status')).toHaveTextContent('Fixing wording only');
        expect(screen.getByRole('textbox', { name: 'Session note' })).toHaveAttribute('readonly');
        expect(screen.queryByRole('button', { name: /Tidy up/ })).toBeNull();
    });

    it('counts the changes and keeps them all', () => {
        const onResolve = vi.fn();
        render(<AiNoteCleanup status="review" segments={SEGMENTS} onResolve={onResolve} />);
        expect(screen.getByRole('status')).toHaveTextContent('2 changes');
        fireEvent.click(screen.getByRole('button', { name: 'Keep all' }));
        expect(onResolve).toHaveBeenCalledWith('Hermione went quiet.');
    });

    it('undoes them all back to the words the person wrote', () => {
        const onResolve = vi.fn();
        render(<AiNoteCleanup status="review" segments={SEGMENTS} onResolve={onResolve} />);
        fireEvent.click(screen.getByRole('button', { name: 'Undo all' }));
        expect(onResolve).toHaveBeenCalledWith('hermione went quit.');
    });

    it('never empties the note when a review has nothing in it', () => {
        const onChange = vi.fn();
        render(<AiNoteCleanup status="review" value="hermione went quit." onValueChange={onChange} />);
        expect(screen.queryByRole('button', { name: 'Keep all' })).toBeNull();
        expect(screen.getByRole('textbox', { name: 'Session note' })).toHaveValue('hermione went quit.');
        expect(onChange).not.toHaveBeenCalled();
    });

    it('keeps one change from its popup and leaves the rest to decide', () => {
        const onResolve = vi.fn();
        render(<AiNoteCleanup status="review" segments={SEGMENTS} onResolve={onResolve} />);
        fireEvent.click(screen.getByRole('button', { name: 'Hermione' }));
        fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
        expect(screen.getByRole('status')).toHaveTextContent('1 change');
        expect(onResolve).not.toHaveBeenCalled();
    });

    it('keeps focus on the note while it works, then moves it to the first change', () => {
        render(<Page />);
        press(/Tidy up/);
        expect(field()).toHaveFocus();
        arrive();
        expect(button('Hermione')).toHaveFocus();
    });

    it('moves to the next undecided change after Keep or Undo, then to the note', async () => {
        render(<Page />);
        press(/Tidy up/);
        arrive();
        fireEvent.click(button('quiet'));
        press('Undo');
        await waitFor(() => expect(button('Hermione')).toHaveFocus());
        fireEvent.click(button('Hermione'));
        press('Keep');
        await waitFor(() => expect(field()).toHaveFocus());
        expect(field()).toHaveValue('Hermione went quit.');
    });

    it.each(['Keep all', 'Undo all'])('moves to the note after %s', (name) => {
        render(<Page initial="review" />);
        press(name);
        expect(field()).toHaveFocus();
    });

    it('takes back the last choice with Mod and Z, and makes it again with Shift', () => {
        render(<Page />);
        press(/Tidy up/);
        arrive();
        fireEvent.click(button('quiet'));
        press('Undo');
        expect(document.querySelector('[data-change="b"]')).toBeNull();
        const review = screen.getByRole('group', { name: 'Session note, suggested changes' });
        const mod = /Mac|iP(hone|ad)/.test(navigator.platform) ? { metaKey: true } : { ctrlKey: true };
        fireEvent.keyDown(review, { key: 'z', code: 'KeyZ', ...mod });
        expect(document.querySelector('[data-change="b"]')).toHaveFocus();
        fireEvent.keyDown(review, { key: 'z', code: 'KeyZ', shiftKey: true, ...mod });
        expect(document.querySelector('[data-change="b"]')).toBeNull();
    });

    it('takes nothing back once the note has gone out, even if the page stays on the review', () => {
        const onResolve = vi.fn();
        render(<AiNoteCleanup defaultValue="x" status="review" segments={SEGMENTS} onResolve={onResolve} />);
        press('Keep all');
        const review = screen.getByRole('group', { name: 'Session note, suggested changes' });
        const mod = /Mac|iP(hone|ad)/.test(navigator.platform) ? { metaKey: true } : { ctrlKey: true };
        fireEvent.keyDown(review, { key: 'z', code: 'KeyZ', ...mod });
        expect(document.querySelector('[data-change]')).toBeNull();
    });

    it('holds focus in the review when the page stays on it', () => {
        render(<AiNoteCleanup status="review" segments={SEGMENTS} />);
        press('Keep all');
        expect(screen.getByRole('group', { name: 'Session note, suggested changes' })).toHaveFocus();
    });

    it('never pulls focus in from elsewhere on the page', () => {
        render(<Page />);
        fireEvent.click(button(/Tidy up/));
        act(() => { button('Elsewhere').focus(); });
        arrive();
        expect(button('Elsewhere')).toHaveFocus();
        fireEvent.click(button('Keep all'));
        expect(button('Elsewhere')).toHaveFocus();
    });

    it('announces the step, the count and the finish from one region that stays mounted', () => {
        render(<Page />);
        const region = screen.getByRole('status');
        expect(region).toHaveTextContent('');
        fireEvent.click(button(/Tidy up/));
        expect(region).toHaveTextContent('Reading your note');
        arrive();
        expect(region).toHaveTextContent('2 changes to review');
        fireEvent.click(button('Keep all'));
        expect(region).toHaveTextContent('All changes decided');
        expect(screen.getByRole('status')).toBe(region);
        expect(region.closest('[aria-busy="true"]')).toBeNull();
    });
});

describe('AiNoteCleanup for an agent', () => {
    it('reads the note and its changes, and Keep all needs a person', async () => {
        const agent = createAgent();
        const onResolve = vi.fn();
        render(<AiNoteCleanup status="review" label="Session note" value="hermione went quit." onValueChange={() => {}} segments={SEGMENTS} onResolve={onResolve} />);
        const entry = agent.snapshot().find((item) => item.component === 'ai-note-cleanup');
        expect(entry).toMatchObject({
            label: 'Session note',
            status: 'review',
            value: 'hermione went quit.',
            left: 2,
            changes: [
                { id: 'a', from: 'hermione', to: 'Hermione', decision: null },
                { id: 'b', from: 'quit', to: 'quiet', decision: null },
            ],
        });

        const keepAll = agent.snapshot().find((item) => item.label === 'Keep all');
        expect(keepAll.confirm).toBe('Keeps every change\nReplaces the original words in 2 places');
        const result = await agent.act({ steps: [{ ref: keepAll.ref, action: 'press', args: [] }] });
        expect(result.ok).toBe(false);
        expect(JSON.stringify(result)).toContain('Needs a person');
        expect(onResolve).not.toHaveBeenCalled();
    });
});
