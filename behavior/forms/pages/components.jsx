import React, { useState } from 'react';
import {
    Avatar, Button, Calendar, Cascader, Checkbox, CheckboxGroup, ChoiceGrid, ColorPicker, Comment, DatePicker, DateTimePicker,
    Fieldset, FileItem, FileUpload, FilterMenu, InlineEdit, InlineEditableTextfield, OneTimeCode, PopupSelect, Radio, RadioGroup,
    Range, Rating, RichTextEditor, SearchField, SegmentedControl, Select, SettingRow, Switch, TagInput, TextArea, TextField,
    TimePicker, TreeSelect,
} from '@/components';

export const SUBJECTS = ['Algebra', 'Biology', 'Chemistry', 'Drama', 'English', 'French', 'Geometry', 'History'].map((label) => ({ value: label.toLowerCase(), label }));
export const TREE = [
    { value: 'math', label: 'Math', children: [{ value: 'alg', label: 'Algebra' }, { value: 'geo', label: 'Geometry' }] },
    { value: 'sci', label: 'Science', children: [{ value: 'bio', label: 'Biology' }, { value: 'chem', label: 'Chemistry' }] },
];
// ?props={json} and window.setProps(props) add props to any of these while it is in use.
const START = JSON.parse(new URLSearchParams(location.search).get('props') ?? 'null');
const MIX = new URLSearchParams(location.search).has('mix');
const held = (initial, render) => function Held({ on, two }) {
    const [value, setValue] = useState(initial);
    const [extra, setExtra] = useState(START);
    window[two ? 'setValue2' : 'setValue'] = setValue;
    window[two ? 'setProps2' : 'setProps'] = setExtra;
    const name = two ? 'Second' : 'First';
    const element = render({ value, on, name, two, change: (next, details) => { on(`${name} change`)(next, details); if (!window.refuse) setValue(next); } });
    // ?mix=1: the second one keeps its own value, beside a first that the page holds.
    if (two && MIX) return React.cloneElement(element, 'checked' in element.props ? { checked: undefined, defaultChecked: initial } : { value: undefined, defaultValue: initial });
    return extra ? React.cloneElement(element, extra) : element;
};

