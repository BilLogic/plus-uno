import React, { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';
import { tokenColor } from '@/storybook-docs/lib/style-probes.js';
import Fieldset from './Fieldset';
import Checkbox from './Checkbox';
import { groupArgTypes } from '@/lib/propGroups.js';

export default {
    title: 'Components/Forms and inputs/Fieldset',
    component: Fieldset,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: 'Fieldset: a legend plus the fields it groups. The base every grouped field in Forms and inputs — Radio group and a Checkbox group — composes on top of.',
            },
        },
    },
    argTypes: groupArgTypes(Fieldset, {
        children: { table: { disable: true } },
        legend: { control: 'text', table: { category: 'Content' } },
        labelMarker: { control: 'radio', options: ['optional', 'required'], table: { category: 'Content' } },
        disabled: { control: 'boolean', table: { category: 'Behavior' } },
        required: { control: 'boolean', table: { category: 'Behavior' } },
        error: { control: 'text', table: { category: 'Behavior' } },
    }),
};

const stack = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)', maxWidth: '480px' /* demo frame */ };

export const Default = () => (
    <Fieldset legend="Your details">
        <Checkbox name="fs-updates" label="Email me updates" />
        <Checkbox name="fs-sms" label="Text me reminders" />
    </Fieldset>
);
Default.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole('group', { name: 'Your details' });
    await expect(group.tagName).toBe('FIELDSET');
    await expect(within(group).getAllByRole('checkbox')).toHaveLength(2);
};

/** A Checkbox group: Checkboxes inside a Fieldset with a legend. */
export const CheckboxGroup = () => {
    const [reasons, setReasons] = useState([]);
    const toggle = (value, checked) => {
        setReasons((prev) => (checked ? [...prev, value] : prev.filter((v) => v !== value)));
    };
    return (
        <Fieldset legend="Reason for request" required>
            {[
                { value: 'fewer-tutors', label: 'Fewer tutors than expected' },
                { value: 'more-students', label: 'More students than expected' },
            ].map((option) => (
                <Checkbox
                    key={option.value}
                    name="checkbox-group-reason"
                    value={option.value}
                    label={option.label}
                    checked={reasons.includes(option.value)}
                    onCheckedChange={(checked) => toggle(option.value, checked)}
                />
            ))}
        </Fieldset>
    );
};
CheckboxGroup.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole('group', { name: /Reason for request/ });
    await userEvent.click(within(group).getByRole('checkbox', { name: 'More students than expected' }));
    await expect(within(group).getByRole('checkbox', { name: 'More students than expected' }).nextElementSibling.checked).toBe(true);
};

export const WithRequiredAndError = () => (
    <div style={stack}>
        <Fieldset legend="Required" required labelMarker="required">
            <Checkbox name="fs-required" label="I agree" />
        </Fieldset>
        <Fieldset legend="Invalid" error="Choose at least one.">
            <Checkbox name="fs-invalid" label="Option" />
        </Fieldset>
        <Fieldset legend="Disabled" disabled>
            <Checkbox name="fs-disabled" label="Option" />
        </Fieldset>
    </div>
);

/** One story per state, for the Examples tab. */
export const Required = {
    render: () => (
        <Fieldset legend="Notify me by" required labelMarker="required">
            <Checkbox name="fs-ex-required" label="Email" />
            <Checkbox name="fs-ex-required-2" label="Text" />
        </Fieldset>
    ),
    play: async ({ canvasElement }) => {
        const group = within(canvasElement).getByRole('group', { name: /Notify me by/ });
        await expect(group).toHaveAccessibleName('Notify me by (required)');
        await expect(canvasElement.querySelector('.plus-fieldset-legend')).toHaveTextContent(/^Notify me by \(required\)$/);
    },
};

export const Invalid = {
    render: () => (
        <Fieldset legend="Notify me by" error="Choose at least one.">
            <Checkbox name="fs-ex-invalid" label="Email" />
            <Checkbox name="fs-ex-invalid-2" label="Text" />
        </Fieldset>
    ),
    play: async ({ canvasElement }) => {
        const group = within(canvasElement).getByRole('group', { name: 'Notify me by' });
        const alert = within(canvasElement).getByRole('alert');
        await expect(alert).toHaveTextContent('Choose at least one.');
        await expect(group.getAttribute('aria-describedby')).toContain(alert.id);
        await expect(getComputedStyle(alert).color).toBe(tokenColor(canvasElement, '--ds-text-danger'));
    },
};

export const Disabled = {
    render: () => (
        <Fieldset legend="Notify me by" disabled>
            <Checkbox name="fs-ex-disabled" label="Email" />
        </Fieldset>
    ),
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('group', { name: 'Notify me by' })).toBeDisabled();
    },
};

export const Interactive = {
    args: { legend: 'Notify me by', required: false, disabled: false, error: '' },
    render: (args) => (
        <Fieldset {...args}>
            <Checkbox name="fs-playground" label="Email" />
            <Checkbox name="fs-playground-2" label="Text" />
        </Fieldset>
    ),
};
