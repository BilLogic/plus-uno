import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import SelectionGrid from './SelectionGrid';

const items = [
    { value: 'ana', label: 'Ana' },
    { value: 'ben', label: 'Ben' },
    { value: 'cy', label: 'Cy', disabled: true },
    { value: 'di', label: 'Di' },
];
const tile = (name) => screen.getByRole('option', { name });

const show = (props) => {
    const onValueChange = vi.fn();
    render(<SelectionGrid label="Students" items={items} onValueChange={onValueChange} {...props} />);
    return onValueChange;
};

describe('SelectionGrid', () => {
    it('picks and unpicks a tile with a press', () => {
        const onValueChange = show();
        fireEvent.click(tile('Ben'));
        expect(tile('Ben')).toHaveAttribute('aria-selected', 'true');
        fireEvent.click(tile('Ben'));
        expect(onValueChange.mock.lastCall[0]).toEqual([]);
    });

    it('takes a range with Shift and skips a disabled tile', () => {
        const onValueChange = show();
        fireEvent.click(tile('Ana'));
        fireEvent.click(tile('Di'), { shiftKey: true });
        expect(onValueChange.mock.lastCall[0]).toEqual(['ana', 'ben', 'di']);
    });

    it('selects all from the keyboard', () => {
        const onValueChange = show();
        act(() => tile('Ana').focus());
        fireEvent.keyDown(tile('Ana'), { key: 'a', ctrlKey: true });
        expect(onValueChange.mock.lastCall[0]).toEqual(['ana', 'ben', 'di']);
    });

    it('keeps one tab stop', () => {
        show();
        expect(screen.getAllByRole('option').filter((el) => el.tabIndex === 0)).toHaveLength(1);
    });

    it('lets an agent read the tiles and select some', async () => {
        const onValueChange = show();
        const agent = createAgent();
        expect(JSON.stringify(agent.snapshot())).toContain('Ana');
        const [{ ref }] = agent.snapshot();
        const result = await agent.act({ steps: [{ ref, action: 'select', args: [['ben', 'di']] }] });
        expect(result).toMatchObject({ ok: true });
        expect(onValueChange.mock.lastCall[0]).toEqual(['ben', 'di']);
    });
});
