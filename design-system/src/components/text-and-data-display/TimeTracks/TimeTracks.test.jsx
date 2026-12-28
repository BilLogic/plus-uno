import React, { useState } from 'react';
import { act, render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import TimeTracks from '.';
import { freeStart } from './timeTracksBehavior';

const tracks = [{ id: 'a', label: 'Room A' }, { id: 'b', label: 'Room B' }];
const blocks = [
    { id: 'math', track: 'a', start: 9, end: 10, label: 'Math' },
    { id: 'read', track: 'a', start: 12, end: 13, label: 'Reading' },
];
const props = { tracks, label: 'Sessions', min: 8, max: 17, format: (hour) => `${hour}:00` };
const math = () => screen.getByRole('group', { name: /^Math,/ });

const press = (element, key, modifiers) => {
    act(() => element.focus());
    fireEvent.keyDown(element, { key, ...modifiers });
};

describe('TimeTracks', () => {
    it('names the set, each track and each block', () => {
        render(<TimeTracks {...props} defaultValue={blocks} />);
        expect(screen.getByRole('group', { name: 'Sessions' })).toBeInTheDocument();
        expect(screen.getByRole('group', { name: 'Room A' })).toBeInTheDocument();
        expect(math()).toHaveAccessibleName('Math, 9:00 to 10:00, Room A');
        expect(math()).toHaveAttribute('tabindex', '0');
    });

    it('moves a block, its end, its start and its track from the keyboard', () => {
        const onValueChange = vi.fn();
        render(<TimeTracks {...props} defaultValue={blocks} onValueChange={onValueChange} />);
        press(math(), 'ArrowRight');
        expect(math()).toHaveAccessibleName('Math, 10:00 to 11:00, Room A');
        press(math(), 'ArrowRight', { shiftKey: true });
        expect(math()).toHaveAccessibleName('Math, 10:00 to 12:00, Room A');
        press(math(), 'ArrowRight', { shiftKey: true, altKey: true });
        expect(math()).toHaveAccessibleName('Math, 11:00 to 12:00, Room A');
        expect(onValueChange.mock.lastCall[1]).toMatchObject({ reason: 'move-key', id: 'math', action: 'resize' });
        press(math(), 'ArrowDown');
        expect(math()).toHaveAccessibleName('Math, 11:00 to 12:00, Room B');
    });

    it('keeps the start edge inside the shortest length', () => {
        const onValueChange = vi.fn();
        render(<TimeTracks {...props} defaultValue={blocks} onValueChange={onValueChange} />);
        press(math(), 'ArrowRight', { shiftKey: true, altKey: true });
        expect(onValueChange).not.toHaveBeenCalled();
    });

    it('swaps the arrows right to left', () => {
        render(<div dir="rtl" style={{ direction: 'rtl' }}><TimeTracks {...props} defaultValue={blocks} /></div>);
        press(math(), 'ArrowLeft');
        expect(math()).toHaveAccessibleName('Math, 10:00 to 11:00, Room A');
    });

    it('removes a block with Delete and puts focus on the next one', async () => {
        render(<TimeTracks {...props} defaultValue={blocks} />);
        press(math(), 'Delete');
        expect(screen.queryByRole('group', { name: /^Math,/ })).not.toBeInTheDocument();
        await vi.waitFor(() => expect(document.activeElement).toHaveAccessibleName('Reading, 12:00 to 13:00, Room A'));
    });

    it('keeps blocks that are not removable', () => {
        render(<TimeTracks {...props} defaultValue={blocks} removable={false} />);
        press(math(), 'Delete');
        expect(math()).toBeInTheDocument();
    });

    it('shows the value it is given until the page changes it', () => {
        render(<TimeTracks {...props} value={blocks} />);
        press(math(), 'ArrowRight');
        expect(math()).toHaveAccessibleName('Math, 9:00 to 10:00, Room A');
    });

    it('refuses a change the page cancels', () => {
        render(<TimeTracks {...props} defaultValue={blocks} onValueChange={(_, details) => details.cancel()} />);
        press(math(), 'ArrowRight');
        expect(math()).toHaveAccessibleName('Math, 9:00 to 10:00, Room A');
    });

    it('stops at a neighbor when blocks may not overlap', () => {
        const beside = [blocks[0], { ...blocks[1], start: 10, end: 11 }];
        render(<TimeTracks {...props} defaultValue={beside} overlap={false} />);
        press(math(), 'ArrowRight');
        expect(math()).toHaveAccessibleName('Math, 9:00 to 10:00, Room A');
    });

    it('takes no keys and no tab stop when read only', () => {
        render(<TimeTracks {...props} defaultValue={blocks} readOnly />);
        expect(math()).not.toHaveAttribute('tabindex');
        press(math(), 'ArrowRight');
        expect(math()).toHaveAccessibleName('Math, 9:00 to 10:00, Room A');
    });

    it('adds a block in the first free place and focuses it', async () => {
        const user = userEvent.setup();
        render(<TimeTracks {...props} defaultValue={blocks} newSize={2} createBlock={() => ({ label: 'New' })} />);
        await user.click(screen.getByRole('button', { name: 'Add to Room A' }));
        await vi.waitFor(() => expect(document.activeElement).toHaveAccessibleName('New, 10:00 to 12:00, Room A'));
    });

    it('turns Add off when nothing fits and blocks may not overlap', () => {
        const full = [{ id: 'all', track: 'a', start: 8, end: 17, label: 'All day' }];
        render(<TimeTracks {...props} defaultValue={full} overlap={false} createBlock={() => ({ label: 'New' })} />);
        expect(screen.getByRole('button', { name: 'Add to Room A' })).toBeDisabled();
    });

    it('selects a pressed block when the page asks for selection', async () => {
        const user = userEvent.setup();
        const Page = () => {
            const [selected, setSelected] = useState('read');
            return <TimeTracks {...props} value={blocks} readOnly selected={selected} onSelectionChange={setSelected} />;
        };
        render(<Page />);
        const button = screen.getByRole('button', { name: /^Math\s*9:00 to 10:00, Room A$/ });
        expect(button).toHaveAttribute('aria-pressed', 'false');
        await user.click(button);
        expect(button).toHaveAttribute('aria-pressed', 'true');
    });

    it('places blocks again when the range changes', () => {
        const { rerender } = render(<TimeTracks {...props} defaultValue={blocks} />);
        rerender(<TimeTracks {...props} min={9} max={13} defaultValue={blocks} />);
        expect(math().style.width).toBe('25%');
        expect(math().style.insetInlineStart).toBe('0%');
    });

    it('finds the first free place', () => {
        const at = (size, overlap = false) => freeStart(blocks, 'a', { min: 8, max: 17, size, overlap });
        expect(at(1)).toBe(8);
        expect(at(2)).toBe(10);
        expect(at(5)).toBeNull();
        expect(at(5, true)).toBe(8);
    });

    it('lets an agent read the blocks and change one', async () => {
        const agent = createAgent();
        render(<TimeTracks {...props} defaultValue={blocks} />);
        const entry = agent.snapshot().find((e) => e.component === 'time-tracks' || e.label === 'Sessions');
        expect(entry).toBeDefined();
        expect(entry.value).toHaveLength(2);
        await act(() => agent.act({ steps: [{ ref: entry.ref, action: 'update', args: ['math', { start: 14, end: 15 }] }] }));
        expect(math()).toHaveAccessibleName('Math, 14:00 to 15:00, Room A');
    });

    it('says more about a block in a tooltip on focus', async () => {
        const user = userEvent.setup();
        render(<TimeTracks {...props} readOnly value={[{ ...blocks[0], tooltip: 'With Ms. Rivera' }]} />);
        await user.tab();
        expect(math()).toHaveFocus();
        expect(await screen.findByRole('tooltip')).toHaveTextContent('With Ms. Rivera');
    });
});
