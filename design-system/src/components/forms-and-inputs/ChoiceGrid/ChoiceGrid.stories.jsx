import React, { useEffect, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { withForcedPseudo } from '@/storybook-docs/lib/force-pseudo.js';
import { pressAt, pressKey, wheelAt } from '@/storybook-docs/lib/test-viewport.js';
import { px, tokenColor, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import ChoiceGrid from './ChoiceGrid';
import { LONG_TOPIC, expectNoSilentClip, expectInsideWell } from '../../_internal/overflowPlays';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import { groupArgTypes } from '@/lib/propGroups.js';

export default {
    title: 'Components/Forms and inputs/Radio/Choice grid',
    component: ChoiceGrid,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Choice Grid component for making selections in a grid format. Supports both radio buttons (single selection per row) and checkboxes (multiple selections per row).',
            },
        },
    },
    argTypes: groupArgTypes(ChoiceGrid, {
        children: {
            storyOnly: true,
            table: { disable: true },
        },
        onClick: {
            storyOnly: true,
            table: { disable: true },
        },
        style: { table: { disable: true } },
        type: {
            control: 'select',
            options: ['radio', 'checkbox'],
            description: 'Type of selection: radio (single) or checkbox (multiple)',
            table: { category: 'Content' },
        },
        rows: {
            table: { disable: true, category: 'Development' },
        },
        columns: {
            table: { disable: true, category: 'Development' },
        },
        rowCount: {
            storyOnly: true,
            control: { type: 'range', min: 1, max: 4, step: 1 },
            description: 'Number of rows in the demo grid',
            table: { category: 'Content' },
        },
        columnCount: {
            storyOnly: true,
            control: { type: 'range', min: 2, max: 4, step: 1 },
            description: 'Number of columns in the demo grid',
            table: { category: 'Content' },
        },
        disabled: {
            control: 'boolean',
            description: 'Disable the choice grid',
            table: { category: 'Behavior' },
        },
        size: {
            control: 'select',
            options: [12, 14, 16],
            description: 'Option-label font size in px, and the control width that goes with it. Unset keeps the default rendering.',
            table: { category: 'Design' },
        },
    }),
};

const columns = [
    { id: 'col-1', label: 'Morning' },
    { id: 'col-2', label: 'Midday' },
    { id: 'col-3', label: 'Afternoon' },
    { id: 'col-4', label: 'Evening' },
];

const singleRow = [{ id: 'row-1', label: 'Monday' }];

const interactiveRows = [
    { id: 'row-1', label: 'Monday' },
    { id: 'row-2', label: 'Tuesday' },
    { id: 'row-3', label: 'Wednesday' },
    { id: 'row-4', label: 'Thursday' },
];

const overviewColumns = columns.slice(0, 3);

export const Overview = () => {
    const [radioValues, setRadioValues] = useState({ 'row-1': 'col-2' });

    return (
        <div style={{ maxWidth: '864px' /* demo frame */ }}>
            <ChoiceGrid
                id="choice-grid-overview"
                name="choice-grid-overview"
                type="radio"
                rows={singleRow}
                columns={overviewColumns}
                value={radioValues}
                onValueChange={setRadioValues}
            />
        </div>
    );
};
Overview.parameters = {
    docs: {
        source: { language: 'jsx', code: webAppSourceSnippets.formChoiceGrid }
    }
};

export const Variants = () => {
    const [radioValues, setRadioValues] = useState({ 'row-1': 'col-2' });
    const [checkboxValues, setCheckboxValues] = useState({
        'row-1': { 'col-1': true, 'col-3': true },
    });

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)', maxWidth: '864px' /* demo frame */ }}>
            <div>
                <span style={{ display: 'block', marginBottom: 'var(--stack-md)', ...typeStyle('body-default'), color: 'var(--ds-text-subtle)' }}>Radio (one per row)</span>
                <ChoiceGrid
                    id="choice-grid-radio"
                    name="choice-grid-radio"
                    type="radio"
                    rows={singleRow}
                    columns={columns}
                    value={radioValues}
                    onValueChange={setRadioValues}
                />
            </div>
            <div>
                <span style={{ display: 'block', marginBottom: 'var(--stack-md)', ...typeStyle('body-default'), color: 'var(--ds-text-subtle)' }}>Checkbox (multiple per row)</span>
                <ChoiceGrid
                    id="choice-grid-checkbox"
                    name="choice-grid-checkbox"
                    type="checkbox"
                    rows={singleRow}
                    columns={columns}
                    value={checkboxValues}
                    onValueChange={setCheckboxValues}
                />
            </div>
        </div>
    );
};

