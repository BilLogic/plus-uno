import React, { useState } from 'react';
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { Button, Icon } from '@/components';
import { expectRest, expectHovered, expectFocused, expectDisabled, expectInvalid, expectReadOnly } from '../_internal/fieldStatePlays';
import { DemoLabel } from '@/storybook-docs/lib/docs-demo-parts';
import { typeFast } from '@/storybook-docs/lib/type-fast';
import TextField from './TextField';
import { LONG_TUTOR, expectNoSilentClip, expectInsideWell, expectReachableByFocus } from '../../_internal/overflowPlays';
import { groupArgTypes } from '@/lib/propGroups.js';

export default {
    title: 'Components/Forms and inputs/Text field',
    component: TextField,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: 'A text field is an input that allows a user to write or edit text.'
            }
        }
    },
    argTypes: groupArgTypes(TextField, {
        spacing: {
            control: 'select',
            options: ['default', 'compact'],
            table: { category: 'Design' }
        },
        appearance: {
            control: 'select',
            options: ['standard', 'subtle'],
            table: { category: 'Design' }
        },
        disabled: { control: 'boolean', table: { category: 'Behavior' } },
        readOnly: { control: 'boolean', table: { category: 'Behavior' } },
        invalid: { control: 'boolean', table: { category: 'Validation' } },
        errorMessage: { control: 'text', table: { category: 'Validation' } },
        warningMessage: { control: 'text', table: { category: 'Validation' } },
        successMessage: { control: 'text', table: { category: 'Validation' } },
        isLabelHidden: {
            control: 'boolean',
            table: { category: 'Content' }
        },
        label: { control: 'text', table: { category: 'Content' } },
        required: { control: 'boolean', table: { category: 'Content' } },
        placeholder: { control: 'text', table: { category: 'Content' } },
        elemBeforeInput: { control: false, table: { category: 'Content' } },
        elemAfterInput: { control: false, table: { category: 'Content' } },
        type: { table: { disable: true } },
        id: { control: false, table: { disable: true } },
        name: { control: false, table: { disable: true } },
        value: { control: false, table: { disable: true } },
        defaultValue: { control: false, table: { disable: true } },
        onChange: { control: false, table: { disable: true } },
        inputRef: { table: { disable: true } },
        className: { control: false, table: { disable: true } },
        style: { table: { disable: true } },
    })
};

const row = { display: 'flex', flexWrap: 'wrap', gap: 'var(--stack-2xl) var(--inline-2xl)', alignItems: 'flex-start' };
const px = (value) => Math.round(parseFloat(value));
const icon = (name) => <Icon name={name} />;
const fieldWrap = { maxWidth: '400px' /* demo frame */ };

/** Overview: a labeled field with a placeholder and an element after the control. */
export const Overview = () => (
    <div style={fieldWrap}>
        <TextField
            id="text-field-overview"
            label="Tutor email"
            placeholder="name@school.edu"
            required
            elemAfterInput={icon('icons')}
        />
    </div>
);
Overview.parameters = {
    docs: {
        source: { language: 'jsx', code: webAppSourceSnippets.formTextField }
    }
};

/** One story per value, for the Examples tab. */
export const ElementBefore = () => (
    <div style={fieldWrap}><TextField label="Search" placeholder="Search" elemBeforeInput={icon('magnifying-glass')} /></div>
);

export const TextAffix = () => (
    <div style={fieldWrap}><TextField label="Amount" elemBeforeInput="$" elemAfterInput=".00" defaultValue="12" /></div>
);

export const HelperText = () => (
    <div style={fieldWrap}><TextField label="Email" caption="We only use it for reminders." /></div>
);

export const Filled = () => (
    <div style={fieldWrap}><TextField label="Your name" defaultValue="Maya Johnson" /></div>
);

export const Success = () => (
    <div style={fieldWrap}><TextField label="Username" defaultValue="maya_j" successMessage="Looks good" /></div>
);

export const SpacingDefault = () => (
    <div style={fieldWrap}><TextField label="Your name" placeholder="Maya Johnson" spacing="default" elemAfterInput={icon('icons')} /></div>
);

export const SpacingCompact = () => (
    <div style={fieldWrap}><TextField label="Your name" placeholder="Maya Johnson" spacing="compact" elemAfterInput={icon('icons')} /></div>
);

