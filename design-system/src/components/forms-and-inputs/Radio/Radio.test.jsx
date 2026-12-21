import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import Radio from './Radio';
import Fieldset from '../Fieldset';

describe('Radio', () => {
    it('keeps caller id on the radio button, wires label htmlFor and description to it, and has no duplicate ids', () => {
        const { container } = render(
            <Radio
                id="my-radio"
                name="choice"
                value={1}
                label="Option one"
                description="Helpful note"
            />
        );

        const radio = screen.getByRole('radio', { name: 'Option one' });
        const label = screen.getByText('Option one').closest('label');
        const group = screen.getByRole('radiogroup', { name: 'Option one' });

        expect(radio).toHaveAttribute('id', 'my-radio');
        expect(label).toHaveAttribute('for', 'my-radio');
        expect(radio).toHaveAccessibleDescription('Helpful note');
        expect(group).not.toHaveAttribute('id', 'my-radio');

        const ids = Array.from(container.querySelectorAll('[id]')).map((el) => el.id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it('supports onCheckedChange, the deprecated onChange, form submit, required blocking, reset, invalid, and readOnly focus without change', async () => {
        const user = userEvent.setup();
        const onCheckedChange = vi.fn();
        const onLegacyChange = vi.fn();

        const { container } = render(
            <form>
                <Radio
                    name="req"
                    value="yes"
                    label="Required option"
                    required
                    invalid
                    onCheckedChange={onCheckedChange}
                    onChange={onLegacyChange}
                />
                <Radio
                    name="def"
                    value={9}
                    label="Default option"
                    defaultChecked
                />
                <Radio
                    name="ro"
                    value="locked"
                    label="Read-only option"
                    readOnly
                />
                <button type="reset">Reset</button>
            </form>
        );

        const form = container.querySelector('form');
        const reqRadio = screen.getByRole('radio', { name: /Required option/ });
        const defRadio = screen.getByRole('radio', { name: 'Default option' });
        const roRadio = screen.getByRole('radio', { name: 'Read-only option' });

        expect(reqRadio).toHaveAttribute('aria-invalid', 'true');
        expect(form.checkValidity()).toBe(false);

        await user.click(reqRadio);
        expect(onLegacyChange).toHaveBeenCalledWith({
            target: { name: 'req', value: 'yes', checked: true },
        });
        expect(form.checkValidity()).toBe(true);

        roRadio.focus();
        expect(document.activeElement).toBe(roRadio);
        await user.keyboard(' ');
        expect(roRadio).toHaveAttribute('aria-checked', 'false');

        const data = new FormData(form);
        expect(data.get('req')).toBe('yes');
        expect(data.get('def')).toBe('9');

        await user.click(screen.getByRole('button', { name: 'Reset' }));
        expect(reqRadio).toHaveAttribute('aria-checked', 'false');
        expect(defRadio).toHaveAttribute('aria-checked', 'true');
        expect(onCheckedChange).toHaveBeenCalled();
    });

    it('disables and submits nothing inside a disabled Fieldset', async () => {
        const user = userEvent.setup();
        const onCheckedChange = vi.fn();

        const { container } = render(
            <form>
                <Fieldset legend="Disabled set" disabled>
                    <Radio name="pick" value="a" label="Option A" defaultChecked onCheckedChange={onCheckedChange} />
                </Fieldset>
            </form>
        );

        const radio = screen.getByRole('radio', { name: 'Option A' });
        expect(radio).toHaveAttribute('data-disabled');
        expect(radio).toHaveAttribute('aria-disabled', 'true');
        await user.click(radio);
        expect(onCheckedChange).not.toHaveBeenCalled();

        const data = new FormData(container.querySelector('form'));
        expect(data.get('pick')).toBeNull();
    });

    it('exposes lone Radio via createAgent by its label', async () => {
        const agent = createAgent();
        const onCheckedChange = vi.fn();

        render(<Radio name="plan" value="pro" label="Pro plan" onCheckedChange={onCheckedChange} />);

        const snap = agent.snapshot();
        expect(snap).toContainEqual(expect.objectContaining({ component: 'radio', label: 'Pro plan', value: null }));

        await agent.act({ steps: [{ ref: 'Pro plan', action: 'setValue', args: ['pro'] }] });
        expect(onCheckedChange).toHaveBeenCalledWith(true, expect.objectContaining({ source: 'agent' }));
    });
});

describe('Radio without a value', () => {
    it('can be chosen, submits like a native radio, and keeps its group out of the layout', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        const { container } = render(
            <form>
                <Radio name="agree" label="I agree" onChange={onChange} />
                <Radio name="seen" label="Seen" checked onChange={() => {}} />
            </form>,
        );
        expect(screen.getByRole('radio', { name: 'Seen' })).toHaveAttribute('aria-checked', 'true');
        await user.click(screen.getByRole('radio', { name: 'I agree' }));
        expect(screen.getByRole('radio', { name: 'I agree' })).toHaveAttribute('aria-checked', 'true');
        expect(onChange).toHaveBeenCalledWith({ target: { name: 'agree', value: undefined, checked: true } });
        expect(new FormData(container.querySelector('form')).get('agree')).toBe('on');
        for (const group of screen.getAllByRole('radiogroup')) expect(group).toHaveClass('plus-form-radio-alone');
    });
});

describe('Radio soft appearance', () => {
    it('matches a plain Radio in role, aria-checked, row activation, and form submission', async () => {
        const user = userEvent.setup();
        const onPlainChange = vi.fn();
        const onSoftChange = vi.fn();

        const { container } = render(
            <form>
                <Radio
                    name="plainGoal"
                    value="fluency"
                    label="Plain fluency"
                    description="Plain description"
                    appearance="plain"
                    onChange={onPlainChange}
                />
                <Radio
                    name="softGoal"
                    value="fluency"
                    label="Soft fluency"
                    description="Soft description"
                    appearance="soft"
                    onChange={onSoftChange}
                />
            </form>
        );

        const plain = screen.getByRole('radio', { name: 'Plain fluency' });
        const soft = screen.getByRole('radio', { name: 'Soft fluency' });

        expect(soft.getAttribute('role')).toBe(plain.getAttribute('role'));
        expect(soft.getAttribute('aria-checked')).toBe(plain.getAttribute('aria-checked'));

        await user.click(plain);
        await user.click(screen.getByText('Soft description'));

        expect(soft.getAttribute('aria-checked')).toBe('true');
        expect(soft.getAttribute('aria-checked')).toBe(plain.getAttribute('aria-checked'));
        expect(onSoftChange).toHaveBeenCalledWith({
            target: { name: 'softGoal', value: 'fluency', checked: true },
        });
        expect(onPlainChange).toHaveBeenCalledWith({
            target: { name: 'plainGoal', value: 'fluency', checked: true },
        });

        const formData = new FormData(container.querySelector('form'));
        expect(formData.get('softGoal')).toBe(formData.get('plainGoal'));
    });

    it('ignores row surface clicks when disabled or read-only', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(
            <>
                <Radio
                    name="disabledGoal"
                    value="fluency"
                    label="Disabled fluency"
                    description="Disabled description"
                    appearance="soft"
                    disabled
                    onCheckedChange={onChange}
                />
                <Radio
                    name="readOnlyGoal"
                    value="fluency"
                    label="Read-only fluency"
                    description="Read-only description"
                    appearance="soft"
                    readOnly
                    onCheckedChange={onChange}
                />
            </>
        );

        await user.click(screen.getByText('Disabled description'));
        await user.click(screen.getByText('Read-only description'));

        expect(screen.getByRole('radio', { name: 'Disabled fluency' })).toHaveAttribute('aria-checked', 'false');
        expect(screen.getByRole('radio', { name: 'Read-only fluency' })).toHaveAttribute('aria-checked', 'false');
        expect(onChange).not.toHaveBeenCalled();
    });
});
