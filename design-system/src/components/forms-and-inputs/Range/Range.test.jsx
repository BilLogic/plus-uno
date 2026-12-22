import React, { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import Range from './Range';
import Fieldset from '../Fieldset';

/**
 * Range, driven the way a page uses it: by keys, inside its form and through an
 * agent. The Storybook plays cover the pointer, the focus ring and the size.
 */
const slider = (name = 'Zoom') => screen.getByRole('slider', { name });
const sent = () => new FormData(document.querySelector('form')).get('zoom');

const Controlled = (props) => {
    const [value, setValue] = useState(50);
    return <Range label="Zoom" {...props} value={value} onValueChange={setValue} />;
};

describe('Range', () => {
    it('is named by its label, shown or hidden, or by aria-label', () => {
        render(
            <>
                <Range label="Zoom" />
                <Range label="Volume" showLabel={false} />
                <Range aria-label="Speed" aria-describedby="why" />
                <p id="why">How fast the clip plays</p>
            </>,
        );
        expect(slider()).toBeInTheDocument();
        expect(slider('Volume')).toBeInTheDocument();
        expect(slider('Speed')).toHaveAccessibleDescription('How fast the clip plays');
    });

    it('moves by its step with the arrow keys, and to the ends with Home and End', async () => {
        const user = userEvent.setup();
        render(<Controlled min={0} max={100} step={5} />);
        await user.tab();
        expect(slider()).toHaveFocus();
        await user.keyboard('{ArrowRight}');
        expect(slider().value).toBe('55');
        await user.keyboard('{ArrowDown}{ArrowDown}');
        expect(slider().value).toBe('45');
        await user.keyboard('{End}{ArrowRight}');
        expect(slider().value).toBe('100');
        await user.keyboard('{Home}{ArrowLeft}');
        expect(slider().value).toBe('0');
    });

    it('reports the number, then what moved it', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<Range label="Zoom" defaultValue={50} onValueChange={onValueChange} />);
        await user.tab();
        await user.keyboard('{ArrowRight}');
        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(onValueChange).toHaveBeenCalledWith(51, expect.objectContaining({ event: expect.anything() }));
    });

    it('stays as it was when a controlled page refuses the change', async () => {
        const user = userEvent.setup();
        render(<Range label="Zoom" value={50} onValueChange={() => {}} />);
        await user.tab();
        await user.keyboard('{ArrowRight}');
        expect(slider().value).toBe('50');
    });

    it('goes out with its form, and back to its start on reset', async () => {
        const user = userEvent.setup();
        render(
            <form>
                <Range label="Zoom" name="zoom" defaultValue={40} />
                <button type="reset">Reset</button>
            </form>,
        );
        expect(sent()).toBe('40');
        await user.tab();
        await user.keyboard('{ArrowRight}');
        expect(sent()).toBe('41');
        await user.click(screen.getByRole('button', { name: 'Reset' }));
        expect(slider().value).toBe('40');
        expect(sent()).toBe('40');
    });

    it('does nothing while disabled, by itself or by a Fieldset, and stays out of the form', async () => {
        const user = userEvent.setup();
        const { rerender } = render(<form><Range label="Zoom" name="zoom" defaultValue={40} disabled /></form>);
        expect(slider()).toBeDisabled();
        await user.tab();
        expect(slider()).not.toHaveFocus();
        expect(sent()).toBeNull();
        rerender(<form><Fieldset legend="Player" disabled><Range label="Zoom" name="zoom" defaultValue={40} /></Fieldset></form>);
        expect(slider()).toBeDisabled();
        expect(sent()).toBeNull();
    });

    it('is drawn and treated as disabled inside a native disabled fieldset', async () => {
        const { container } = render(<form><fieldset disabled><Range label="Zoom" name="zoom" defaultValue={40} /></fieldset></form>);
        await waitFor(() => expect(container.querySelector('.plus-form-range')).toHaveAttribute('data-disabled'));
        expect(sent()).toBeNull();
    });

    it('disables with disabled, and calls onValueChange with the number and the details', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(
            <>
                <Range label="Off" disabled />
                <Range label="Zoom" defaultValue={50} onValueChange={onValueChange} />
            </>,
        );
        expect(slider('Off')).toBeDisabled();
        await user.tab();
        await user.keyboard('{ArrowRight}');
        expect(onValueChange.mock.calls[0][0]).toBe(51);
        expect(onValueChange.mock.calls[0][1].event.type).toEqual(expect.any(String));
    });

    it('shares its name, value and limits with an agent, which can set it', async () => {
        const agent = createAgent();
        render(
            <>
                <Controlled />
                <Range label="Off" defaultValue={20} disabled />
            </>,
        );
        const shared = (label) => agent.snapshot().find((item) => item.label === label);
        expect(shared('Zoom')).toMatchObject({ component: 'slider', value: 50 });
        expect(shared('Off')).toMatchObject({ value: 20, disabled: true });
        await agent.act({ steps: [{ ref: 'Zoom', action: 'setValue', args: [70] }] });
        expect(slider().value).toBe('70');
        await agent.act({ steps: [{ ref: 'Off', action: 'setValue', args: [90] }] });
        expect(slider('Off').value).toBe('20');
    });
});