export const Layout = () => (
    <div style={{ maxWidth: '864px' /* demo frame */ }}>
        <p className="body-default" style={{ color: 'var(--ds-text-subtle)', marginBottom: 'var(--stack-xl)' }}>
            Multiple rows share the same columns; each row tracks its own selection.
        </p>
        <ChoiceGrid
            id="choice-grid-multiple-rows"
            name="choice-grid-multiple-rows"
            type="radio"
            rows={[
                { id: 'row-1', label: 'Monday' },
                { id: 'row-2', label: 'Tuesday' },
                { id: 'row-3', label: 'Wednesday' },
            ]}
            columns={columns}
            value={{
                'row-1': 'col-1',
                'row-2': 'col-3',
                'row-3': 'col-2',
            }}
            onValueChange={() => {}}
        />
    </div>
);

/** `size` sets the option-label font and the control width that goes with it. */
export const Size = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)', maxWidth: '864px' /* demo frame */ }}>
        {[12, 14, 16].map((size) => (
            <div key={size}>
                <span style={{ display: 'block', marginBottom: 'var(--stack-md)', ...typeStyle('body-default'), color: 'var(--ds-text-subtle)' }}>{size}</span>
                <ChoiceGrid
                    id={`choice-grid-size-${size}`}
                    name={`choice-grid-size-${size}`}
                    type="radio"
                    rows={singleRow}
                    columns={overviewColumns}
                    value={{ 'row-1': 'col-2' }}
                    size={size}
                    onValueChange={() => {}}
                />
            </div>
        ))}
    </div>
);
Size.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const wrappers = canvas.getAllByRole('radio', { name: 'Monday Midday' })
        .map((radio) => radio.closest('.plus-choice-grid-wrapper'));
    await expect(wrappers.map((w) => w.getAttribute('data-size'))).toEqual(['12', '14', '16']);
};

export const InteractionStates = () => (
    <div style={{ maxWidth: '864px' /* demo frame */ }}>
        <ChoiceGrid
            id="choice-grid-disabled"
            name="choice-grid-disabled"
            type="radio"
            rows={singleRow}
            columns={columns}
            value={{ 'row-1': 'col-2' }}
            disabled
        />
    </div>
);

/**
 * Two grids with no `id` or `name`. Each gets its own ids and radio names, so
 * answering a row in one leaves the other alone.
 */
export const TwoGridsWithoutIds = () => {
    const [first, setFirst] = useState({});
    const [second, setSecond] = useState({});
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)', maxWidth: '864px' /* demo frame */ }}>
            <ChoiceGrid
                type="radio"
                rows={singleRow}
                columns={overviewColumns}
                value={first}
                onValueChange={setFirst}
            />
            <ChoiceGrid
                type="radio"
                rows={singleRow}
                columns={overviewColumns}
                value={second}
                onValueChange={setSecond}
            />
        </div>
    );
};
TwoGridsWithoutIds.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const radios = canvas.getAllByRole('radio', { name: 'Monday Morning' });
    await expect(radios).toHaveLength(2);
    await expect(radios[0].id).not.toBe(radios[1].id);
    await expect(radios[0].nextElementSibling.name).not.toBe(radios[1].nextElementSibling.name);

    await userEvent.click(radios[0]);
    await userEvent.click(radios[1]);
    await expect(radios[0].nextElementSibling.checked).toBe(true);
    await expect(radios[1].nextElementSibling.checked).toBe(true);
};

/** Read-only: the answers show, and clicking a cell does not change them. */
export const ReadOnly = () => (
    <div style={{ maxWidth: '864px' /* demo frame */ }}>
        <ChoiceGrid
            id="choice-grid-readonly"
            type="checkbox"
            rows={singleRow}
            columns={overviewColumns}
            value={{ 'row-1': { 'col-1': true } }}
            readOnly
            onValueChange={() => {
                throw new Error('a read-only grid reported a change');
            }}
        />
    </div>
);
ReadOnly.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const cell = canvas.getByRole('checkbox', { name: 'Monday Midday' });
    await expect(cell.getAttribute('aria-readonly')).toBe('true');
    await userEvent.click(cell);
    await expect(cell.nextElementSibling.checked).toBe(false);
};

