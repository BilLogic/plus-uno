import React from 'react';
import { expect } from 'storybook/test';

import { Cascader, ColorPicker, DatePicker, DateTimePicker, FilterButton, OneTimeCode, RichTextEditor, SearchField, Select, TagInput, TextArea, TextField, TimePicker, TreeSelect } from '@/components';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';

/**
 * A disabled field's text, value or placeholder, takes the disabled text
 * color. Each piece of text inside each field is read, so a part that names its
 * own color and misses the disabled one fails.
 */
export default {
    title: 'Components/Forms and inputs/Disabled text',
    tags: ['!dev', '!autodocs'],
};

const grid = { display: 'grid', gridTemplateColumns: 'repeat(2, 320px)', gap: '16px' };

const SITES = [
    { value: 'lincoln', label: 'Lincoln Middle' },
    { value: 'north', label: 'North High' },
];

const TREE = [{ label: 'Middle schools', value: 'middle', children: [{ label: 'Lincoln Middle', value: 'lincoln' }] }];
const CASCADE = [{ text: 'Middle schools', value: 'middle', children: [{ text: 'Lincoln Middle', value: 'lincoln' }] }];

/** Every field that shows a value or a placeholder. `state` is the state it is drawn in. */
const FIELDS = [
    ['Select', (state) => <Select label="Select" options={SITES} value="lincoln" isSearchable={false} {...state} />],
    ['Select, empty', (state) => <Select label="Select, empty" options={SITES} placeholder="Select a site" isSearchable={false} {...state} />],
    ['Select, multiple', (state) => <Select label="Select, multiple" multiple options={SITES} value={['lincoln', 'north']} isSearchable={false} {...state} />],
    ['Select, multiple as text', (state) => <Select label="Select, multiple as text" multiple displayMode="text" options={SITES} value={['lincoln', 'north']} isSearchable={false} {...state} />],
    ['Select, multiple, empty', (state) => <Select label="Select, multiple, empty" multiple options={SITES} placeholder="Select sites" isSearchable={false} {...state} />],
    ['Searchable Select', (state) => <Select label="Searchable Select" options={SITES} value="lincoln" {...state} />],
    ['Searchable Select, empty', (state) => <Select label="Searchable Select, empty" options={SITES} placeholder="Select a site" {...state} />],
    ['Searchable Select, multiple', (state) => <Select label="Searchable Select, multiple" multiple options={SITES} value={['lincoln', 'north']} {...state} />],
    ['Searchable Select, multiple as text', (state) => <Select label="Searchable Select, multiple as text" multiple displayMode="text" options={SITES} value={['lincoln', 'north']} {...state} />],
    ['Searchable Select, multiple, empty', (state) => <Select label="Searchable Select, multiple, empty" multiple options={SITES} placeholder="Select sites" {...state} />],
    ['Text field', (state) => <TextField label="Text field" defaultValue="Lincoln Middle" {...state} />],
    ['Text field, empty', (state) => <TextField label="Text field, empty" placeholder="Name" {...state} />],
    ['Text field with affixes', (state) => <TextField label="Text field with affixes" defaultValue="12" elemBeforeInput="$" elemAfterInput=".00" {...state} />],
    ['Text area', (state) => <TextArea label="Text area" defaultValue="Worked on fractions." {...state} />],
    ['Text area, empty', (state) => <TextArea label="Text area, empty" placeholder="What did you cover?" {...state} />],
    ['Date picker', (state) => <DatePicker label="Date picker" defaultValue="2026-09-14" {...state} />],
    ['Date picker, empty', (state) => <DatePicker label="Date picker, empty" {...state} />],
    ['Time picker', (state) => <TimePicker label="Time picker" value="14:30" {...state} />],
    ['Time picker, empty', (state) => <TimePicker label="Time picker, empty" {...state} />],
    ['Date time picker', (state) => <DateTimePicker label="Date time picker" dateValue="2026-09-14" timeValue="2:30 PM" {...state} />],
    ['Date time picker, empty', (state) => <DateTimePicker label="Date time picker, empty" {...state} />],
    ['Tag input', (state) => <TagInput options={['Algebra', 'Geometry']} label="Tag input" defaultValue={['Algebra', 'Geometry']} {...state} />],
    ['Tag input, empty', (state) => <TagInput options={['Algebra', 'Geometry']} label="Tag input, empty" placeholder="Add a topic" {...state} />],
    ['Search', (state) => <SearchField label="Search" defaultValue="Lincoln" {...state} />],
    ['Search, empty', (state) => <SearchField label="Search, empty" placeholder="Search tutors" {...state} />],
    ['Tree select', (state) => <TreeSelect label="Tree select" options={TREE} value="lincoln" onValueChange={() => {}} {...state} />],
    ['Tree select, empty', (state) => <TreeSelect label="Tree select, empty" options={TREE} onValueChange={() => {}} {...state} />],
    ['Cascader', (state) => <Cascader label="Cascader" options={CASCADE} value={['middle', 'lincoln']} onValueChange={() => {}} {...state} />],
    ['Cascader, empty', (state) => <Cascader label="Cascader, empty" options={CASCADE} onValueChange={() => {}} {...state} />],
    ['Color picker', (state) => <ColorPicker label="Color picker" value="#0F7A7A" {...state} />],
    ['One-time code', (state) => <OneTimeCode label="One-time code" defaultValue="123456" {...state} />],
    ['Rich text editor', (state) => <RichTextEditor label="Rich text editor" defaultValue="<p>Worked on fractions.</p>" {...state} />],
    ['Rich text editor, empty', (state) => <RichTextEditor label="Rich text editor, empty" placeholder="What did you cover?" {...state} />],
    ['Filter button', (state) => <FilterButton text="Status" trailingMetric={3} {...state} />],
    ['Filter button, with a value', (state) => <FilterButton label="Status" text="Upcoming" trailingMetric={3} {...state} />],
    ['Filter button, kept in the tab order', (state) => <FilterButton label="Status" text="Upcoming" trailingMetric={3} focusableWhenDisabled {...state} />],
];

