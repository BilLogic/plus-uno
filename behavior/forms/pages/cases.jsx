import React, { useState } from 'react';
import {
    Button, Cascader, Checkbox, CheckboxGroup, ChoiceGrid, ColorPicker, DatePicker, DateTimePicker, Fieldset, FileItem, FileUpload, FilterMenu, InlineEdit,
    InlineEditableTextfield, OneTimeCode, PopupSelect, RadioGroup, Range, Rating, RichTextEditor, SearchField, SegmentedControl, Select,
    Switch, TagInput, TextArea, TextField, TimePicker, TreeSelect,
} from '@/components';
import { Combobox, ComboboxChip, ComboboxChipRemove, ComboboxChips, ComboboxContent, ComboboxInput, ComboboxItem, ComboboxLabel, ComboboxList, ComboboxValue } from '@ui-sdk/react/combobox';
import { ColorPicker as SdkColorPicker, ColorPickerArea, ColorPickerAreaThumb } from '@ui-sdk/react/color-picker';
import { SUBJECTS, TREE } from './components.jsx';

const later = (ms, value) => new Promise((resolve) => { setTimeout(() => resolve(value), ms); });
const many = (n) => Array.from({ length: n }, (_, i) => ({ value: `s${i}`, label: `Student ${i}` }));

