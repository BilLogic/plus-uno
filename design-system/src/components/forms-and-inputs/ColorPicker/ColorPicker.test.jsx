import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import { Fieldset } from '@/components';
import { heard } from '@/lib/heard';
import ColorPicker from './ColorPicker';

describe('ColorPicker', () => {
    it('names the field button with the label, color name, and hex', () => {
        render(<ColorPicker label="School color" defaultValue="#2272ba" />);

        const field = screen.getByRole('button', { name: /School color/ });
        expect(field).toHaveAccessibleName('School color Blue #2272ba');
    });

    it('opens the preset dialog on press and selects presets with arrows and Enter', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const onValueCommit = vi.fn();

        render(
            <ColorPicker
                label="School color"
                defaultValue="#2272ba"
                onValueChange={onValueChange}
                onValueCommit={onValueCommit}
            />,
        );

        const field = screen.getByRole('button', { name: /School color/ });
        await user.click(field);

        const dialog = await screen.findByRole('dialog', { name: 'School color' });
        const listbox = within(dialog).getByRole('listbox', { name: 'Preset colors' });
        const options = within(listbox).getAllByRole('option');
        expect(options).toHaveLength(10);
        expect(within(dialog).queryAllByRole('slider')).toHaveLength(0);

        const blueOption = within(listbox).getByRole('option', { name: 'Blue' });
        const purpleOption = within(listbox).getByRole('option', { name: 'Purple' });

        await waitFor(() => {
            expect(blueOption).toHaveFocus();
        });
        expect(blueOption).toHaveAttribute('aria-selected', 'true');

        await user.keyboard('{ArrowRight}');
        expect(purpleOption).toHaveFocus();
        expect(onValueChange).not.toHaveBeenCalled();
        expect(onValueCommit).not.toHaveBeenCalled();
        expect(blueOption).toHaveAttribute('aria-selected', 'true');

        await user.keyboard('{Enter}');
        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(onValueCommit).toHaveBeenCalledTimes(1);
        expect(onValueChange.mock.calls[0][0].toLowerCase()).toBe('#8a5caa');
        expect(onValueCommit.mock.calls[0][0].toLowerCase()).toBe('#8a5caa');
        expect(purpleOption).toHaveAttribute('aria-selected', 'true');
        expect(blueOption).not.toHaveAttribute('aria-selected', 'true');
    });

    it('focuses the first preset when no preset matches the initial color', async () => {
        const user = userEvent.setup();
        render(<ColorPicker label="School color" defaultValue="#2a6fb0" />);

        await user.click(screen.getByRole('button', { name: /School color/ }));
        const dialog = await screen.findByRole('dialog', { name: 'School color' });
        const redOption = within(dialog).getByRole('option', { name: 'Red' });

        await waitFor(() => {
            expect(redOption).toHaveFocus();
        });
    });

    it('opens custom controls on demand, adjusts via keyboard, and resets to presets on reopen', async () => {
        const user = userEvent.setup();
        render(<ColorPicker label="School color" defaultValue="#2a6fb0" />);

        const field = screen.getByRole('button', { name: /School color/ });
        await user.click(field);

        let dialog = await screen.findByRole('dialog', { name: 'School color' });
        await user.click(within(dialog).getByRole('button', { name: 'Custom color' }));

        const sliders = within(dialog).getAllByRole('slider');
        expect(sliders).toHaveLength(2);
        const [areaSlider, hueSlider] = sliders;
        const hexInput = within(dialog).getByRole('textbox', { name: 'Hex' });

        await waitFor(() => {
            expect(areaSlider).toHaveFocus();
        });

        const beforeAreaHex = hexInput.value;
        await user.keyboard('{ArrowRight}{ArrowUp}');
        expect(hexInput.value).not.toBe(beforeAreaHex);
        expect(areaSlider.getAttribute('aria-valuetext')).toMatch(/^blue, saturation \d+%, brightness \d+%/);

        await user.tab();
        expect(hueSlider).toHaveFocus();
        const beforeHueHex = hexInput.value;
        await user.keyboard('{ArrowRight}');
        expect(hexInput.value).not.toBe(beforeHueHex);
        expect(hueSlider.getAttribute('aria-valuetext')).toMatch(/^blue, hue \d+ degrees/);

        await user.keyboard('{Escape}');
        await waitFor(() => {
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });
        expect(field).toHaveFocus();

        await user.click(field);
        dialog = await screen.findByRole('dialog', { name: 'School color' });
        expect(within(dialog).queryAllByRole('slider')).toHaveLength(0);
        expect(within(dialog).getByRole('button', { name: 'Custom color' })).toBeInTheDocument();
    });

    it('accepts valid hex input and rejects invalid or translucent colors with a status message', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const onValueCommit = vi.fn();

        render(
            <ColorPicker
                label="School color"
                defaultValue="#2272ba"
                onValueChange={onValueChange}
                onValueCommit={onValueCommit}
            />,
        );

        await user.click(screen.getByRole('button', { name: /School color/ }));
        const dialog = await screen.findByRole('dialog', { name: 'School color' });
        await user.click(within(dialog).getByRole('button', { name: 'Custom color' }));

        const hexInput = within(dialog).getByRole('textbox', { name: 'Hex' });

        await user.clear(hexInput);
        await user.type(hexInput, '#147D6A{Enter}');
        expect(hexInput.value.toLowerCase()).toBe('#147d6a');
        expect(screen.getByRole('button', { name: /School color/ })).toHaveAccessibleName(
            'School color Teal #147d6a',
        );

        onValueChange.mockClear();
        onValueCommit.mockClear();

        await user.clear(hexInput);
        await user.type(hexInput, 'bluish{Enter}');
        expect(onValueChange).not.toHaveBeenCalled();
        expect(onValueCommit).not.toHaveBeenCalled();
        expect(hexInput.value.toLowerCase()).toBe('#147d6a');
        await waitFor(() => expect(heard()).toMatch(/“bluish” is not a color/));

        await user.clear(hexInput);
        await user.type(hexInput, '#2a6fb080{Enter}');
        expect(onValueChange).not.toHaveBeenCalled();
        expect(onValueCommit).not.toHaveBeenCalled();
        expect(hexInput.value.toLowerCase()).toBe('#147d6a');
        await waitFor(() => expect(heard()).toMatch(/“#2a6fb080” is not a color/));

        // Leaving the field refuses wrong text the same way.
        await user.clear(hexInput);
        await user.type(hexInput, 'reddish');
        await user.tab({ shift: true });
        expect(hexInput.value.toLowerCase()).toBe('#147d6a');
        await waitFor(() => expect(heard()).toBe('“reddish” is not a color. The color is still Teal, #147d6a.'));
    });

    it.each([['composing', { isComposing: true }], ['the last key in Safari', { keyCode: 229 }]])('Enter leaves an unfinished word in Hex: %s', async (_, init) => {
        const user = userEvent.setup();
        render(<ColorPicker label="School color" defaultValue="#2272ba" />);
        await user.click(screen.getByRole('button', { name: /School color/ }));
        await user.click(await screen.findByRole('button', { name: 'Custom color' }));
        const hexInput = screen.getByRole('textbox', { name: 'Hex' });
        await user.clear(hexInput);
        await user.type(hexInput, '青');
        fireEvent.keyDown(hexInput, { key: 'Enter', ...init });
        expect(hexInput).toHaveValue('青');
        fireEvent.keyDown(hexInput, { key: 'Enter' });
        expect(hexInput.value.toLowerCase()).toBe('#2272ba');
    });

    it('puts Hex text back on the first Escape and closes on the second', async () => {
        const user = userEvent.setup();
        render(<ColorPicker label="School color" defaultValue="#2272ba" />);

        await user.click(screen.getByRole('button', { name: /School color/ }));
        const dialog = await screen.findByRole('dialog', { name: 'School color' });
        await user.click(within(dialog).getByRole('button', { name: 'Custom color' }));
        const hexInput = within(dialog).getByRole('textbox', { name: 'Hex' });

        await user.clear(hexInput);
        await user.type(hexInput, '#147d6a{Escape}');
        expect(hexInput.value.toLowerCase()).toBe('#2272ba');
        expect(screen.getByRole('dialog')).toBeInTheDocument();

        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it('keeps a controlled value when the parent does not update it', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();

        render(
            <ColorPicker
                label="School color"
                value="#2272ba"
                onValueChange={onValueChange}
            />,
        );

        await user.click(screen.getByRole('button', { name: /School color/ }));
        const dialog = await screen.findByRole('dialog', { name: 'School color' });
        await user.click(within(dialog).getByRole('option', { name: 'Teal' }));

        expect(onValueChange).toHaveBeenCalled();
        expect(screen.getByRole('button', { name: /School color/ })).toHaveAccessibleName(
            'School color Blue #2272ba',
        );
    });

    it('participates in form submission and reset', async () => {
        const user = userEvent.setup();
        render(
            <form data-testid="school-form">
                <ColorPicker label="School color" name="schoolColor" defaultValue="#2272ba" />
                <button type="reset">Reset</button>
            </form>,
        );

        const form = screen.getByTestId('school-form');
        expect(new FormData(form).get('schoolColor').toLowerCase()).toBe('#2272ba');

        await user.click(screen.getByRole('button', { name: /School color/ }));
        const dialog = await screen.findByRole('dialog', { name: 'School color' });
        await user.click(within(dialog).getByRole('option', { name: 'Teal' }));

        expect(new FormData(form).get('schoolColor').toLowerCase()).toBe('#147d6a');

        await user.click(screen.getByRole('button', { name: 'Reset' }));
        expect(createAgent().snapshot().find((entry) => entry.component === 'color-field').value).toBe('#2272ba');
        expect(new FormData(form).get('schoolColor').toLowerCase()).toBe('#2272ba');
        expect(screen.getByRole('button', { name: /School color/ })).toHaveAccessibleName(
            'School color Blue #2272ba',
        );
    });

    it('submits nothing for a `null` starting value until a color is picked, and again after a reset', async () => {
        const user = userEvent.setup();
        render(
            <form data-testid="school-form">
                <ColorPicker label="School color" name="schoolColor" defaultValue={null} />
                <button type="reset">Reset</button>
            </form>,
        );
        const submitted = () => new FormData(screen.getByTestId('school-form')).get('schoolColor');
        expect(submitted()).toBeNull();

        await user.click(screen.getByRole('button', { name: /School color/ }));
        await user.click(within(await screen.findByRole('dialog', { name: 'School color' })).getByRole('option', { name: 'Teal' }));
        expect(submitted().toLowerCase()).toBe('#147d6a');

        await user.click(screen.getByRole('button', { name: 'Reset' }));
        await waitFor(() => expect(submitted()).toBeNull());
    });

    it('disables the field and omits form submission when disabled or inside a disabled Fieldset', async () => {
        const user = userEvent.setup();
        render(
            <>
                <form data-testid="disabled-form">
                    <ColorPicker
                        label="School color"
                        name="directColor"
                        defaultValue="#2272ba"
                        disabled
                    />
                </form>
                <form data-testid="fieldset-form">
                    <Fieldset legend="School" disabled>
                        <ColorPicker
                            label="Banner color"
                            name="fieldsetColor"
                            defaultValue="#2272ba"
                        />
                    </Fieldset>
                </form>
            </>,
        );

        const directButton = screen.getByRole('button', { name: /School color/ });
        const fieldsetButton = screen.getByRole('button', { name: /Banner color/ });

        expect(directButton).toBeDisabled();
        expect(fieldsetButton).toBeDisabled();

        await user.click(directButton);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

        expect(new FormData(screen.getByTestId('disabled-form')).get('directColor')).toBeNull();
        expect(new FormData(screen.getByTestId('fieldset-form')).get('fieldsetColor')).toBeNull();
    });

    it('supports visible, hidden, and aria-label naming', () => {
        render(
            <>
                <ColorPicker label="Visible color" defaultValue="#2272ba" />
                <ColorPicker label="Hidden color" isLabelHidden defaultValue="#147d6a" />
                <ColorPicker aria-label="Aria color" defaultValue="#b64f46" />
            </>,
        );

        expect(screen.getByRole('button', { name: 'Visible color Blue #2272ba' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Hidden color Teal #147d6a' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Aria color, Red #b64f46' })).toBeInTheDocument();
    });

    it('renders invalid errorMessage as an alert in aria-describedby alongside caller ids', () => {
        render(
            <>
                <p id="extra-hint">Visible on school cards.</p>
                <ColorPicker
                    label="School color"
                    defaultValue="#2272ba"
                    invalid
                    errorMessage="Pick a color no other school uses."
                    aria-describedby="extra-hint"
                />
            </>,
        );

        const field = screen.getByRole('button', { name: /School color/ });
        const alert = screen.getByRole('alert');
        expect(alert).toHaveTextContent('Pick a color no other school uses.');

        const describedByIds = field.getAttribute('aria-describedby').split(/\s+/);
        expect(describedByIds).toContain('extra-hint');
        expect(describedByIds).toContain(alert.id);
    });

    it('renders custom presets', async () => {
        const user = userEvent.setup();
        const presets = [
            { value: '#ffffff', label: 'White' },
            { value: '#222222', label: 'Ink' },
        ];

        render(<ColorPicker label="School color" defaultValue="#ffffff" presets={presets} />);

        const field = screen.getByRole('button', { name: /School color/ });
        expect(field).toHaveAccessibleName('School color White #ffffff');

        await user.click(field);
        const dialog = await screen.findByRole('dialog', { name: 'School color' });
        const options = within(dialog).getAllByRole('option');
        expect(options).toHaveLength(2);
        expect(within(dialog).getByRole('option', { name: 'White' })).toBeInTheDocument();
        expect(within(dialog).getByRole('option', { name: 'Ink' })).toBeInTheDocument();
    });

    it('registers color-field and color-picker entries in the agent layer', async () => {
        render(<ColorPicker label="School color" defaultValue="#2272ba" />);

        const agent = createAgent();
        const snapshot = agent.snapshot();

        const fieldEntry = snapshot.find((entry) => entry.component === 'color-field');
        const pickerEntry = snapshot.find((entry) => entry.component === 'color-picker');

        expect(fieldEntry).toBeDefined();
        expect(pickerEntry).toBeDefined();
        expect(fieldEntry.field).toBe('School color');
        expect(fieldEntry.value).toBe('#2272ba');
        expect(fieldEntry.color).toBe('Blue');
        expect(fieldEntry.presets).toHaveLength(10);
        expect(fieldEntry.open).toBe(false);
        expect(fieldEntry.disabled).toBe(false);
        expect(fieldEntry.invalid).toBe(false);

        await act(async () => {
            await agent.act({
                steps: [{ ref: pickerEntry.ref, action: 'setValue', args: ['#147d6a'] }],
            });
        });

        expect(screen.getByRole('button', { name: /School color/ })).toHaveAccessibleName(
            'School color Teal #147d6a',
        );
    });
});
