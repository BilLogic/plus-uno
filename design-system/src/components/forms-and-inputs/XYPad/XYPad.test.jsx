import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import XYPad from './XYPad';

const thumb = () => screen.getByRole('slider', { name: 'Tone' });

const show = (props) => {
    const onValueChange = vi.fn();
    render(<XYPad label="Tone" x={{ label: 'Warmth' }} y={{ label: 'Energy' }} onValueChange={onValueChange} {...props} />);
    return onValueChange;
};

describe('XYPad', () => {
    it('starts in the middle and moves with the arrows, up being more', () => {
        const onValueChange = show();
        act(() => thumb().focus());
        fireEvent.keyDown(thumb(), { key: 'ArrowRight' });
        fireEvent.keyDown(thumb(), { key: 'ArrowUp' });
        expect(onValueChange.mock.lastCall[0]).toEqual({ x: 51, y: 51 });
        expect(thumb()).toHaveAttribute('aria-valuetext', 'Warmth 51, Energy 51');
    });

    it('stays put when disabled', () => {
        const onValueChange = show({ disabled: true });
        fireEvent.keyDown(thumb(), { key: 'ArrowRight' });
        expect(onValueChange).not.toHaveBeenCalled();
    });

    it('lets an agent place the point, within the axes', async () => {
        const onValueChange = show();
        const agent = createAgent();
        const [{ ref }] = agent.snapshot();
        const result = await agent.act({ steps: [{ ref, action: 'setValue', args: [{ x: 20, y: 80 }] }] });
        expect(result).toMatchObject({ ok: true });
        expect(onValueChange.mock.lastCall[0]).toEqual({ x: 20, y: 80 });
    });
});