/** Spacing: 40 by default, 32 compact. */
export const Spacing = () => (
    <div style={row}>
        {['default', 'compact'].map((spacing) => (
            <div key={spacing}>
                <DemoLabel>{spacing === 'default' ? 'DEFAULT (40)' : 'COMPACT (32)'}</DemoLabel>
                <TextField
                    id={`text-field-spacing-${spacing}`}
                    label={`${spacing} field`}
                    isLabelHidden
                    placeholder="Maya Johnson"
                    spacing={spacing}
                    elemAfterInput={icon('icons')}
                />
            </div>
        ))}
    </div>
);

Spacing.play = async ({ canvasElement }) => {
    const box = (spacing) => canvasElement.querySelector(`#text-field-spacing-${spacing}`).closest('.plus-field');
    await expect(Math.round(box('default').getBoundingClientRect().height)).toBe(40);
    await expect(Math.round(box('compact').getBoundingClientRect().height)).toBe(32);
    // Radius is a quarter of the height: 10 and 8.
    await expect(px(getComputedStyle(box('default')).borderTopLeftRadius)).toBe(10);
    await expect(px(getComputedStyle(box('compact')).borderTopLeftRadius)).toBe(8);
};

/**
 * Focus is a ring and nothing else: the fill, the border and the text stay as
 * they were at rest, and a 2px ring in `border.focused` is drawn 2px off the box.
 */
export const FocusRing = () => (
    <div style={{ maxWidth: 'var(--field-width-lg)' }}>
        <TextField id="text-field-focus" label="Your name" placeholder="Name" />
    </div>
);

FocusRing.play = async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('textbox', { name: 'Your name' });
    const box = input.closest('.plus-field');
    const rest = {
        fill: getComputedStyle(box).backgroundColor,
        border: getComputedStyle(box).borderTopColor,
        text: getComputedStyle(box).color,
    };
    await expect(getComputedStyle(box).outlineStyle).toBe('none');
    await userEvent.click(input);
    await waitFor(() => expect(getComputedStyle(box).outlineStyle).toBe('solid'));
    const style = getComputedStyle(box);
    await expect(px(style.outlineWidth)).toBe(2);
    await expect(px(style.outlineOffset)).toBe(2);
    await expect(style.backgroundColor, 'focus changes no fill').toBe(rest.fill);
    await expect(style.borderTopColor, 'focus changes no border').toBe(rest.border);
    await expect(style.color, 'focus changes no text color').toBe(rest.text);
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(getComputedStyle(box).outlineColor, `${mode}: ring`).toBe(token('--ds-border-focused'));
        await expect(getComputedStyle(box).backgroundColor, `${mode}: fill`).toBe(token('--ds-background-input'));
    });
};

/**
 * Interactive playground: customize the Text field attributes in real time.
 */
export const Interactive = (args) => {
    const [value, setValue] = useState(args.value || '');

    return (
        <div style={fieldWrap}>
            <TextField
                {...args}
                id="text-field-interactive"
                value={value}
                onChange={(e) => setValue(e.target.value)}
            />
        </div>
    );
};

Interactive.args = {
    spacing: 'default',
    appearance: 'standard',
    disabled: false,
    readOnly: false,
    invalid: false,
    errorMessage: '',
    isLabelHidden: false,
    required: true,
    label: 'Tutor email',
    placeholder: 'name@school.edu',
};

/**
 * Anatomy: label, `_Field` (before, control, after) and caption. The caption
 * carries a message on the left and a count on the right.
 */
export const Anatomy = () => (
    <div style={{ maxWidth: '360px' /* token gap: 360px */ }}>
        <TextField
            id="text-field-anatomy"
            label="Full name"
            required
            info="As it appears on your school ID."
            caption="Your first and last name."
            placeholder="Your name"
            elemBeforeInput={icon('user')}
            elemAfterInput={icon('circle-check')}
            maxLength={40}
            defaultValue="Bill"
        />
    </div>
);

