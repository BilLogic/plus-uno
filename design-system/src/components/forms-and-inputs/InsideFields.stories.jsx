import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import {
    AiNoteCleanup, ColorPicker, FilterMenu, InlineEditableTextfield, SearchField, Select, SettingRow, Switch, TagInput, TextArea, TextField,
} from '@/components';
import { inEveryColorMode } from '@/storybook-docs/lib/color-modes.js';
import { iconFonts, glyphOf } from '@/storybook-docs/lib/drawn-glyph.js';
import { inkInBox } from '@/storybook-docs/lib/drawn-ink.js';
import { px, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { withTestViewport } from '@/storybook-docs/lib/test-viewport.js';

/**
 * What sits inside a field, and in the menus and boxes that open from one:
 * the gaps between marks, their sizes and the corners around them. A mark is
 * measured where it is drawn, not where its box is.
 */
export default {
    title: 'Components/Forms and inputs/Inside fields',
    tags: ['!dev', '!autodocs'],
};

const stack = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)', width: '320px' /* demo frame */ };

const SPACINGS = ['default', 'compact'];

/** The most a mark may be off the middle: under what a person can see. */
const NEAR = 0.1;

const rect = (element) => element.getBoundingClientRect();
const middle = (element) => (rect(element).top + rect(element).bottom) / 2;
const nameOf = (label, spacing) => (spacing === 'compact' ? `${label}, compact` : label);
const boxOf = (canvasElement, role, name) => within(canvasElement).getByRole(role, { name }).closest('.plus-field');
const near = (value, target, what, limit = NEAR) => expect(Math.abs(value - target), `${what}: ${value.toFixed(2)}, not ${target}`)
    .toBeLessThanOrEqual(limit);

/* ------------------------------------------------- the steppers of a number field */

const STEPPERS = [
    ['Sessions', { defaultValue: 3 }],
    ['Lowest', { defaultValue: 0, min: 0 }],
    ['Highest', { defaultValue: 5, max: 5 }],
    ['Minutes', { defaultValue: 30, elemAfterInput: 'min' }],
    ['Too many', { defaultValue: 90, invalid: true, errorMessage: 'Pick 40 or fewer' }],
    ['Off', { defaultValue: 3, disabled: true }],
];

