import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import TimeInput from './TimeInput';

const parts = () => screen.getAllByRole('spinbutton').map((input) => input.value);
const sent = () => new FormData(document.querySelector('form')).get('time');

describe('TimeInput', () => {
    it('takes typed hour, minute and AM or PM, and reports 24-hour time', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<form><TimeInput label="Starts" name="time" locale="en-US" onValueChange={onValueChange} /></form>);
        expect(screen.getByRole('group', { name: 'Starts' })).toBeInTheDocument();
        await user.tab();
        await user.keyboard('0230p');
        expect(onValueChange).toHaveBeenLastCalledWith('14:30', expect.anything());
        expect(sent()).toBe('14:30');
    });

    it('reads TimePicker’s form of a time', () => {
        render(<TimeInput label="Starts" locale="en-US" value="02:30 PM" />);
        expect(parts()).toEqual(['02', '30', 'PM']);
    });

    it('shows a 24-hour clock when asked', () => {
        render(<TimeInput label="Starts" locale="en-US" hourCycle={24} defaultValue="14:30" />);
        expect(parts()).toEqual(['14', '30']);
    });

    it('says why a time outside min and max is invalid', async () => {
        render(<TimeInput label="Starts" locale="en-US" min="09:00" max="17:00" defaultValue="18:00" />);
        expect(await screen.findByText(/Enter a time from 9:00 AM to 5:00 PM/)).toBeInTheDocument();
    });

    it('lets an agent set it', async () => {
        const agent = createAgent();
        render(<TimeInput label="Starts" locale="en-US" defaultValue="09:00" />);
        await agent.act({ steps: [{ ref: 'Starts', action: 'setValue', args: ['10:45'] }] });
        expect(parts()).toEqual(['10', '45', 'AM']);
    });

    it('reads a one-digit hour, and AM or PM, in its value and bounds', async () => {
        render(<TimeInput label="Starts" locale="en-US" min="9:00 AM" max="17:30" defaultValue="6:00 PM" />);
        expect(parts()).toEqual(['06', '00', 'PM']);
        expect(await screen.findByText(/Enter a time from 9:00 AM to 5:30 PM/)).toBeInTheDocument();
    });

    it('names its bounds on the clock the field shows', async () => {
        render(<TimeInput label="Starts" locale="en-US" hourCycle={24} max="17:00" defaultValue="18:00" />);
        expect(await screen.findByText(/at or before 17:00/)).toBeInTheDocument();
    });
});