export const Interactive = (args) => {
    const [radioValues, setRadioValues] = useState(args.type === 'radio' ? { 'row-1': 'col-1' } : {});
    const [checkboxValues, setCheckboxValues] = useState(
        args.type === 'checkbox' ? { 'row-1': { 'col-1': false } } : {},
    );

    useEffect(() => {
        setRadioValues(args.type === 'radio' ? { 'row-1': 'col-1' } : {});
        setCheckboxValues(args.type === 'checkbox' ? { 'row-1': { 'col-1': false } } : {});
    }, [args.type, args.rowCount, args.columnCount]);

    const rows = interactiveRows.slice(0, args.rowCount || 1);
    const cols = columns.slice(0, args.columnCount || columns.length);

    return (
        <div style={{ maxWidth: '864px' /* demo frame */ }}>
            <ChoiceGrid
                id="choice-grid-interactive"
                name="choice-grid-interactive"
                type={args.type}
                rows={rows}
                columns={cols}
                value={args.type === 'radio' ? radioValues : checkboxValues}
                disabled={args.disabled}
                onValueChange={
                    args.type === 'radio'
                        ? setRadioValues
                        : setCheckboxValues
                }
            />
        </div>
    );
};

Interactive.args = {
    type: 'radio',
    rowCount: singleRow.length,
    columnCount: columns.length,
    disabled: false,
};

/** A radio row shares one real ui-sdk group, so the arrow keys roam the whole row, same as the native `name`-grouped inputs it replaces. */
export const Keyboard = () => {
    const [radioValues, setRadioValues] = useState({ 'row-1': 'col-1' });

    return (
        <div style={{ maxWidth: '864px' /* demo frame */ }}>
            <ChoiceGrid
                id="choice-grid-keyboard"
                name="choice-grid-keyboard"
                type="radio"
                rows={singleRow}
                columns={overviewColumns}
                value={radioValues}
                onValueChange={setRadioValues}
            />
        </div>
    );
};
Keyboard.parameters = { docs: { disable: true } };
Keyboard.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const radios = canvas.getAllByRole('radio');

    radios[0].focus();
    await expect(radios[0]).toHaveFocus();

    await userEvent.keyboard('{ArrowRight}');
    await expect(radios[1]).toHaveFocus();
    await expect(radios[1]).toHaveAttribute('aria-checked', 'true');

    await userEvent.keyboard('{ArrowRight}');
    await expect(radios[2]).toHaveFocus();
    await expect(radios[2]).toHaveAttribute('aria-checked', 'true');

    await userEvent.keyboard('{ArrowLeft}');
    await expect(radios[1]).toHaveFocus();
};

/** One story per state, for the Examples tab. */
const frame = { maxWidth: '864px' /* demo frame */ };
const cell = (canvasElement, name, role = 'radio') => within(canvasElement).getByRole(role, { name });

export const Unselected = {
    render: () => (
        <div style={frame}>
            <ChoiceGrid id="cg-ex-off" type="radio" rows={singleRow} columns={overviewColumns} value={{}} onValueChange={() => {}} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        await expect(cell(canvasElement, 'Monday Midday')).toHaveAttribute('aria-checked', 'false');
    },
};

export const Selected = {
    render: () => (
        <div style={frame}>
            <ChoiceGrid id="cg-ex-on" type="radio" rows={singleRow} columns={overviewColumns} value={{ 'row-1': 'col-2' }} onValueChange={() => {}} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const el = cell(canvasElement, 'Monday Midday');
        await expect(el).toHaveAttribute('aria-checked', 'true');
        await expect(getComputedStyle(el).borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-selected'));
    },
};

export const Hovered = {
    render: () => (
        <div style={frame}>
            <ChoiceGrid id="cg-ex-hover" type="radio" rows={singleRow} columns={overviewColumns} value={{}} onValueChange={() => {}} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const el = cell(canvasElement, 'Monday Morning');
        el.style.transition = 'none';
        const border = withForcedPseudo(el, ':hover', () => getComputedStyle(el).borderTopColor);
        await expect(border).toBe(tokenColor(canvasElement, '--ds-border-brand'));
    },
};

export const Focused = {
    render: () => (
        <div style={frame}>
            <ChoiceGrid id="cg-ex-focus" type="checkbox" rows={singleRow} columns={overviewColumns} value={{ 'row-1': { 'col-1': true } }} onValueChange={() => {}} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const el = cell(canvasElement, 'Monday Morning', 'checkbox');
        el.style.transition = 'none';
        el.focus({ focusVisible: true });
        const style = getComputedStyle(el);
        await waitFor(() => expect(style.outlineStyle).toBe('solid'));
        await expect(px(style.outlineWidth)).toBe(2);
        await expect(style.outlineColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));
        el.blur();
    },
};

