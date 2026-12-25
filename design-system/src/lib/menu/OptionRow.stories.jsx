import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { px, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { CountTag, Icon } from '@/components';
import { MenuGroup, ButtonItem } from '.';
import OptionRow from './OptionRow';

/**
 * The internal option row (Figma `Dropdown list Item`). Every option list
 * draws it: Select, TagInput, the Cascader's columns and TreeSelect's levels.
 * It is not exported from the barrel; `Listbox` places it.
 */
export default {
    title: 'Components/Forms and inputs/Option row',
    component: OptionRow,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Internal part: one row with three kinds (option, create, group heading), '
                    + 'a Leading slot of up to four items, a Trailing item and a description line.',
            },
        },
    },
};

const frame = { width: 320, display: 'flex', flexDirection: 'column' };

/** Option, Create and group-heading rows, and the selected and disabled states. */
export const Kinds = () => (
    <div role="listbox" aria-label="Kinds" style={frame}>
        <div role="group" aria-labelledby="or-kinds-heading">
            <OptionRow kind="group" id="or-kinds-heading" label="Recent" />
            <OptionRow label="Lincoln Middle" />
            <OptionRow label="North High" selected />
            <OptionRow label="South High" highlighted />
            <OptionRow label="Physics" disabled />
        </div>
        <OptionRow kind="create" label="Music" />
    </div>
);

Kinds.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const rows = canvas.getAllByRole('option');
    // Every row fills the list's width, so the highlight spans the whole row.
    const listWidth = canvas.getByRole('listbox').getBoundingClientRect().width;
    for (const row of rows) {
        await expect(Math.round(row.getBoundingClientRect().width)).toBe(Math.round(listWidth));
    }
    await expect(canvas.getByRole('option', { name: 'Create Music' })).toBeInTheDocument();

    // A disabled row changes color; it does not fade.
    const disabled = canvas.getByRole('option', { name: 'Physics' });
    await expect(getComputedStyle(disabled).opacity, 'no fade').toBe('1');
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(getComputedStyle(disabled).color, `${mode}: disabled row text`).toBe(token('--ds-text-disabled'));
    });
};

/** A default row is 32 high and a compact row 24, matching the field each belongs to. */
export const Spacing = () => (
    <div role="listbox" aria-label="Spacing" style={frame}>
        <OptionRow label="Default row" />
        <OptionRow label="Compact row" spacing="compact" />
    </div>
);

Spacing.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('option', { name: 'Default row' }).getBoundingClientRect().height).toBe(32);
    await expect(canvas.getByRole('option', { name: 'Compact row' }).getBoundingClientRect().height).toBe(24);
};

/**
 * What the Leading slot takes: tree indent and caret, a checkbox (including
 * partly checked), a radio, an icon or a drag handle. Trailing takes a Count,
 * a chevron or a "…".
 */
export const LeadingAndTrailing = () => (
    <div role="listbox" aria-label="Slots" aria-multiselectable="true" style={frame}>
        <OptionRow
            label="Lincoln Middle"
            check={false}
            elemBefore={[
                <OptionRow.Indent key="i" level={0} />,
                <OptionRow.Toggle key="t" state="expanded" />,
                <OptionRow.Checkbox key="c" checked={false} indeterminate />,
            ]}
        />
        <OptionRow
            label="Linear equations"
            check={false}
            selected
            elemBefore={[
                <OptionRow.Indent key="i" level={1} />,
                <OptionRow.Toggle key="t" state="leaf" />,
                <OptionRow.Checkbox key="c" checked />,
            ]}
        />
        <OptionRow label="Tuesday" elemBefore={<OptionRow.Radio checked={false} />} />
        <OptionRow
            label="Decision recall"
            elemBefore={<Icon name="grip-vertical" />}
            elemAfter={<Icon name="ellipsis" />}
        />
        <OptionRow label="Unread" elemBefore={<Icon name="inbox" />} elemAfter={<CountTag value={12} />} />
        <OptionRow label="Pennsylvania" elemAfter={<OptionRow.Chevron />} />
        <OptionRow label="Maria Lopez" description="Grade 7 · Brookfield Middle School" />
    </div>
);

