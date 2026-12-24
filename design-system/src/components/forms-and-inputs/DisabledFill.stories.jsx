import React from 'react';
import { expect } from 'storybook/test';

import { Accordion, Button, Calendar, Checkbox, CheckboxGroup, ChoiceGrid, ColorPicker, CompetencyTag, FileItem, FileUpload, FilterButton, IconButton, OneTimeCode, Pagination, PromptInput, Radio, RadioGroup, Range, Rating, RichTextEditor, Select, StatusTag, Suggestion, Switch, Tag, TextArea, TextField, Toggle } from '@/components';
import OptionRow from '@/lib/menu/OptionRow';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { contrastRatio, paintedOver } from '@/storybook-docs/lib/contrast.js';

/**
 * A control you can't use never stands out more than one you can. Each disabled
 * fill is measured as it is painted, against what it sits on: the surface, or
 * another disabled fill. It may be no stronger there than the neutral button's.
 *
 * Not measured: the disabled look a File upload or Prompt input takes while a
 * file it would turn away is held over it. That needs a file mid-drag. It paints
 * the same token.
 */
export default {
    title: 'Components/Forms and inputs/Disabled fill',
    tags: ['!dev', '!autodocs'],
};

const grid = { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 320px))', gap: '16px', padding: '16px' };
const nothing = () => {};

const FORMATS = [
    { value: 'one-on-one', label: 'One-on-one' },
    { value: 'group', label: 'Small group' },
];
const SLOTS = { rows: [{ id: 'mon', label: 'Monday' }], columns: [{ id: 'am', label: 'Morning' }, { id: 'pm', label: 'Afternoon' }] };

/** The controls that paint the disabled fill: a name, the parts that are filled, and the control. */
const CONTROLS = [
    ['Button', { button: '.plus-btn' }, <Button text="Cancel" disabled />],
    ['Button, primary', { button: '.plus-btn' }, <Button text="Save session" appearance="primary" disabled />],
    ['Button, selected', { button: '.plus-btn' }, <Button text="Month" isSelected disabled />],
    ['Button, subtle and selected', { button: '.plus-btn' }, <Button text="Goals" appearance="subtle" isSelected disabled />],
    ['Icon button', { button: '.plus-btn' }, <IconButton icon="pen" label="Edit" disabled />],
    ['Toggle', { button: '.plus-btn' }, <Toggle text="Notes" disabled />],
    ['Filter button', { button: '.plus-filter-btn' }, <FilterButton label="Status" text="Upcoming" disabled />],
    ['Text field', { field: '.plus-field' }, <TextField label="Text field" defaultValue="Lincoln Middle" disabled />],
    ['Text field, empty', { field: '.plus-field' }, <TextField label="Text field, empty" placeholder="Name" disabled />],
    ['Select', { field: '.plus-field' }, <Select label="Select" options={FORMATS} value="group" isSearchable={false} disabled />],
    ['Text area', { field: '.plus-field' }, <TextArea label="Text area" defaultValue="Worked on fractions." disabled />],
    ['Rich text editor', { field: '.plus-rich-text-editor-box' }, <RichTextEditor label="Rich text editor" defaultValue="<p>Worked on fractions.</p>" disabled />],
    ['One-time code', { box: '.plus-one-time-code__box' }, <OneTimeCode label="One-time code" defaultValue="123456" disabled />],
    ['Color picker', { field: '.plus-field', swatch: '.plus-color-picker__chip' }, <ColorPicker label="Color picker" value="#0F7A7A" disabled />],
    ['Prompt input', { field: '.plus-field', send: '.plus-prompt-input__trailing-group .plus-btn:last-of-type' }, <PromptInput label="Prompt input" placeholder="Ask anything" onSubmit={nothing} disabled />],
    ['File upload', { 'drop zone': '.plus-file-upload-container', button: '.plus-btn' }, <FileUpload id="disabled-fill-upload" label="File upload" buttonText="Choose a file" disabled />],
    ['File item', { row: '.plus-file-item', tile: '.plus-tile' }, <FileItem name="zoom_0.mp4" status="done" fileType="video" meta="48.2 MB" disabled />],
    ['Checkbox', { box: '.plus-form-checkbox' }, <Checkbox label="Checkbox" disabled />],
    ['Checkbox, checked', { box: '.plus-form-checkbox' }, <Checkbox label="Checkbox, checked" defaultChecked disabled />],
    ['Checkbox group, soft', { row: '.plus-choice-soft' }, <CheckboxGroup name="disabled-fill-soft-boxes" legend="Checkbox group, soft" appearance="soft" options={FORMATS} defaultValue={['group']} disabled />],
    ['Checkbox group, tile', { tile: '.plus-choice-tile', box: '.plus-form-checkbox' }, <CheckboxGroup name="disabled-fill-tile-boxes" legend="Checkbox group, tile" appearance="tile" options={FORMATS} defaultValue={['group']} disabled />],
    ['Radio', { circle: '.plus-form-radio' }, <Radio name="disabled-fill-radio" value="off" label="Radio" disabled />],
    ['Radio, checked', { circle: '.plus-form-radio' }, <Radio name="disabled-fill-radio-on" value="on" label="Radio, checked" defaultChecked disabled />],
    ['Radio group, soft', { row: '.plus-choice-soft' }, <RadioGroup name="disabled-fill-soft" legend="Radio group, soft" appearance="soft" options={FORMATS} defaultValue="group" disabled />],
    ['Radio group, tile', { tile: '.plus-choice-tile' }, <RadioGroup name="disabled-fill-tile" legend="Radio group, tile" appearance="tile" options={FORMATS} defaultValue="group" disabled />],
    ['Choice grid', { circle: '.plus-form-radio' }, <ChoiceGrid id="disabled-fill-grid" type="radio" {...SLOTS} value={{ mon: 'am' }} disabled />],
    ['Switch', { track: '.plus-switch' }, <Switch label="Switch" disabled />],
    ['Switch, on', { track: '.plus-switch' }, <Switch label="Switch, on" defaultChecked disabled />],
    ['Range', { track: '.plus-form-range-track', 'filled part': '.plus-form-range-indicator' }, <Range label="Range" defaultValue={40} disabled />],
    ['Rating', { item: '.plus-rating-item' }, <Rating type="comments" label="Rating" value={3} disabled />],
    ['Tag', { tag: '.plus-tag' }, <Tag color="blue" disabled>Algebra</Tag>],
    ['Tag, person', { tag: '.plus-tag', avatar: '.plus-tag__avatar' }, <Tag type="person" disabled>Priya Patel</Tag>],
    ['Competency tag', { tag: '.plus-tag' }, <CompetencyTag subject="mastering-content" isSelected={false} disabled />],
    ['Status tag', { tag: '.plus-status' }, <StatusTag aria-label="Attendance" menu={[]} disabled>Present</StatusTag>],
    ['Suggestion', { tag: '.plus-suggestion' }, <Suggestion label="Relationships" onAccept={nothing} disabled />],
    ['Pagination', { previous: '.plus-pagination__navigator' }, <Pagination page={1} pageCount={3} label="Pages" onPageChange={nothing} />],
    ['Accordion', { header: '.plus-accordion-trigger' }, (
        <Accordion appearance="grouped" defaultValue="0">
            <Accordion.Item value="0" header="Session notes" disabled><p>Worked on fractions.</p></Accordion.Item>
        </Accordion>
    )],
    ['Calendar', { 'selected day': '.plus-calendar-day--selected' }, (
        <Calendar month={new Date(2026, 9, 1)} onMonthChange={nothing} value="2026-10-05" min="2026-10-12" onValueChange={nothing} />
    )],
    ['Menu row', { 'check box': '.plus-option-row-check--checkbox', 'radio mark': '.plus-option-row-check--radio' }, (
        <div role="listbox" aria-label="Sites" aria-multiselectable="true">
            <OptionRow label="Lincoln Middle" value="lincoln" check={false} elemBefore={<OptionRow.Checkbox checked={false} />} disabled />
            <OptionRow label="North High" value="north" check={false} elemBefore={<OptionRow.Radio checked={false} />} disabled />
        </div>
    )],
];