Anatomy.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox', { name: 'Full name' });
    const box = input.closest('.plus-field');

    await expect([...box.children].map((child) => child.className))
        .toEqual(['plus-field__leading', 'plus-field__content', 'plus-field__trailing']);
    await expect(box.querySelector('.plus-field__content').contains(input)).toBe(true);

    // Required: `aria-required` sits on the input; an unmarked majority label stays plain.
    await expect(input.getAttribute('aria-required')).toBe('true');
    // And the browser holds a form to it.
    await expect(input).toBeRequired();
    await expect(canvasElement.textContent).not.toContain('*');

    // The info button sits outside the label, so its name is not the field's.
    const info = canvas.getByRole('button', { name: 'About Full name' });
    await userEvent.hover(info);
    await waitFor(() => expect(within(document.body).getByRole('tooltip')).toHaveTextContent('As it appears on your school ID.'));
    await userEvent.unhover(info);

    await expect(canvasElement.querySelector('.plus-field-caption__message')).toHaveTextContent('Your first and last name.');
    await expect(canvasElement.querySelector('.plus-field-caption__count')).toHaveTextContent('4 / 40');
};

/** The error on the left, the count on the right, together. */
export const ErrorAndCount = () => {
    const [value, setValue] = useState('A summary that runs long');
    return (
        <div style={{ maxWidth: '360px' /* token gap: 360px */ }}>
            <TextField
                id="text-field-count"
                label="Headline"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                maxLength={30}
                invalid
                errorMessage="Keep it to one line."
            />
        </div>
    );
};

ErrorAndCount.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox', { name: 'Headline' });
    const alert = canvas.getByRole('alert');
    await expect(alert).toHaveTextContent('Keep it to one line.');
    const count = canvasElement.querySelector('.plus-field-caption__count');
    await expect(count).toHaveTextContent('24 / 30');
    await expect(alert.getBoundingClientRect().left).toBeLessThan(count.getBoundingClientRect().left);
    await expect(Math.round(alert.getBoundingClientRect().top)).toBe(Math.round(count.getBoundingClientRect().top));
    const ids = input.getAttribute('aria-describedby').split(' ');
    await expect(ids).toContain(alert.id);
    await expect(ids).toContain(count.id);
    await userEvent.type(input, '!');
    await expect(count).toHaveTextContent('25 / 30');
};

/** A warning accepts the value: the field is not invalid, and it is described, not announced. */
export const Warning = () => (
    <div style={{ maxWidth: '360px' /* token gap: 360px */ }}>
        <TextField
            id="text-field-warning"
            label="Meeting link"
            defaultValue="http://tutoring.lincoln.edu/room"
            warningMessage="This link is not secure."
        />
    </div>
);

Warning.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox', { name: 'Meeting link' });
    const box = input.closest('.plus-field');
    await expect(input.getAttribute('aria-invalid')).toBeNull();
    await expect(canvas.queryByRole('alert')).toBeNull();
    await expect(input.getAttribute('aria-describedby')).toContain('-message');
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(getComputedStyle(box).borderTopColor, `${mode}: warning border`).toBe(token('--ds-border-warning'));
        await expect(getComputedStyle(canvasElement.querySelector('.plus-field-caption__message--warning')).color, `${mode}: warning text`).toBe(token('--ds-text-warning'));
    });
};

/** `autoComplete` reaches the input, for the browser and password managers. */
export const Autofill = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)', maxWidth: '360px' /* token gap: 360px */ }}>
        <TextField id="text-field-autofill-email" label="Email address" type="email" autoComplete="email" />
        <TextField id="text-field-autofill-password" label="Password" type="password" autoComplete="current-password" />
        <TextField id="text-field-autofill-code" label="Access code" autoComplete="one-time-code" />
    </div>
);

Autofill.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('textbox', { name: 'Email address' }).getAttribute('autocomplete')).toBe('email');
    await expect(canvasElement.querySelector('#text-field-autofill-password').getAttribute('autocomplete')).toBe('current-password');
    await expect(canvas.getByRole('textbox', { name: 'Access code' }).getAttribute('autocomplete')).toBe('one-time-code');
};

/** Search: the magnifier before the control and a visually hidden label. */
export const Search = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)', maxWidth: '360px' /* token gap: 360px */ }}>
        <TextField id="text-field-search-compact" label="Search tutors" isLabelHidden type="search" spacing="compact" placeholder="Search tutors" elemBeforeInput={icon('magnifying-glass')} />
        <TextField id="text-field-search" label="Search tutors" isLabelHidden type="search" placeholder="Search tutors" elemBeforeInput={icon('magnifying-glass')} />
    </div>
);

