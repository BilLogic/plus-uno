import React from 'react';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import ThemeControl, { colorMode } from './ThemeControl';

const mode = () => document.documentElement.getAttribute('data-color-mode');
const pick = (name) => fireEvent.click(screen.getByRole('radio', { name }));

describe('ThemeControl', () => {
    beforeEach(() => {
        localStorage.clear();
        act(() => { colorMode.set('light'); });
    });

    it('puts the picked mode on the page and keeps it', () => {
        const onValueChange = vi.fn();
        render(<ThemeControl onValueChange={onValueChange} />);
        pick('Dark');
        expect(onValueChange.mock.lastCall[0]).toBe('dark');
        expect(mode()).toBe('dark');
        expect(localStorage.getItem('plus-color-mode')).toContain('dark');
    });

    it('keeps two controls in step', () => {
        render(<><ThemeControl label="One" /><ThemeControl label="Two" /></>);
        fireEvent.click(screen.getAllByRole('radio', { name: 'System' })[0]);
        expect(screen.getAllByRole('radio', { name: 'System' })[1]).toHaveAttribute('aria-checked', 'true');
    });

    it('lets an agent choose the mode', async () => {
        render(<ThemeControl />);
        const agent = createAgent();
        const [{ ref }] = agent.snapshot();
        const result = await agent.act({ steps: [{ ref, action: 'setValue', args: ['dark'] }] });
        expect(result).toMatchObject({ ok: true });
        await waitFor(() => expect(mode()).toBe('dark'));
    });
});
