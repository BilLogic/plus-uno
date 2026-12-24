import React from 'react';
import { expect, within } from 'storybook/test';

import { Breadcrumb, ButtonGroup, Checkbox, CloseButton, Radio, Range, Rating, Tabs as TabsComponent, Switch, Button, IconButton } from '@/components';

/**
 * Control heights: 32 by default, 24 compact for buttons in table rows
 * and inline toolbars and for choice rows, and 48 spacious for footer buttons.
 * Every control label is 14/20 and every icon draws at 16, whatever the size prop says.
 *
 * Button takes `spacing`: default draws 32, compact draws 24, and spacious draws 48.
 *
 * Checkbox, Radio and Switch rows are 24. Range, Rating,
 * Breadcrumb and Close button are 32. Button group, Nav pills and Nav tabs
 * follow the button.
 */
export default {
    title: 'Components/Forms and inputs/Control heights',
    tags: ['!dev', '!autodocs'],
};

const stack = { display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'flex-start' };
const row = { display: 'flex', gap: '8px', alignItems: 'center' };

const box = (element) => element.getBoundingClientRect();
const heightOf = (element) => Math.round(box(element).height);

/** The label text style a control draws: 14/20, at the given weight. */
const expectLabel = async (element, name, weight) => {
    const style = getComputedStyle(element);
    await expect(style.fontSize, `${name} font size`).toBe('14px');
    await expect(style.lineHeight, `${name} line height`).toBe('20px');
    if (weight) await expect(style.fontWeight, `${name} font weight`).toBe(weight);
};

const BUTTON_HEIGHTS = { compact: 24, default: 32, spacious: 48 };

/** Text, icon and icon-only buttons at each size. */
export const Buttons = () => (
    <div style={stack}>
        {Object.keys(BUTTON_HEIGHTS).map((spacing) => (
            <div key={spacing} style={row} data-spacing={spacing}>
                <Button appearance="primary" spacing={spacing} text={`Save ${spacing}`} />
                <Button spacing={spacing} text={`Add ${spacing}`} iconBefore="plus" />
                {spacing !== 'spacious' && (
                    <IconButton spacing={spacing} appearance="subtle" icon="trash" label={`Delete ${spacing}`} />
                )}
            </div>
        ))}
    </div>
);

Buttons.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const [spacing, height] of Object.entries(BUTTON_HEIGHTS)) {
        const text = canvas.getByRole('button', { name: `Save ${spacing}` });
        const withIcon = canvas.getByRole('button', { name: `Add ${spacing}` });
        const iconOnly = spacing !== 'spacious' ? canvas.getByRole('button', { name: `Delete ${spacing}` }) : null;
        const buttons = iconOnly ? [text, withIcon, iconOnly] : [text, withIcon];

        for (const button of buttons) {
            const name = `${spacing} ${button.getAttribute('aria-label') || button.textContent}`;
            await expect(heightOf(button), `${name} height`).toBe(height);
        }
        // An icon-only button is square.
        if (iconOnly) {
            await expect(Math.round(box(iconOnly).width), `${spacing} icon-only width`).toBe(height);
        }

        await expectLabel(text.querySelector('.plus-btn-text'), `${spacing} label`, '500');
        for (const button of iconOnly ? [withIcon, iconOnly] : [withIcon]) {
            const icon = button.querySelector('.plus-btn-visual i');
            await expect(getComputedStyle(icon).fontSize, `${spacing} icon`).toBe('16px');
        }
    }
};

/** A button keeps its size inside a heading, which sizes its own icons. */
export const ButtonInHeading = () => (
    <div className="heading-xl" style={row}>
        <span>Heading</span>
        <IconButton appearance="subtle" icon="pen" label="Edit" />
    </div>
);

ButtonInHeading.play = async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Edit' });
    await expect(heightOf(button)).toBe(32);
    await expect(getComputedStyle(button.querySelector('i')).fontSize).toBe('16px');
};

/** Button group follows the button. */
export const Groups = () => (
    <div style={stack}>
        <ButtonGroup label="Small group">
            <Button text="Edit" spacing="compact" />
            <Button text="Copy" spacing="compact" />
        </ButtonGroup>
        <ButtonGroup label="Medium group">
            <Button text="Edit" />
            <Button text="Copy" />
        </ButtonGroup>
    </div>
);

Groups.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(heightOf(canvas.getByRole('group', { name: 'Small group' }))).toBe(24);
    await expect(heightOf(canvas.getByRole('group', { name: 'Medium group' }))).toBe(32);
};

/** Close button is a 32 box drawing a 16 ×. */
export const Close = () => <CloseButton label="Dismiss panel" />;