Search.play = async ({ canvasElement }) => {
    const [compact, standard] = within(canvasElement).getAllByRole('searchbox', { name: 'Search tutors' });
    await expect(compact.closest('.plus-field').querySelector('.plus-field__leading .fa-magnifying-glass')).not.toBeNull();
    await expect(standard.closest('.plus-field').querySelector('.plus-field__trailing')).toBeNull();
};

/** Buttons in the slots: 32 in the 40 field, 24 in the 32 field, centered, 4 from the edge. */
export const ButtonsInside = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)', maxWidth: '360px' /* token gap: 360px */ }}>
        <div data-field="default">
            <TextField
                label="Invite by email"
                elemAfterInput={<Button appearance="default" spacing="default" text="Send" />}
            />
        </div>
        <div data-field="compact">
            <TextField
                label="Invite by email, compact"
                spacing="compact"
                elemAfterInput={<Button appearance="default" spacing="compact" text="Send" />}
            />
        </div>
    </div>
);

ButtonsInside.play = async ({ canvasElement }) => {
    const expected = { default: [40, 32], compact: [32, 24] };
    for (const [name, [field, button]] of Object.entries(expected)) {
        const box = canvasElement.querySelector(`[data-field="${name}"] .plus-field`);
        const outer = box.getBoundingClientRect();
        const inner = box.querySelector('.plus-btn').getBoundingClientRect();
        await expect(Math.round(outer.height), `${name} field`).toBe(field);
        await expect(Math.round(inner.height), `${name} button`).toBe(button);
        await expect(Math.round(inner.top - outer.top), `${name} button top`).toBe(4);
        await expect(Math.round(outer.bottom - inner.bottom), `${name} button bottom`).toBe(4);
        await expect(Math.round(outer.right - inner.right), `${name} button end`).toBe(4);
    }
};

/** A save that takes a moment, and fails when asked to save "fail". */
const slowSave = (value) => new Promise((resolve, reject) => {
    setTimeout(() => (value === 'fail' ? reject(new Error('That grade could not be saved.')) : resolve()), 150);
});

/**
 * Subtle: reads as plain text until hovered or edited, for record pages.
 * Saves on blur or Enter, Esc cancels, "saving…" shows after the control, and
 * a failed save keeps the field open in `invalid` with what was typed.
 */
export const Subtle = (args) => {
    const [saved, setSaved] = useState('8th grade');
    return (
        <div style={{ maxWidth: '360px' /* token gap: 360px */ }}>
            <TextField
                id="text-field-subtle"
                label="Grade level"
                appearance="subtle"
                value={saved}
                elemAfterInput={icon('angle-down')}
                onSave={async (next) => {
                    if (args.onSave) args.onSave(next);
                    await slowSave(next);
                    setSaved(next);
                }}
            />
        </div>
    );
};
Subtle.args = { onSave: fn() };

Subtle.play = async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox', { name: 'Grade level' });
    const box = input.closest('.plus-field');
    await expect(getComputedStyle(box).borderTopColor).toBe('rgba(0, 0, 0, 0)');

    await userEvent.click(input);
    await userEvent.clear(input);
    await userEvent.type(input, '7th grade{Escape}');
    await expect(input).toHaveValue('8th grade');
    await expect(args.onSave).not.toHaveBeenCalled();

    await userEvent.click(input);
    await userEvent.clear(input);
    await userEvent.type(input, '9th grade{Enter}');
    await expect(args.onSave).toHaveBeenCalledWith('9th grade');
    await expect(canvas.getByRole('status')).toHaveTextContent('saving…');
    await waitFor(() => expect(canvas.queryByRole('status')).toBeNull());
    await expect(input).toHaveValue('9th grade');

    await userEvent.click(input);
    await userEvent.type(input, '!');
    await userEvent.tab();
    await expect(args.onSave).toHaveBeenLastCalledWith('9th grade!');
    await waitFor(() => expect(canvas.queryByRole('status')).toBeNull());

    await userEvent.click(input);
    await userEvent.clear(input);
    await userEvent.type(input, 'fail{Enter}');
    await waitFor(() => expect(canvas.getByRole('alert')).toHaveTextContent('That grade could not be saved.'));
    await expect(input).toHaveValue('fail');
    await expect(input.getAttribute('aria-invalid')).toBe('true');
    await expect(box.classList.contains('plus-field--invalid')).toBe(true);
};

