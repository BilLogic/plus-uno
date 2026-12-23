import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { DatePicker, TextField, TextArea } from '@/components';
import Select from './Select';
import { Listbox } from '@ui-sdk/react/listbox';
import OptionList, { listboxParts, toListItems } from './_internal/OptionList';

/**
 * Seeing where focus is, and what is selected, in every color mode.
 *
 * WHY THIS FILE EXISTS. Two ways a sighted keyboard user lost track of a field.
 *
 * `Select`'s trigger reset its border to the resting color on focus, with the
 * outline and shadow removed, so tabbing onto it changed nothing on screen.
 *
 * In forced-colors mode (Windows High Contrast) the browser repaints every
 * color from a short system palette and drops box-shadows. The fields here
 * draw focus as a border-color change, and a selected row's mark is a
 * primary-filled box or dot: all of it repainted to the same system color as
 * its resting state, so neither focus nor selection showed. The fix draws
 * focus as an `outline`, which forced colors keep, and paints the selected
 * mark in the system `Highlight` color.
 *
 * HOW FORCED COLORS ARE TESTED. Not by turning the mode on. The runner can
 * emulate it only for the whole browser page, which the other story files
 * share, and a story that did so left later files rendering forced and failing
 * axe color-contrast. So the forced-colors story reads the stylesheet
 * instead: of the rules under `@media (forced-colors: active)`, which apply to
 * the focused field, and to the selected mark and not its unselected neighbor.
 */

const stack = { display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '420px' };

/**
 * Every style rule the page's stylesheets hold under
 * `@media (forced-colors: active)`, nested rules included.
 *
 * @returns {CSSStyleRule[]}
 */
const forcedColorRules = () => {
    const found = [];
    const walk = (rules, forced) => {
        for (const rule of rules) {
            const isForced = forced
                || (rule instanceof CSSMediaRule && /forced-colors:\s*active/.test(rule.media.mediaText));
            if (rule instanceof CSSStyleRule && isForced) found.push(rule);
            if (rule.cssRules) walk(rule.cssRules, isForced);
        }
    };
    for (const sheet of document.styleSheets) {
        let rules;
        try {
            rules = sheet.cssRules;
        } catch {
            continue; // a cross-origin sheet; none of ours are
        }
        walk(rules, false);
    }
    return found;
};

/**
 * The value a forced-colors rule gives `property` on `element` in its current
 * state, or '' when none does. `matches` is read now, so a `:focus-visible` or
 * `:focus-within` rule counts only while the element is focused.
 *
 * @param {Element|null} element
 * @param {string} property
 * @returns {string}
 */
const forcedValue = (element, property) => {
    if (!element) return '';
    let value = '';
    for (const rule of forcedColorRules()) {
        let applies = false;
        try {
            applies = element.matches(rule.selectorText);
        } catch {
            applies = false; // a selector `matches` cannot parse
        }
        const declared = rule.style.getPropertyValue(property);
        if (applies && declared) value = declared;
    }
    return value;
};

export default {
    title: 'Components/Forms and inputs/Focus visibility',
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Regression cover: a focused field and a selected option can be seen, '
                    + 'including in forced-colors mode.',
            },
        },
    },
};

/**
 * Tabbing onto the Select combobox changes how its box looks.
 */
export const SelectTriggerShowsFocus = () => (
    <div style={stack}>
        <Select aria-label="Site" options={[{ value: 'lincoln', label: 'Lincoln Middle' }]} />
    </div>
);

SelectTriggerShowsFocus.play = async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('combobox', { name: 'Site' });
    const box = trigger.closest('.plus-field');
    const resting = getComputedStyle(box).outlineStyle;

    await userEvent.tab();
    await expect(document.activeElement).toBe(trigger);
    // The box around the combobox draws the field's focus ring.
    await waitFor(() => expect(getComputedStyle(box).outlineStyle).not.toBe(resting));
};

/**
 * In forced-colors mode a focused field draws a solid outline, and a selected
 * option's mark is painted where an unselected one's is not.
 */
export const ForcedColorsKeepFocusAndSelection = () => (
    <div style={stack}>
        <TextField id="fv-name" label="Name" />
        <TextArea id="fv-notes" label="Notes" />
        <TextField type="number" id="fv-hours" label="Hours" />
        <TextField id="fv-amount" label="Amount" elemBeforeInput="£" />
        <DatePicker id="fv-date" aria-label="Date" />
        <Select aria-label="Site" options={[{ value: 'lincoln', label: 'Lincoln Middle' }]} />
        <Listbox aria-label="Day" className="plus-listbox" items={toListItems(['Monday', 'Tuesday'])} defaultValue="Tuesday">
            <OptionList parts={listboxParts} options={['Monday', 'Tuesday']} />
        </Listbox>
        <Listbox aria-label="Days" className="plus-listbox" multiple items={toListItems(['Monday', 'Tuesday'])} defaultValue={['Tuesday']}>
            <OptionList parts={listboxParts} options={['Monday', 'Tuesday']} multi />
        </Listbox>
    </div>
);

ForcedColorsKeepFocusAndSelection.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const outlined = (element) => /\bsolid\b/.test(forcedValue(element, 'outline'));

    // Focus, field by field. The ring is on the control itself, or on the box
    // drawn around it where the field is a box with a control inside.
    const fields = [
        canvas.getByRole('textbox', { name: 'Name' }),
        canvas.getByRole('textbox', { name: 'Notes' }),
        canvas.getByRole('textbox', { name: 'Hours' }),
        canvas.getByRole('textbox', { name: 'Amount' }),
        canvas.getByRole('combobox', { name: 'Date' }),
        canvas.getByRole('combobox', { name: 'Site' }),
    ];
    for (const field of fields) {
        field.focus();
        await expect(document.activeElement).toBe(field);
        await expect(
            outlined(field)
                || outlined(field.closest('.plus-field'))
                || outlined(field.closest('.plus-date-picker-trigger')),
            `${field.getAttribute('aria-label') || field.id || field.textContent} shows focus`,
        ).toBe(true);
    }

    // A list hands focus to its option, which draws the ring.
    const days = canvas.getByRole('listbox', { name: 'Day' });
    days.focus();
    await expect(document.activeElement).toBe(within(days).getByRole('option', { name: 'Tuesday' }));
    await expect(outlined(document.activeElement), 'Day shows focus').toBe(true);
    document.activeElement.blur();

    // Selection. A multi-select row's checkbox mark takes a forced fill and the
    // mark beside it does not; a single-select row is the only one with a check.
    const [unchecked, checked] = within(canvas.getByRole('listbox', { name: 'Days' }))
        .getAllByRole('option')
        .map((option) => option.querySelector('.plus-option-row-check'));
    await expect(forcedValue(checked, 'background-color'), 'Days: selected mark').not.toBe('');
    await expect(forcedValue(unchecked, 'background-color'), 'Days: unselected mark').toBe('');
    const marks = within(canvas.getByRole('listbox', { name: 'Day' }))
        .getAllByRole('option')
        .map((option) => Boolean(option.querySelector('.plus-option-row-selected-mark')));
    await expect(marks, 'Day: only the selected row is marked').toEqual([false, true]);
};
