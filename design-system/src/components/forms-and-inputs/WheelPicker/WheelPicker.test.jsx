import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import WheelPicker from './WheelPicker';

const options = [{ value: '15', label: '15 minutes' }, { value: '30', label: '30 minutes' }, { value: '45', label: '45 minutes' }];
const option = (name) => screen.getByRole('option', { name });

const show = (props) => {
    const onValueChange = vi.fn();
    render(<WheelPicker label="Session length" options={options} onValueChange={onValueChange} {...props} />);
    return onValueChange;
};

describe('WheelPicker', () => {
    it('starts on the first option and chooses with the arrows', () => {
        const onValueChange = show();
        expect(option('15 minutes')).toHaveAttribute('aria-selected', 'true');
        act(() => option('15 minutes').focus());
        fireEvent.keyDown(option('15 minutes'), { key: 'ArrowDown' });
        expect(onValueChange.mock.lastCall[0]).toBe('30');
    });

    it('chooses nothing when disabled', () => {
        const onValueChange = show({ disabled: true });
        fireEvent.click(option('45 minutes'));
        expect(onValueChange).not.toHaveBeenCalled();
    });

    it('lets an agent choose', async () => {
        const onValueChange = show();
        const agent = createAgent();
        const [{ ref }] = agent.snapshot();
        const result = await agent.act({ steps: [{ ref, action: 'setValue', args: ['45'] }] });
        expect(result).toMatchObject({ ok: true });
        expect(onValueChange.mock.lastCall[0]).toBe('45');
    });
});