export const components = {
    Calendar: held(null, ({ value, change, name }) => <Calendar aria-label={name} value={value} onValueChange={change} defaultMonth="2026-10" />),
    Cascader: held([], ({ value, change, name }) => <Cascader label={name} name={name} options={TREE} value={value} onValueChange={change} />),
    Checkbox: held(false, ({ value, change, name }) => <Checkbox label={name} name={name} checked={value} onCheckedChange={change} />),
    CheckboxGroup: held([], ({ value, change, name }) => <CheckboxGroup legend={name} name={name} options={SUBJECTS.slice(0, 4)} value={value} onValueChange={change} />),
    ChoiceGrid: held({}, ({ value, change, name }) => <ChoiceGrid aria-label={name} rows={[{ id: 'r1', label: 'Row one' }, { id: 'r2', label: 'Row two' }]} columns={[{ id: 'a', label: 'Low' }, { id: 'b', label: 'High' }]} value={value} onValueChange={change} />),
    ColorPicker: held('#0055cc', ({ value, change, name }) => <ColorPicker label={name} name={name} value={value} onValueChange={change} />),
    Comment: ({ on, two }) => <Comment author="Ada Moss" time="Today" avatar={<Avatar name="Ada Moss" />} content={two ? 'Second note' : 'First note'} actions={<Button text="Reply" onClick={on('reply')} />} />,
    DatePicker: held('', ({ value, change, name }) => <DatePicker aria-label={name} name={name} value={value} onValueChange={change} today="2026-10-15" />),
    DateRange: held([null, null], ({ value, change, name }) => <DatePicker range aria-label={name} name={name} value={value} onValueChange={change} today="2026-10-15" />),
    DateFilter: held([null, null], ({ value, change, name }) => <DatePicker label={name} value={value} onValueChange={change} today="2026-10-15" />),
    DateTimePicker: ({ on, two }) => <DateTimePicker label={two ? 'Second' : 'First'} name={two ? 'Second' : 'First'} dateValue="2026-10-21" timeValue="02:30 PM" timeZone="America/New_York" onValueChange={on('change')} />,
    Fieldset: ({ two }) => <Fieldset legend={two ? 'Second' : 'First'}><TextField label={two ? 'Name two' : 'Name'} /><Checkbox label={two ? 'Agree two' : 'Agree'} /></Fieldset>,
    FileItem: ({ on, two }) => <><FileItem name={two ? 'plan-2.pdf' : 'plan.pdf'} status="done" removal="delete" onRemove={on('remove')} /><FileItem name={two ? 'notes-2.pdf' : 'notes.pdf'} status="error" onRemove={on('remove')} onRetry={on('retry')} /></>,
    FileUpload: ({ on, two }) => { const [f, setF] = useState([]); return <FileUpload label={two ? 'Second' : 'First'} multiple accept=".pdf" value={f} onValueChange={(v, d) => { on('files')(v.map((x) => x.name), d); setF(v); }} onReject={(r, d) => on('reject')(r.length, d)}>{f.map((x, i) => <FileItem key={i} name={x.name} status="done" onRemove={() => setF((p) => p.filter((y) => y !== x))} />)}</FileUpload>; },
    FilterMenu: held({}, ({ value, change, name }) => <FilterMenu label={name} value={value} onApply={change} categories={[{ id: `${name}-subject`, label: 'Subject', options: SUBJECTS.slice(0, 3) }, { id: `${name}-grade`, label: 'Grade', options: ['6', '7'] }]} />),
    InlineEdit: held('Ada Moss', ({ value, change, name, on }) => <InlineEdit label={name} defaultValue={value} onConfirm={change} onCancel={on('cancel')} readView={() => value || 'Add a name'} editView={({ id, value: v, onChange, validation, validationMessage }) => <TextField id={id} value={v ?? ''} onChange={onChange} invalid={validation === 'invalid'} errorMessage={validationMessage} />} />),
    InlineEditableTextfield: held('Ada Moss', ({ value, change, name, on }) => <InlineEditableTextfield label={name} value={value} onConfirm={change} onCancel={on('cancel')} placeholder="Add a name" />),
    OneTimeCode: held('', ({ value, change, name, on }) => <OneTimeCode label={name} name={name} value={value} onValueChange={change} onValueCommit={on('commit')} />),
    PopupSelect: held('algebra', ({ value, change, name }) => <PopupSelect label={name} options={SUBJECTS} value={value} onValueChange={(v) => change(v)} />),
    PopupSelectPlain: held('algebra', ({ value, change, name }) => <PopupSelect label={name} isSearchable={false} options={SUBJECTS} value={value} onValueChange={(v) => change(v)} />),
    Radio: held('a', ({ value, change, name }) => <><Radio name={name} label={`${name} A`} value="a" checked={value === 'a'} onCheckedChange={() => change('a')} /><Radio name={name} label={`${name} B`} value="b" checked={value === 'b'} onCheckedChange={() => change('b')} /></>),
    RadioGroup: held(null, ({ value, change, name }) => <RadioGroup legend={name} name={name} options={SUBJECTS.slice(0, 4)} value={value} onValueChange={change} />),
    Range: held(40, ({ value, change, name }) => <Range label={name} name={name} value={value} onValueChange={change} />),
    Rating: held(0, ({ value, change, name }) => <Rating label={name} name={name} value={value} onValueChange={change} />),
    RichTextEditor: held('<p>Hello there</p>', ({ value, change, name }) => <RichTextEditor label={name} name={name} value={value} onValueChange={change} />),
    SearchField: held('', ({ value, change, name }) => <SearchField placeholder={`Search ${name}`} name={name} value={value} onValueChange={change} suggestions={['Ada Moss', 'Adam Reyes', 'Ben Ortiz']} />),
    SegmentedControl: held('table', ({ value, change, name }) => <SegmentedControl label={name} value={value} onValueChange={change} options={[{ value: 'table', label: 'Table' }, { value: 'cards', label: 'Cards' }]} />),
    Select: held(null, ({ value, change, name }) => <Select label={name} name={name} options={SUBJECTS} value={value} onValueChange={change} />),
    SelectPlain: held(null, ({ value, change, name }) => <Select label={name} name={name} isSearchable={false} options={SUBJECTS} value={value} onValueChange={change} />),
    SelectMulti: held(['algebra', 'biology'], ({ value, change, name }) => <Select multiple label={name} name={name} options={SUBJECTS} value={value} onValueChange={change} />),
    SettingRow: held(false, ({ value, change, name }) => <SettingRow label={name} description="Sends an email" control={<Switch checked={value} onCheckedChange={change} />} />),
    Switch: held(false, ({ value, change, name }) => <Switch label={name} name={name} checked={value} onCheckedChange={change} />),
    TagInput: held([{ value: 'a', text: 'Fractions' }], ({ value, change, name, on, two }) => <TagInput label={name} name={name} value={value} onValueChange={change} options={['Fractions', 'Decimals', 'Ratios', 'Graphs'].map((text) => ({ value: `${two ? 2 : 1}${text}`, text, color: 'blue' }))} onRename={on('rename')} onDelete={on('delete')} onColorChange={on('color')} onReorder={on('reorder')} />),
    TextArea: held('', ({ value, change, name }) => <TextArea label={name} name={name} value={value} onValueChange={change} />),
    TextField: held('', ({ value, change, name }) => <TextField label={name} name={name} value={value} onValueChange={change} />),
    TextNumber: held(3, ({ value, change, name }) => <TextField type="number" label={name} name={name} value={value} onValueChange={change} min={0} max={10} />),
    TimePicker: held(null, ({ value, change, name }) => <TimePicker aria-label={name} name={name} value={value} onValueChange={change} />),
    TreeSelect: held(null, ({ value, change, name }) => <TreeSelect label={name} name={name} options={TREE} value={value} onValueChange={change} />),
    TreeMulti: held([], ({ value, change, name }) => <TreeSelect multiple label={name} name={name} options={TREE} value={value} onValueChange={change} />),
};