export const Disabled = {
    render: () => (
        <div style={frame}>
            <ChoiceGrid id="cg-ex-disabled" type="radio" rows={singleRow} columns={overviewColumns} value={{ 'row-1': 'col-2' }} disabled />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const el = cell(canvasElement, 'Monday Morning');
        await expect(el).toHaveAttribute('data-disabled');
        await expect(getComputedStyle(el).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-disabled'));
    },
};

const radiusOf = (root, selector) => getComputedStyle(root.querySelector(selector)).borderTopLeftRadius;
Overview.play = async ({ canvasElement }) => {
    await expect(radiusOf(canvasElement, '.plus-choice-grid-table'), 'Choice grid radius is 12').toBe('12px');
    const table = canvasElement.querySelector('.plus-choice-grid-table');
    const corner = canvasElement.querySelector('.plus-choice-grid-row-header');
    const column = canvasElement.querySelector('.plus-choice-grid-column-header');
    const rowLabel = canvasElement.querySelector('.plus-choice-grid-row-label');
    const bodyCell = canvasElement.querySelector('.plus-choice-grid-cell');
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        const sunken = token('--ds-surface-sunken');
        await expect(getComputedStyle(column).backgroundColor, `${mode}: column header takes the sunken fill`).toBe(sunken);
        await expect(getComputedStyle(corner).backgroundColor, `${mode}: corner cell matches a column header`).toBe(getComputedStyle(column).backgroundColor);
        await expect(getComputedStyle(table).backgroundColor, `${mode}: table takes the sunken fill`).toBe(sunken);
        await expect(getComputedStyle(rowLabel).backgroundColor, `${mode}: row label takes the sunken fill`).toBe(sunken);
        await expect(getComputedStyle(bodyCell).backgroundColor, `${mode}: body cell takes the sunken fill`).toBe(sunken);
    });
};

/** Wrap: a row label longer than its column takes more lines and keeps a readable width; columns that cannot fit scroll inside the grid, never the page. */
export const Overflow = {
    render: () => (
        <div style={{ width: '360px' /* demo frame */ }}>
            <ChoiceGrid
                id="cg-overflow"
                type="radio"
                rows={[{ id: 'row-1', label: LONG_TOPIC }, { id: 'row-2', label: 'Monday' }]}
                columns={columns}
                value={{}}
                onValueChange={() => {}}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const wrapper = canvasElement.querySelector('.plus-choice-grid-wrapper');
        await expectNoSilentClip(canvasElement);
        await expectInsideWell(wrapper, canvasElement.firstElementChild);
        const label = [...canvasElement.querySelectorAll('.plus-choice-grid-row-label')].find((el) => el.textContent.includes(LONG_TOPIC));
        await expect(label).toBeTruthy();
        const short = [...canvasElement.querySelectorAll('.plus-choice-grid-row-label')].find((el) => el.textContent.includes('Monday'));
        await expect(label.getBoundingClientRect().height).toBeGreaterThan(short.getBoundingClientRect().height);
        await expect(Math.round(label.getBoundingClientRect().width), 'a long label keeps a readable width').toBe(tokenLength(label, '--table-fill-cell-min-width'));
        await expect(canvasElement.querySelectorAll('input[type=radio]')).toHaveLength(8);
    },
};