export const cases = {
    // ui-sdk alone, with nothing of PLUS's: the smallest page for failures 13 and 26.
    sdkChips: ({ on }) => (
        <Combobox multiple defaultValue={['one', 'two', 'three']} onValueChange={(v) => on('change')(v)}>
            <ComboboxLabel>Numbers</ComboboxLabel>
            <ComboboxChips>
                <ComboboxValue>{(state) => state.value.map((v) => <ComboboxChip key={v} value={v}>{v}<ComboboxChipRemove aria-label={`Remove ${v}`}>x</ComboboxChipRemove></ComboboxChip>)}</ComboboxValue>
                <ComboboxInput />
            </ComboboxChips>
            <ComboboxContent><ComboboxList>{['one', 'two', 'three', 'four'].map((v) => <ComboboxItem key={v} value={v}>{v}</ComboboxItem>)}</ComboboxList></ComboboxContent>
        </Combobox>
    ),
    sdkColor: ({ on }) => {
        const [shown, setShown] = useState(true);
        window.hide = () => setShown(false);
        return <SdkColorPicker aria-label="Color" defaultValue="#0055cc" onValueChange={(v) => on('change')(v)}>{shown && <ColorPickerArea style={{ position: 'relative', width: 200, height: 200, background: 'gray' }}><ColorPickerAreaThumb /></ColorPickerArea>}</SdkColorPicker>;
    },
    // A save that takes `ms`; `fail=1` makes the first one fail.
    slowInline: ({ on, params }) => {
        const [value, setValue] = useState('Ada Moss');
        return <><button id="before">Before</button><InlineEditableTextfield label="Name" value={value} onConfirm={async (next) => { on('save')(next); await later(Number(params.get('ms') ?? 600)); if (params.has('fail')) throw new Error('Offline'); setValue(next); }} /><button id="after">After</button></>;
    },
    slowSubtle: ({ on, params }) => {
        const [value, setValue] = useState('Ada Moss');
        const save = async (next) => { on('save')(next); await later(Number(params.get('ms') ?? 600)); setValue(next); on('saved')(next); };
        const Field = params.has('area') ? TextArea : TextField;
        return <><button id="before">Before</button><Field label="Notes" appearance="subtle" value={value} onSave={save} /><output id="saved">{value}</output></>;
    },
    files: ({ on }) => {
        const [files, setFiles] = useState(['a1.pdf', 'b2.pdf', 'c3.pdf', 'd4.pdf']);
        return <FileUpload label="Files" multiple>{files.map((name) => <FileItem key={name} name={name} status="done" onRemove={() => { on('remove')(name); setFiles((list) => list.filter((n) => n !== name)); }} />)}</FileUpload>;
    },
    fileDelete: ({ on }) => {
        const [files, setFiles] = useState(['a1.pdf', 'b2.pdf', 'c3.pdf']);
        const slow = new URLSearchParams(location.search).has('slow');
        return files.map((name) => <FileItem key={name} name={name} status="done" removal="delete" onRemove={async () => { on('remove')(name); if (slow) await later(500); setFiles((list) => list.filter((n) => n !== name)); }} />);
    },
    tagsMulti: ({ on }) => {
        const [value, setValue] = useState(['s1', 's2', 's3', 's4', 's5']);
        return <><Select multiple label="Students" options={many(12)} value={value} onValueChange={(v, d) => { on('change')(v, d); setValue(v); }} /><button id="after">After</button></>;
    },
    tagsInput: ({ on }) => {
        const [value, setValue] = useState(['Tag 1', 'Tag 2', 'Tag 3', 'Tag 4', 'Tag 5']);
        return <><TagInput label="Topics" options={['Tag 1', 'Tag 2', 'Tag 3', 'Tag 4', 'Tag 5', 'Tag 6']} value={value} onValueChange={(v, d) => { on('change')(v, d); setValue(v); }} /><button id="after">After</button></>;
    },
    // Creating takes a while and may fail.
    tagCreate: ({ on, params }) => {
        const [value, setValue] = useState([]);
        const [options, setOptions] = useState([{ value: '1', label: 'Fractions' }]);
        return <TagInput label="Topics" options={options} value={value} onValueChange={(v, d) => { on('change')(v.map((x) => x.text ?? x), d); setValue(v); }}
            onCreate={async ({ value: v, color }) => { on('create')(v); await later(Number(params.get('ms') ?? 800)); if (params.has('fail')) throw new Error('no'); setOptions((o) => [...o, { value: `id-${v}`, label: v, color }]); return `id-${v}`; }} />;
    },
    tagTwins: ({ on }) => {
        const [value, setValue] = useState([]);
        return <TagInput label="Classes" options={[{ value: 'a', label: 'Math', color: 'blue' }, { value: 'b', label: 'Math', color: 'green' }]} value={value} onValueChange={(v, d) => { on('change')(v, d); setValue(v); }} />;
    },
    selectTwins: ({ on }) => {
        const [value, setValue] = useState(null);
        return <Select label="Student" options={[{ value: 'a', label: 'Ada Moss' }, { value: 'b', label: 'Ada Moss' }]} value={value} onValueChange={(v, d) => { on('change')(v, d); setValue(v); }} />;
    },
    // Values like 1 and '1' are different ids.
    selectNumbers: ({ on }) => {
        const [value, setValue] = useState(null);
        return <Select label="Room" options={[{ value: 0, label: 'Zero' }, { value: 1, label: 'One' }, { value: 2, label: 'Two' }]} value={value} onValueChange={(v, d) => { on('change')(v, d); setValue(v); }} />;
    },
    loader: ({ on, params }) => {
        const [value, setValue] = useState(params.has('multi') ? [] : null);
        const load = async (text, { offset, limit, signal }) => {
            on('ask')(`${text}@${offset}`);
            await later(text.length === 1 ? 900 : 150);
            on(signal.aborted ? 'aborted' : 'answer')(text);
            if (params.has('fail')) throw new Error('down');
            const all = many(500).filter((o) => o.label.toLowerCase().includes(text.toLowerCase()));
            return { options: all.slice(offset, offset + limit), total: all.length };
        };
        return <><Select label="Student" multiple={params.has('multi')} loadOptions={load} value={value} onValueChange={(v, d) => { on('change')(v, d); setValue(v); }} /><button id="after">After</button></>;
    },
    big: ({ on, params }) => {
        const [value, setValue] = useState(params.has('multi') ? [] : null);
        const n = Number(params.get('n') ?? 500);
        return <Select label="Student" multiple={params.has('multi')} isSearchable={!params.has('plain')} options={many(n)} value={value} onValueChange={(v, d) => { on('change')(v, d); setValue(v); }} />;
    },
    staged: ({ on }) => {
        const [value, setValue] = useState(['algebra']);
        window.setValue = setValue;
        return <><Select multiple commitOnClose label="Subjects" options={SUBJECTS} value={value} onValueChange={(v, d) => { on('change')(v, d); setValue(v); }} /><button id="after">After</button></>;
    },
    filters: ({ on }) => {
        const [value, setValue] = useState({ status: ['open'] });
        const [date, setDate] = useState([null, null]);
        return <><FilterMenu label="Filters" value={value} onApply={(v) => { on('apply')(v); setValue(v); }} categories={[{ id: 'status', label: 'Status', options: ['open', 'closed'] }]} />
            <DatePicker label="Dates" value={date} today="2026-10-15" onValueChange={(v) => { on('dates')(v); setDate(v); }} /></>;
    },
    editors: ({ on }) => {
        const [a, setA] = useState('<p>First text</p>');
        const [b, setB] = useState('<p>Second text</p>');
        window.setA = setA;
        return <><button id="before">Before</button><RichTextEditor label="First" name="a" value={a} onValueChange={(v) => { on('first')(v); setA(v); }} /><RichTextEditor label="Second" name="b" value={b} onValueChange={(v) => { on('second')(v); setB(v); }} /><output id="a">{a}</output><button id="after">After</button></>;
    },
    editorNull: () => <RichTextEditor label="Notes" value={null} onValueChange={() => {}} />,
    // A note box as in a chat: Save empties the field.
    editorSave: ({ on, params }) => {
        const [v, setV] = useState('');
        const Field = params.has('area') ? TextArea : RichTextEditor;
        const save = () => { on('sent')(v); setV(''); };
        return <div onKeyDown={(e) => { if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); save(); } }}><Field label="Note" value={v} onValueChange={setV} /><Button text="Send" onClick={save} /></div>;
    },
    // Every field uncontrolled in one form, each with a starting value.
    form: ({ on }) => (
        <form onReset={() => on('reset')()} onSubmit={(e) => { e.preventDefault(); on('submit')(Object.fromEntries([...new Set([...new FormData(e.currentTarget).keys()])].map((k) => [k, new FormData(e.currentTarget).getAll(k).map(String).join('+')]))); }}>
            <TextField label="Text" name="text" defaultValue="start" /><TextField label="Number" name="number" type="number" defaultValue={3} /><TextField label="Secret" name="secret" type="password" defaultValue="start" />
            <TextArea label="Area" name="area" defaultValue="start" />
            <Select label="Single" name="single" options={SUBJECTS} defaultValue="algebra" /><Select label="Plain" name="plain" isSearchable={false} options={SUBJECTS} defaultValue="algebra" />
            <Select label="Many" name="many" multiple options={SUBJECTS} defaultValue={['algebra', 'biology']} />
            <DatePicker aria-label="Date" name="date" defaultValue="2026-10-21" /><DatePicker aria-label="Range" name="range" range defaultValue={['2026-10-01', '2026-10-05']} />
            <TimePicker aria-label="Time" name="time" value={undefined} /><TagInput label="Tags" name="tags" defaultValue={['Fractions']} options={['Fractions', 'Ratios']} />
            <Checkbox label="Agree" name="agree" defaultChecked /><Switch label="Remind" name="remind" defaultChecked />
            <CheckboxGroup legend="Days" name="days" options={['Mon', 'Tue']} defaultValue={['Mon']} /><RadioGroup legend="Mode" name="mode" options={['Online', 'In person']} defaultValue="Online" />
            <Range label="Level" name="level" defaultValue={40} /><ColorPicker label="Color" name="color" defaultValue="#0055cc" /><OneTimeCode label="Code" name="code" defaultValue="123" />
            <RichTextEditor label="Rich" name="rich" defaultValue="<p>start</p>" /><SearchField placeholder="Search" name="search" defaultValue="start" />
            <button type="submit">Send</button><button type="reset">Reset</button>
        </form>
    ),
    time: ({ on }) => { const [v, setV] = useState(null); return <><TimePicker aria-label="Time" value={v} onValueChange={(x) => { on('time')(x); setV(x); }} /><button id="after">After</button></>; },
    // The page keeps the value it had: a change it does not accept, or a Clear that changes nothing.
    refuse: ({ on }) => {
        const [, tick] = useState(0);
        return <>
            <DatePicker aria-label="Date" value="2026-10-21" onValueChange={on('date')} />
            <TimePicker aria-label="Time" value="02:30 PM" onValueChange={on('time')} />
            <DateTimePicker label="Both" dateValue="2026-10-21" timeValue="02:30 PM" onValueChange={on('both')} />
            <Cascader label="Unit" options={TREE} value={window.PATH ??= ['math', 'alg']} onValueChange={on('unit')} />
            <Select label="Subject" options={SUBJECTS} value="algebra" onValueChange={on('subject')} />
            <TreeSelect label="Tree" options={TREE} value="alg" onValueChange={on('tree')} />
            <TextField label="Text" value="fixed" onValueChange={on('text')} />
            <Rating label="Score" value={2} onValueChange={on('score')} /><Range label="Level" value={40} onValueChange={on('level')} />
            <RadioGroup legend="Mode" options={['Online', 'In person']} value="Online" onValueChange={on('mode')} />
            <button onClick={() => tick((n) => n + 1)}>Draw again</button>
        </>;
    },
    dateClear: ({ on }) => { const [v, setV] = useState(''); return <><DatePicker aria-label="Date" value={v} onValueChange={(x) => { on('date')(x); setV(x); }} /><button onClick={() => setV('')}>Clear form</button></>; },
    // A parent that draws again on its own, with the path written inline.
    cascaderTick: ({ on }) => {
        const [n, setN] = useState(0);
        window.tick = () => setN((x) => x + 1);
        return <><p>{n}</p><Cascader label="Unit" options={TREE} value={['math', 'alg']} onValueChange={on('unit')} /></>;
    },
    grid: ({ on }) => { const [v, setV] = useState({}); return <><ChoiceGrid rows={[1, 2, 3].map((i) => ({ id: `r${i}`, label: `Row ${i}` }))} columns={[{ id: 'a', label: 'Low' }, { id: 'b', label: 'High' }]} value={v} onValueChange={(x, d) => { on('grid')(x, d); setV(x); }} /><output id="v">{JSON.stringify(v)}</output></>; },
    inlineSelect: ({ on }) => { const [v, setV] = useState('algebra'); return <><button id="before">Before</button><InlineEdit label="Subject" defaultValue={v} onConfirm={(x) => { on('save')(x); setV(x); }} onCancel={on('cancel')} readView={() => SUBJECTS.find((s) => s.value === v)?.label} editView={({ id, value, onChange }) => <Select id={id} aria-label="Subject" options={SUBJECTS} value={value} onValueChange={onChange} />} /><button id="after">After</button></>; },
    upload: ({ on }) => { const [files, setFiles] = useState([]); return <FileUpload label="Files" name="f" multiple accept=".pdf" maxFiles={3} value={files} onValueChange={(v, d) => { on('files')(v.map((f) => f.name), d); setFiles(v); }} onReject={(r) => on('reject')(r.length)}>{files.map((f) => <FileItem key={f.name} name={f.name} status="done" onRemove={() => setFiles((l) => l.filter((x) => x !== f))} />)}</FileUpload>; },
    code: ({ on }) => { const [v, setV] = useState(''); const [busy, setBusy] = useState(false); return <OneTimeCode label="Code" value={v} isLoading={busy} onValueChange={(x) => { on('type')(x); setV(x); }} onValueCommit={async (x) => { on('commit')(x); setBusy(true); await later(500); setBusy(false); }} />; },
    search: ({ on, params }) => { const [v, setV] = useState(''); const [r, setR] = useState([]); return <><SearchField placeholder="Search students" isCollapsible={params.has('fold')} mode={params.get('mode') ?? 'active'} value={v} onValueChange={(x) => { on('type')(x); setV(x); }} onSearch={on('search')} onResults={(x) => { on('results')(x.text); setR(x.options); }} loadResults={async (text) => { on('ask')(text); await later(text.length === 1 ? 900 : 100); if (params.has('fail')) throw new Error('down'); return { text, options: [text] }; }} /><ul id="r">{r.map((x) => <li key={x}>{x}</li>)}</ul><button onClick={() => setV('')}>Reset filters</button></>; },
    views: ({ on }) => { const [v, setV] = useState('a'); return <SegmentedControl label="View" value={v} onValueChange={(x) => { on('view')(x); setV(x); }} options={['a', 'b', 'c'].map((x) => ({ value: x, label: x.toUpperCase() }))} />; },
    filterFieldset: () => <Fieldset legend="x"><PopupSelect label="Status" options={SUBJECTS} /></Fieldset>,
};
