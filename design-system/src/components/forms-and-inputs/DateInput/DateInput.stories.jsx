import React, { useEffect, useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';
import DateInput from './DateInput';
import { groupArgTypes } from '@/lib/propGroups.js';

export default {
    title: 'Components/Forms and inputs/Date input',
    component: DateInput,
    tags: ['!dev', '!autodocs'],
    parameters: { docs: { description: { component: 'A date typed one part at a time, in the order the locale writes it.' } } },
    argTypes: groupArgTypes(DateInput, {
        label: { control: 'text', table: { category: 'Content' } },
        caption: { control: 'text', table: { category: 'Content' } },
        errorMessage: { control: 'text', table: { category: 'Content' } },
        labelMarker: { control: 'inline-radio', options: ['required', 'optional'], table: { category: 'Content' } },
        spacing: { control: 'inline-radio', options: ['default', 'compact'], table: { category: 'Content' } },
        invalid: { control: 'boolean', table: { category: 'Behavior' } },
        disabled: { control: 'boolean', table: { category: 'Behavior' } },
        readOnly: { control: 'boolean', table: { category: 'Behavior' } },
        required: { control: 'boolean', table: { category: 'Behavior' } },
        value: { control: 'text', table: { category: 'Content' } },
        min: { control: 'text', table: { category: 'Behavior' } },
        max: { control: 'text', table: { category: 'Behavior' } },
        locale: { control: 'text', table: { category: 'Behavior' } },
        id: { control: false, table: { disable: true, category: 'Development' } },
        name: { control: false, table: { disable: true, category: 'Development' } },
        defaultValue: { control: false, table: { disable: true, category: 'Development' } },
        onValueChange: { control: false, table: { disable: true, category: 'Development' } },
        className: { control: false, table: { disable: true, category: 'Development' } },
        info: { control: false, table: { disable: true, category: 'Development' } },
        isLabelHidden: { control: false, table: { disable: true, category: 'Development' } },
        warningMessage: { control: false, table: { disable: true, category: 'Development' } },
        successMessage: { control: false, table: { disable: true, category: 'Development' } },
        style: { control: false, table: { disable: true, category: 'Development' } },
    }),
};

const frame = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)', maxWidth: 'var(--panel-max-width)' };

export const Overview = () => (
    <div style={frame}>
        <DateInput label="Start date" locale="en-US" defaultValue="2026-11-02" />
    </div>
);

export const States = () => (
    <div style={frame}>
        <DateInput label="Empty" locale="en-US" />
        <DateInput label="With help" locale="en-US" caption="Shown on the session page" defaultValue="2026-11-02" />
        <DateInput label="Outside the allowed span" locale="en-US" min="2026-11-01" max="2026-11-30" defaultValue="2026-12-05" />
        <DateInput label="Read only" locale="en-US" readOnly defaultValue="2026-11-02" />
        <DateInput label="Disabled" locale="en-US" disabled defaultValue="2026-11-02" />
        <DateInput label="Compact" locale="en-US" spacing="compact" defaultValue="2026-11-02" />
    </div>
);

export const RightToLeft = () => (
    <div dir="rtl" style={frame}>
        <DateInput label="Start date" locale="en-US" defaultValue="2026-11-02" />
    </div>
);

/** The parts keep the order their locale writes on a right-to-left page. */
export const OrderRightToLeft = () => <RightToLeft />;
OrderRightToLeft.parameters = { docs: { disable: true } };
OrderRightToLeft.play = async ({ canvasElement }) => {
    const parts = within(canvasElement).getAllByRole('spinbutton');
    const fromLeft = [...parts].sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    await expect(fromLeft.map((part) => part.value)).toEqual(['11', '02', '2026']);
};

export const Typing = () => {
    const [value, setValue] = useState(null);
    return (
        <div style={frame}>
            <DateInput label="Start date" locale="en-US" value={value} onValueChange={setValue} />
            <p data-testid="typed">{value ?? 'empty'}</p>
        </div>
    );
};
Typing.parameters = { docs: { disable: true } };
Typing.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Start date'));
    await userEvent.keyboard('11042026');
    await expect(canvas.getByTestId('typed')).toHaveTextContent('2026-11-04');
};

export const Interactive = (args) => {
    const [value, setValue] = useState(args.value);
    useEffect(() => { setValue(args.value); }, [args.value]);
    return (
        <div style={frame}>
            <DateInput {...args} value={value} onValueChange={setValue} />
        </div>
    );
};
Interactive.args = { label: 'Start date', value: '2026-11-02', locale: 'en-US' };
