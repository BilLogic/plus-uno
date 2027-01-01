import React, { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { expectFieldDisabled, expectFieldFocused, expectFieldHovered, expectFieldInvalid, expectFieldReadOnly, fieldBox } from '@/storybook-docs/lib/field-states.js';
import { Button } from '@/components';
import TimePicker from './TimePicker';
import { groupArgTypes } from '@/lib/propGroups.js';
import { DemoLabel } from '@/storybook-docs/lib/docs-demo-parts';
import { expectNoSilentClip, expectInsideWell, expectReachableByFocus } from '../../_internal/overflowPlays';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';

export default {
    title: 'Components/Forms and inputs/Date time picker/Time picker',
    component: TimePicker,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'A time field: type a time, or pick one from the day\'s times, every half hour by default. Each time carries its period. Enter or leaving the field saves the time that was typed, in the list or not. Text that is not a time stays in the field, with a message that says how to fix it.',
            },
        },
    },
    argTypes: groupArgTypes(TimePicker, {
        style: { table: { disable: true } },
        spacing: {
            control: 'select',
            options: ['default', 'compact'],
            table: { category: 'Design', defaultValue: { summary: 'default' } },
        },
        placeholder: {
            control: 'text',
            table: { category: 'Content' },
        },
        disabled: {
            control: 'boolean',
            table: { category: 'Behavior' },
        },
        readOnly: {
            control: 'boolean',
            table: { category: 'Behavior' },
        },
        invalid: {
            control: 'boolean',
            table: { category: 'Validation' },
        },
        isValid: {
            control: 'boolean',
            table: { category: 'Validation' },
        },
    }),
};

export const Overview = () => (
    <div style={{ maxWidth: '224px' /* demo frame */ }}>
        <TimePicker placeholder="__ : __" aria-label="Time" />
    </div>
);

export const Spacing = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)', maxWidth: '224px' /* demo frame */ }}>
        <div>
            <DemoLabel>DEFAULT (40)</DemoLabel>
            <TimePicker spacing="default" aria-label="Time" placeholder="Default" />
        </div>
        <div>
            <DemoLabel>COMPACT (32)</DemoLabel>
            <TimePicker spacing="compact" aria-label="Time" placeholder="Compact" />
        </div>
    </div>
);
Spacing.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [defaultField, compactField] = canvas.getAllByRole('combobox');
    await inEveryColorModeOf(canvasElement, async (mode) => {
        await expect(defaultField.closest('.plus-field'), `${mode}: default field`).toHaveAttribute('data-spacing', 'default');
        await expect(compactField.closest('.plus-field'), `${mode}: compact field`).toHaveAttribute('data-spacing', 'compact');
    });
};