Close.play = async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Dismiss panel' });
    await expect(heightOf(button)).toBe(32);
    await expect(Math.round(box(button).width)).toBe(32);
    await expect(getComputedStyle(button.querySelector('i')).fontSize).toBe('16px');
};

const TOGGLE_SIZES = [16, 20];

/** Checkbox, Radio and Switch rows are 24, labels 14/20. */
export const ChoiceRows = () => (
    <div style={stack}>
        <Checkbox label="Checkbox"/>
        <Radio name="radio-row" label="Radio"/>
        {TOGGLE_SIZES.map((size) => (
            <Switch key={size} size={size} label={`Switch ${size}`}/>
        ))}
        <Switch aria-label="Bare switch"/>
    </div>
);

ChoiceRows.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const [role, name, rowClass, labelClass] of [
        ['checkbox', 'Checkbox', '.plus-form-checkbox-row', '.plus-form-checkbox-label'],
        ['radio', 'Radio', '.plus-form-radio-row', '.plus-form-radio-label'],
    ]) {
        const input = canvas.getByRole(role, { name });
        const line = input.closest(rowClass);
        await expect(heightOf(line), `${name} row`).toBe(24);
        await expectLabel(line.querySelector(labelClass), name, '400');
    }
    for (const name of ['Switch 16', 'Switch 20']) {
        const control = canvas.getByRole('switch', { name });
        const line = control.closest('.plus-switch-wrapper');
        await expect(heightOf(line), `${name} row`).toBe(24);
        await expectLabel(line.querySelector('.plus-switch-label'), name, '400');
    }
    // Without a label it is not a row: the bare track keeps its own height.
    const bare = canvas.getByRole('switch', { name: 'Bare switch' });
    await expect(heightOf(bare.closest('.plus-switch-wrapper'))).toBeLessThan(24);
};

/** Range is 32, under a field's label, 12/16. */
export const Ranges = () => (
    <div style={{ ...stack, width: '320px', alignItems: 'stretch' }}>
        <Range label="Range" value={40} onValueChange={() => {}}/>
    </div>
);

Ranges.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const slider = canvas.getByRole('slider', { name: 'Range' });
    await expect(heightOf(slider), 'slider').toBe(32);
    // Range names its slider through `aria-labelledby`, not a native `label[for]`.
    const label = getComputedStyle(canvasElement.querySelector('.plus-field-label'));
    await expect(label.fontSize, 'range label font size').toBe('12px');
    await expect(label.lineHeight, 'range label line height').toBe('16px');
    await expect(label.fontWeight, 'range label font weight').toBe('400');
};

/** Rating items are 32 with a 16 star. */
export const RatingItems = () => <Rating label="How did it go?" value={3} onValueChange={() => {}} />;

RatingItems.play = async ({ canvasElement }) => {
    const items = within(canvasElement).getAllByRole('radio');
    await expect(items).toHaveLength(5);
    for (const item of items) {
        await expect(heightOf(item)).toBe(32);
        await expect(Math.round(box(item).width)).toBe(32);
        await expect(getComputedStyle(item.closest('.plus-rating-item').querySelector('i')).fontSize).toBe('16px');
    }
};

/** Breadcrumb is 32, its text 14/20. */
export const Breadcrumbs = () => (
    <Breadcrumb items={[{ text: 'Home', href: '#home' }, { text: 'Sessions', href: '#sessions' }]} />
);

Breadcrumbs.play = async ({ canvasElement }) => {
    const list = canvasElement.querySelector('.plus-breadcrumb-list');
    await expect(heightOf(list)).toBe(32);
    for (const item of list.querySelectorAll('.plus-breadcrumb-item')) {
        await expectLabel(item, item.textContent);
    }
};

/** Nav tabs follow the button: 32, labels 14/20 medium, selected or not. */
export const Tabs = () => (
    <div style={stack}>
        <TabsComponent value="1" onValueChange={() => {}} aria-label="Tabs">
            <TabsComponent.Tab value="1">Home</TabsComponent.Tab>
            <TabsComponent.Tab value="2">Profile</TabsComponent.Tab>
        </TabsComponent>
    </div>
);

Tabs.play = async ({ canvasElement }) => {
    const links = canvasElement.querySelectorAll('.plus-tab');
    await expect(links).toHaveLength(2);
    for (const link of links) {
        await expect(heightOf(link), `${link.textContent} height`).toBe(32);
        // Selected or not, a label stays medium: the indicator and the color mark selection.
        await expectLabel(link, link.textContent, '500');
    }
};

// Side-by-side examples, not one view: the one-per-view redline rules skip them.
Buttons.parameters = { redline: { gallery: true } };