/** Helper text is `text.subtle`; an error message is `text.danger` on a `border.danger` field. */
export const CaptionColors = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)', maxWidth: 'var(--field-width-lg)' }}>
        <TextField id="caption-help" label="Email" caption="We only use it for reminders." />
        <TextField id="caption-invalid" label="Phone" invalid errorMessage="Enter a 10-digit number" />
    </div>
);
CaptionColors.parameters = { docs: { disable: true } };
CaptionColors.play = async ({ canvasElement }) => {
    const help = canvasElement.querySelector('.plus-field-caption__message--help');
    const invalid = canvasElement.querySelector('.plus-field-caption__message--invalid');
    const invalidBox = within(canvasElement).getByRole('textbox', { name: 'Phone' }).closest('.plus-field');
    const label = canvasElement.querySelector('.plus-field-label');
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(getComputedStyle(label).color, `${mode}: label`).toBe(token('--ds-text'));
        await expect(getComputedStyle(help).color, `${mode}: helper text`).toBe(token('--ds-text-subtle'));
        await expect(getComputedStyle(invalid).color, `${mode}: error message`).toBe(token('--ds-text-danger'));
        await expect(getComputedStyle(invalidBox).borderTopColor, `${mode}: error border`).toBe(token('--ds-border-danger'));
    });
};

/**
 * Number: `type="number"` puts the steppers after the control, minus before
 * plus, named for the field they change. They are 32 in the 40 field.
 */
export const NumberSteppers = () => (
    <div style={{ maxWidth: 'var(--field-width-lg)' }}>
        <TextField id="text-field-steppers" type="number" label="Tutors per session" defaultValue="3" min={1} max={5} />
    </div>
);

NumberSteppers.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('textbox', { name: 'Tutors per session' });
    const decrease = canvas.getByRole('button', { name: 'Decrease Tutors per session' });
    const increase = canvas.getByRole('button', { name: 'Increase Tutors per session' });

    await expect(decrease.compareDocumentPosition(increase) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await expect(decrease.closest('.plus-field__trailing')).not.toBeNull();
    await expect(Math.round(increase.getBoundingClientRect().height)).toBe(32);
    await expect(Math.round(field.closest('.plus-field').getBoundingClientRect().height)).toBe(40);

    await userEvent.click(increase);
    await expect(field).toHaveValue('4');
    await userEvent.click(increase);
    await expect(field).toHaveValue('5');
    await expect(increase).toBeDisabled();
    await userEvent.click(decrease);
    await expect(field).toHaveValue('4');
};

/** An empty number field stays empty, and stepping from it starts at 0 or the bound. */
export const NumberEmptyIsNotZero = (args, { viewMode }) => {
    const [value, setValue] = useState('');
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)', maxWidth: 'var(--field-width-lg)' }}>
            <TextField id="text-field-empty" type="number" label="Hours" value={value} onChange={(e) => setValue(e.target.value)} />
            {viewMode !== 'docs' && <output data-testid="held">{JSON.stringify(value)}</output>}
            <TextField id="text-field-floor" type="number" label="Students" min={5} />
        </div>
    );
};

NumberEmptyIsNotZero.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const hours = canvas.getByRole('textbox', { name: 'Hours' });
    await expect(hours).toHaveValue('');
    await userEvent.click(hours);
    await userEvent.tab();
    await expect(hours).toHaveValue('');
    await expect(canvas.getByTestId('held')).toHaveTextContent('""');
    await userEvent.type(hours, '0');
    await userEvent.tab();
    await expect(hours).toHaveValue('0');
    await expect(canvas.getByTestId('held')).toHaveTextContent('"0"');
    await userEvent.clear(hours);
    await expect(canvas.getByTestId('held')).toHaveTextContent('""');
    await userEvent.click(canvas.getByRole('button', { name: 'Increase Students' }));
    await expect(canvas.getByRole('textbox', { name: 'Students' })).toHaveValue('5');
};

/** A typed number outside min and max is brought inside when the field loses focus. */
export const NumberClampOnBlur = () => (
    <div style={{ maxWidth: 'var(--field-width-lg)' }}>
        <TextField id="text-field-clamp" type="number" label="Sessions" min={1} max={10} />
    </div>
);