export const InteractionStates = () => (
    <div style={{ display: 'flex', gap: 'var(--stack-2xl) var(--inline-2xl)', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div>
            <DemoLabel>DEFAULT</DemoLabel>
            <TimePicker aria-label="Time" placeholder="Default" />
        </div>
        <div>
            <DemoLabel>WITH VALUE</DemoLabel>
            <TimePicker aria-label="Time" value="14:30" />
        </div>
        <div>
            <DemoLabel>DISABLED</DemoLabel>
            <TimePicker aria-label="Time" disabled placeholder="Disabled" />
        </div>
        <div>
            <DemoLabel>READ ONLY</DemoLabel>
            <TimePicker aria-label="Time" readOnly value="14:30" />
        </div>
        <div>
            <DemoLabel>INVALID</DemoLabel>
            <TimePicker aria-label="Time" invalid placeholder="Invalid" />
        </div>
    </div>
);
InteractionStates.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const withValue = canvas.getAllByRole('combobox')[1];
    // The picked time reads as it does in the list; there is no AM/PM control beside it.
    await expect(withValue).toHaveValue('2:30 PM');
    await expect(withValue.closest('.plus-field').querySelector('.plus-time-picker__period-toggle')).toBeNull();
};

export const PickTime = () => {
    const [value, setValue] = useState('');

    return (
        <div style={{ maxWidth: '224px' /* demo frame */ }}>
            <h6 style={{ marginBottom: 'var(--stack-xl)' }}>Set a reminder time</h6>
            <TimePicker aria-label="Reminder time" value={value} onValueChange={setValue} />
            {value && (
                <div
                    style={{
                        marginTop: 'var(--stack-xl)',
                        padding: 'var(--pad-x-md)',
                        backgroundColor: 'var(--ds-surface-sunken)',
                        borderRadius: 'var(--radius-md)',
                    }}
                >
                    <p style={{ margin: 0, ...typeStyle('body-default') }}>
                        <strong>Time:</strong> {new Date(`2000-01-01T${value}`).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                </div>
            )}
        </div>
    );
};
PickTime.storyName = 'Pick Time';
PickTime.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    const body = within(canvasElement.ownerDocument.body);

    // Typing filters the day's times; picking one reports it.
    await userEvent.click(input);
    await userEvent.type(input, '9:30');
    await userEvent.click(await body.findByRole('option', { name: '9:30 AM' }));
    // ui-sdk keeps a hidden text area with the value for the browser's autofill.
    const shown = { ignore: 'textarea' };
    await expect(canvas.getByText('09:30 AM', shown)).toBeVisible();

    // A time that is not in the list is read from what was typed.
    await userEvent.click(input);
    await userEvent.type(input, '1405{Enter}');
    await expect(canvas.getByText('02:05 PM', shown)).toBeVisible();

    // The list now holds it once, between the half hours around it.
    await userEvent.click(input);
    const picked = await body.findByRole('option', { name: '2:05 PM' });
    await expect(picked).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{Escape}');
};

const wrap = { maxWidth: '224px' /* demo frame */ };
const input = (canvasElement) => within(canvasElement).getByRole('combobox');

/** Listed times, a time between two rows, 24-hour and 12-hour text, and text with no AM or PM. */
const TYPED_TIMES = [
    ['2:30', '02:30', '2:30 AM'],
    ['2:30 AM', '02:30', '2:30 AM'],
    ['2:30 PM', '14:30', '2:30 PM'],
    ['12:30', '12:30', '12:30 PM'],
    ['14:30', '14:30', '2:30 PM'],
    ['2:35', '02:35', '2:35 AM'],
    ['14:35', '14:35', '2:35 PM'],
    ['2:35p', '14:35', '2:35 PM'],
];

/** One of each kind, for the other ways to leave: a row, a row on the 24-hour clock and no row. */
const A_FEW_TIMES = TYPED_TIMES.filter(([text]) => ['2:30', '14:30', '2:35p'].includes(text));

/** The list is closed, so the next step reads only the field. */
const listGone = () => waitFor(() => expect(document.body.querySelector('[role="listbox"]')).toBeNull());

/** A labeled field and a button after it, so there is somewhere to go. */
const TypedField = ({ onValueChange, ...props }) => {
    const [value, setValue] = useState('');
    return (
        <div style={wrap}>
            <TimePicker aria-label="Reminder time" value={value} onValueChange={(next, details) => { onValueChange(next, details); setValue(next); }} {...props} />
            <Button>Next</Button>
        </div>
    );
};

const savesTyped = (leave, times = TYPED_TIMES) => async ({ args, canvasElement }) => {
    const field = input(canvasElement);
    for (const [text, saved, shown] of times) {
        await userEvent.click(field);
        await userEvent.clear(field);
        args.onValueChange.mockClear();
        await userEvent.type(field, text);
        await leave(canvasElement);
        await expect(args.onValueChange.mock.calls, `${text} is saved once`).toEqual([[saved, expect.anything()]]);
        await expect(field, `${text} is shown`).toHaveValue(shown);
        await expect(field).not.toHaveAttribute('aria-invalid');
        await listGone();
    }
};

/** Enter saves the time that was typed, never a row that only contains it: 2:30 is not 12:30. */
export const EnterSavesTheTypedTime = {
    parameters: { docs: { disable: true } },
    args: { onValueChange: fn() },
    render: (args) => <TypedField {...args} />,
    play: savesTyped(() => userEvent.keyboard('{Enter}')),
};

/** Tab saves it too. */
export const TabSavesTheTypedTime = {
    parameters: { docs: { disable: true } },
    args: { onValueChange: fn() },
    render: (args) => <TypedField {...args} />,
    play: savesTyped(() => userEvent.tab(), A_FEW_TIMES),
};

/** So does a press anywhere else. */
export const PressingAwaySavesTheTypedTime = {
    parameters: { docs: { disable: true } },
    args: { onValueChange: fn() },
    render: (args) => <TypedField {...args} />,
    play: savesTyped((canvasElement) => userEvent.click(within(canvasElement).getByRole('button', { name: 'Next' })), A_FEW_TIMES),
};

/** The highlighted row is the one Enter takes, and a row the person goes to wins over the text. */
export const ChosenRowWinsOverTheText = {
    parameters: { docs: { disable: true } },
    args: { onValueChange: fn() },
    render: (args) => <TypedField {...args} />,
    play: async ({ args, canvasElement }) => {
        const field = input(canvasElement);
        const highlighted = () => document.getElementById(field.getAttribute('aria-activedescendant'));
        const type = async (text) => {
            await userEvent.click(field);
            await userEvent.clear(field);
            args.onValueChange.mockClear();
            await userEvent.type(field, text);
        };

        await type('2:30');
        await waitFor(() => expect(highlighted()).toHaveTextContent(/^2:30 AM$/));
        await userEvent.keyboard('{ArrowDown}');
        await waitFor(() => expect(highlighted()).toHaveTextContent(/^12:30 PM$/));
        await userEvent.keyboard('{Enter}');
        await expect(args.onValueChange.mock.calls).toEqual([['12:30', expect.anything()]]);
        await listGone();

        await type('2:30');
        await userEvent.keyboard('{ArrowUp}');
        await userEvent.tab();
        await expect(args.onValueChange.mock.calls).toEqual([['00:30', expect.anything()]]);
        await listGone();

        await type('2:30');
        await userEvent.click(await within(document.body).findByRole('option', { name: '2:30 PM' }));
        await userEvent.tab();
        await expect(args.onValueChange.mock.calls).toEqual([['14:30', expect.anything()]]);
        await listGone();

        await type('2:35');
        await userEvent.click(await within(document.body).findByRole('option', { name: /2:35/ }));
        await expect(args.onValueChange.mock.calls).toEqual([['02:35', expect.anything()]]);
    },
};

/** Text that is not a time stays in the field and says how to fix it, until the person types again or picks a time. */
export const TextThatIsNotATime = {
    parameters: { docs: { disable: true } },
    args: { onValueChange: fn() },
    render: (args) => <TypedField {...args} />,
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        const field = input(canvasElement);
        const refused = async (text) => {
            const message = await canvas.findByRole('alert');
            await waitFor(() => expect(message).toBeVisible());
            await expect(message).toHaveTextContent('Enter a time, like 2:30 PM');
            await expect(field).toHaveAccessibleDescription('Enter a time, like 2:30 PM');
            await expect(field).toHaveAttribute('aria-invalid', 'true');
            await expect(field).toHaveValue(text);
            await expect(args.onValueChange).not.toHaveBeenCalled();
        };
        const cleared = async () => {
            await expect(field).not.toHaveAttribute('aria-invalid');
            await waitFor(() => expect(canvas.queryByRole('alert')).toBeNull());
        };

        // Leaving the field says so. Typing again clears it.
        await userEvent.click(field);
        await userEvent.type(field, '99:99');
        await userEvent.tab();
        await refused('99:99');
        await userEvent.click(field);
        await userEvent.keyboard('2');
        await cleared();
        await userEvent.keyboard('{Escape}');
        await listGone();

        // So does Enter, for a text that a row only contains. The text is selected, so typing starts over.
        await userEvent.type(field, '2:3{Enter}');
        await refused('2:3');
        await userEvent.keyboard('4pm{Enter}');
        await cleared();
        await expect(args.onValueChange.mock.calls).toEqual([['16:00', expect.anything()]]);

        // Picking a time clears it too, from the whole list, as a press on any row does.
        args.onValueChange.mockClear();
        await userEvent.click(field);
        await userEvent.clear(field);
        args.onValueChange.mockClear();
        await userEvent.type(field, 'noon{Enter}');
        await refused('noon');
        await listGone();
        await userEvent.click(field);
        await userEvent.click(await within(document.body).findByRole('option', { name: '12:00 PM' }));
        await cleared();
        await expect(field).toHaveValue('12:00 PM');
        await expect(args.onValueChange.mock.calls).toEqual([['12:00', expect.anything()]]);
    },
};

