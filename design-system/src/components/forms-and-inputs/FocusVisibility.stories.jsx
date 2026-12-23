import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { Button, DatePicker, PromptInput, RichTextEditor, SearchField, Section, Tabs, TextField, TextArea } from '@/components';
import { expectWholeRing, ringBox } from '@/storybook-docs/lib/focus-ring.js';
import { px, tokenColor } from '@/storybook-docs/lib/style-probes.js';
import { pressAt, pressKey } from '@/storybook-docs/lib/test-viewport.js';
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
        canvas.getByLabelText(/Hours/),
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

/**
 * A button inside a field: its ring hugs it, so it never lands on the field's
 * border or on the line under a toolbar. Every other ring stays 2 away.
 */
export const ButtonInsideAField = () => (
    <div style={stack}>
        {['default', 'compact'].map((spacing) => (
            <React.Fragment key={spacing}>
                <SearchField label={`Search, ${spacing}`} spacing={spacing} defaultValue="Maya" />
                <TextField id={`fv-pass-${spacing}`} type="password" label={`Password, ${spacing}`} spacing={spacing} defaultValue="secret123" autoComplete="off" />
                <TextField id={`fv-seats-${spacing}`} type="number" label={`Seats, ${spacing}`} spacing={spacing} defaultValue="3" />
                <DatePicker aria-label={`Day, ${spacing}`} spacing={spacing} defaultValue="2026-03-04" />
                <Select aria-label={`Site, ${spacing}`} spacing={spacing} isClearable defaultValue="lincoln" options={[{ value: 'lincoln', label: 'Lincoln Middle' }]} />
                <RichTextEditor label={`Notes, ${spacing}`} spacing={spacing} />
            </React.Fragment>
        ))}
        <PromptInput label="Message" defaultValue="Draft a note" skills={[{ value: 'tidy', label: 'Tidy a note' }]} onSubmit={() => {}} />
        <PromptInput label="Message, loading" isLoading onStop={() => {}} />
    </div>
);

ButtonInsideAField.play = async ({ canvasElement }) => {
    const color = tokenColor(canvasElement, '--ds-border-focused');
    const boxes = canvasElement.querySelectorAll('.plus-field, .plus-rich-text-editor-box');
    await expect(boxes).toHaveLength(14);
    for (const box of boxes) {
        const buttons = [...box.querySelectorAll('.plus-btn:not(:disabled)')].filter((button) => getComputedStyle(button).visibility === 'visible');
        await expect(buttons.length, `${box.className} has a button`).toBeGreaterThan(0);
        for (const button of buttons) {
            button.focus({ focusVisible: true });
            const style = getComputedStyle(button);
            const name = `${button.getAttribute('aria-label') || button.textContent} in ${box.className}`;
            await expect(style.outlineStyle, name).toBe('solid');
            await expect(style.outlineColor, name).toBe(color);
            await expect(px(style.outlineWidth), name).toBe(2);
            // A ring on a fill of its own color would not show, so the field's color parts them.
            if (button.matches('.plus-btn--primary')) {
                button.style.transition = 'none';
                const field = tokenColor(canvasElement, '--ds-background-input');
                await expect(style.borderTopColor, `${name}: the ring shows beside the fill`).toBe(field);
                await expect(style.boxShadow, `${name}: and the gap is 2 wide`).toBe(`${field} 0px 0px 0px 1px inset`);
            }
            const ring = ringBox(button);
            const outer = box.getBoundingClientRect();
            const edge = px(getComputedStyle(box).borderTopWidth);
            // The border is one of the 4 between a button and the box's outer edge, so 2 less the border stays clear.
            const clear = Math.min(ring.top - outer.top, outer.right - ring.right, outer.bottom - ring.bottom, ring.left - outer.left) - edge;
            await expect(clear, `${name}: the ring is clear of the border`).toBeGreaterThanOrEqual(1 - 0.1);
            const line = button.closest('.plus-rich-text-editor-toolbar');
            if (line) await expect(line.getBoundingClientRect().bottom - edge - ring.bottom, `${name}: and of the line under the toolbar`).toBeGreaterThanOrEqual(2 - 0.1);
        }
        document.activeElement.blur();
    }
};

/**
 * Keyboard focus is the PLUS ring even on an element that draws none: a plain
 * link, a heading or section that takes focus from script, a tab's content, a
 * bare box or words. It is never the browser's black or white ring, and its corners are round.
 */
export const NeverTheBrowsersRing = () => (
    <div style={stack}>
        <p>See the <a href="#guide">guide</a>.</p>
        <h3 tabIndex={-1}>Step 2</h3>
        <div data-testid="box" tabIndex={-1}>What to do next</div>
        <p><span data-testid="words" tabIndex={-1}>Open to you</span></p>
        <div role="group" aria-label="Missed weeks" tabIndex={0}>None yet</div>
        <Section title="Escalation" tabIndex={-1}>Nothing yet.</Section>
        <Tabs aria-label="Student pages" defaultValue="1">
            <Tabs.Tab value="1">Overview</Tabs.Tab>
            <Tabs.Panel value="1">Everything at a glance.</Tabs.Panel>
        </Tabs>
    </div>
);

NeverTheBrowsersRing.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const stops = [
        [canvas.getByRole('link', { name: 'guide' }), 'a plain link', 2],
        [canvas.getByRole('heading', { name: 'Step 2' }), 'a heading moved to', 2],
        [canvas.getByTestId('box'), 'a bare box', 2],
        [canvas.getByTestId('words'), 'bare words', 2],
        [canvas.getByRole('group', { name: 'Missed weeks' }), 'a named group', 2],
        [canvasElement.querySelector('.plus-container-section'), 'a section moved to', 2],
        [canvas.getByRole('tabpanel'), 'a tab\'s content', 1],
    ];
    for (const [element, name, offset] of stops) {
        element.focus({ focusVisible: true });
        await expectWholeRing(canvasElement, element, name, { offset, radius: 4 });
        element.blur();
    }
};

/**
 * Focus the app moves, to the next step's title: the ring shows after a key,
 * and not after a mouse press, even when a text field had focus before it.
 */
export const MovedFocus = () => {
    const title = React.useRef(null);
    return (
        <div style={stack}>
            <h3 ref={title} tabIndex={-1}>Step 2</h3>
            <TextField id="fv-answer" label="Answer" />
            <Button text="Next" onClick={() => title.current.focus()} />
        </div>
    );
};

MovedFocus.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const title = canvas.getByRole('heading', { name: 'Step 2' });
    const next = canvas.getByRole('button', { name: 'Next' });
    const { left, top, width, height } = next.getBoundingClientRect();

    next.focus();
    // Outside the test runner there is no real key or mouse to press.
    if (!(await pressKey('Enter'))) return;
    await expectWholeRing(canvasElement, title, 'the title, after a key', { radius: 4 });

    for (const from of ['the title', 'a text field']) {
        if (from === 'a text field') canvas.getByRole('textbox', { name: 'Answer' }).focus();
        await pressAt(left + width / 2, top + height / 2);
        await waitFor(() => expect(title, `after a press from ${from}`).toHaveFocus());
        await expect(getComputedStyle(title).outlineStyle, `no ring after a press from ${from}`).toBe('none');
    }
    title.blur();
};