NumberClampOnBlur.play = async ({ canvasElement }) => {
    const field = within(canvasElement).getByRole('textbox', { name: 'Sessions' });
    await userEvent.type(field, '12');
    await expect(field).toHaveValue('12');
    await userEvent.tab();
    await expect(field).toHaveValue('10');
    await userEvent.clear(field);
    await userEvent.type(field, '0');
    await userEvent.tab();
    await expect(field).toHaveValue('1');
};

/** Scrolling over a focused number field does not change the number. */
export const NumberWheelLeavesTheValue = () => (
    <div style={{ maxWidth: 'var(--field-width-lg)' }}>
        <TextField id="text-field-wheel" type="number" label="Capacity" defaultValue="4" />
    </div>
);

NumberWheelLeavesTheValue.play = async ({ canvasElement }) => {
    const field = within(canvasElement).getByRole('textbox', { name: 'Capacity' });
    await userEvent.click(field);
    await fireEvent.wheel(field, { deltaY: -120 });
    await fireEvent.wheel(field, { deltaY: 120 });
    await expect(field).toHaveValue('4');
    await expect(field.getAttribute('type')).toBe('text');
};

/** A read-only number field hides the steppers; the value can still be read. */
export const NumberReadOnly = () => (
    <div style={{ maxWidth: 'var(--field-width-lg)' }}>
        <TextField id="text-field-number-readonly" type="number" label="Seats" defaultValue="12" readOnly />
    </div>
);

NumberReadOnly.play = async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('button')).toBeNull();
    await expect(within(canvasElement).getByRole('textbox', { name: 'Seats' })).toHaveValue('12');
};

/** Password field: a toggle button shows and hides the typed password. */
export const Password = () => (
    <div style={{ maxWidth: 'var(--field-width-lg)' }}>
        <TextField id="text-field-password" type="password" label="Password" autoComplete="current-password" defaultValue="secret123" />
    </div>
);

Password.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText('Password');
    const toggle = canvas.getByRole('button', { name: 'Show password' });
    await expect(input).toHaveAttribute('type', 'password');
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(toggle);
    await expect(input).toHaveAttribute('type', 'text');
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(toggle);
    await expect(input).toHaveAttribute('type', 'password');
};

/** One story per state, for the Examples tab. */
const controlOf = (canvasElement) => within(canvasElement).getByRole('textbox', { name: 'Your name' });
const wrap = { maxWidth: '400px' /* demo frame */, minHeight: '40px' /* demo frame */ };

export const Rest = {
    render: () => <div style={wrap}><TextField id="textfield-ex-rest" label="Your name" placeholder="Name" /></div>,
    play: async ({ canvasElement }) => expectRest(canvasElement, controlOf(canvasElement)),
};

export const Hovered = {
    render: () => <div style={wrap}><TextField id="textfield-ex-hover" label="Your name" placeholder="Name" /></div>,
    play: async ({ canvasElement }) => expectHovered(canvasElement, controlOf(canvasElement)),
};

export const Focused = {
    render: () => <div style={wrap}><TextField id="textfield-ex-focus" label="Your name" placeholder="Name" /></div>,
    play: async ({ canvasElement }) => expectFocused(canvasElement, controlOf(canvasElement)),
};

export const FieldDisabled = {
    render: () => <div style={wrap}><TextField id="textfield-ex-disabled" label="Your name" placeholder="Name" disabled /></div>,
    play: async ({ canvasElement }) => expectDisabled(canvasElement, controlOf(canvasElement)),
};

export const FieldInvalid = {
    render: () => <div style={wrap}><TextField id="textfield-ex-invalid" label="Your name" placeholder="Name" invalid errorMessage="Enter your name." /></div>,
    play: async ({ canvasElement }) => expectInvalid(canvasElement, controlOf(canvasElement)),
};

export const FieldReadOnly = {
    render: () => <div style={wrap}><TextField id="textfield-ex-readonly" label="Your name" placeholder="Name" readOnly /></div>,
    play: async ({ canvasElement }) => expectReadOnly(canvasElement, controlOf(canvasElement)),
};

