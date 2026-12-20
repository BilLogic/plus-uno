// @vitest-environment jsdom
import React, { StrictMode, useState } from 'react';
import { render } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAgentLayer } from './agentLayer';

const CustomPicker = ({ label, initialSelected = null, disabled = false, onSelect }) => {
    const [selected, setSelected] = useState(initialSelected);
    const [open, setOpen] = useState(false);

    return useAgentLayer(
        {
            name: 'custom-picker',
            state: { selected, open, disabled },
            actions: {
                select: (value) => {
                    setSelected(value);
                    onSelect?.(value);
                },
                setOpen: (next) => setOpen(Boolean(next)),
            },
        },
        <div role="group" aria-label={label}>
            <span>{selected ?? 'None'}</span>
        </div>,
    );
};

describe('useAgentLayer', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('exposes accessible name, full current state including selection, and possible actions through createAgent()', async () => {
        const agent = createAgent();
        const onSelect = vi.fn();

        render(<CustomPicker label="Course" initialSelected="math-101" onSelect={onSelect} />);

        const before = agent.snapshot().find((entry) => entry.component === 'custom-picker');
        expect(before).toBeDefined();
        expect(before.label).toBe('Course');
        expect(before.selected).toBe('math-101');
        expect(before.open).toBe(false);
        expect(before.actions).toEqual(['select', 'setOpen', 'press']);

        const result = await agent.act({
            steps: [
                { ref: 'Course', action: 'select', args: ['bio-202'] },
                { ref: 'Course', action: 'setOpen', args: [true] },
            ],
        });

        expect(result.ok).toBe(true);
        expect(onSelect).toHaveBeenCalledWith('bio-202');

        const after = agent.snapshot().find((entry) => entry.component === 'custom-picker');
        expect(after.selected).toBe('bio-202');
        expect(after.open).toBe(true);
    });

    it('keeps state current under StrictMode, in each of two instances', async () => {
        const agent = createAgent();
        render(
            <StrictMode>
                <CustomPicker label="First" />
                <CustomPicker label="Second" />
            </StrictMode>,
        );

        await agent.act({ steps: [{ ref: 'Second', action: 'select', args: ['bio-202'] }] });

        const selected = (label) => agent.snapshot().find((entry) => entry.label === label).selected;
        expect(selected('Second')).toBe('bio-202');
        expect(selected('First')).not.toBe('bio-202');
    });

    it('shows a value that arrives after mount, and runs the newest action', async () => {
        const agent = createAgent();
        const calls = [];
        const Late = ({ count }) =>
            useAgentLayer(
                { name: 'late', state: { count: count ?? null }, actions: { save: () => calls.push(count) } },
                <div role="group" aria-label="Late" />,
            );
        const { rerender } = render(<Late />);
        rerender(<Late count={2} />);

        expect(agent.snapshot().find((entry) => entry.label === 'Late').count).toBe(2);
        await agent.act({ steps: [{ ref: 'Late', action: 'save' }] });
        expect(calls).toEqual([2]);
    });

    it('offers no actions when disabled', () => {
        const agent = createAgent();
        render(<CustomPicker label="Locked picker" disabled />);

        const entry = agent.snapshot().find((c) => c.label === 'Locked picker');
        expect(entry).toBeDefined();
        expect(entry.actions).toEqual([]);
    });
});
