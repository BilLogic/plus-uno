import React, { useState } from 'react';
import { createAgent } from '@ui-sdk/react/agent';
import { expect, waitFor, within } from 'storybook/test';

import {
    Avatar, AvatarGroup, Button, ButtonItem, Calendar, Cascader, ColorPicker, DatePicker, DateTag, DropdownMenu, DynamicTable, Fieldset,
    FilterMenu, InlineEditableTextfield, OneTimeCode, Popup, PopupSelect, ProgressIndicator, PromptInput, RichTextEditor, SearchField, Select,
    SortableList, StatusTag, Tag, TagGroup, TagInput, TextField, TimePicker, Tree, TreeSelect,
} from '@/components';
import { inTestRunner, pressAt, pressKey, tapAt } from '@/storybook-docs/lib/test-viewport.js';
import { newPress } from '@/storybook-docs/lib/new-press.js';

/**
 * A disabled group is disabled for everyone: by mouse, touch and keyboard, and for an agent. Each
 * press here is a real one, because ui-sdk opens some menus as the button goes down, before a click.
 */
export default {
    title: 'Components/Forms and inputs/Disabled group',
    tags: ['!dev', '!autodocs'],
};

const SUBJECTS = [{ value: 'algebra', label: 'Algebra' }, { value: 'biology', label: 'Biology' }, { value: 'drama', label: 'Drama' }];
const TREE = [{ label: 'Math', value: 'math', children: [{ label: 'Algebra', value: 'algebra' }] }];
const CASCADE = [{ text: 'Math', value: 'math', children: [{ text: 'Algebra', value: 'algebra' }] }];
const HEAD = { cells: [{ key: 'name', content: 'Name', isSortable: true }] };
const ROWS = [{ key: 'ada', cells: [{ content: 'Ada' }] }, { key: 'ben', cells: [{ content: 'Ben' }] }];
const grid = { display: 'grid', gridTemplateColumns: 'repeat(2, 320px)', gap: '16px' };

/**
 * Each example takes `changed`, called by whatever the control does, and `toggled`, called as what it opens
 * opens or closes. `opens` is what a press opens it by; `ticks` picks a row before the group is disabled.
 */
