import React from 'react';
import { render, screen } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { describe, expect, it, vi } from 'vitest';
import PanelSplitter from './PanelSplitter';

describe('PanelSplitter agent layer', () => {
    const draw = (onCommit = vi.fn()) => {
        render(<PanelSplitter width={400} min={300} max={600} onCommit={onCommit} onPreview={() => {}} />);
        const agent = createAgent();
        const entry = agent.snapshot().find((item) => item.component === 'panel-splitter');
        return { agent, entry, onCommit };
    };

    it('reads width, min, max and its label', () => {
        const { entry } = draw();
        expect(screen.getByRole('separator', { name: 'Resize panel' })).toBeInTheDocument();
        expect(entry).toBeDefined();
        expect(entry.label).toBe('Resize panel');
        expect(entry.width).toBe(400);
        expect(entry.min).toBe(300);
        expect(entry.max).toBe(600);
    });

    it('commits the maximum for setWidth(9999), and ignores a non-number', async () => {
        const { agent, entry, onCommit } = draw();
        await agent.act({ steps: [{ ref: entry.ref, action: 'setWidth', args: [9999] }] });
        expect(onCommit).toHaveBeenCalledWith(600);
        onCommit.mockClear();
        await agent.act({ steps: [{ ref: entry.ref, action: 'setWidth', args: ['wide'] }] });
        expect(onCommit).not.toHaveBeenCalled();
    });
});
