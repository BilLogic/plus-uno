import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import {
    AiNoteCleanup, Button, Calendar, Cascader, Checkbox, CheckboxGroup, ChoiceGrid, ColorPicker, DateInput, DatePicker, DateTimePicker, FeedbackRating, FileUpload, FilterMenu, InlineEditableTextfield, Listbox,
    OneTimeCode, PopupSelect, PromptInput, RadioGroup, Range, Rating, RichTextEditor, SearchField, SegmentedControl, Select, Switch, TagInput,
    TextArea, TextField, TimeInput, TimePicker, Toggle, ToggleGroup, TreeSelect,
} from '@/components';

/**
 * `null` is an empty value in every field.
 *
 * A page passes `null` before its data arrives, and again when it clears a
 * form. Each field here starts filled, is set to `null`, and has to be drawn
 * empty and submit nothing.
 */

export default {
    title: 'Components/Forms and inputs/Empty values',
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: 'Every field takes `null` as an empty value.',
            },
        },
    },
};

const SUBJECTS = [{ value: 'algebra', label: 'Algebra' }, { value: 'biology', label: 'Biology' }];
const TREE = [{ value: 'math', label: 'Math', children: [{ value: 'geometry', label: 'Geometry' }] }];

/** Each field with a value, by its form name. */
const FIELDS = {
    note: ['<p>Well done</p>', (value) => <RichTextEditor label="Note" name="note" value={value} />],
    text: ['Ada', (value) => <TextField label="Name" name="text" value={value} />],
    email: ['ada@example.com', (value) => <TextField label="Email" name="email" type="email" value={value} />],
    password: ['secret', (value) => <TextField label="Password" name="password" type="password" value={value} />],
    count: [3, (value) => <TextField label="Count" name="count" type="number" value={value} />],
    long: ['Went well', (value) => <TextArea label="Summary" name="long" value={value} />],
    quietText: ['Ada', (value) => <TextField label="Nickname" name="quietText" appearance="subtle" value={value} />],
    quietLong: ['Went well', (value) => <TextArea label="Remark" name="quietLong" appearance="subtle" value={value} />],
    color: ['#0055cc', (value) => <ColorPicker label="Color" name="color" value={value} />],
    grid: [{ focus: 'high' }, (value) => <ChoiceGrid aria-label="Grid" name="grid" rows={[{ id: 'focus', label: 'Focus' }]} columns={[{ id: 'low', label: 'Low' }, { id: 'high', label: 'High' }]} value={value} />],
    code: ['123', (value) => <OneTimeCode label="Code" name="code" value={value} />],
    search: ['Ada', (value) => <SearchField placeholder="Search students" name="search" value={value} />],
    tags: [[{ value: 'fractions', text: 'Fractions' }], (value) => <TagInput label="Tags" name="tags" value={value} />],
    files: [[new File(['plan'], 'plan.pdf')], (value) => <FileUpload label="Files" name="files" value={value} />],
    isOn: [true, (value) => <Switch label="Reminders" name="isOn" checked={value} />],
    isPicked: [true, (value) => <Checkbox label="Agree" name="isPicked" checked={value} />],
    pinned: [true, (value) => <Toggle text="Pinned" pressed={value} />],
    styles: [['bold'], (value) => <ToggleGroup label="Style" value={value}><Toggle text="Strong" value="bold" /></ToggleGroup>],
    prompt: ['Plan it', (value) => <PromptInput label="Prompt" value={value} />],
    tidy: ['went ok', (value) => <AiNoteCleanup label="Session note" value={value} />],
    boxes: [['algebra'], (value) => <CheckboxGroup legend="Boxes" name="boxes" options={SUBJECTS} value={value} />],
    choice: ['algebra', (value) => <RadioGroup legend="Choice" name="choice" options={SUBJECTS} value={value} />],
    subject: ['algebra', (value) => <Select label="Subject" name="subject" options={SUBJECTS} value={value} />],
    subjects: [['algebra'], (value) => <Select multiple label="Subjects" name="subjects" options={SUBJECTS} value={value} />],
    status: ['algebra', (value) => <PopupSelect label="Status" options={SUBJECTS} value={value} />],
    filter: [{ subject: ['algebra'] }, (value) => <FilterMenu label="Filter" categories={[{ id: 'subject', label: 'Subject', options: SUBJECTS }]} value={value} />],
    tree: ['geometry', (value) => <TreeSelect label="Topic" name="tree" options={TREE} value={value} />],
    path: [['math', 'geometry'], (value) => <Cascader label="Path" name="path" options={TREE} value={value} />],
    day: ['2026-10-05', (value) => <DatePicker aria-label="Day" name="day" value={value} today="2026-10-15" />],
    time: ['02:30 PM', (value) => <TimePicker aria-label="Time" name="time" value={value} />],
    month: ['2026-10-05', (value) => <Calendar aria-label="Month" defaultMonth="2026-10" value={value} />],
    start: ['2026-10-05', (value) => <DateTimePicker label="Starts" name="start" timeZone="America/New_York" dateValue={value} timeValue={value && '02:30 PM'} />],
    rated: ['helpful', (value) => <FeedbackRating label="Was this helpful?" value={value} />],
    typedDay: ['2026-10-05', (value) => <DateInput label="Typed day" name="typedDay" locale="en-US" value={value} />],
    typedTime: ['14:30', (value) => <TimeInput label="Typed time" name="typedTime" locale="en-US" value={value} />],
    listed: ['algebra', (value) => <Listbox label="Listed" name="listed" options={SUBJECTS} value={value} />],
    amount: [40, (value) => <Range label="Amount" name="amount" value={value} />],
    stars: [3, (value) => <Rating label="Stars" name="stars" value={value} />],
    view: ['table', (value) => <SegmentedControl label="View" options={[{ value: 'table', label: 'Table' }, { value: 'cards', label: 'Cards' }]} value={value} />],
    title: ['Ratios', (value) => <InlineEditableTextfield label="Title" value={value} placeholder="Add a title" />],
};