const FIELDS = {
    Select: { opens: '[role="combobox"]', render: (changed) => <Select label="Subject" options={SUBJECTS} onValueChange={changed} /> },
    'Staged multi-select': { opens: '[role="combobox"]', ticks: true, render: (changed, toggled) => <Select label="Subjects" multiple commitOnClose options={SUBJECTS} onValueChange={changed} onOpenChange={toggled} /> },
    'Select without typing': { opens: '[role="combobox"]', render: (changed) => <Select label="Subject" isSearchable={false} options={SUBJECTS} onValueChange={changed} /> },
    'Time picker': { opens: '[role="combobox"]', render: (changed) => <TimePicker label="Start" onValueChange={changed} /> },
    'Date picker': { opens: '[role="combobox"]', render: (changed) => <DatePicker aria-label="Date" onValueChange={changed} today="2026-10-15" /> },
    Cascader: { opens: '[role="combobox"]', render: (changed) => <Cascader label="Topic" options={CASCADE} onValueChange={changed} /> },
    'Tree select': { opens: '[role="combobox"]', render: (changed) => <TreeSelect label="Topic" options={TREE} onValueChange={changed} /> },
    'Tag input': { opens: '[role="combobox"]', render: (changed) => <TagInput label="Topics" options={['Algebra', 'Geometry']} onValueChange={changed} /> },
    'Color picker': { opens: 'button', render: (changed, toggled) => <ColorPicker label="Color" value="#0F7A7A" onValueChange={changed} onOpenChange={toggled} /> },
    'Popup select': { opens: 'button', render: (changed, toggled) => <PopupSelect label="Subject" options={SUBJECTS} value="algebra" onValueChange={changed} onOpenChange={toggled} /> },
    'Filter menu': { opens: 'button', render: (changed) => <FilterMenu label="Filters" value={{}} onApply={changed} categories={[{ id: 'subject', label: 'Subject', options: SUBJECTS }]} /> },
    Search: { opens: 'input', key: 'ArrowDown', render: (changed) => <SearchField placeholder="Search tutors" mode="focused" recent={['Ada', 'Ben']} onValueChange={changed} onSearch={changed} /> },
    'Rich text editor': { opens: '.plus-rich-text-editor-block-toggle', render: (changed) => <RichTextEditor label="Notes" defaultValue="<p>Worked on fractions.</p>" onValueChange={changed} /> },
    'Status tag': { opens: 'button', render: (changed) => <StatusTag aria-label="Attendance" menu={<ButtonItem onClick={changed}>Late</ButtonItem>}>Present</StatusTag> },
    'Date tag': { opens: 'button', render: (changed) => <DateTag aria-label="Due date" menu={<Calendar aria-label="Due date" onValueChange={changed} />}>Oct 15</DateTag> },
    'Dropdown menu': { opens: 'button', render: (changed) => <DropdownMenu trigger={<Button>Actions</Button>}><ButtonItem onClick={changed}>Rename</ButtonItem></DropdownMenu> },
    Popup: { opens: 'button', render: (changed, toggled) => <Popup label="Details" onOpenChange={toggled} trigger={<Button>Details</Button>}><Button onClick={changed}>Inside</Button></Popup> },
    'Tag group +n': {
        opens: '.plus-tag-group__overflow',
        render: (changed) => (
            <div style={{ width: 140 }}>
                <TagGroup label="Topics" overflow="collapse">
                    {['Fractions', 'Geometry', 'Ratios', 'Graphs'].map((name) => <Tag key={name} isSelected={false} onClick={changed}>{name}</Tag>)}
                </TagGroup>
            </div>
        ),
    },
    'Avatar group +n': { opens: '.plus-avatar--overflow', render: () => <AvatarGroup label="Tutors" max={2}>{['Ada M', 'Ben O', 'Cy P'].map((name) => <Avatar key={name} name={name} />)}</AvatarGroup> },
};

/** What an agent, or a press that opens nothing, could still change. */
const CONTROLS = {
    'One-time code': (changed) => <OneTimeCode label="Code" onValueChange={changed} />,
    'Rich text': (changed) => <RichTextEditor aria-label="Notes" defaultValue="<p>Worked on fractions.</p>" onValueChange={changed} />,
    'Text field': (changed) => <TextField label="Name" onValueChange={changed} />,
    'Inline edit': (changed) => <InlineEditableTextfield label="Name" value="Ada" onConfirm={changed} />,
    'Prompt input': (changed) => <PromptInput label="Ask" value="Hi" onValueChange={changed} onSubmit={changed} />,
    'Sortable list': (changed) => <SortableList label="Order" items={[{ id: 'a', label: 'First' }, { id: 'b', label: 'Second' }]} onValueChange={changed} onRemove={changed} />,
    'Dynamic table': (changed) => <DynamicTable label="Students" isSelectable head={HEAD} rows={ROWS} onSelectionChange={changed} onSort={changed} />,
    Tree: (changed) => <Tree label="Topics" items={TREE} onValueChange={changed} onExpandedChange={changed} />,
    'Removable tag': (changed) => <Tag isRemovable onAfterRemoveAction={changed}>Algebra</Tag>,
    'Progress indicator': (changed) => <ProgressIndicator label="Slides" values={['1', '2']} selectedIndex={0} onSelect={changed} />,
};

const GROUPS = {
    Fieldset: ({ disabled, children }) => <Fieldset legend="Session" disabled={disabled}>{children}</Fieldset>,
    'plain fieldset': ({ disabled, children }) => <fieldset disabled={disabled}>{children}</fieldset>,
};

