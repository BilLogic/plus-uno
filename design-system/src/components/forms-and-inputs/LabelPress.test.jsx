import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { FieldLabel } from '@/lib/field';
import {
    Cascader, Checkbox, ColorPicker, DateTimePicker, FileUpload, OneTimeCode, Radio, Rating,
    RichTextEditor, Select, Switch, TagInput, TextArea, TextField, TreeSelect,
} from '@/components';

/** Pressing a field's label puts focus in the field, whatever the field is made of. */

// jsdom has no `queryCommandValue`, which the rich text editor asks when it gets focus.
beforeAll(() => { document.queryCommandValue = () => 'p'; });
afterAll(() => { delete document.queryCommandValue; });

const OPTIONS = [{ value: 'a', label: 'North High' }, { value: 'b', label: 'South High' }];
const press = (user) => user.click(screen.getByText('Name it'));

const FIELDS = [
    ['Text field', <TextField label="Name it" />, () => screen.getByRole('textbox')],
    ['Text area', <TextArea label="Name it" />, () => screen.getByRole('textbox')],
    ['Select', <Select label="Name it" options={OPTIONS} />, () => screen.getByRole('combobox')],
    ['Select, only picked from', <Select label="Name it" options={OPTIONS} isSearchable={false} />, () => screen.getByRole('combobox')],
    ['Select, read-only', <Select label="Name it" options={OPTIONS} value="a" readOnly />, () => screen.getByRole('combobox')],
    ['Tag input', <TagInput label="Name it" options={['One']} />, () => screen.getByRole('combobox')],
    ['One-time code', <OneTimeCode label="Name it" />, () => document.querySelector('input:not([type="hidden"])')],
    ['Date and time', <DateTimePicker label="Name it" />, () => screen.getAllByRole('combobox')[0]],
    ['File upload', <FileUpload label="Name it" />, () => screen.getByRole('button', { name: /Name it/ })],
    ['Checkbox', <Checkbox label="Name it" />, () => screen.getByRole('checkbox')],
    ['Radio', <Radio label="Name it" name="r" value="r" />, () => screen.getByRole('radio')],
    ['Switch', <Switch label="Name it" />, () => screen.getByRole('switch')],
    ['Rating, scored', <Rating label="Name it" value={3} onValueChange={() => {}} />, () => screen.getAllByRole('radio')[2]],
    ['Rating, empty', <Rating label="Name it" value={0} onValueChange={() => {}} />, () => screen.getAllByRole('radio')[0]],
    ['Rich text editor', <RichTextEditor label="Name it" />, () => screen.getByRole('textbox')],
];

// Pressing these fields opens them, from the label too, and focus goes into what opened.
const OPENING = [
    ['Cascader', <Cascader label="Name it" options={OPTIONS} />, '.plus-cascader-wrapper [role="combobox"]'],
    ['Tree select', <TreeSelect label="Name it" options={OPTIONS} />, '.plus-tree-select-wrapper [role="combobox"]'],
    ['Color picker', <ColorPicker label="Name it" />, 'button[aria-haspopup]'],
];

describe('pressing a label', () => {
    it.each(OPENING)('opens a field that opens when pressed, with focus inside: %s', async (_, field, control) => {
        const user = userEvent.setup();
        render(field);
        await press(user);
        await waitFor(() => expect(document.querySelector(control)).toHaveAttribute('aria-expanded', 'true'));
        await waitFor(() => expect(document.body).not.toHaveFocus());
    });

    it('does not open a Select that is only picked from', async () => {
        const user = userEvent.setup();
        render(<Select label="Name it" options={OPTIONS} isSearchable={false} />);
        await press(user);
        expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
    });

    it.each(FIELDS)('focuses its field: %s', async (_, field, control) => {
        const user = userEvent.setup();
        render(field);
        await press(user);
        await waitFor(() => expect(control()).toHaveFocus());
    });

    it('toggles a checkbox and a switch once, and picks a radio', async () => {
        const user = userEvent.setup();
        const changed = vi.fn();
        render(<><Checkbox label="Check" onCheckedChange={changed} /><Switch label="Turn on" onCheckedChange={changed} /><Radio label="Pick" name="p" value="p" onCheckedChange={changed} /></>);
        await user.click(screen.getByText('Check'));
        await user.click(screen.getByText('Turn on'));
        await user.click(screen.getByText('Pick'));
        expect(changed).toHaveBeenCalledTimes(3);
        expect(screen.getByRole('checkbox')).toBeChecked();
        expect(screen.getByRole('switch')).toBeChecked();
        expect(screen.getByRole('radio')).toBeChecked();
    });

    it('scores nothing in a rating', async () => {
        const user = userEvent.setup();
        const changed = vi.fn();
        render(<Rating label="Name it" value={0} onValueChange={changed} />);
        await press(user);
        expect(changed).not.toHaveBeenCalled();
    });

    it.each([
        ['Select', <Select label="Name it" options={OPTIONS} isSearchable={false} disabled />],
        ['Rating', <Rating label="Name it" value={2} disabled />],
        ['Rich text editor', <RichTextEditor label="Name it" disabled />],
        ['Switch', <Switch label="Name it" disabled />],
    ])('does nothing for a disabled field: %s', async (_, field) => {
        const user = userEvent.setup();
        render(field);
        await press(user);
        expect(document.body).toHaveFocus();
    });

    it('selects no label text on a double press', () => {
        render(<><FieldLabel htmlFor="x">Name it</FieldLabel><input id="x" /></>);
        const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true, detail: 2 });
        screen.getByText('Name it').dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
    });
});