export const NullIsEmpty = {
    render: function Fields() {
        const [isCleared, setIsCleared] = useState(false);
        return (
            <form aria-label="Fields" style={{ display: 'grid', gap: 'var(--stack-lg)', maxWidth: '420px' /* demo frame */ }}>
                <Button text="Clear" onClick={() => setIsCleared(true)} />
                {Object.entries(FIELDS).map(([name, [value, draw]]) => <div key={name} data-field={name}>{draw(isCleared ? null : value)}</div>)}
            </form>
        );
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const form = canvas.getByRole('form');
        const submitted = () => [...new FormData(form)].filter(([, value]) => (value instanceof File ? value.size : value));
        const shown = () => [...form.querySelectorAll('[data-field]')].filter((field) => (
            [...field.querySelectorAll('input:not([type="hidden"], [type="range"], [type="radio"], [type="checkbox"], [type="file"]), textarea')].some((input) => input.value)
            || field.querySelector('[role="textbox"]')?.textContent
            || field.querySelector('[aria-checked]:not([aria-checked="false"]), [aria-pressed]:not([aria-pressed="false"]), [aria-selected="true"]')
        )).map((field) => field.dataset.field);
        await expect(submitted().length).toBeGreaterThan(15);
        // These are checked another way: a color, files and a range by what is submitted, the rest by their text.
        await expect(Object.keys(FIELDS).filter((name) => !shown().includes(name)).join()).toBe('color,files,filter,amount,title');
        const words = () => ['filter', 'title'].map((name) => form.querySelector(`[data-field="${name}"]`).textContent);
        const filled = words();

        await userEvent.click(canvas.getByRole('button', { name: 'Clear' }));

        // A range is always somewhere: empty is its low end.
        await waitFor(() => expect(submitted()).toEqual([['amount', '0']]));
        await waitFor(() => expect(shown()).toEqual([]));
        words().forEach((text, index) => expect(text).not.toBe(filled[index]));
        await expect(canvas.getByRole('button', { name: 'Title Add a title' })).toBeVisible();
    },
};