LeadingAndTrailing.parameters = {
    redline: {
        accept: [
            {
                rule: 'list-axes',
                selector: '#storybook-root > div > div.plus-option-row.plus-option-row--option',
                label: 'Lincoln Middle',
                reason: 'These are tree rows, indented one step per level.',
            },
            {
                rule: 'list-axes',
                selector: '#storybook-root > div > div.plus-option-row.plus-option-row--option',
                label: 'Linear equations',
                reason: 'These are tree rows, indented one step per level.',
            },
        ],
    },
};

LeadingAndTrailing.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [parent, child] = canvas.getAllByRole('option');
    // Depth is exactly level × the indent step: the child's label sits one step right.
    const labelLeft = (row) => row.querySelector('.plus-option-row-check').getBoundingClientRect().left;
    const step = labelLeft(child) - labelLeft(parent);
    await expect(step).toBeGreaterThan(0);
    await expect(step).toBe(parseFloat(getComputedStyle(child).getPropertyValue('--plus-option-row-indent-step')) || 20);
    await expect(px(getComputedStyle(canvasElement.querySelector('.plus-option-row-toggle')).fontSize), 'tree toggle is --icon-sm').toBe(tokenLength(canvasElement, '--icon-sm'));
    await expect(px(getComputedStyle(canvasElement.querySelector('.plus-option-row-chevron')).fontSize), 'cascader chevron is --icon-sm').toBe(tokenLength(canvasElement, '--icon-sm'));
};

/**
 * A description grows the row. The checkbox or radio stays with the label's
 * first line. On a selected row the leading icon, the trailing count and the
 * selected check stay on the row's middle.
 */
export const DescribedSelection = () => (
    <div role="listbox" aria-label="Described selection" aria-multiselectable="true" style={frame}>
        <OptionRow
            label="South High"
            selected
            description="Grade 9"
            elemBefore={<Icon name="inbox" />}
            elemAfter={<CountTag value={12} />}
        />
        <OptionRow
            label="Physics"
            description="Advanced placement"
            check={false}
            elemBefore={<OptionRow.Checkbox checked />}
        />
        <OptionRow
            label="Tuesday"
            description="After school"
            elemBefore={<OptionRow.Radio checked />}
        />
    </div>
);

DescribedSelection.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const middle = (el) => {
        const box = el.getBoundingClientRect();
        return (box.top + box.bottom) / 2;
    };
    const selected = canvas.getByRole('option', { name: /South High/ });
    const rowMiddle = middle(selected);
    for (const [selector, label] of [
        ['.plus-option-row-leading .plus-icon', 'leading icon'],
        ['.plus-count', 'trailing count'],
        ['.plus-option-row-selected-mark', 'selected check'],
    ]) {
        const item = selected.querySelector(selector);
        await expect(item, label).not.toBeNull();
        await expect(Math.abs(middle(item) - rowMiddle), `${label} stays on the row's middle`).toBeLessThanOrEqual(1);
    }

    for (const name of ['Physics', 'Tuesday']) {
        const row = canvas.getByRole('option', { name: new RegExp(name) });
        const mark = row.querySelector('.plus-option-row-check');
        const label = row.querySelector('.plus-option-row-label');
        await expect(Math.abs(middle(mark) - middle(label)), `${name}: the control shares the label's first line`).toBeLessThanOrEqual(1);
        await expect(Math.abs(middle(mark) - middle(row)), `${name}: the control is not centered on the grown row`).toBeGreaterThan(4);
    }
};

/**
 * A long label truncates to one line. Its full text is a tooltip on hover, on
 * the row's keyboard focus and on its keyboard cursor, and only while it is
 * clipped; the row stays the one tab stop and no `title` is used.
 */
export const LongLabelsTruncate = () => {
    const [chosen, setChosen] = useState(null);
    return (
        <div role="listbox" aria-label="Schools" style={{ ...frame, width: 200 }}>
            <OptionRow
                value="eagle"
                label="Eagle Ridge Intermediate School of the Arts and Sciences"
                selected={chosen === 'eagle'}
                onSelect={setChosen}
                tabbable
            />
            <OptionRow value="short" label="Lincoln" tabbable={false} />
            <OptionRow value="cursor" label="Westview Preparatory Academy for the Performing Arts" highlighted tabbable={false} />
        </div>
    );
};

