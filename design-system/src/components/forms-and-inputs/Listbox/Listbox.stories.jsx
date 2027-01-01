import React from 'react';
import { expect, userEvent, within } from 'storybook/test';
import Listbox from './Listbox';
import { groupArgTypes } from '@/lib/propGroups.js';

export default {
    title: 'Components/Forms and inputs/Listbox',
    component: Listbox,
    tags: ['!dev', '!autodocs'],
    parameters: { docs: { description: { component: 'A list that stays open on the page, for picking in place.' } } },
    argTypes: groupArgTypes(Listbox, {
        label: { control: 'text', table: { category: 'Content' } },
        caption: { control: 'text', table: { category: 'Content' } },
        errorMessage: { control: 'text', table: { category: 'Content' } },
        labelMarker: { control: 'inline-radio', options: ['required', 'optional'], table: { category: 'Content' } },
        spacing: { control: 'inline-radio', options: ['default', 'compact'], table: { category: 'Content' } },
        invalid: { control: 'boolean', table: { category: 'Behavior' } },
        disabled: { control: 'boolean', table: { category: 'Behavior' } },
        readOnly: { control: 'boolean', table: { category: 'Behavior' } },
        required: { control: 'boolean', table: { category: 'Behavior' } },
        options: { control: 'object', table: { category: 'Content' } },
        multiple: { control: 'boolean', table: { category: 'Behavior' } },
        marker: { control: 'inline-radio', options: ['check', 'radio', 'none'], table: { category: 'Content' } },
        emptyMessage: { control: 'text', table: { category: 'Content' } },
        id: { control: false, table: { disable: true, category: 'Development' } },
        name: { control: false, table: { disable: true, category: 'Development' } },
        value: { control: false, table: { disable: true, category: 'Development' } },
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
const SUBJECTS = ['Algebra', 'Biology', 'Chemistry', 'Drama'];
const GROUPED = [
    { value: 'alg', label: 'Algebra', group: 'Math' },
    { value: 'geo', label: 'Geometry', group: 'Math' },
    { value: 'bio', label: 'Biology', group: 'Science', description: 'Grades 8 to 10' },
    { value: 'chem', label: 'Chemistry', group: 'Science', disabled: true },
];

export const Overview = () => (
    <div style={frame}>
        <Listbox label="Subject" options={SUBJECTS} defaultValue="Biology" />
    </div>
);

export const Picking = () => <Overview />;
Picking.parameters = { docs: { disable: true } };
Picking.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('option', { name: 'Chemistry' }));
    await expect(canvas.getByRole('option', { name: 'Chemistry' })).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{ArrowDown}');
    await expect(canvas.getByRole('option', { name: 'Drama' })).toHaveFocus();
};

export const Multiple = () => (
    <div style={frame}>
        <Listbox label="Subjects you tutor" multiple options={SUBJECTS} defaultValue={['Algebra', 'Chemistry']} caption="Pick all that apply" />
    </div>
);

export const Groups = () => (
    <div style={frame}>
        <Listbox label="Course" options={GROUPED} defaultValue="geo" />
    </div>
);

export const States = () => (
    <div style={frame}>
        <Listbox label="Invalid" invalid errorMessage="Pick a subject" options={SUBJECTS} />
        <Listbox label="Read only" readOnly options={SUBJECTS} defaultValue="Biology" />
        <Listbox label="Disabled" disabled options={SUBJECTS} defaultValue="Biology" />
        <Listbox label="Empty" options={[]} />
    </div>
);

export const RightToLeft = () => (
    <div dir="rtl" style={frame}>
        <Listbox label="Subject" multiple options={SUBJECTS} defaultValue={['Biology']} />
    </div>
);

export const Interactive = (args) => (
    <div style={frame}>
        <Listbox key={String(args.multiple)} {...args} />
    </div>
);
Interactive.args = { label: 'Subject', options: SUBJECTS, multiple: false };