/** Short row labels in a phone-width grid stay whole and take no more room than they need, so columns that fit do not scroll. */
export const ShortLabelsStayWhole = {
    parameters: { docs: { disable: true } },
    render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)', width: '343px' /* demo frame */ }}>
            <ChoiceGrid id="cg-short-fits" type="radio" rows={singleRow} columns={overviewColumns} value={{}} onValueChange={() => {}} />
            <ChoiceGrid id="cg-short-scrolls" type="radio" rows={interactiveRows} columns={columns} value={{}} onValueChange={() => {}} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const [fits, scrolls] = canvasElement.querySelectorAll('.plus-choice-grid-wrapper');
        await expect(fits.scrollWidth, 'three columns fit without scrolling').toBe(fits.clientWidth);
        await expect(scrolls.scrollWidth, 'four columns scroll inside the grid').toBeGreaterThan(scrolls.clientWidth);
        for (const label of canvasElement.querySelectorAll('.plus-choice-grid-row-label')) {
            const text = document.createRange();
            text.selectNodeContents(label);
            await expect(text.getBoundingClientRect().height, `${label.textContent} stays on one line`).toBeLessThan(2 * px(getComputedStyle(label).lineHeight));
        }
    },
};

/** Columns past the edge: the end fades while more of them lie past it, as a scrolling Tabs strip does, and is clear at the last one. */
export const EndFadesWhileMoreLiesPast = {
    parameters: { docs: { disable: true } },
    render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)', width: '343px' /* demo frame */ }}>
            <ChoiceGrid id="cg-fade-scrolls" type="radio" rows={singleRow} columns={columns} value={{}} onValueChange={() => {}} />
            <ChoiceGrid id="cg-fade-fits" type="radio" rows={singleRow} columns={overviewColumns} value={{}} onValueChange={() => {}} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const [scrolls, fits] = canvasElement.querySelectorAll('.plus-choice-grid-wrapper');
        const mask = (el) => getComputedStyle(el).maskImage;
        await waitFor(() => expect(mask(scrolls), 'the end fades').toContain('linear-gradient'));
        await expect(mask(fits), 'a grid that fits has no fade').toBe('none');

        // The keyboard reaches the last choice, clear of the edge and the fade.
        const radios = within(scrolls).getAllByRole('radio');
        radios[0].focus();
        await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
        const last = radios[radios.length - 1];
        await expect(last).toHaveFocus();
        await waitFor(() => expect(last.getBoundingClientRect().right).toBeLessThanOrEqual(scrolls.getBoundingClientRect().right));
        scrolls.scrollLeft = scrolls.scrollWidth;
        await waitFor(() => expect(mask(scrolls), 'at the end, no fade').toBe('none'));

        // A narrower grid measures again.
        fits.parentElement.style.width = '280px';
        await waitFor(() => expect(mask(fits), 'now its columns run past the edge').toContain('linear-gradient'));
    },
};

/** Disabled, wider than its place: a wheel and the arrow keys scroll it to the last choice, and a press on a choice changes nothing. */
export const DisabledScrolls = {
    parameters: { docs: { disable: true } },
    render: function DisabledScrollsGrid() {
        const [values, setValues] = useState({ 'row-1': 'col-4' });
        return (
            <div style={{ width: '343px' /* demo frame */ }}>
                <ChoiceGrid id="cg-disabled-scrolls" type="radio" rows={singleRow} columns={columns} value={values} onValueChange={setValues} disabled />
            </div>
        );
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const area = await canvas.findByRole('group', { name: 'Choice grid' });
        const midday = canvas.getByRole('radio', { name: 'Monday Midday' });
        const picked = canvas.getByRole('radio', { name: 'Monday Evening' });
        const middle = (el) => {
            const box = el.getBoundingClientRect();
            return [box.left + box.width / 2, box.top + box.height / 2];
        };
        const atEnd = () => expect(area.scrollLeft + area.clientWidth).toBeGreaterThanOrEqual(area.scrollWidth - 1);

        // Over a choice, which lets the wheel through to the area behind it.
        if (!await wheelAt(...middle(midday), 1000, 0)) return;
        await waitFor(atEnd);
        await expect(picked.getBoundingClientRect().right).toBeLessThanOrEqual(area.getBoundingClientRect().right);

        area.scrollLeft = 0;
        area.focus({ focusVisible: true });
        await expect(getComputedStyle(area).outlineColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));
        await expect(getComputedStyle(area).maskImage, 'the fade does not cut the ring').toBe('none');
        await pressKey('ArrowRight');
        await waitFor(() => expect(area.scrollLeft).toBeGreaterThan(0));

        area.scrollLeft = 0;
        await pressAt(...middle(midday));
        await expect(midday).toHaveAttribute('aria-checked', 'false');
        await expect(picked).toHaveAttribute('aria-checked', 'true');
        area.blur();
    },
};