/** − and + are 4 apart, as they are from the box, and each sign is in the middle of its button. */
export const Steppers = {
    render: () => (
        <div style={stack}>
            {SPACINGS.map((spacing) => STEPPERS.map(([label, props]) => (
                <TextField key={label + spacing} type="number" label={nameOf(label, spacing)} spacing={spacing} {...props} />
            )))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        await expect(await iconFonts(canvasElement.ownerDocument), 'the icon fonts load').toBe(true);
        const canvas = within(canvasElement);
        const apart = tokenLength(canvasElement, '--pad-x-xs');
        const check = async (mode) => {
            for (const spacing of SPACINGS) {
                for (const [label] of STEPPERS) {
                    const name = nameOf(label, spacing);
                    const what = `${name} (${mode})`;
                    const minus = canvas.getByRole('button', { name: `Decrease ${name}` });
                    const plus = canvas.getByRole('button', { name: `Increase ${name}` });
                    const box = rect(minus.closest('.plus-field'));
                    const [first, last] = [rect(minus), rect(plus)];
                    await near(last.left - first.right, apart, `${what}, between the buttons`);
                    await near(box.right - last.right, apart, `${what}, after the last button`);
                    for (const [side, gap] of [['above', last.top - box.top], ['below', box.bottom - last.bottom]]) {
                        await near(gap, apart, `${what}, ${side} the buttons`);
                    }
                    for (const button of [minus, plus]) {
                        await near(rect(button).width, rect(button).height, `${what}, as wide as it is tall`);
                        const off = inkInBox(button.querySelector('.plus-btn-visual .plus-icon, .plus-btn-visual i'), button);
                        await near(off.x, 0, `${what}, the sign across`);
                        await near(off.y, 0, `${what}, the sign down`);
                    }
                }
            }
        };
        await inEveryColorMode(check);
    },
};

/* ------------------------------------------------------- one × and one arrow */

const SITES = [
    { value: 'lincoln', label: 'Lincoln Middle' },
    { value: 'roosevelt', label: 'Roosevelt K-8' },
    { value: 'north', label: 'North High' },
];

/** The clear × and the arrow are one size and one drawing in every field. */
export const ClearAndArrow = {
    render: () => (
        <div style={stack}>
            {SPACINGS.map((spacing) => (
                <React.Fragment key={spacing}>
                    <SearchField label={nameOf('Search tutors', spacing)} defaultValue="Ada" spacing={spacing} />
                    <Select label={nameOf('Site', spacing)} options={SITES} defaultValue="lincoln" clearable spacing={spacing} />
                </React.Fragment>
            ))}
            <ColorPicker label="School color" defaultValue="#0D9488" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        await expect(await iconFonts(canvasElement.ownerDocument), 'the icon fonts load').toBe(true);
        const drawn = (icon) => [glyphOf(icon), getComputedStyle(icon).fontSize].join(' ');
        for (const spacing of SPACINGS) {
            const select = boxOf(canvasElement, 'combobox', nameOf('Site', spacing));
            const clears = [...canvasElement.querySelectorAll(`.plus-field--${spacing} .plus-field__trailing button`)];
            await expect(clears, 'a × in Search and one in Select').toHaveLength(2);
            for (const clear of clears) {
                const icon = clear.querySelector('i');
                await expect(px(getComputedStyle(icon).fontSize), `${spacing} ×`).toBe(tokenLength(canvasElement, '--icon-sm'));
                await near(inkInBox(icon, clear).x, 0, `${spacing} ×, across`);
            }
            const arrow = select.querySelector('.plus-select-caret');
            const colorArrow = canvasElement.querySelector('.plus-color-picker__field .plus-field__trailing i');
            await expect(drawn(colorArrow), 'the arrow of a Color picker').toBe(drawn(arrow));
        }
    },
};

/* ------------------------------------------------- a Select with tags ends with its tags */

/** From one tag to a row to a few rows, so at some widths the tags fill a row to its end. */
const WIDTHS = Array.from({ length: 21 }, (_, i) => 200 + i * 10);

/** With no cursor in it, the field is as tall as its rows of tags. */
export const TagsEndTheField = {
    render: () => (
        <div style={stack}>
            {SPACINGS.map((spacing) => (
                <div key={spacing} data-field={spacing}>
                    <Select label={nameOf('Sites', spacing)} multiple clearable options={SITES} defaultValue={['lincoln', 'roosevelt']} spacing={spacing} />
                </div>
            ))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        for (const spacing of SPACINGS) {
            const frame = canvasElement.querySelector(`[data-field="${spacing}"]`);
            const box = boxOf(canvasElement, 'combobox', nameOf('Sites', spacing));
            const input = box.querySelector('.plus-select-input');
            const under = () => {
                const tags = [...box.querySelectorAll('.plus-tag')].map(rect);
                return [rect(box).bottom - Math.max(...tags.map((tag) => tag.bottom)), Math.min(...tags.map((tag) => tag.top)) - rect(box).top];
            };
            let grew = 0;
            for (const width of WIDTHS) {
                frame.style.width = `${width}px`;
                const [below, above] = under();
                await near(below, above, `${spacing}, ${width} wide, the room under the tags`, 0.5);

                // With the cursor in it there is always room to type.
                input.focus({ preventScroll: true });
                await expect(rect(input).width, `${spacing}, ${width} wide, room to type`).toBeGreaterThanOrEqual(px(getComputedStyle(input).minWidth));
                if (under()[0] > above + 1) grew += 1;
                input.blur();
            }
            await expect(grew, `${spacing}: at some width the tags fill their row`).toBeGreaterThan(0);
            frame.style.width = '';
        }
    },
};

/* --------------------------------------------------- a long note runs to its edge */

const NOTE = Array.from({ length: 14 }, (_, i) => `Line ${i + 1} of a long note`).join('\n');

/** How tall each field is at rest, with a line and with more than it shows. The text's own padding never adds to it. */
const NOTES = [
    ['One row', { rows: 1 }, 80],
    ['Three rows', { rows: 3 }, 80],
    ['Six rows', { rows: 6 }, 132],
    ['Long note', { defaultValue: NOTE }, 234],
    ['Read only', { defaultValue: NOTE, readOnly: true }, 234],
    ['Edited in place', { defaultValue: NOTE, appearance: 'subtle' }, 234],
];

/** A note past its limit scrolls up to the box's edge, and the box keeps its height. */
export const LongNote = {
    render: () => (
        <div style={stack}>
            {SPACINGS.map((spacing) => NOTES.map(([label, props]) => (
                <TextArea key={label + spacing} label={nameOf(label, spacing)} spacing={spacing} {...props} />
            )))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        for (const spacing of SPACINGS) {
            for (const [label, , height] of NOTES) {
                const name = nameOf(label, spacing);
                const area = within(canvasElement).getByRole('textbox', { name });
                const box = area.closest('.plus-field');
                await expect(Math.round(rect(box).height), `${name}, height`).toBe(height);

                // What scrolls reaches the border on both ends.
                const edge = px(getComputedStyle(box).borderTopWidth);
                await near(rect(area).top - rect(box).top, edge, `${name}, the text's top edge`);
                await near(rect(box).bottom - rect(area).bottom, edge, `${name}, the text's bottom edge`);
                // The first line starts where it did: as far from the top as from the side.
                await near(px(getComputedStyle(area).paddingTop) + edge, tokenLength(canvasElement, '--pad-x-md'), `${name}, above the first line`);
            }
        }
    },
};

/** With a button inside the field, the words stop above its row, and the field keeps its height. */
export const LongNoteUnderAButton = {
    render: () => (
        <div style={stack}>
            <AiNoteCleanup label="Session note" defaultValue={NOTE} onTidy={() => {}} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const area = within(canvasElement).getByRole('textbox');
        const box = area.closest('.plus-field');
        await near(rect(box).bottom - rect(area).bottom, tokenLength(canvasElement, '--control-md') + px(getComputedStyle(box).borderBottomWidth), 'the room under the words');
        await expect(Math.round(rect(box).height)).toBe(255);
    },
};

/* --------------------------------------------- the box around Confirm and Cancel */

/** The box is 8 under the field, clear of its focus ring, with corners rounder than its buttons'. */
export const ConfirmAndCancel = {
    render: () => (
        <div style={{ ...stack, gap: '64px' /* demo frame: room for the buttons */ }}>
            {SPACINGS.map((spacing) => (
                <InlineEditableTextfield key={spacing} label={nameOf('Preferred name', spacing)} defaultValue="Ada" spacing={spacing} keepEditViewOpenOnBlur />
            ))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        for (const spacing of SPACINGS) {
            const name = nameOf('Preferred name', spacing);
            await userEvent.click(within(canvasElement).getByRole('button', { name: `${name} Ada` }));
            const box = boxOf(canvasElement, 'textbox', name);
            const actions = box.closest('.plus-inline-edit').querySelector('.plus-inline-edit__actions');
            const [button] = actions.querySelectorAll('button');
            const pad = px(getComputedStyle(actions).paddingTop);
            const corner = (el) => px(getComputedStyle(el).borderTopLeftRadius);
            await near(rect(actions).top - rect(box).bottom, tokenLength(canvasElement, '--stack-md'), `${spacing}, under the field`);
            await expect(corner(actions), `${spacing}, the box's corner`).toBe(spacing === 'compact' ? corner(button) + pad : tokenLength(canvasElement, '--popup-radius'));
            await expect(corner(actions), `${spacing}, rounder than the button by the padding or more`).toBeGreaterThanOrEqual(corner(button) + pad);
        }
    },
};

/* ------------------------------------------------- a switch stays put while it saves */

const SavingRow = ({ size }) => {
    const [saving, setSaving] = useState(false);
    return (
        <SettingRow
            label={`Auto-record sessions, ${size}`}
            description="Start cloud recording automatically when a video session opens."
            control={<Switch size={size} defaultChecked isLoading={saving} onCheckedChange={() => setSaving(true)} />}
        />
    );
};

/** Pressed in a setting row, a switch does not move; the spinner shows before it. */
export const SwitchSaving = {
    render: () => (
        <div style={{ ...stack, width: '100%' }}>
            {[16, 20].map((size) => <SavingRow key={size} size={size} />)}
        </div>
    ),
    play: async ({ canvasElement }) => {
        for (const size of [16, 20]) {
            const control = within(canvasElement).getByRole('switch', { name: `Auto-record sessions, ${size}` });
            const before = rect(control);
            await userEvent.click(control);
            const spinner = await waitFor(() => {
                const found = control.parentElement.querySelector('.plus-switch-spinner');
                expect(found).not.toBeNull();
                return found;
            });
            await near(rect(control).left, before.left, `${size}, the switch while it saves`);
            await near(rect(control).top, before.top, `${size}, the switch while it saves, down`);
            // The spinner turns, and a turning box measures wider than it is laid out: take its middle and its own width.
            const spinnerEnd = (rect(spinner).left + rect(spinner).right) / 2 + parseFloat(getComputedStyle(spinner).width) / 2;
            await near(rect(control).left - spinnerEnd, tokenLength(canvasElement, '--stack-md'), `${size}, spinner to switch`);
            await near(middle(spinner), middle(control), `${size}, one middle line`);
        }
    },
};

/* ------------------------------------------------------ the filter menu on a phone */

const CATEGORIES = [
    { value: 'status', label: 'Status', options: ['Upcoming', 'Completed', 'Canceled'] },
    { value: 'site', label: 'Site', options: ['Lincoln Middle', 'North High', 'Riverside Academy'] },
    { value: 'format', label: 'Format', options: ['Online', 'In person'] },
];

const FilterBar = ({ count }) => (
    <div style={{ display: 'flex', justifyContent: 'flex-end', minHeight: '480px' /* demo frame */, paddingInlineEnd: '48px' /* demo frame */ }}>
        <FilterMenu label="Filters" categories={CATEGORIES.slice(0, count)} defaultOpen placement="bottom-end" />
    </div>
);

const fitsTheScreen = async ({ canvasElement }) => {
    const doc = canvasElement.ownerDocument;
    for (const width of [375, 320]) {
        await withTestViewport(width, 812, async () => {
            const menu = await waitFor(() => {
                const found = doc.querySelector('.plus-filter-menu');
                expect(found).not.toBeNull();
                return found;
            });
            const wide = doc.documentElement.clientWidth;
            await waitFor(() => {
                expect(rect(menu).left, `${width}, the start`).toBeGreaterThanOrEqual(8 - NEAR);
                expect(wide - rect(menu).right, `${width}, the end`).toBeGreaterThanOrEqual(8 - NEAR);
            });
            const inside = rect(menu).right - px(getComputedStyle(menu).paddingRight) + 0.5;
            for (const part of menu.querySelectorAll('.plus-filter-menu__category, .plus-filter-menu__footer button')) {
                await expect(rect(part).right, `${width}, ${part.textContent}`).toBeLessThanOrEqual(inside);
            }
            const list = menu.querySelector('.plus-filter-menu__categories');
            await expect(list.scrollWidth, `${width}, nothing scrolls sideways`).toBeLessThanOrEqual(list.clientWidth);
        });
    }
};

/** Three categories fit the screen, 8 from both sides; their names wrap. */
export const FilterMenuOnAPhone = { render: () => <FilterBar count={3} />, play: fitsTheScreen };

export const FilterMenuOnAPhoneTwo = { render: () => <FilterBar count={2} />, play: fitsTheScreen };

/* --------------------------------------------------------------- the drag handle */

const TOPICS = [
    { value: 'judgment', label: 'Design judgment' },
    { value: 'recall', label: 'Decision recall', color: 'blue' },
    { value: 'coordination', label: 'Dev coordination', color: 'teal' },
];

/** A row's handle and its tag share one middle line, and the handle is one size and in one place on every row. */
export const DragHandle = {
    render: () => (
        <div style={{ ...stack, minHeight: '280px' /* demo frame */ }}>
            <TagInput label="Topics" options={TOPICS} onReorder={() => {}} onRename={() => {}} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const doc = canvasElement.ownerDocument;
        await expect(await iconFonts(doc), 'the icon fonts load').toBe(true);
        await userEvent.click(within(canvasElement).getByRole('combobox', { name: 'Topics' }));
        const list = await within(doc.body).findByRole('listbox', { name: 'Topics options' });
        const rows = within(list).getAllByRole('option');

        const check = async (row, icon, what) => {
            const tag = row.querySelector('.plus-tag');
            const off = inkInBox(icon, tag);
            // Every icon at 12 is drawn up to half a pixel high in its square, so the square is held to the line.
            await near(middle(icon), middle(tag), `${what}, handle to tag, down`);
            await near(off.y, 0, `${what}, the drawn handle to the tag, down`, 0.51); // half a pixel, as measured at 1/1024
            await near(middle(tag), middle(row), `${what}, tag in its row`);
            await expect(px(getComputedStyle(icon).fontSize), `${what}, handle size`).toBe(tokenLength(canvasElement, '--icon-sm'));
            // 12 before the handle, 8 for it and 8 after it. Some systems round the drawing's 7.5 up to 8, which moves its middle.
            await near(rect(tag).left - rect(row).left, 28, `${what}, where the tag starts`);
            await near(off.x + (rect(tag).left + rect(tag).right) / 2 - rect(row).left, 16, `${what}, the middle of the handle`, 0.5);
        };

        await inEveryColorMode(async (mode) => {
            for (const row of rows) {
                await userEvent.hover(row);
                const name = row.textContent;
                const grip = await within(doc.body).findByRole('button', { name: `Reorder ${name}` });
                await check(row, grip.querySelector('i'), `${name}, pointed at (${mode})`);
                for (const other of rows.filter((el) => el !== row)) {
                    await check(other, other.querySelector('.plus-tag-input__grip-mark'), `${other.textContent}, at rest (${mode})`);
                }
            }
        });
    },
};

/** Where words come before the tag, the space between them stays. */
export const CreateRow = {
    render: () => (
        <div style={{ ...stack, minHeight: '280px' /* demo frame */ }}>
            <TagInput label="Topics" options={TOPICS} onCreateOption={() => {}} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const doc = canvasElement.ownerDocument;
        await userEvent.type(within(canvasElement).getByRole('combobox', { name: 'Topics' }), 'Facilitation');
        const row = await within(doc.body).findByRole('option', { name: /Create/ });
        const verb = row.querySelector('.plus-option-row-create-verb');
        await expect(rect(row.querySelector('.plus-tag')).left - rect(verb).right, 'the space after Create').toBeGreaterThan(2);
    },
};

/** A menu's notes start where its options do (#4260, 29e). */
const notesInLine = (render, name, note) => ({
    render,
    play: async ({ canvasElement }) => {
        const doc = canvasElement.ownerDocument;
        await userEvent.click(within(canvasElement).getByRole('combobox', { name }));
        const list = await within(doc.body).findByRole('listbox');
        const said = (await within(doc.body).findAllByText(note, { selector: '.plus-listbox-message, .plus-listbox-message *, .plus-select-hint, .plus-tag-input__hint' }))[0];
        const startOf = (el) => {
            const range = doc.createRange();
            range.selectNodeContents(el);
            return range.getBoundingClientRect().left;
        };
        const option = within(list).getAllByRole('option')[0];
        const inset = rect(option).left + px(getComputedStyle(option).paddingLeft);
        await near(startOf(said), inset, `"${note}" starts where the options do`);
        // Closed again: the check after a story reads an open list at its limit as a page fault.
        await userEvent.keyboard('{Escape}');
    },
});

export const TagInputNoteInLine = notesInLine(
    () => <div style={{ ...stack, minHeight: '280px' /* demo frame */ }}><TagInput label="Topics" options={TOPICS} maxTags={2} /></div>,
    'Topics',
    'Select an option or create one',
);

export const SelectNoteInLine = notesInLine(
    () => <div style={{ ...stack, minHeight: '280px' /* demo frame */ }}><Select label="Schools" options={['Lincoln Middle', 'Westview K-8']} multiple maxSelections={1} value={['Lincoln Middle']} onValueChange={() => {}} /></div>,
    'Schools',
    'You can pick up to 1',
);