/** The page the presses land on: one example at a time, in a group a story turns off and on. */
const Bench = ({ group = 'Fieldset', startsDisabled = false }) => {
    const [shown, setShown] = useState({ name: null, disabled: startsDisabled });
    const [changes] = useState([]);
    const [toggles] = useState([]);
    const Group = GROUPS[shown.group ?? group];
    const example = FIELDS[shown.name]?.render ?? CONTROLS[shown.name];
    return (
        <div ref={(node) => { if (node) node.bench = { changes, toggles, show: (next) => setShown((now) => ({ ...now, ...next })) }; }} data-bench="" style={{ minHeight: 480 }}>
            <Button>Before</Button>
            {example && <Group key={`${shown.name} ${shown.group}`} disabled={shown.disabled}><div data-example={shown.name}>{example(() => changes.push(shown.name), (open) => toggles.push(open))}</div></Group>}
            <Button>After</Button>
        </div>
    );
};

const frame = () => new Promise((resolve) => { requestAnimationFrame(() => requestAnimationFrame(resolve)); });
const middleOf = (element) => {
    element.scrollIntoView({ block: 'nearest' });
    const box = element.getBoundingClientRect();
    return [box.x + box.width / 2, box.y + box.height / 2];
};
/** Everything open over the page. */
const openSurfaces = () => [...document.querySelectorAll('[popover]')].filter((node) => node.matches(':popover-open') && node.checkVisibility() && !node.inert && node.querySelector('*'));
const isOpen = () => openSurfaces().length > 0;

const benchIn = (canvasElement) => {
    const { bench } = canvasElement.querySelector('[data-bench]');
    return {
        ...bench,
        put: async (next) => {
            bench.show(next);
            await waitFor(() => expect(canvasElement.querySelector('[data-example]')?.dataset.example ?? null).toBe(next.name));
            await frame();
            bench.changes.length = 0;
        },
        find: (selector) => canvasElement.querySelector(`[data-example] ${selector}`),
        turn: async (disabled) => { bench.show({ disabled }); await frame(); },
        example: () => canvasElement.querySelector('[data-example]'),
    };
};

const OVERFLOWS = ['Tag group +n', 'Avatar group +n'];

/** Presses, taps and types on each example in a disabled group, where none may open or change. */
const tryEach = (names, groups = Object.keys(GROUPS)) => async ({ canvasElement }) => {
    if (!inTestRunner()) return;
    const bench = benchIn(canvasElement);
    for (const group of groups) {
        for (const name of names) {
            const at = `${name} in a disabled ${group}`;
            await bench.put({ name, group, disabled: true });
            const target = FIELDS[name] ? bench.find(FIELDS[name].opens) : bench.example();
            await expect(target, at).not.toBeNull();
            for (const press of [pressAt, tapAt]) {
                await press(...middleOf(target));
                await frame();
                await expect(isOpen(), `${at}: ${press === tapAt ? 'tap' : 'press'}`).toBe(false);
            }
            // Keys go to what the press left focus on, else to the control.
            if (!bench.example().contains(document.activeElement)) target.focus({ preventScroll: true });
            for (const key of ['a', 'ArrowDown', 'Enter']) {
                if (!bench.example().contains(document.activeElement)) break;
                await pressKey(key);
            }
            await frame();
            await expect(isOpen(), `${at}: keys`).toBe(false);
            await expect(bench.changes, at).toEqual([]);
        }
    }
    await bench.put({ name: null });
};

/** Every field and control whose own trigger opens it. One story per kind of group: both at once ran close to the time limit. */
const PRESSED = [...Object.keys(FIELDS), ...Object.keys(CONTROLS)].filter((name) => !OVERFLOWS.includes(name));

/** No field or control in a disabled group opens or changes by mouse, by touch or by keyboard. */
export const NobodyGetsThrough = {
    render: () => <Bench startsDisabled />,
    play: tryEach(PRESSED, ['Fieldset']),
};

export const NobodyGetsThroughPlainFieldset = {
    render: () => <Bench startsDisabled />,
    play: tryEach(PRESSED, ['plain fieldset']),
};

/** The `+n` of a row of tags or avatars stays closed in a disabled group. */
export const OverflowStaysClosed = {
    render: () => <Bench startsDisabled />,
    play: tryEach(OVERFLOWS),
};