const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

// What a sighted person loses a focused choice under: a row label and the fade beside it, or the end fade.
const expectChoiceClear = async (wrapper, control, where) => {
    await frames();
    const style = getComputedStyle(control);
    await expect(style.outlineStyle, `${where}: the ring shows`).toBe('solid');
    const ring = px(style.outlineWidth) + px(style.outlineOffset);
    const fade = px(getComputedStyle(wrapper.querySelector('.plus-choice-grid-row-label'), '::after').width) || 0;
    const box = control.getBoundingClientRect();
    const area = wrapper.getBoundingClientRect();
    const labelCell = control.closest('tr').querySelector('.plus-choice-grid-row-label');
    const label = labelCell.getBoundingClientRect();
    const stays = getComputedStyle(labelCell).position === 'sticky';
    // Labels that scroll away with the choices cover none of them.
    const start = stays ? label.right + (wrapper.scrollLeft > 1 ? fade : 0) : area.left;
    const endFade = wrapper.hasAttribute('data-overflow-end') ? tokenLength(wrapper, '--inline-3xl') : 0;
    if (stays) await expect(label.left, `${where}: the row label is at the start edge`).toBeCloseTo(area.left, 0);
    await expect(box.left - ring, `${where}: clear of the label`).toBeGreaterThanOrEqual(start - 0.5);
    await expect(box.right + ring, `${where}: clear of the end`).toBeLessThanOrEqual(area.right - endFade + 0.5);
    const onTop = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    await expect(control.contains(onTop), `${where}: a pointer reaches it, not ${onTop?.className}`).toBe(true);
};

// Every choice by real keys, forward and back.
const walk = async (wrapper, type, rows, columnCount, width) => {
    const controls = [...wrapper.querySelectorAll('.plus-choice-grid-cell [role]')];
    // A checkbox is a tab stop of its own; a radio row is one, and the arrows move along it.
    const steps = [];
    for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columnCount; column += 1) {
            const forward = type === 'radio' && column > 0 ? 'ArrowRight' : 'Tab';
            steps.push([forward, row * columnCount + column]);
        }
    }
    const visit = async (key, index) => {
        await pressKey(key);
        await expect(document.activeElement, `${width}px ${type}: ${key} reaches choice ${index}`).toBe(controls[index]);
        await expectChoiceClear(wrapper, controls[index], `${width}px ${type} ${controls[index].getAttribute('aria-labelledby')} by ${key}`);
    };
    wrapper.scrollLeft = 0;
    for (const [key, index] of steps) await visit(key, index);
    if (type === 'checkbox') {
        for (let index = controls.length - 2; index >= 0; index -= 1) await visit('Shift+Tab', index);
        return;
    }
    for (let row = rows - 1; row >= 0; row -= 1) {
        const first = row * columnCount;
        // Leaving the row behind, Shift+Tab lands on the row's selected choice, its last.
        if (row < rows - 1) await visit('Shift+Tab', first + columnCount - 1);
        for (let index = first + columnCount - 2; index >= first; index -= 1) await visit('ArrowLeft', index);
    }
};

const longRows = [{ id: 'row-1', label: LONG_TOPIC }, ...interactiveRows.slice(1, 3)];

// A small phone, a 375 phone's well, and the last width at which the columns still run past the edge.
const walkScrollingWidths = async (canvasElement, type) => {
    if (!await pressKey('Shift')) return;
    const frame = canvasElement.firstElementChild;
    const wrapper = canvasElement.querySelector('.plus-choice-grid-wrapper');
    const label = wrapper.querySelector('.plus-choice-grid-row-label');
    frame.style.width = '240px';
    await frames();
    for (const width of [240, 343, wrapper.scrollWidth - 1]) {
        frame.style.width = `${width}px`;
        await frames();
        await expect(getComputedStyle(label).position, `${width}px: the row labels stay`).toBe('sticky');
        // Tab starts just before the first choice.
        wrapper.setAttribute('tabindex', '-1');
        wrapper.focus({ preventScroll: true });
        await walk(wrapper, type, longRows.length, columns.length, width);
        wrapper.removeAttribute('tabindex');
        document.activeElement.blur();
    }
};