LongLabelsTruncate.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const row = canvas.getByRole('option', { name: /Eagle Ridge/ });
    const label = row.querySelector('.plus-option-row-label');
    await waitFor(() => expect(label.scrollWidth).toBeGreaterThan(label.clientWidth));
    await expect(label, 'no title attribute').not.toHaveAttribute('title');
    await expect(row, 'no title attribute on the row').not.toHaveAttribute('title');

    // The keyboard cursor row is clipped and highlighted: its tooltip is already up.
    await expect(await body.findByRole('tooltip')).toHaveTextContent('Westview Preparatory Academy for the Performing Arts');

    await userEvent.hover(row);
    await waitFor(() => expect(body.getAllByRole('tooltip').some((tip) => /Eagle Ridge Intermediate/.test(tip.textContent))).toBe(true));
    await userEvent.unhover(row);
    await waitFor(() => expect(body.queryAllByRole('tooltip').some((tip) => /Eagle Ridge Intermediate/.test(tip.textContent))).toBe(false));

    // Keyboard: the row holds focus and shows its text.
    row.focus();
    await waitFor(() => expect(body.getAllByRole('tooltip').some((tip) => /Eagle Ridge Intermediate/.test(tip.textContent))).toBe(true));
    row.blur();
    await waitFor(() => expect(body.queryAllByRole('tooltip').some((tip) => /Eagle Ridge Intermediate/.test(tip.textContent))).toBe(false));

    // A row that fits shows nothing, hovered or focused.
    const fits = canvas.getByRole('option', { name: 'Lincoln' });
    await userEvent.hover(fits);
    await new Promise((resolve) => { setTimeout(resolve, 600); });
    await expect(body.queryAllByRole('tooltip').some((tip) => tip.textContent === 'Lincoln')).toBe(false);
    await userEvent.unhover(fits);
};

/**
 * The row's colors: hover the neutral subtle step, selection neutral ink with
 * an `icon.selected` check, a checked mark Lagoon with an `icon.inverse` check,
 * a lifted row on the overlay surface, and the drop line `border.selected`.
 */
export const Colors = () => (
    <div role="listbox" aria-label="Colors" aria-multiselectable="true" style={frame}>
        <OptionRow label="Lincoln Middle" />
        <OptionRow label="North High" highlighted />
        <OptionRow label="South High" selected description="Grade 9" />
        <OptionRow label="Physics" check={false} selected elemBefore={<OptionRow.Checkbox checked />} />
        <OptionRow label="Roosevelt K-8" dragging />
        <OptionRow label="History" dropIndicator="before" />
    </div>
);
Colors.parameters = { docs: { disable: true } };
Colors.play = async ({ canvasElement }) => {
    const row = (name) => within(canvasElement).getByRole('option', { name: new RegExp(`^${name}`) });
    const style = (el, pseudo) => getComputedStyle(el, pseudo);
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(style(row('Lincoln Middle')).color, `${mode}: row text`).toBe(token('--ds-text'));
        await expect(style(row('North High')).backgroundColor, `${mode}: highlighted row`).toBe(token('--ds-background-neutral-subtle-hovered'));
        await expect(style(row('South High')).backgroundColor, `${mode}: selected row`).toBe(token('--ds-background-selected'));
        await expect(style(row('South High')).color, `${mode}: selected text`).toBe(token('--ds-text-selected'));
        await expect(style(row('South High').querySelector('.plus-option-row-description')).color, `${mode}: selected description`).toBe(token('--ds-text-selected'));
        await expect(style(row('South High').querySelector('.plus-option-row-selected-mark')).color, `${mode}: the check`).toBe(token('--ds-icon-selected'));
        const mark = row('Physics').querySelector('.plus-option-row-check');
        await expect(style(mark).backgroundColor, `${mode}: checked mark`).toBe(token('--ds-background-selected-bold'));
        await expect(style(mark).borderTopColor, `${mode}: checked mark edge`).toBe(token('--ds-border-selected'));
        await expect(style(mark, '::before').backgroundColor, `${mode}: checked mark's check`).toBe(token('--ds-icon-inverse'));
        await expect(style(row('Roosevelt K-8')).backgroundColor, `${mode}: lifted row`).toBe(token('--ds-surface-overlay'));
        await expect(style(row('History'), '::before').backgroundColor, `${mode}: drop line`).toBe(token('--ds-border-selected'));
    });
};

