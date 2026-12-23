import React, { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import Checkbox from './Checkbox';
import Fieldset from '../Fieldset';

describe('Checkbox', () => {
    it('supports controlled and uncontrolled state and onCheckedChange', async () => {
        const user = userEvent.setup();
        const onCheckedChange = vi.fn();
        const onOtherChange = vi.fn();

        const Controlled = () => {
            const [val, setVal] = useState(false);
            return (
                <Checkbox
                    name="agree"
                    value={42}
                    label="Agree"
                    checked={val}
                    onCheckedChange={(next, details) => {
                        setVal(next);
                        onCheckedChange(next, details);
                    }}
                />
            );
        };

        render(
            <>
                <Controlled />
                <Checkbox
                    name="legacy"
                    value="yes"
                    label="Legacy box"
                    checked={false}
                    disabled={false}
                    readOnly={false}
                    required
                    invalid
                    onCheckedChange={onOtherChange}
                />
            </>
        );

        const agree = screen.getByRole('checkbox', { name: 'Agree' });
        await user.click(agree);
        expect(agree).toHaveAttribute('aria-checked', 'true');
        expect(onCheckedChange).toHaveBeenCalledWith(true, expect.objectContaining({ reason: 'press' }));

        const legacy = screen.getByRole('checkbox', { name: /Legacy box/ });
        expect(legacy).toHaveAttribute('aria-invalid', 'true');
        expect(legacy).toHaveAttribute('aria-required', 'true');
        await user.click(legacy);
        expect(onOtherChange).toHaveBeenCalledWith(true, expect.anything());
    });

    it('supports form submit, required blocking, reset, invalid, and readOnly focus without change', async () => {
        const user = userEvent.setup();
        const onCheckedChange = vi.fn();

        const { container } = render(
            <form>
                <Checkbox name="terms" value="yes" label="Terms" required />
                <Checkbox name="news" value={7} label="Newsletter" defaultChecked onCheckedChange={onCheckedChange} />
                <Checkbox name="locked" value="on" label="Locked" defaultChecked readOnly />
                <Checkbox name="err" label="Invalid" invalid />
                <button type="reset">Reset</button>
            </form>
        );

        const form = container.querySelector('form');
        const terms = screen.getByRole('checkbox', { name: 'Terms' });
        const news = screen.getByRole('checkbox', { name: 'Newsletter' });
        const locked = screen.getByRole('checkbox', { name: 'Locked' });
        const err = screen.getByRole('checkbox', { name: 'Invalid' });

        expect(err).toHaveAttribute('aria-invalid', 'true');
        expect(form.checkValidity()).toBe(false);

        await user.click(terms);
        expect(form.checkValidity()).toBe(true);

        await user.click(news);
        expect(news).toHaveAttribute('aria-checked', 'false');

        // readOnly: focusable, Space/click do not change state
        locked.focus();
        expect(document.activeElement).toBe(locked);
        await user.keyboard(' ');
        expect(locked).toHaveAttribute('aria-checked', 'true');

        const data = new FormData(form);
        expect(data.get('terms')).toBe('yes');
        expect(data.get('news')).toBeNull();
        expect(data.get('locked')).toBe('on');

        await user.click(screen.getByRole('button', { name: 'Reset' }));
        expect(terms).toHaveAttribute('aria-checked', 'false');
        expect(news).toHaveAttribute('aria-checked', 'true');
        expect(onCheckedChange).toHaveBeenLastCalledWith(true, expect.objectContaining({ reason: 'reset' }));
    });

    it('disables and submits nothing inside a disabled Fieldset', async () => {
        const user = userEvent.setup();
        const onCheckedChange = vi.fn();

        const { container } = render(
            <form>
                <Fieldset legend="Preferences" disabled>
                    <Checkbox name="pref" value="email" label="Email" defaultChecked onCheckedChange={onCheckedChange} />
                </Fieldset>
            </form>
        );

        const box = screen.getByRole('checkbox', { name: 'Email' });
        expect(box).toHaveAttribute('data-disabled');
        expect(box).toHaveAttribute('aria-disabled', 'true');
        await user.click(box);
        expect(onCheckedChange).not.toHaveBeenCalled();

        const data = new FormData(container.querySelector('form'));
        expect(data.get('pref')).toBeNull();
    });

    it('exposes name, state (including mixed), and actions via createAgent, and blocks disabled/readOnly', async () => {
        const agent = createAgent();
        const onCheckedChange = vi.fn();

        // An app's own state for the mixed box, which the agent's change updates.
        const SelectAll = () => {
            const [checked, setChecked] = useState('indeterminate');
            return (
                <Checkbox
                    label="Select all"
                    isIndeterminate={checked === 'indeterminate'}
                    checked={checked === true}
                    onCheckedChange={(next, details) => { onCheckedChange(next, details); setChecked(next); }}
                />
            );
        };
        render(
            <>
                <SelectAll />
                <Checkbox label="Disabled box" disabled />
                <Checkbox label="ReadOnly box" defaultChecked readOnly />
            </>
        );

        const snap = agent.snapshot();
        const selectAll = snap.find((c) => c.label === 'Select all');
        const disabledBox = snap.find((c) => c.label === 'Disabled box');
        const readOnlyBox = snap.find((c) => c.label === 'ReadOnly box');

        expect(selectAll).toMatchObject({ component: 'checkbox', label: 'Select all', checked: 'indeterminate' });
        expect(disabledBox).toMatchObject({ label: 'Disabled box', checked: false });
        expect(readOnlyBox).toMatchObject({ label: 'ReadOnly box', checked: true });

        await agent.act({ steps: [{ ref: 'Select all', action: 'setChecked', args: [true] }] });
        expect(onCheckedChange).toHaveBeenCalledWith(true, expect.objectContaining({ source: 'agent' }));
        expect(screen.getByRole('checkbox', { name: 'Select all' })).toHaveAttribute('aria-checked', 'true');

        await agent.act({ steps: [{ ref: 'Disabled box', action: 'setChecked', args: [true] }] });
        expect(screen.getByRole('checkbox', { name: 'Disabled box' })).toHaveAttribute('aria-checked', 'false');

        await agent.act({ steps: [{ ref: 'ReadOnly box', action: 'setChecked', args: [false] }] });
        expect(screen.getByRole('checkbox', { name: 'ReadOnly box' })).toHaveAttribute('aria-checked', 'true');
    });
});

describe('Checkbox soft appearance', () => {
    it('matches a plain Checkbox in role, aria-checked, keyboard Space toggle, row activation, and form submission', async () => {
        const user = userEvent.setup();
        const onPlainChange = vi.fn();
        const onSoftChange = vi.fn();

        const { container } = render(
            <form>
                <Checkbox
                    name="plainTopic"
                    value="fractions"
                    label="Plain fractions"
                    description="Plain description"
                    appearance="plain"
                    onCheckedChange={onPlainChange}
                />
                <Checkbox
                    name="softTopic"
                    value="fractions"
                    label="Soft fractions"
                    description="Soft description"
                    appearance="soft"
                    onCheckedChange={onSoftChange}
                />
            </form>
        );

        const plain = screen.getByRole('checkbox', { name: 'Plain fractions' });
        const soft = screen.getByRole('checkbox', { name: 'Soft fractions' });

        expect(soft.getAttribute('role')).toBe(plain.getAttribute('role'));
        expect(soft.getAttribute('aria-checked')).toBe(plain.getAttribute('aria-checked'));

        plain.focus();
        await user.keyboard(' ');
        soft.focus();
        await user.keyboard(' ');

        expect(soft.getAttribute('aria-checked')).toBe('true');
        expect(soft.getAttribute('aria-checked')).toBe(plain.getAttribute('aria-checked'));

        const formData = new FormData(container.querySelector('form'));
        expect(formData.get('softTopic')).toBe(formData.get('plainTopic'));

        await user.click(plain);
        await user.click(screen.getByText('Soft description'));

        expect(soft.getAttribute('aria-checked')).toBe('false');
        expect(soft.getAttribute('aria-checked')).toBe(plain.getAttribute('aria-checked'));
    });

    it('renders fa-minus instead of fa-check when indeterminate', () => {
        const { container, rerender } = render(
            <Checkbox
                name="allTopics"
                value="all"
                label="All topics"
                appearance="soft"
                checked={false}
                isIndeterminate
            />
        );

        const checkbox = screen.getByRole('checkbox', { name: 'All topics' });
        expect(checkbox).toHaveAttribute('aria-checked', 'mixed');
        const icon = container.querySelector('i[aria-hidden="true"]');
        expect(icon).toHaveClass('fa-solid', 'fa-minus');
        expect(icon).not.toHaveClass('fa-check');

        rerender(
            <Checkbox
                name="allTopics"
                value="all"
                label="All topics"
                appearance="soft"
                checked
            />
        );
        expect(checkbox).toHaveAttribute('aria-checked', 'true');
        expect(container.querySelector('i[aria-hidden="true"]')).toHaveClass('fa-solid', 'fa-check');
    });

    it('ignores row surface clicks when disabled or read-only', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(
            <>
                <Checkbox
                    name="disabledTopic"
                    value="fractions"
                    label="Disabled fractions"
                    description="Disabled description"
                    appearance="soft"
                    disabled
                    onCheckedChange={onChange}
                />
                <Checkbox
                    name="readOnlyTopic"
                    value="fractions"
                    label="Read-only fractions"
                    description="Read-only description"
                    appearance="soft"
                    readOnly
                    onCheckedChange={onChange}
                />
            </>
        );

        await user.click(screen.getByText('Disabled description'));
        await user.click(screen.getByText('Read-only description'));

        expect(screen.getByRole('checkbox', { name: 'Disabled fractions' })).toHaveAttribute('aria-checked', 'false');
        expect(screen.getByRole('checkbox', { name: 'Read-only fractions' })).toHaveAttribute('aria-checked', 'false');
        expect(onChange).not.toHaveBeenCalled();
    });
});

describe('Checkbox card appearance', () => {
    it('checks and unchecks from a click on its description or its padding, and not when read-only', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        const { container } = render(
            <>
                <Checkbox label="Card fractions" description="Card description" appearance="card" onCheckedChange={onChange} />
                <Checkbox label="Read-only card" description="Read-only card description" appearance="card" readOnly />
            </>
        );
        const box = screen.getByRole('checkbox', { name: 'Card fractions' });

        await user.click(screen.getByText('Card description'));
        expect(box).toHaveAttribute('aria-checked', 'true');
        await user.click(container.querySelector('.plus-choice-card'));
        expect(box).toHaveAttribute('aria-checked', 'false');
        expect(onChange).toHaveBeenCalledTimes(2);

        await user.click(screen.getByText('Read-only card description'));
        expect(screen.getByRole('checkbox', { name: 'Read-only card' })).toHaveAttribute('aria-checked', 'false');
    });
});