const scrollingGrid = (type) => ({
    parameters: { docs: { disable: true } },
    render: function ScrollingGrid() {
        const [values, setValues] = useState({});
        return (
            <div style={{ width: '343px' /* demo frame */ }}>
                <ChoiceGrid id={`cg-stay-${type}`} type={type} rows={longRows} columns={columns} value={values} onValueChange={setValues} />
            </div>
        );
    },
    play: ({ canvasElement }) => walkScrollingWidths(canvasElement, type),
});

/** Wider than its place: a radio choice reached with the arrow keys or Tab is never under a row label or a fade. */
export const RadioChoicesClearOfRowLabels = scrollingGrid('radio');

/** The same for checkboxes, each a tab stop, forward and back. */
export const CheckboxChoicesClearOfRowLabels = scrollingGrid('checkbox');

/** Row labels that leave no room for a choice beside them scroll away with the choices, so every choice can be seen and pressed. */
const noRoomBesideLabels = (rows, widths) => ({
    parameters: { docs: { disable: true } },
    render: () => (
        <div style={{ width: '343px' /* demo frame */ }}>
            <ChoiceGrid id={`cg-no-room-${widths[0]}`} type="checkbox" rows={rows} columns={columns} value={{}} onValueChange={() => {}} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        if (!await pressKey('Shift')) return;
        const frame = canvasElement.firstElementChild;
        const wrapper = canvasElement.querySelector('.plus-choice-grid-wrapper');
        for (const width of widths) {
            frame.style.width = `${width}px`;
            await frames();
            wrapper.setAttribute('tabindex', '-1');
            wrapper.focus({ preventScroll: true });
            await walk(wrapper, 'checkbox', rows.length, columns.length, width);
            wrapper.removeAttribute('tabindex');
            document.activeElement.blur();
        }
    },
});

/** A row label of the caller's own that is as wide as the grid. */
export const WideRowLabelLeavesRoom = noRoomBesideLabels(
    [{ id: 'row-1', label: <div style={{ width: '340px' /* wider than the frame leaves room for */ }}>{LONG_TOPIC}</div> }],
    [343],
);

/** A grid narrower than its labels, both fades and a choice, as a phone's is at 200% zoom, and each width on the way there. */
export const NarrowGridLeavesRoom = noRoomBesideLabels(longRows.slice(0, 1), [156, 188, 200, 204, 208, 212, 216]);

/** Scrolled: the row labels stay, the choices fade out beside them, and a press beside a label reaches the choice. */
export const RowLabelsStayWhileChoicesScroll = {
    parameters: { docs: { disable: true } },
    render: function RowLabelsGrid() {
        const [values, setValues] = useState({});
        return (
            <div style={{ width: '343px' /* demo frame */ }}>
                <ChoiceGrid id="cg-stay-scrolled" type="radio" rows={longRows} columns={columns} value={values} onValueChange={setValues} />
            </div>
        );
    },
    play: async ({ canvasElement }) => {
        const wrapper = canvasElement.querySelector('.plus-choice-grid-wrapper');
        wrapper.scrollLeft = wrapper.scrollWidth;
        await frames();
        const area = wrapper.getBoundingClientRect();
        const cells = wrapper.querySelectorAll('.plus-choice-grid-row-header, .plus-choice-grid-row-label');
        for (const cell of cells) {
            const box = cell.getBoundingClientRect();
            await expect(box.left, 'stays at the start edge').toBeCloseTo(area.left, 0);
            await expect(getComputedStyle(cell, '::after').backgroundImage, 'the choices fade out beside it').toContain('linear-gradient');
            // It lies over the choices that went under it, the header row included.
            await expect(document.elementFromPoint(box.right - 2, box.top + box.height / 2).closest('th, td')).toBe(cell);
        }
        await expect(getComputedStyle(wrapper).borderTopLeftRadius, 'the corners stay round').toBe(`${tokenLength(wrapper, '--table-radius')}px`);
        wrapper.scrollLeft = 0;
        await frames();
        await expect(getComputedStyle(cells[1], '::after').content, 'nothing lies under it yet').toBe('none');

        // A press on the label changes nothing; a press beside it, in its fade, lands on the choice.
        const target = wrapper.querySelectorAll('.plus-choice-grid-cell [role="radio"]')[5];
        const edge = target.closest('tr').querySelector('.plus-choice-grid-row-label').getBoundingClientRect().right;
        wrapper.scrollLeft = target.getBoundingClientRect().left - edge - 2;
        await frames();
        const box = target.getBoundingClientRect();
        const before = wrapper.scrollLeft;
        if (!await pressAt(edge - 6, box.top + box.height / 2)) return;
        await expect(target).toHaveAttribute('aria-checked', 'false');
        await pressAt(box.left + 3, box.top + box.height / 2);
        await expect(target).toHaveAttribute('aria-checked', 'true');
        await expect(wrapper.scrollLeft, 'the press does not move the grid').toBe(before);
    },
};

