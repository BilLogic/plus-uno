import React from 'react';
import { expect } from 'storybook/test';

import { Accordion, Button, Calendar, Checkbox, CheckboxGroup, ChoiceGrid, ColorPicker, CompetencyTag, FileItem, FileUpload, FilterButton, IconButton, OneTimeCode, Pagination, PromptInput, Radio, RadioGroup, Range, Rating, RichTextEditor, Select, StatusTag, Suggestion, Switch, Tag, TextArea, TextField, Toggle } from '@/components';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { contrastRatio, paintedOver } from '@/storybook-docs/lib/contrast.js';

/**
 * A control you can't use never stands out more than one you can. Each disabled
 * fill is measured as it is painted, on every surface a control sits on, against
 * the enabled neutral button beside it.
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

/** Every control that paints the disabled fill: its name, the part that is filled, and the control in a state. */
const CONTROLS = [
    ['Button', '.plus-btn', (state) => <Button text="Cancel" {...state} />],
    ['Button, primary', '.plus-btn', (state) => <Button text="Save session" appearance="primary" {...state} />],
    ['Button, selected', '.plus-btn', (state) => <Button text="Month" isSelected {...state} />],
    ['Icon button', '.plus-btn', (state) => <IconButton icon="pen" label="Edit" {...state} />],
    ['Toggle', '.plus-btn', (state) => <Toggle text="Notes" {...state} />],
    ['Filter button', '.plus-filter-btn', (state) => <FilterButton label="Status" text="Upcoming" {...state} />],
    ['Text field', '.plus-field', (state) => <TextField label="Text field" defaultValue="Lincoln Middle" {...state} />],
    ['Text field, empty', '.plus-field', (state) => <TextField label="Text field, empty" placeholder="Name" {...state} />],
    ['Select', '.plus-field', (state) => <Select label="Select" options={FORMATS} value="group" isSearchable={false} {...state} />],
    ['Text area', '.plus-field', (state) => <TextArea label="Text area" defaultValue="Worked on fractions." {...state} />],
    ['Rich text editor', '.plus-rich-text-editor-box', (state) => <RichTextEditor label="Rich text editor" defaultValue="<p>Worked on fractions.</p>" {...state} />],
    ['One-time code', '.plus-one-time-code__box', (state) => <OneTimeCode label="One-time code" defaultValue="123456" {...state} />],
    ['Color picker', '.plus-field', (state) => <ColorPicker label="Color picker" value="#0F7A7A" {...state} />],
    ['Prompt input', '.plus-field', (state) => <PromptInput label="Prompt input" placeholder="Ask anything" onSubmit={nothing} {...state} />],
    ['File upload', '.plus-file-upload-container', (state) => <FileUpload id="disabled-fill-upload" label="File upload" buttonText="Choose a file" {...state} />],
    ['File item', '.plus-file-item', (state) => <FileItem name="zoom_0.mp4" status="done" fileType="video" meta="48.2 MB" {...state} />],
    ['Checkbox', '.plus-form-checkbox', (state) => <Checkbox label="Checkbox" {...state} />],
    ['Checkbox, checked', '.plus-form-checkbox', (state) => <Checkbox label="Checkbox, checked" defaultChecked {...state} />],
    ['Radio', '.plus-form-radio', (state) => <Radio name="disabled-fill-radio" value="off" label="Radio" {...state} />],
    ['Radio, checked', '.plus-form-radio', (state) => <Radio name="disabled-fill-radio-on" value="on" label="Radio, checked" defaultChecked {...state} />],
    ['Radio group, soft', '.plus-choice-soft', (state) => <RadioGroup name="disabled-fill-soft" legend="Radio group, soft" appearance="soft" options={FORMATS} defaultValue="group" {...state} />],
    ['Checkbox group, tile', '.plus-choice-tile', (state) => <CheckboxGroup name="disabled-fill-tile" legend="Checkbox group, tile" appearance="tile" options={FORMATS} defaultValue={['group']} {...state} />],
    ['Choice grid', '.plus-form-radio', (state) => <ChoiceGrid id="disabled-fill-grid" type="radio" {...SLOTS} value={{ mon: 'am' }} {...state} />],
    ['Switch', '.plus-switch', (state) => <Switch label="Switch" {...state} />],
    ['Switch, on', '.plus-switch', (state) => <Switch label="Switch, on" defaultChecked {...state} />],
    ['Range', '.plus-form-range-track', (state) => <Range label="Range" defaultValue={40} {...state} />],
    ['Rating', '.plus-rating-item', (state) => <Rating type="comments" label="Rating" value={3} {...state} />],
    ['Tag', '.plus-tag', (state) => <Tag color="blue" {...state}>Algebra</Tag>],
    ['Competency tag', '.plus-tag', (state) => <CompetencyTag subject="mastering-content" isSelected={false} {...state} />],
    ['Status tag', '.plus-status', (state) => <StatusTag aria-label="Attendance" menu={[]} {...state}>Present</StatusTag>],
    ['Suggestion', '.plus-suggestion', (state) => <Suggestion label="Relationships" onAccept={nothing} {...state} />],
    ['Pagination', '.plus-pagination__navigator', ({ disabled }) => <Pagination page={disabled ? 1 : 2} pageCount={3} label="Pages" onPageChange={nothing} />],
    ['Accordion', '.plus-accordion-trigger', (state) => (
        <Accordion appearance="grouped" defaultValue="0">
            <Accordion.Item value="0" header="Session notes" {...state}><p>Worked on fractions.</p></Accordion.Item>
        </Accordion>
    )],
    ['Calendar', '.plus-calendar-day--selected', ({ disabled }) => (
        <Calendar month={new Date(2026, 9, 1)} onMonthChange={nothing} value="2026-10-05" min={disabled ? '2026-10-12' : undefined} onValueChange={nothing} />
    )],
];