/** Truncate: a value longer than the field stays on one line and ends in an ellipsis; focusing the field reaches the rest. */
export const Overflow = {
    render: () => (
        <div style={{ width: '280px' /* demo frame */ }}>
            <TextField id="text-field-overflow" label="Tutor name" defaultValue={LONG_TUTOR} elemAfterInput={<Icon name="circle-check" iconStyle="solid" />} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const input = within(canvasElement).getByRole('textbox', { name: 'Tutor name' });
        const box = input.closest('.plus-field');
        await expect(input.scrollWidth).toBeGreaterThan(input.clientWidth);
        await expectNoSilentClip(box);
        await expectInsideWell(box, canvasElement.firstElementChild);
        await expect(Math.round(box.getBoundingClientRect().height)).toBe(40);
        // The icon after the control keeps its place at the end of the box.
        const icon = box.querySelector('i.fa-circle-check');
        await expect(icon.getBoundingClientRect().right).toBeLessThanOrEqual(box.getBoundingClientRect().right);
        // Focus is how the rest is reached: the caret walks to the end of the value.
        await expectReachableByFocus(canvasElement, input, LONG_TUTOR);
    },
};

// Side-by-side examples, not one view: the one-per-view redline rules skip them.
Spacing.parameters = { redline: { gallery: true } };

const FAST_KINDS = [
    { type: 'text', label: 'Languages', text: 'English, Spanish and American Sign Language', error: 'Add a language.' },
    { type: 'email', label: 'Email', text: 'iris.calloway@example.org', error: 'Add an email.' },
    { type: 'password', label: 'Password', text: 'three-fractions', error: 'Add a password.' },
    { type: 'number', label: 'Minutes', text: '1234567890', error: 'Add the minutes.' },
];

const FastFields = ({ required = false }) => {
    const [values, setValues] = useState({});
    return (
        <form style={{ display: 'grid', gap: 'var(--stack-xl)' }} onSubmit={(event) => event.preventDefault()}>
            {FAST_KINDS.map(({ type, label, error }) => (
                <TextField
                    key={type}
                    type={type}
                    label={label}
                    required={required}
                    errorMessage={error}
                    value={values[type] ?? ''}
                    onChange={(event) => { const { value } = event.target; setValues((was) => ({ ...was, [type]: value })); }}
                />
            ))}
            <Button text="Save" type="submit" />
        </form>
    );
};

/** A page that holds the text through `onChange` gets every letter, however fast they come, in every kind of field. */
export const FastTyping = {
    parameters: { docs: { disable: true } },
    render: () => <FastFields />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        for (const { label, text } of FAST_KINDS) {
            const field = canvas.getByLabelText(label);
            await typeFast(field, text);
            await expect(field).toHaveValue(text);
        }
    },
};

/** The first letter after a blocked submit clears the message and stays in the field, in every kind of field. */
export const FirstLetterAfterRequired = {
    parameters: { docs: { disable: true } },
    render: () => <FastFields required />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
        for (const { label, text, error } of FAST_KINDS) {
            const field = canvas.getByLabelText(label);
            await waitFor(() => expect(field).toHaveAccessibleDescription(error));
            await typeFast(field, text[0]);
            await expect(field).toHaveValue(text[0]);
            await expect(field).not.toHaveAttribute('aria-invalid', 'true');
            await waitFor(() => expect(canvas.queryByText(error)).toBeNull());
        }
    },
};

/** Test walk: the info button takes a press in 24 by 24 and leaves the field below its own. */
export const TestInfoPressArea = {
    name: 'Test: the info button takes a press in 24 by 24',
    tags: ['!dev', '!autodocs'],
    render: () => <div style={{ padding: 'var(--stack-xl) var(--inline-xl)' }}><TextField id="press-name" label="Full name" info="As it appears on your school ID." /></div>,
    play: async ({ canvasElement }) => {
        // jsdom lays nothing out.
        if (navigator.userAgent.includes('jsdom')) return;
        const doc = canvasElement.ownerDocument;
        const canvas = within(canvasElement);
        const info = canvas.getByRole('button', { name: 'About Full name' });
        const box = info.getBoundingClientRect();
        const middle = [box.left + box.width / 2, box.top + box.height / 2];
        for (const [across, down] of [[-11.5, 0], [11.5, 0], [0, -11.5], [0, 11.5]]) {
            const hit = doc.elementFromPoint(middle[0] + across, middle[1] + down);
            await expect(info.contains(hit), `a press ${across}, ${down} from the middle reaches the info button`).toBe(true);
        }
        const input = canvas.getByRole('textbox');
        const field = input.getBoundingClientRect();
        await expect(doc.elementFromPoint(middle[0], field.top + 2), 'the field keeps its top edge').toBe(input);
    },
};