export const TwentyFourHourValueIsSplit = () => (
    <TimePicker aria-label="Time" defaultValue="14:30" />
);
TwentyFourHourValueIsSplit.storyName = '24-hour value';
TwentyFourHourValueIsSplit.parameters = {
    docs: {
        description: {
            story: 'A 24-hour value is read as the same time and shown in 12-hour form.',
        },
    },
};
TwentyFourHourValueIsSplit.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('combobox')).toHaveValue('2:30 PM');
};

/** One story per state, for the Examples tab. */

export const Default = {
    render: () => <div style={wrap}><TimePicker aria-label="Reminder time" /></div>,
    play: async ({ canvasElement }) => {
        await expect(input(canvasElement)).toHaveAttribute('placeholder', '__ : __');
        await expect(input(canvasElement)).toHaveValue('');
    },
};

export const WithValue = {
    render: () => <div style={wrap}><TimePicker aria-label="Reminder time" defaultValue="14:30" /></div>,
    play: async ({ canvasElement }) => {
        await expect(input(canvasElement)).toHaveValue('2:30 PM');
        // Opening the list brings the picked time into view, without scrolling the page.
        const pageTop = window.scrollY;
        await userEvent.click(input(canvasElement));
        const picked = await within(document.body).findByRole('option', { name: '2:30 PM' });
        const surface = picked.closest('.plus-listbox').getBoundingClientRect();
        await waitFor(() => {
            const row = picked.getBoundingClientRect();
            expect(row.top >= surface.top && row.bottom <= surface.bottom, 'the picked row is in view').toBe(true);
        });
        await expect(window.scrollY, 'the page did not move').toBe(pageTop);
        await userEvent.keyboard('{Escape}');
    },
};