/** MenuGroup and OptionRow side by side: same surface padding, row height, row padding, gap, radius and type size. */
export const RowSpecParity = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
        {['default', 'compact'].map((spacing) => (
            <div key={spacing} style={{ display: 'flex', gap: 'var(--inline-lg)', flexWrap: 'wrap', alignItems: 'flex-start' }}>
                <MenuGroup spacing={spacing} id={`parity-menu-${spacing}`}>
                    <ButtonItem elemBefore={<Icon name="plus" />}>Create</ButtonItem>
                    <ButtonItem elemBefore={<Icon name="pen" />}>Rename</ButtonItem>
                </MenuGroup>
                <div
                    role="listbox"
                    aria-label={`${spacing} options`}
                    id={`parity-listbox-${spacing}`}
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        minWidth: 'var(--menu-group-min-width)',
                        padding: 'var(--dropdown-menu-pad)',
                    }}
                >
                    <OptionRow spacing={spacing} label="Create" elemBefore={<Icon name="plus" />} />
                    <OptionRow spacing={spacing} label="Rename" elemBefore={<Icon name="pen" />} />
                </div>
            </div>
        ))}
    </div>
);

RowSpecParity.play = async ({ canvasElement }) => {
    const surfacePad = tokenLength(canvasElement, '--dropdown-menu-pad');
    const padX = tokenLength(canvasElement, '--pad-x-md');
    const rowGap = tokenLength(canvasElement, '--inline-md');
    const rowRadius = tokenLength(canvasElement, '--radius-control-md');

    for (const [spacing, expectedHeight] of [['default', 32], ['compact', 24]]) {
        const menu = canvasElement.querySelector(`#parity-menu-${spacing}`);
        const listbox = canvasElement.querySelector(`#parity-listbox-${spacing}`);
        const menuStyle = getComputedStyle(menu);
        const listStyle = getComputedStyle(listbox);

        await expect(px(menuStyle.paddingTop), `${spacing} menu surface pad`).toBe(surfacePad);
        await expect(px(menuStyle.paddingLeft), `${spacing} menu surface padLeft`).toBe(px(listStyle.paddingLeft));

        const menuRow = menu.querySelector('.plus-menu-item');
        const optionRow = listbox.querySelector('.plus-option-row');
        const mStyle = getComputedStyle(menuRow);
        const oStyle = getComputedStyle(optionRow);

        await expect(Math.round(menuRow.getBoundingClientRect().height), `${spacing} row height`).toBe(expectedHeight);
        await expect(Math.round(menuRow.getBoundingClientRect().height), `${spacing} equal row height`).toBe(
            Math.round(optionRow.getBoundingClientRect().height),
        );
        await expect(px(mStyle.paddingTop), `${spacing} paddingTop`).toBe(px(oStyle.paddingTop));
        await expect(px(mStyle.paddingBottom), `${spacing} paddingBottom`).toBe(px(oStyle.paddingBottom));
        await expect(px(mStyle.paddingLeft), `${spacing} paddingLeft`).toBe(padX);
        await expect(px(mStyle.paddingLeft), `${spacing} equal paddingLeft`).toBe(px(oStyle.paddingLeft));
        await expect(px(mStyle.paddingRight), `${spacing} equal paddingRight`).toBe(px(oStyle.paddingRight));
        await expect(px(mStyle.columnGap), `${spacing} gap`).toBe(rowGap);
        await expect(px(mStyle.columnGap), `${spacing} equal gap`).toBe(px(oStyle.columnGap));
        await expect(px(mStyle.borderTopLeftRadius), `${spacing} radius`).toBe(rowRadius);
        await expect(px(mStyle.borderTopLeftRadius), `${spacing} equal radius`).toBe(px(oStyle.borderTopLeftRadius));
        await expect(px(mStyle.fontSize), `${spacing} font size`).toBe(px(oStyle.fontSize));
    }
};