/** Where a control sits: the frame, the page, a card, and a menu or Modal. */
const SURFACES = ['--ds-surface-sunken', '--ds-surface', '--ds-surface-raised', '--ds-surface-overlay'];

const fillOf = (el) => getComputedStyle(el).backgroundColor;

/** What `el` is painted on: every fill from `ground` in to its parent, laid over each other. */
const under = (el, ground, surface) => (el === ground ? surface : paintedOver(fillOf(el), under(el.parentElement, ground, surface)));

/**
 * On every surface, in every color mode, each disabled fill still shows, and
 * is no stronger than the neutral button's would be in the same place. The
 * misses are reported together, by surface.
 */
export const Disabled = {
    render: () => (
        <div style={grid} data-ground>
            <div data-neutral><Button text="Reschedule" /></div>
            {CONTROLS.map(([name, , control]) => <div key={name} data-control={name}>{control}</div>)}
        </div>
    ),
    play: async ({ canvasElement }) => {
        const ground = canvasElement.querySelector('[data-ground]');
        const neutral = canvasElement.querySelector('[data-neutral] .plus-btn');
        const parts = CONTROLS.flatMap(([control, selectors]) => Object.entries(selectors).map(([part, selector]) => [
            `${control} ${part}`,
            canvasElement.querySelector(`[data-control="${control}"] ${selector}`),
        ]));
        for (const [name, el] of parts) {
            await expect(el, `${name} is drawn`).not.toBeNull();
            await expect(Math.min(el.offsetWidth, el.offsetHeight), `${name} can be seen`).toBeGreaterThan(2);
            await expect(el.checkVisibility({ opacityProperty: true, visibilityProperty: true }), `${name} can be seen`).toBe(true);
        }
        const wrong = [];
        await inEveryColorModeOf(canvasElement, async (mode, token) => {
            for (const name of SURFACES) {
                const surface = token(name);
                const missed = {};
                for (const [part, el] of parts) {
                    const base = under(el.parentElement, ground, surface);
                    const [disabled, usable] = [el, neutral].map((each) => contrastRatio(paintedOver(fillOf(each), base), base));
                    if (disabled > usable + 0.005 || disabled < 1.05) {
                        (missed[`${disabled.toFixed(2)}:1 against ${usable.toFixed(2)}:1`] ??= []).push(part);
                    }
                }
                for (const [ratios, names] of Object.entries(missed)) wrong.push(`${mode}, ${name}: ${ratios} for the button you can press: ${names.join('; ')}`);
            }
        });
        await expect(wrong, 'a disabled fill that is too strong, or gone').toEqual([]);
    },
};
