import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AiNoteCleanup from '.';

const SEGMENTS = [{ id: 'a', from: 'hermione', to: 'Hermione' }, ' went ', { id: 'b', from: 'quit', to: 'quiet' }, '.'];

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
        render(<AiNoteCleanup status="working" step={1} value="hermione went quit." onChange={() => {}} />);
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
        render(<AiNoteCleanup status="review" value="hermione went quit." onChange={onChange} />);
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
});