/** The part of a field that draws its text: the box, never its label or caption. */
const BOX = '.plus-field, .plus-rich-text-editor-content, .plus-one-time-code__boxes, .plus-filter-btn';

/** Each piece of text `box` shows, as `[what it says, the style it is drawn with]`. */
const textIn = (box) => {
    const found = [];
    for (const el of [box, ...box.querySelectorAll('*')]) {
        const own = [...el.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent).join('').trim();
        if (own) found.push([own, getComputedStyle(el)]);
        // A One-time code's boxes show its value; the input over them draws nothing.
        if (el.matches('input:not([type="hidden"]), textarea') && !el.closest('.plus-one-time-code__boxes')) {
            if (el.value) found.push([el.value, getComputedStyle(el)]);
            else if (el.placeholder) found.push([el.placeholder, getComputedStyle(el, '::placeholder')]);
        }
        // An empty Rich text editor draws its placeholder before its first line.
        if (el.dataset.placeholder && el.matches(':empty')) found.push([el.dataset.placeholder, getComputedStyle(el, '::before')]);
    }
    return found;
};

const Fields = ({ fields, state }) => (
    <div style={grid}>
        {fields.map(([name, render]) => <div key={name} data-field={name}>{render(state)}</div>)}
    </div>
);

/**
 * In every color mode, each text in `fields` takes the token `tokenFor` names for it.
 * All the misses are reported at once, by field and by mode.
 */
const expectText = async (canvasElement, fields, tokenFor) => {
    const wrong = [];
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        for (const [name] of fields) {
            const boxes = canvasElement.querySelector(`[data-field="${name}"]`).querySelectorAll(BOX);
            const texts = [...boxes].flatMap(textIn);
            await expect(texts.length, `${name} shows text`).toBeGreaterThan(0);
            for (const [text, style] of texts) {
                if (style.color !== token(tokenFor(name))) wrong.push(`${mode}: ${name}: "${text}" is ${style.color}`);
            }
        }
    });
    await expect(wrong, 'text in another color').toEqual([]);
};

/** The value and the placeholder both take `text.disabled`, whatever the field draws them with. */
export const Disabled = {
    render: () => <Fields fields={FIELDS} state={{ disabled: true }} />,
    play: async ({ canvasElement }) => expectText(canvasElement, FIELDS, () => '--ds-text-disabled'),
};

const PLAIN_SELECTS = FIELDS.filter(([name]) => name.startsWith('Select') && name !== 'Select, multiple');

/** A read-only Select is a value to read, so its text keeps full contrast. */
export const ReadOnlySelect = {
    render: () => <Fields fields={PLAIN_SELECTS} state={{ readOnly: true }} />,
    play: async ({ canvasElement }) => expectText(
        canvasElement,
        PLAIN_SELECTS,
        (name) => (name.endsWith('empty') ? '--ds-text-subtlest' : '--ds-text'),
    ),
};
