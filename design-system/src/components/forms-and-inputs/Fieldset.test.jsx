import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Fieldset from './Fieldset';
import Checkbox from './Checkbox';
import Radio from './Radio';
import Switch from './Switch';
import Range from './Range';
import TextField from './TextField';

describe('Fieldset', () => {
    it('renders a fieldset named by its legend and described by its error', () => {
        render(
            <Fieldset id="prefs" legend="Preferences" error="Pick at least one.">
                <Checkbox label="Email" />
            </Fieldset>,
        );
        const group = screen.getByRole('group', { name: 'Preferences' });
        expect(group.tagName).toBe('FIELDSET');
        const alert = screen.getByRole('alert');
        expect(alert).toHaveTextContent('Pick at least one.');
        expect(group.getAttribute('aria-describedby')).toContain(alert.id);
    });

    it('draws a text field inside a disabled Fieldset as disabled', () => {
        render(<Fieldset legend="Group" disabled><TextField label="Name" /></Fieldset>);
        const input = screen.getByLabelText('Name');
        expect(input).toBeDisabled();
        expect(input.closest('.plus-field')).toHaveClass('plus-field--disabled');
    });

    it('disables a Checkbox, Radio, Switch and Range inside a disabled Fieldset', async () => {
        const user = userEvent.setup();
        const onCheck = vi.fn();
        const onRadio = vi.fn();
        const onSwitch = vi.fn();

        render(
            <Fieldset legend="Disabled group" disabled>
                <Checkbox label="Accept" onCheckedChange={onCheck} />
                <Radio name="choice" value="a" label="Option A" onCheckedChange={onRadio} />
                <Switch label="Alerts" onCheckedChange={onSwitch} />
                <Range label="Volume" />
            </Fieldset>,
        );

        const checkbox = screen.getByRole('checkbox', { name: 'Accept' });
        const radio = screen.getByRole('radio', { name: 'Option A' });
        const control = screen.getByRole('switch', { name: 'Alerts' });
        const slider = screen.getByRole('slider', { name: 'Volume' });

        expect(checkbox).toHaveAttribute('aria-disabled', 'true');
        expect(radio).toHaveAttribute('aria-disabled', 'true');
        expect(control).toHaveAttribute('aria-disabled', 'true');
        expect(slider).toBeDisabled();

        await user.click(checkbox);
        await user.click(radio);
        await user.click(control);

        expect(onCheck).not.toHaveBeenCalled();
        expect(onRadio).not.toHaveBeenCalled();
        expect(onSwitch).not.toHaveBeenCalled();
    });
});