/** A grid that fits takes none of the scrolling grid's rules. */
export const FittingGridIsUntouched = {
    parameters: { docs: { disable: true } },
    render: () => (
        <div style={{ width: '343px' /* demo frame */ }}>
            <ChoiceGrid id="cg-untouched" type="radio" rows={interactiveRows.slice(0, 2)} columns={overviewColumns} value={{}} onValueChange={() => {}} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const wrapper = canvasElement.querySelector('.plus-choice-grid-wrapper');
        const label = wrapper.querySelector('.plus-choice-grid-row-label');
        const style = () => getComputedStyle(label);
        await frames();
        await expect(style().position).toBe('static');
        await expect(getComputedStyle(wrapper).isolation).toBe('auto');
        await expect(getComputedStyle(wrapper.firstElementChild).overflow).toBe('hidden');
        // Narrower it scrolls, and the labels stay; wide again it is as it was.
        canvasElement.firstElementChild.style.width = '260px';
        await waitFor(() => expect(style().position).toBe('sticky'));
        canvasElement.firstElementChild.style.width = '343px';
        await waitFor(() => expect(style().position).toBe('static'));
    },
};

/** Disabled and wider than its place: the arrow keys scroll the choices under the labels, which stay. */
export const DisabledKeepsRowLabels = {
    parameters: { docs: { disable: true } },
    render: () => (
        <div style={{ width: '343px' /* demo frame */ }}>
            <ChoiceGrid id="cg-disabled-labels" type="radio" rows={interactiveRows} columns={columns} value={{ 'row-1': 'col-4' }} disabled />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const wrapper = canvasElement.querySelector('.plus-choice-grid-wrapper');
        await frames();
        wrapper.focus({ focusVisible: true });
        if (!await pressKey('ArrowRight')) return;
        await waitFor(() => expect(wrapper.scrollLeft).toBeGreaterThan(0));
        const label = wrapper.querySelector('.plus-choice-grid-row-label');
        const area = wrapper.getBoundingClientRect();
        await expect(label.getBoundingClientRect().left).toBeCloseTo(area.left, 0);
        // The labels stop short of the area's ring, at the start, the top and the bottom.
        const cells = [...wrapper.querySelectorAll('.plus-choice-grid-row-header, .plus-choice-grid-row-label')];
        const [corner, last] = [cells[0], cells[cells.length - 1]].map((cell) => cell.getBoundingClientRect());
        for (const [x, y] of [[area.left + 1, corner.top + corner.height / 2], [area.left + 20, area.top + 1], [area.left + 20, last.bottom - 1]]) {
            await expect(cells, `nothing covers the ring at ${x}, ${y}`).not.toContain(document.elementFromPoint(x, y).closest('td, th'));
        }
    },
};

/** Scrolled to the end, where no fade contains them: the labels stay under what a page draws over the grid. */
export const RowLabelsStayUnderThePage = {
    parameters: { docs: { disable: true } },
    render: () => (
        <div style={{ position: 'relative', width: '343px' /* demo frame */ }}>
            <ChoiceGrid id="cg-under-page" type="radio" rows={interactiveRows} columns={columns} value={{}} onValueChange={() => {}} />
            <div data-cover style={{ position: 'absolute', inset: 0 }} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const wrapper = canvasElement.querySelector('.plus-choice-grid-wrapper');
        wrapper.scrollLeft = wrapper.scrollWidth;
        await waitFor(() => expect(wrapper).not.toHaveAttribute('data-overflow-end'));
        const label = wrapper.querySelector('.plus-choice-grid-row-label');
        await expect(getComputedStyle(label).position).toBe('sticky');
        const box = label.getBoundingClientRect();
        await expect(document.elementFromPoint(box.left + 4, box.top + box.height / 2)).toHaveAttribute('data-cover');
    },
};
