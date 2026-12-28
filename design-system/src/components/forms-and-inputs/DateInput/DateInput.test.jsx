import React, { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import DateInput from './DateInput';

const part = (name) => screen.getByRole('spinbutton', { name });
const parts = () => screen.getAllByRole('spinbutton').map((input) => input.value);
const sent = () => new FormData(document.querySelector('form')).get('day');

describe('DateInput', () => {
    it('is named by its label, and lays its parts out as the locale writes a date', () => {
        const { rerender } = render(<DateInput label="Birthday" caption="As on your ID" locale="en-US" defaultValue="2026-11-02" />);
        expect(screen.getByRole('group', { name: 'Birthday' })).toHaveAccessibleDescription('As on your ID');
        expect(parts()).toEqual(['11', '02', '2026']);
        rerender(<DateInput label="Birthday" locale="en-GB" defaultValue="2026-11-02" />);
        expect(parts()).toEqual(['02', '11', '2026']);
    });

    it('takes a typed date part by part and reports the ISO day once whole', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<DateInput label="Birthday" locale="en-US" onValueChange={onValueChange} />);
        await user.tab();
        await user.keyboard('11042026');
        expect(onValueChange).toHaveBeenLastCalledWith('2026-11-04', expect.anything());
        await user.keyboard('{Backspace}{Backspace}{Backspace}{Backspace}');
        expect(onValueChange).toHaveBeenLastCalledWith(null, expect.anything());
    });

    it('steps a part with the arrows and keeps a page-held value', async () => {
        const user = userEvent.setup();
        const Held = () => {
            const [value, setValue] = useState('2026-11-02');
            return <DateInput label="Day" locale="en-US" value={value} onValueChange={setValue} />;
        };
        render(<Held />);
        await user.tab();
        await user.keyboard('{ArrowUp}');
        expect(parts()).toEqual(['12', '02', '2026']);
    });

    it('goes out with its form as ISO, and back on reset', async () => {
        const user = userEvent.setup();
        render(<form><DateInput label="Day" name="day" locale="en-US" defaultValue="2026-11-02" /><button type="reset">Reset</button></form>);
        expect(sent()).toBe('2026-11-02');
        await user.tab();
        await user.keyboard('{ArrowUp}');
        expect(sent()).toBe('2026-12-02');
        await user.click(screen.getByRole('button', { name: 'Reset' }));
        await waitFor(() => expect(sent()).toBe('2026-11-02'));
    });

    it('says why a date outside min and max is invalid', async () => {
        render(<DateInput label="Day" locale="en-US" min="2026-11-01" max="2026-11-30" defaultValue="2026-12-05" />);
        expect(await screen.findByText(/Enter a date from 11\/1\/26 to 11\/30\/26/)).toBeInTheDocument();
        expect(part(/month/i)).toHaveAttribute('aria-invalid', 'true');
    });

    it('blocks a form while required and empty, and says so', async () => {
        const submit = vi.fn((event) => event.preventDefault());
        render(<form onSubmit={submit}><DateInput label="Day" name="day" locale="en-US" required errorMessage="Enter the day" /></form>);
        document.querySelector('form').requestSubmit();
        expect(submit).not.toHaveBeenCalled();
        expect(await screen.findByText('Enter the day')).toBeInTheDocument();
    });

    it('takes nothing while disabled or read-only', async () => {
        const user = userEvent.setup();
        render(<><DateInput label="Off" disabled defaultValue="2026-11-02" locale="en-US" /><DateInput label="Set" readOnly defaultValue="2026-11-02" locale="en-US" /></>);
        await user.tab();
        await user.keyboard('{ArrowUp}');
        expect(parts()).toEqual(['11', '02', '2026', '11', '02', '2026']);
    });

    it('shares its name and value with an agent, which can set it', async () => {
        const agent = createAgent();
        render(<DateInput label="Birthday" locale="en-US" defaultValue="2026-11-02" />);
        expect(agent.snapshot().find((item) => item.label === 'Birthday')).toMatchObject({ value: '2026-11-02' });
        await agent.act({ steps: [{ ref: 'Birthday', action: 'setValue', args: ['2027-01-15'] }] });
        expect(parts()).toEqual(['01', '15', '2027']);
    });

    it('says a blocked day inside the span is not available, not that it is outside it', async () => {
        render(<DateInput label="Day" locale="en-US" min="2026-11-01" max="2026-11-30" unavailable={{ weekday: [0, 6] }} defaultValue="2026-11-07" />);
        expect(await screen.findByText("This date isn't available")).toBeInTheDocument();
        expect(screen.queryByText(/Enter a date from/)).toBeNull();
    });

    it('keeps a dir the page passes', () => {
        render(<DateInput label="Day" dir="ltr" data-testid="day" defaultValue="2026-11-02" />);
        expect(screen.getByRole('group', { name: 'Day' })).toHaveAttribute('dir', 'ltr');
    });
});