/** An agent reads `disabled: true` in a disabled group, and its step is refused with a reason. */
export const AnAgentIsRefused = {
    render: () => <Bench startsDisabled />,
    play: async ({ canvasElement }) => {
        const bench = benchIn(canvasElement);
        const agent = createAgent();
        // The two buttons around the group stay on.
        const here = () => agent.snapshot().filter((entry) => !entry.offPage && !['Before', 'After'].includes(entry.label));
        for (const group of Object.keys(GROUPS)) {
            for (const name of [...Object.keys(FIELDS), ...Object.keys(CONTROLS)]) {
                const at = `${name} in a ${group}`;
                await bench.put({ name, group, disabled: false });
                // An avatar only says a name, so it has no actions and nothing to disable.
                const before = here().filter((entry) => entry.actions.length);
                await expect(before.length, at).toBeGreaterThan(0);
                await bench.turn(true);
                await waitFor(() => expect(here().filter((entry) => entry.actions.length), `${at}: nothing left to do`).toEqual([]));
                const after = here().filter((entry) => before.some(({ ref }) => ref === entry.ref));
                await expect(after.length, at).toBeGreaterThan(0);
                for (const entry of after) await expect(entry, `${at}: ${entry.component}`).toMatchObject({ disabled: true });
                bench.changes.length = 0;
                // A part that is gone while disabled has nothing to refuse.
                for (const { ref, actions } of before.filter((entry) => after.some((one) => one.ref === entry.ref))) {
                    for (const action of actions) {
                        const result = await agent.act({ steps: [{ ref, action, args: ['algebra'] }] });
                        await expect(result.ok, `${at}: ${action}`).toBe(false);
                        await expect(result.error.message, `${at}: ${action}`).toMatch(/now/);
                    }
                }
                await expect(isOpen(), at).toBe(false);
                await expect(bench.changes, at).toEqual([]);
            }
        }
    },
};

/** Opens each example by one kind of press, disables its group, then enables it again. */
const openThenDisable = (by, groups = Object.keys(GROUPS)) => async ({ canvasElement }) => {
    if (!inTestRunner()) return;
    const bench = benchIn(canvasElement);
    for (const group of groups) {
        for (const [name, { opens, key = 'Enter', ticks }] of Object.entries(FIELDS)) {
            const at = `${name} in a ${group}, by ${by}`;
            await bench.put({ name, group, disabled: false });
            const control = bench.find(opens);
            if (by === 'mouse') await pressAt(...middleOf(control));
            else if (by === 'finger') await tapAt(...middleOf(control));
            else {
                control.focus();
                await frame();
                if (!isOpen()) {
                    if (control.getAttribute('role') !== 'combobox') await newPress();
                    await pressKey(control.getAttribute('role') === 'combobox' ? 'ArrowDown' : key);
                }
            }
            await waitFor(() => expect(isOpen(), `${at}: opens`).toBe(true));
            const heldFocus = document.activeElement !== document.body;
            if (ticks) {
                await pressAt(...middleOf(await within(document.body).findByRole('option', { name: 'Biology' })));
                await waitFor(() => expect(within(document.body).getByRole('option', { name: 'Biology' }), `${at}: ticks`).toHaveAttribute('aria-selected', 'true'));
            }
            bench.changes.length = 0;
            bench.toggles.length = 0;

            await bench.turn(true);
            await waitFor(() => expect(isOpen(), `${at}: closes`).toBe(false));
            await expect(bench.toggles.length, `${at}: closes once`).toBeLessThanOrEqual(1);
            await expect(bench.changes, `${at}: nothing is saved`).toEqual([]);
            if (heldFocus) {
                await expect(document.activeElement, `${at}: focus is not lost`).not.toBe(document.body);
                await expect(document.activeElement.textContent, `${at}: and not on the next control`).not.toMatch(/^(Before|After)$/);
            }
            await pressKey('Enter');
            await expect(bench.changes, `${at}: no pick lands`).toEqual([]);

            await bench.turn(false);
            await expect(isOpen(), `${at}: stays closed`).toBe(false);
            await expect(bench.changes, at).toEqual([]);
        }
    }
    await bench.put({ name: null });
};

/** What is open when its group is disabled closes, takes no pick, keeps focus close by, and stays closed after. */
export const OpenedByMouse = { render: () => <Bench />, play: openThenDisable('mouse') };