const Controls = ({ state }) => (
    <div style={grid} data-ground>
        <div data-neutral><Button text="Reschedule" /></div>
        {CONTROLS.map(([name, , render]) => <div key={name} data-control={name}>{render(state)}</div>)}
    </div>
);

/** Where a control sits: the frame, the page, a card, and a menu or Modal. */
const SURFACES = ['--ds-surface-sunken', '--ds-surface', '--ds-surface-raised', '--ds-surface-overlay'];

/**
 * On every surface, in every color mode, each disabled fill still shows, and
 * is no stronger than the neutral button's. The misses are reported together, by surface.
 */
export const Disabled = {
    render: () => <Controls state={{ disabled: true }} />,
    play: async ({ canvasElement }) => {
        const ground = canvasElement.querySelector('[data-ground]');
        const neutral = canvasElement.querySelector('[data-neutral] .plus-btn');
        const strength = (el, surface) => contrastRatio(paintedOver(getComputedStyle(el).backgroundColor, surface), surface);
        const wrong = [];
        await inEveryColorModeOf(canvasElement, async (mode, token) => {
            for (const name of SURFACES) {
                const surface = token(name);
                ground.style.backgroundColor = surface;
                const usable = strength(neutral, surface);
                const missed = {};
                for (const [control, part] of CONTROLS) {
                    const el = canvasElement.querySelector(`[data-control="${control}"] ${part}`);
                    await expect(el, `${control} is drawn`).not.toBeNull();
                    const disabled = strength(el, surface);
                    if (disabled > usable + 0.005 || disabled < 1.05) (missed[disabled.toFixed(2)] ??= []).push(control);
                }
                for (const [disabled, controls] of Object.entries(missed)) {
                    wrong.push(`${mode}, ${name}: ${disabled}:1 against ${usable.toFixed(2)}:1 for the button you can press: ${controls.join(', ')}`);
                }
            }
        });
        ground.style.backgroundColor = '';
        await expect(wrong, 'a disabled fill that is too strong, or gone').toEqual([]);
    },
};

/** The same controls, usable, to look at beside the disabled ones. */
export const Enabled = {
    render: () => <Controls state={{}} />,
};
