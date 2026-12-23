import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CheckboxGroup, RadioGroup } from '@/components';

/**
 * A tip on one option belongs to the option's own control: the checkbox or
 * radio describes itself with it, keyboard focus opens it, and hovering the
 * option's label still opens it over that label, as before.
 */

afterEach(cleanup);

const OPTIONS = [
    { value: 'quiet', label: 'Quiet', tooltip: 'Said little all session' },
    { value: 'loud', label: 'Loud' },
];

const GROUPS = [
    ['Checkbox group', 'checkbox', (props) => <CheckboxGroup legend="Engagement" options={OPTIONS} {...props} />],
    ['Radio group', 'radio', (props) => <RadioGroup legend="Engagement" options={OPTIONS} {...props} />],
];

const uiSdkWarnings = (spy) => spy.mock.calls.map(([first]) => String(first)).filter((text) => text.startsWith('[ui-sdk]'));

describe.each(GROUPS)('%s, an option with a tooltip', (_, role, Group) => {
    it('puts the tip on the option\'s own control, which keyboard focus opens and which it describes', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const user = userEvent.setup();
        render(<Group />);
        await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
        expect(uiSdkWarnings(warn)).toEqual([]);
        warn.mockRestore();

        const control = screen.getByRole(role, { name: 'Quiet' });
        await user.tab();
        expect(control).toHaveFocus();
        const tip = await screen.findByRole('tooltip');
        expect(tip).toHaveTextContent('Said little all session');
        expect(control).toHaveAccessibleDescription('Said little all session');
    });

    it('opens over the label when the label is hovered, and closes when the pointer leaves', async () => {
        const user = userEvent.setup();
        render(<Group />);
        const label = screen.getByText('Quiet', { selector: 'label' });
        await user.hover(label);
        expect(await screen.findByRole('tooltip', {}, { timeout: 2000 })).toHaveTextContent('Said little all session');
        await user.unhover(label);
        await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
    });

    it('still selects the option when its label is pressed on a touch screen', async () => {
        render(<Group />);
        const label = screen.getByText('Quiet', { selector: 'label' });
        fireEvent.pointerDown(label, { pointerType: 'touch' });
        fireEvent.pointerUp(label, { pointerType: 'touch' });
        fireEvent.click(label);
        await waitFor(() => expect(screen.getByRole(role, { name: 'Quiet' })).toBeChecked());
    });

    it('leaves an option without a tooltip as it was', () => {
        render(<Group />);
        expect(screen.getByRole(role, { name: 'Loud' })).not.toHaveAccessibleDescription();
    });
});