export const Compact = {
    render: () => <div style={wrap}><TimePicker aria-label="Reminder time" spacing="compact" /></div>,
    play: async ({ canvasElement }) => {
        await expect(fieldBox(canvasElement).getBoundingClientRect().height).toBe(32);
    },
};

export const Invalid = {
    render: () => <div style={wrap}><TimePicker aria-label="Reminder time" invalid /></div>,
    play: async ({ canvasElement }) => {
        await expectFieldInvalid(canvasElement, fieldBox(canvasElement), 'time picker');
    },
};

export const ReadOnly = {
    render: () => <div style={wrap}><TimePicker aria-label="Reminder time" readOnly value="14:30" /></div>,
    play: async ({ canvasElement }) => {
        await expectFieldReadOnly(canvasElement, fieldBox(canvasElement), 'time picker');
    },
};

export const Disabled = {
    render: () => <div style={wrap}><TimePicker aria-label="Reminder time" disabled /></div>,
    play: async ({ canvasElement }) => {
        await expectFieldDisabled(fieldBox(canvasElement), 'time picker');
        await expect(input(canvasElement)).toBeDisabled();
    },
};

/** Hover turns the border `border.focused`. */
export const HoveredState = {
    parameters: { docs: { disable: true } },
    render: () => <div style={wrap}><TimePicker aria-label="Reminder time" /></div>,
    play: async ({ canvasElement }) => {
        await expectFieldHovered(canvasElement, fieldBox(canvasElement), 'time picker');
    },
};

/** Keyboard focus draws the 2px ring, 2px off the box. */
export const KeyboardFocus = {
    parameters: { docs: { disable: true } },
    render: () => <div style={wrap}><TimePicker aria-label="Reminder time" /></div>,
    play: async ({ canvasElement }) => {
        await expectFieldFocused(canvasElement, fieldBox(canvasElement), input(canvasElement), 'time picker');
    },
};

export const Interactive = (args) => {
    const [value, setValue] = useState('');
    return (
        <div style={wrap}>
            <TimePicker {...args} value={value} onValueChange={setValue} />
        </div>
    );
};
Interactive.args = { 'aria-label': 'Reminder time', spacing: 'default', disabled: false, readOnly: false, invalid: false };

/** Truncate: in a field narrower than its time, the value keeps one line and ends in an ellipsis. A time picker is typed in, so it has no Tooltip: focus reaches the whole value. */
export const Overflow = {
    render: () => (
        <div style={{ width: '84px' /* demo frame */ }}>
            <TimePicker aria-label="Start time" defaultValue="11:45 PM" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const box = canvasElement.querySelector('.plus-field');
        const input = box.querySelector('input');
        await expect(input.scrollWidth).toBeGreaterThan(input.clientWidth);
        await expectNoSilentClip(box);
        await expectInsideWell(box, canvasElement.firstElementChild);
        await expect(Math.round(box.getBoundingClientRect().height)).toBe(40);
        await expectReachableByFocus(canvasElement, input, input.value);
    },
};