/** The same, opened by touch. */
export const OpenedByTouch = { render: () => <Bench />, play: openThenDisable('finger') };

/** The same, opened by keyboard, in a Fieldset. */
export const OpenedByKeyboardInFieldset = { render: () => <Bench />, play: openThenDisable('key', ['Fieldset']) };

/** The same, opened by keyboard, in a plain fieldset. */
export const OpenedByKeyboardInPlainFieldset = { render: () => <Bench />, play: openThenDisable('key', ['plain fieldset']) };

/** A menu whose own button is disabled, or starts saving, closes before a pick can land. */
export const TriggerTurnsOff = {
    render: function Render() {
        const [off, setOff] = useState({});
        const [picks, setPicks] = useState(0);
        return (
            <div style={grid} ref={(node) => { if (node) node.setOff = setOff; }} data-triggers="">
                <DropdownMenu trigger={<Button {...off}>Actions</Button>}><ButtonItem onClick={() => setPicks((n) => n + 1)}>Rename</ButtonItem></DropdownMenu>
                <StatusTag aria-label="Attendance" {...off} menu={<ButtonItem onClick={() => setPicks((n) => n + 1)}>Late</ButtonItem>}>Present</StatusTag>
                <output data-picks="">{picks}</output>
            </div>
        );
    },
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        const { setOff } = canvasElement.querySelector('[data-triggers]');
        for (const off of [{ disabled: true }, { isLoading: true }]) {
            for (const name of ['Actions', 'Attendance']) {
                const at = `${name}, ${Object.keys(off)[0]}`;
                await pressAt(...middleOf(within(canvasElement).getByRole('button', { name: new RegExp(name) })));
                const row = await within(document.body).findByRole('menuitem');
                await waitFor(() => expect(row).toBeVisible());
                const where = middleOf(row);
                setOff(off);
                await frame();
                await waitFor(() => expect(isOpen(), `${at}: closes`).toBe(false));
                await expect(document.activeElement, `${at}: focus`).not.toBe(document.body);
                await pressAt(...where);
                setOff({});
                await frame();
                await expect(isOpen(), `${at}: stays closed`).toBe(false);
                await expect(canvasElement.querySelector('[data-picks]'), at).toHaveTextContent('0');
            }
        }
    },
};

/** Picking a status or a date by keyboard keeps focus on its tag while it saves, and a second press does nothing. */
export const SavingKeepsFocus = {
    render: function Render() {
        const [saving, setSaving] = useState(null);
        const save = (name) => () => { setSaving(name); setTimeout(() => setSaving(null), 1000); };
        return (
            <div style={grid}>
                <StatusTag aria-label="Attendance" isLoading={saving === 'status'} menu={<ButtonItem onClick={save('status')}>Late</ButtonItem>}>Present</StatusTag>
                <DateTag aria-label="Due date" isLoading={saving === 'date'} menu={<ButtonItem onClick={save('date')}>Tomorrow</ButtonItem>}>Oct 15</DateTag>
                <Button>Next</Button>
            </div>
        );
    },
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        for (const name of ['Attendance', 'Due date']) {
            const tag = within(canvasElement).getByRole('button', { name: new RegExp(name) });
            await newPress();
            tag.focus();
            await waitFor(() => expect(tag).toHaveFocus());
            await pressKey('Enter');
            await within(document.body).findByRole('menuitem');
            await waitFor(() => expect(document.activeElement).not.toBe(tag));
            await newPress();
            await pressKey('Enter');
            await waitFor(() => expect(tag).toHaveAttribute('aria-busy', 'true'));
            await waitFor(() => expect(isOpen()).toBe(false));
            await expect(tag, `${name}: focus stays while it saves`).toHaveFocus();
            await expect(tag).toHaveAttribute('aria-disabled', 'true');
            await newPress();
            await pressKey('Enter');
            await frame();
            await expect(isOpen(), `${name}: a second press does nothing`).toBe(false);
            await waitFor(() => expect(tag).not.toHaveAttribute('aria-busy'), { timeout: 3000 });
            await expect(tag, `${name}: focus stays after`).toHaveFocus();
        }
    },
};
