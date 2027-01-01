import React, { useEffect, useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';
import TimeInput from './TimeInput';
import { groupArgTypes } from '@/lib/propGroups.js';

export default {
    title: 'Components/Forms and inputs/Time input',
    component: TimeInput,
    tags: ['!dev', '!autodocs'],
    parameters: { docs: { description: { component: 'A time typed one part at a time, on the clock the locale uses.' } } },
    argTypes: groupArgTypes(TimeInput, {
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
        <TimeInput label="Start time" locale="en-US" defaultValue="14:30" />
    </div>
);

export const States = () => (
    <div style={frame}>
        <TimeInput label="Empty" locale="en-US" />
        <TimeInput label="With help" locale="en-US" caption="Shown on the session page" defaultValue="14:30" />
        <TimeInput label="Outside the allowed span" locale="en-US" min="09:00" max="17:00" defaultValue="18:00" />
        <TimeInput label="Read only" locale="en-US" readOnly defaultValue="14:30" />
        <TimeInput label="Disabled" locale="en-US" disabled defaultValue="14:30" />
        <TimeInput label="Compact" locale="en-US" spacing="compact" defaultValue="14:30" />
    </div>
);

export const RightToLeft = () => (
    <div dir="rtl" style={frame}>
        <TimeInput label="Start time" locale="en-US" defaultValue="14:30" />
    </div>
);

/** The parts keep the order their locale writes on a right-to-left page. */
export const OrderRightToLeft = () => <RightToLeft />;
OrderRightToLeft.parameters = { docs: { disable: true } };
OrderRightToLeft.play = async ({ canvasElement }) => {
    const parts = within(canvasElement).getAllByRole('spinbutton');
    const fromLeft = [...parts].sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    await expect(fromLeft.map((part) => part.value)).toEqual(['02', '30', 'PM']);
};

export const Typing = () => {
    const [value, setValue] = useState(null);
    return (
        <div style={frame}>
            <TimeInput label="Start time" locale="en-US" value={value} onValueChange={setValue} />
            <p data-testid="typed">{value ?? 'empty'}</p>
        </div>
    );
};
Typing.parameters = { docs: { disable: true } };
Typing.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Start time'));
    await userEvent.keyboard('0230p');
    await expect(canvas.getByTestId('typed')).toHaveTextContent('14:30');
};

export const Interactive = (args) => {
    const [value, setValue] = useState(args.value);
    useEffect(() => { setValue(args.value); }, [args.value]);
    return (
        <div style={frame}>
            <TimeInput {...args} value={value} onValueChange={setValue} />
        </div>
    );
};
Interactive.args = { label: 'Start time', value: '14:30', locale: 'en-US' };
