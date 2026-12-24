import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Fieldset } from '@/components';
import PanelSplitter from './PanelSplitter';

afterEach(cleanup);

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

describe('PanelSplitter in a disabled group', () => {
    it.each([
        ['a Fieldset', ({ children }) => <Fieldset legend="Group" disabled>{children}</Fieldset>],
        ['a plain fieldset', ({ children }) => <fieldset disabled>{children}</fieldset>],
    ])('moves by no drag and no key in %s', (_, Group) => {
        const onCommit = vi.fn();
        const onPreview = vi.fn();
        render(<Group><PanelSplitter width={400} min={300} max={600} onCommit={onCommit} onPreview={onPreview} /></Group>);
        const splitter = screen.getByRole('separator', { name: 'Resize panel' });
        fireEvent.pointerDown(splitter, { button: 0, pointerId: 1, clientX: 500 });
        fireEvent.pointerMove(splitter, { pointerId: 1, clientX: 420 });
        fireEvent.pointerUp(splitter, { pointerId: 1, clientX: 420 });
        fireEvent.keyDown(splitter, { key: 'ArrowLeft' });
        expect(onCommit).not.toHaveBeenCalled();
        expect(onPreview).not.toHaveBeenCalledWith(expect.any(Number));
        expect(splitter).toHaveAttribute('aria-disabled', 'true');
        expect(splitter).toHaveAttribute('tabindex', '-1');
    });
});
