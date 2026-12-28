import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import CellGrid from './CellGrid';

const columns = [{ key: 'name', label: 'Name' }, { key: 'grade', label: 'Grade' }];
const value = [['Ana', '7'], ['Ben', '8']];
const cell = (text) => screen.getByRole('gridcell', { name: text });
const clipboard = (text = '') => ({ getData: () => text, setData: vi.fn() });

const show = (props) => {
    const onValueChange = vi.fn();
    render(<CellGrid label="Roster" columns={columns} rowLabels={['1', '2']} defaultValue={value} onValueChange={onValueChange} {...props} />);
    return onValueChange;
};

describe('CellGrid', () => {
    it('keeps one tab stop and moves it with the arrows', () => {
        show();
        expect(cell('Ana')).toHaveAttribute('tabindex', '0');
        act(() => cell('Ana').focus());
        fireEvent.keyDown(cell('Ana'), { key: 'ArrowRight' });
        expect(document.activeElement).toBe(cell('7'));
    });

    it('types into a cell, commits with Enter and moves down', () => {
        const onValueChange = show();
        act(() => cell('Ana').focus());
        fireEvent.keyDown(cell('Ana'), { key: 'Z' });
        const input = screen.getByRole('textbox', { name: 'Name, 1' });
        expect(input).toHaveValue('Z');
        fireEvent.change(input, { target: { value: 'Zed' } });
        fireEvent.keyDown(input, { key: 'Enter' });
        expect(onValueChange.mock.calls[0][0]).toEqual([['Zed', '7'], ['Ben', '8']]);
        expect(document.activeElement).toBe(cell('Ben'));
    });

    it('keeps the old text on Escape', () => {
        const onValueChange = show();
        fireEvent.doubleClick(cell('Ana'));
        const input = screen.getByRole('textbox');
        fireEvent.change(input, { target: { value: 'nobody' } });
        fireEvent.keyDown(input, { key: 'Escape' });
        expect(onValueChange).not.toHaveBeenCalled();
        expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('selects a range, copies it, clears it and brings it back', () => {
        const onValueChange = show();
        act(() => cell('Ana').focus());
        fireEvent.keyDown(cell('Ana'), { key: 'ArrowRight', shiftKey: true });
        const data = clipboard();
        fireEvent.copy(cell('7'), { clipboardData: data });
        expect(data.setData).toHaveBeenCalledWith('text/plain', 'Ana\t7');
        fireEvent.keyDown(document.activeElement, { key: 'Delete' });
        expect(onValueChange.mock.lastCall[0]).toEqual([['', ''], ['Ben', '8']]);
        fireEvent.keyDown(document.activeElement, { key: 'z', ctrlKey: true });
        expect(onValueChange.mock.lastCall[0]).toEqual(value);
    });

    it('pastes a block from the active cell and drops what falls outside', () => {
        const onValueChange = show();
        act(() => cell('7').focus());
        fireEvent.pointerDown(cell('7'), { button: 0 });
        fireEvent.paste(cell('7'), { clipboardData: clipboard('9\textra\n10\textra') });
        expect(onValueChange.mock.lastCall[0]).toEqual([['Ana', '9'], ['Ben', '10']]);
    });

    it('copies and clears the cell that Tab reached', () => {
        const onValueChange = show();
        act(() => cell('Ana').focus());
        const data = clipboard();
        fireEvent.copy(cell('Ana'), { clipboardData: data });
        expect(data.setData).toHaveBeenCalledWith('text/plain', 'Ana');
        fireEvent.keyDown(cell('Ana'), { key: 'Delete' });
        expect(onValueChange.mock.lastCall[0][0][0]).toBe('');
    });

    it('lets the page refuse an undo', () => {
        const onValueChange = show();
        act(() => cell('Ana').focus());
        fireEvent.keyDown(cell('Ana'), { key: 'Delete' });
        onValueChange.mockImplementation((next, details) => details.cancel());
        fireEvent.keyDown(document.activeElement, { key: 'z', metaKey: true });
        expect(onValueChange.mock.lastCall[1].reason).toBe('undo');
        expect(screen.queryByRole('gridcell', { name: 'Ana' })).toBeNull();
    });

    it('changes nothing when read only', () => {
        const onValueChange = show({ readOnly: true });
        fireEvent.doubleClick(cell('Ana'));
        expect(screen.queryByRole('textbox')).toBeNull();
        act(() => cell('Ana').focus());
        fireEvent.keyDown(cell('Ana'), { key: 'Delete' });
        fireEvent.paste(cell('Ana'), { clipboardData: clipboard('x') });
        expect(onValueChange).not.toHaveBeenCalled();
    });

    it('lets an agent read the cells and write one', async () => {
        const onValueChange = show();
        const agent = createAgent();
        const snapshot = JSON.stringify(agent.snapshot());
        expect(snapshot).toContain('Ana');
        const [{ ref }] = agent.snapshot();
        const result = await agent.act({ steps: [{ ref, action: 'write', args: [1, 0, 'Bo'] }] });
        expect(result).toMatchObject({ ok: true });
        expect(onValueChange.mock.lastCall[0]).toEqual([['Ana', '7'], ['Bo', '8']]);
    });
});
