import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import { withForcedPseudo } from '@/storybook-docs/lib/force-pseudo.js';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { contrastRatio, paintedOver } from '@/storybook-docs/lib/contrast.js';
import { px, tokenColor } from '@/storybook-docs/lib/style-probes.js';
import { expectChoiceReadOnly } from '@/storybook-docs/lib/field-states.js';
import Checkbox from './Checkbox';
import { CheckboxGroup as CheckboxGroupComponent, Illustration } from '@/components';
import { LONG_SENTENCE, expectNoSilentClip, expectInsideWell } from '../../_internal/overflowPlays';
export default {
    title: 'Components/Forms and inputs/Checkbox/Checkbox',
    component: Checkbox,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'A checkbox lets a person select one or more options from a list, or confirm a single setting. It supports controlled and uncontrolled use, and a mixed state for a parent of partly selected children.',
            },
        },
    },
    argTypes: {
        children: {
            storyOnly: true,
            table: { disable: true },
        },
        onClick: { table: { disable: true } },
        style: { table: { disable: true } },
        label: {
            control: 'text',
            description: 'Text that names the checkbox',
            table: { category: 'Content' },
        },
        appearance: {
            control: 'select',
            options: ['plain', 'card', 'soft', 'tile'],
            table: { category: 'Design' },
        },
        isChecked: { table: { disable: true, category: 'Development' } },
        isIndeterminate: {
            control: 'boolean',
            description: 'Mixed state, for a parent of partly selected children',
            table: { category: 'State' },
        },
        isInvalid: {
            control: 'boolean',
            description: 'Marks the unselected box as failing validation',
            table: { category: 'State' },
        },
        isDisabled: {
            control: 'boolean',
            description: 'Disable the checkbox',
            table: { category: 'Behavior' },
        },
        isRequired: {
            control: 'boolean',
            description: 'Set aria-required on the checkbox',
            table: { category: 'Behavior' },
        },
        labelMarker: {
            control: 'radio',
            options: [undefined, 'optional', 'required'],
            description: 'Minority marker after the label',
            table: { category: 'Content' },
        },
        isReadOnly: {
            control: 'boolean',
            description: 'Shown and announced, not changeable',
            table: { category: 'Behavior' },
        },
        id: { control: false, table: { disable: true, category: 'Development' } },
        name: { table: { disable: true, category: 'Development' } },
        value: { table: { disable: true, category: 'Development' } },
        defaultChecked: { table: { disable: true, category: 'Development' } },
        onChange: { table: { disable: true, category: 'Development' } },
        className: { control: false, table: { disable: true, category: 'Development' } },
    },
};

const stack = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', maxWidth: '400px' /* demo frame */ };

export const Overview = () => (
    <div style={{ maxWidth: '640px' /* demo frame */ }}>
        <Checkbox id="cb-overview" name="cb-overview" label="Email session recap" defaultChecked />
    </div>
);
Overview.parameters = {
    docs: {
        source: { language: 'jsx', code: webAppSourceSnippets.formCheckbox }
    }
};

/** Unselected, selected, mixed and disabled. */
export const States = () => (
    <div style={stack}>
        <Checkbox id="cb-unchecked" label="Unselected" />
        <Checkbox id="cb-checked" label="Selected" defaultChecked />
        <Checkbox id="cb-indeterminate" label="Mixed" isIndeterminate />
        <Checkbox id="cb-disabled" label="Disabled" isDisabled />
        <Checkbox id="cb-disabled-on" label="Disabled and selected" isDisabled defaultChecked />
    </div>
);

/** A long label wraps inside its row; a minority marker follows the label in plain text. */
export const Content = () => (
    <div style={stack}>
        <Checkbox id="cb-content-long" label="Longer label text used in forms and filters" />
        <Checkbox id="cb-content-optional" label="Send session recap" labelMarker="optional" />
    </div>
);

/**
 * Invalid marks the unselected box with a danger edge. A selected or mixed box
 * keeps its Lagoon fill, so the red edge never fights the mark.
 */
export const Invalid = () => (
    <div style={stack}>
        <Checkbox id="cb-invalid" label="I accept the terms" isInvalid />
        <Checkbox id="cb-invalid-on" label="Selected stays selected" isInvalid defaultChecked />
    </div>
);
Invalid.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const off = canvas.getByRole('checkbox', { name: 'I accept the terms' });
    const on = canvas.getByRole('checkbox', { name: 'Selected stays selected' });
    await expect(off.getAttribute('aria-invalid')).toBe('true');
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(getComputedStyle(off).borderTopColor, `${mode}: unselected invalid edge`).toBe(token('--ds-border-danger'));
        await expect(getComputedStyle(on).borderTopColor, `${mode}: selected keeps its edge`).toBe(token('--ds-border-selected'));
        await expect(getComputedStyle(on).backgroundColor, `${mode}: selected keeps its fill`).toBe(token('--ds-background-selected-bold'));
    });
};

/** A parent box shows the mixed state while some, not all, children are selected. */
export const SelectAll = () => {
    const [picked, setPicked] = useState({ mon: true, tue: false, wed: false });
    const keys = Object.keys(picked);
    const count = keys.filter((k) => picked[k]).length;
    const toggleAll = (event) => setPicked(Object.fromEntries(keys.map((k) => [k, event.target.checked])));
    return (
        <div style={stack}>
            <Checkbox
                id="cb-all"
                label="All days"
                isChecked={count === keys.length}
                isIndeterminate={count > 0 && count < keys.length}
                onChange={toggleAll}
            />
            {keys.map((k) => (
                <div key={k} style={{ paddingLeft: 'var(--stack-lg)' }}>
                    <Checkbox
                        id={`cb-${k}`}
                        label={k}
                        isChecked={picked[k]}
                        onChange={(event) => setPicked({ ...picked, [k]: event.target.checked })}
                    />
                </div>
            ))}
        </div>
    );
};
SelectAll.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const all = canvas.getByRole('checkbox', { name: 'All days' });
    await expect(all.getAttribute('aria-checked')).toBe('mixed');
    await userEvent.click(canvas.getByRole('checkbox', { name: 'tue' }));
    await userEvent.click(canvas.getByRole('checkbox', { name: 'wed' }));
    await waitFor(() => expect(all.getAttribute('aria-checked')).not.toBe('mixed'));
    await expect(all.getAttribute('aria-checked')).toBe('true');
};

/** Checkbox group: CheckboxGroup renders a Fieldset with a legend, picking any number. */
export const CheckboxGroup = () => {
    const [picked, setPicked] = useState([]);
    const options = [
        { value: 'fewer-tutors', label: 'Fewer tutors than expected' },
        { value: 'more-students', label: 'More students than expected' },
        { value: 'schedule-change', label: 'Schedule changed' },
    ];
    return (
        <div style={stack}>
            <CheckboxGroupComponent
                name="checkbox-group-overview"
                legend="Reason for request"
                options={options}
                value={picked}
                onChange={setPicked}
                isRequired
            />
            <p className="body-default" style={{ margin: 0 }} data-testid="checkbox-group-value">Picked: {picked.join(', ') || 'none'}</p>
        </div>
    );
};
CheckboxGroup.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole('group', { name: /Reason for request/ });
    await expect(group.tagName).toBe('FIELDSET');
    await userEvent.click(within(group).getByRole('checkbox', { name: 'Schedule changed' }));
    await expect(canvas.getByTestId('checkbox-group-value').textContent).toBe('Picked: schedule-change');
};

export const Interactive = (args) => {
    const [checked, setChecked] = useState(false);

    return (
        <Checkbox
            id="checkbox-interactive"
            name="checkbox-interactive"
            label={args.label}
            isChecked={checked}
            isIndeterminate={args.isIndeterminate}
            isInvalid={args.isInvalid}
            isDisabled={args.isDisabled}
            isRequired={args.isRequired}
            isReadOnly={args.isReadOnly}
            onChange={(e) => setChecked(e.target.checked)}
        />
    );
};

Interactive.args = {
    label: 'Send session recap',
    isIndeterminate: false,
    isInvalid: false,
    isDisabled: false,
    isRequired: false,
    isReadOnly: false,
};

/**
 * Read-only: the answer is shown at full contrast and stays in the tab order,
 * and clicking or pressing Space does not change it.
 */
export const ReadOnly = () => (
    <div style={stack}>
        <Checkbox id="checkbox-readonly-on" label="Background check complete" defaultChecked isReadOnly />
        <Checkbox id="checkbox-readonly-off" label="Training complete" isReadOnly />
    </div>
);
ReadOnly.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const on = canvas.getByRole('checkbox', { name: 'Background check complete' });
    await expect(on.getAttribute('aria-readonly')).toBe('true');
    await expect(on.getAttribute('aria-disabled')).not.toBe('true');
    await userEvent.click(on);
    await expect(on.getAttribute('aria-checked')).toBe('true');

    const off = canvas.getByRole('checkbox', { name: 'Training complete' });
    off.focus();
    await userEvent.keyboard(' ');
    await expect(off.getAttribute('aria-checked')).toBe('false');

    await expectChoiceReadOnly(canvasElement, on, 'checked checkbox');
    await expectChoiceReadOnly(canvasElement, off, 'unchecked checkbox');
};

/** A description under the label, and the card appearance. */
export const DescriptionAndCard = () => (
    <div style={stack}>
        <Checkbox id="checkbox-desc" label="Email reminders" description="Sent the evening before." />
        <Checkbox id="checkbox-card" label="Text reminders" description="Sent an hour before." appearance="card" defaultChecked />
    </div>
);
DescriptionAndCard.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const box = canvas.getByRole('checkbox', { name: 'Email reminders' });
    const desc = canvasElement.ownerDocument.getElementById(box.getAttribute('aria-describedby'));
    await expect(desc.textContent).toBe('Sent the evening before.');
};

/** Keyboard focus: the focus-ring role, 2px wide and 2px off the box's edge. */
export const KeyboardFocus = () => <Checkbox id="checkbox-focus" label="Send reminders" defaultChecked />;
KeyboardFocus.parameters = { docs: { disable: true } };
KeyboardFocus.play = async ({ canvasElement }) => {
    const box = within(canvasElement).getByRole('checkbox', { name: 'Send reminders' });
    box.style.transition = 'none';
    await userEvent.tab();
    await expect(document.activeElement).toBe(box);
    const style = getComputedStyle(box);
    await waitFor(() => expect(style.outlineStyle).toBe('solid'));
    await expect(px(style.outlineWidth), 'ring width').toBe(2);
    await expect(px(style.outlineOffset), 'ring gap').toBe(2);
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(style.outlineColor, `${mode}: ring color`).toBe(token('--ds-border-focused'));
    });
};

/** Keyboard: Space toggles the box; Enter does not (it would submit a form instead). */
export const Keyboard = () => <Checkbox id="checkbox-keyboard" label="Receive updates" />;
Keyboard.parameters = { docs: { disable: true } };
Keyboard.play = async ({ canvasElement }) => {
    const box = within(canvasElement).getByRole('checkbox', { name: 'Receive updates' });
    await expect(box.getAttribute('role')).toBe('checkbox');
    await expect(box.getAttribute('aria-checked')).toBe('false');
    box.focus();
    await userEvent.keyboard(' ');
    await expect(box.getAttribute('aria-checked')).toBe('true');
    await userEvent.keyboard('{Enter}');
    await expect(box.getAttribute('aria-checked'), 'Enter does not toggle a checkbox').toBe('true');
    await userEvent.keyboard(' ');
    await expect(box.getAttribute('aria-checked')).toBe('false');
};

/**
 * Hover on a checked box keeps its check and steps its Lagoon fill and edge to
 * the opaque hovered step; an unchecked box takes the input's hovered fill and
 * the brand edge. A disabled checked box takes the disabled fill, edge and mark.
 */
export const HoverStep = () => (
    <div style={stack}>
        <Checkbox id="checkbox-hover" label="Checked" defaultChecked />
        <Checkbox id="checkbox-hover-off" label="Unchecked" />
        <Checkbox id="checkbox-hover-disabled" label="Disabled" defaultChecked isDisabled />
    </div>
);
HoverStep.parameters = { docs: { disable: true } };
HoverStep.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const box = canvas.getByRole('checkbox', { name: 'Checked' });
    const off = canvas.getByRole('checkbox', { name: 'Unchecked' });
    const disabled = canvas.getByRole('checkbox', { name: 'Disabled' });
    const mark = (el) => el.querySelector('.plus-form-checkbox-indicator');
    const resting = { transform: getComputedStyle(mark(box)).transform };
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(getComputedStyle(box).backgroundColor, `${mode}: checked fill`).toBe(token('--ds-background-selected-bold'));
        await expect(getComputedStyle(box).borderTopColor, `${mode}: checked edge`).toBe(token('--ds-border-selected'));
        await expect(getComputedStyle(mark(box)).backgroundColor, `${mode}: the check`).toBe(token('--ds-icon-inverse'));
        await expect(getComputedStyle(off).backgroundColor, `${mode}: unchecked fill`).toBe(token('--ds-background-input'));
        await expect(getComputedStyle(off).borderTopColor, `${mode}: unchecked border`).toBe(token('--ds-border-input'));
        await expect(getComputedStyle(disabled).backgroundColor, `${mode}: disabled fill`).toBe(token('--ds-background-disabled'));
        await expect(getComputedStyle(disabled).borderTopColor, `${mode}: disabled edge`).toBe(token('--ds-border-disabled'));
        await expect(getComputedStyle(mark(disabled)).backgroundColor, `${mode}: disabled check`).toBe(token('--ds-icon-disabled'));
        const hovered = withForcedPseudo(box, ':hover', () => {
            const { backgroundColor, borderTopColor } = getComputedStyle(box);
            const markStyle = getComputedStyle(mark(box));
            return { backgroundColor, borderTopColor, transform: markStyle.transform, color: markStyle.backgroundColor };
        });
        await expect(hovered.backgroundColor, `${mode}: the hovered step`).toBe(token('--ds-background-selected-bold-hovered'));
        await expect(hovered.borderTopColor, `${mode}: the hovered edge`).toBe(token('--ds-background-selected-bold-hovered'));
        await expect(hovered.transform, 'the check stays drawn at its resting size').toBe(resting.transform);
        await expect(hovered.color, `${mode}: the check keeps its inverse color`).toBe(token('--ds-icon-inverse'));
        const offHovered = withForcedPseudo(off, ':hover', () => {
            const { backgroundColor, borderTopColor } = getComputedStyle(off);
            return { backgroundColor, borderTopColor };
        });
        await expect(offHovered.backgroundColor, `${mode}: unchecked hover fill`).toBe(token('--ds-background-input-hovered'));
        await expect(offHovered.borderTopColor, `${mode}: unchecked hover edge`).toBe(token('--ds-border-brand'));
    });
};

/** One story per state, for the Examples tab. */
const box = (canvasElement, name) => within(canvasElement).getByRole('checkbox', { name });

export const Unselected = {
    render: () => <Checkbox id="cb-ex-off" label="Email me a summary" />,
    play: async ({ canvasElement }) => {
        const el = box(canvasElement, 'Email me a summary');
        await expect(el).toHaveAttribute('aria-checked', 'false');
        // The box is 16, the size every choice control shares.
        await expect(el.getBoundingClientRect().width).toBe(16);
        await expect(el.getBoundingClientRect().height).toBe(16);
    },
};

export const Selected = {
    render: () => <Checkbox id="cb-ex-on" label="Email me a summary" defaultChecked />,
    play: async ({ canvasElement }) => {
        const el = box(canvasElement, 'Email me a summary');
        await expect(el).toHaveAttribute('aria-checked', 'true');
        await expect(getComputedStyle(el).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected-bold'));
    },
};

export const Mixed = {
    render: () => <Checkbox id="cb-ex-mixed" label="All days" isIndeterminate />,
    play: async ({ canvasElement }) => {
        await expect(box(canvasElement, 'All days')).toHaveAttribute('aria-checked', 'mixed');
    },
};

export const Disabled = {
    render: () => <Checkbox id="cb-ex-disabled" label="Not available" isDisabled />,
    play: async ({ canvasElement }) => {
        const el = box(canvasElement, 'Not available');
        await expect(el).toHaveAttribute('data-disabled');
        await expect(getComputedStyle(el).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-disabled'));
        // Disabled is a change of color, not a fade: the label turns `text.disabled`.
        const label = canvasElement.querySelector('.plus-form-checkbox-label');
        await expect(getComputedStyle(label).color).toBe(tokenColor(canvasElement, '--ds-text-disabled'));
        const stack = el.closest('.plus-field-stack');
        await expect([...stack.children].map((child) => getComputedStyle(child).opacity), 'nothing in the stack fades').toEqual([...stack.children].map(() => '1'));
    },
};

/** Disabled for a prerequisite the person can fix here; the description says what to do and stays at full contrast. */
export const DisabledWithReason = {
    render: () => <Checkbox id="cb-ex-reason" label="Text me reminders" description="Add a phone number first." isDisabled />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const el = box(canvasElement, 'Text me reminders');
        await expect(el).toHaveAttribute('data-disabled');
        const reason = canvas.getByText('Add a phone number first.');
        await expect(reason).toBeVisible();
        await expect(getComputedStyle(reason.closest('.plus-field-caption')).opacity).toBe('1');
        await expect(el).toHaveAccessibleDescription('Add a phone number first.');
    },
};

export const Required = {
    render: () => <Checkbox id="cb-ex-required" label="I accept the terms" isRequired labelMarker="required" />,
    play: async ({ canvasElement }) => {
        const cb = within(canvasElement).getByRole('checkbox', { name: 'I accept the terms' });
        await expect(cb).toHaveAttribute('aria-required', 'true');
        await expect(canvasElement.textContent).not.toContain('*');
    },
};

export const Description = {
    render: () => <Checkbox id="cb-ex-desc" label="Email reminders" description="Sent the evening before." />,
    play: async ({ canvasElement }) => {
        const el = box(canvasElement, 'Email reminders');
        const desc = canvasElement.ownerDocument.getElementById(el.getAttribute('aria-describedby'));
        await expect(desc.textContent).toBe('Sent the evening before.');
    },
};

export const Card = {
    render: () => <Checkbox id="cb-ex-card" label="Text reminders" description="Sent an hour before." appearance="card" defaultChecked />,
    play: async ({ canvasElement }) => {
        await expect(box(canvasElement, 'Text reminders')).toHaveAttribute('aria-checked', 'true');
    },
};

export const Soft = () => (
    <div style={stack}>
        <Checkbox
            id="cb-ex-soft-on"
            name="cb-ex-soft"
            label="Email summary"
            description="Sent after each completed session."
            appearance="soft"
            defaultChecked
        />
        <Checkbox
            id="cb-ex-soft-off"
            name="cb-ex-soft"
            label="Text reminder"
            description="Sent an hour before a session starts."
            appearance="soft"
        />
    </div>
);
Soft.play = async ({ canvasElement }) => {
    const first = box(canvasElement, 'Email summary');
    const second = box(canvasElement, 'Text reminder');
    const selectedRow = first.closest('.plus-choice-soft');
    const restRow = second.closest('.plus-choice-soft');

    // No checkbox box is visible; native role and aria-checked remain intact.
    await expect(getComputedStyle(first).opacity).toBe('0');
    await expect(getComputedStyle(second).opacity).toBe('0');
    await expect(first).toHaveAttribute('aria-checked', 'true');
    await expect(second).toHaveAttribute('aria-checked', 'false');

    // Rest row: neutral fill, transparent border, hidden trailing check.
    selectedRow.style.transition = 'none';
    restRow.style.transition = 'none';
    await expect(withForcedPseudo(canvasElement, ':hover', () => getComputedStyle(restRow).backgroundColor)).toBe(tokenColor(canvasElement, '--ds-background-neutral'));
    await expect(getComputedStyle(restRow).borderTopColor).toBe('rgba(0, 0, 0, 0)');
    await expect(getComputedStyle(restRow.querySelector('.plus-choice-soft-check')).opacity).toBe('0');

    // Selected row: selected fill, 1px selected border, visible trailing check (16px, selected icon color).
    await expect(withForcedPseudo(canvasElement, ':hover', () => getComputedStyle(selectedRow).backgroundColor)).toBe(tokenColor(canvasElement, '--ds-background-selected'));
    await expect(px(getComputedStyle(selectedRow).borderTopWidth)).toBe(1);
    await expect(getComputedStyle(selectedRow).borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-selected'));
    const check = selectedRow.querySelector('.plus-choice-soft-check');
    await expect(check).toHaveAttribute('aria-hidden', 'true');
    await expect(getComputedStyle(check).opacity).toBe('1');
    await expect(px(getComputedStyle(check).fontSize)).toBe(16);
    await expect(getComputedStyle(check).color).toBe(tokenColor(canvasElement, '--ds-icon-selected'));

    // Unselected pressed row steps to --ds-background-neutral-pressed.
    restRow.style.transition = 'none';
    const restPressed = withForcedPseudo(restRow, ':active', () => getComputedStyle(restRow).backgroundColor);
    await expect(restPressed).toBe(tokenColor(canvasElement, '--ds-background-neutral-pressed'));

    // Selected check passes 3:1 non-text contrast on --ds-background-selected in every color mode.
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        const ground = paintedOver(getComputedStyle(selectedRow).backgroundColor, token('--ds-surface'));
        await expect(
            contrastRatio(getComputedStyle(check).color, ground),
            `${mode}: selected soft check holds >= 3:1 contrast`
        ).toBeGreaterThanOrEqual(3);
    });
};

export const Tile = () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--inline-lg)' }}>
        <Checkbox
            id="cb-ex-tile-on"
            name="cb-ex-tile"
            label="Mastering content"
            description="Build concept fluency."
            illustration={<Illustration character="mastering-content" size={96} />}
            appearance="tile"
            defaultChecked
        />
        <Checkbox
            id="cb-ex-tile-off"
            name="cb-ex-tile"
            label="Student advocacy"
            description="Coach students to ask questions."
            illustration={<Illustration character="advocacy" size={96} />}
            appearance="tile"
        />
    </div>
);
Tile.play = async ({ canvasElement }) => {
    const first = box(canvasElement, 'Mastering content');
    const tile = first.closest('.plus-choice-tile');
    await expect(px(getComputedStyle(tile).width)).toBe(224);
    await expect(px(getComputedStyle(tile).borderTopWidth)).toBe(2);
    await expect(getComputedStyle(tile).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected'));
    await expect(tile.querySelector('.plus-choice-tile-illustration')).toHaveAttribute('aria-hidden', 'true');
};

const SQUARE_IMAGE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Crect width='10' height='10'/%3E%3C/svg%3E";
export const TileNarrowLargeIllustrations = () => (
    <div style={{ width: 320, /* 320px: the narrow-phone container width the ticket names */ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
        <Checkbox id="cb-narrow-character" name="cb-narrow-a" label="Character" illustration={<Illustration character="advocacy" size={240} />} appearance="tile" />
        <Checkbox
            id="cb-narrow-svg"
            name="cb-narrow-b"
            label="Svg"
            illustration={<svg viewBox="0 0 240 240" width="240" height="240" aria-hidden="true"><circle cx="120" cy="120" r="110" fill="var(--ds-icon-subtle)" /></svg>}
            appearance="tile"
        />
        <Checkbox
            id="cb-narrow-img"
            name="cb-narrow-c"
            label="Image"
            illustration={<img alt="" width="300" height="300" src={SQUARE_IMAGE} />}
            appearance="tile"
        />
        {/* 160px: the smallest container a tile is asked to fit */}
        <div style={{ width: 160 }}>
            <Checkbox id="cb-narrow-small" name="cb-narrow-small" label="Smallest" illustration={<Illustration character="advocacy" size={240} />} appearance="tile" />
        </div>
    </div>
);
TileNarrowLargeIllustrations.play = async ({ canvasElement }) => {
    const tiles = canvasElement.querySelectorAll('.plus-choice-tile');
    await expect(tiles.length).toBe(4);
    for (const tile of tiles) {
        const card = tile.getBoundingClientRect();
        const slotChild = tile.querySelector('.plus-choice-tile-illustration > *');
        // The line art (limbs included) when the child is a character, else the child itself.
        const art = (slotChild.querySelector('.plus-illustration__lines') || slotChild).getBoundingClientRect();
        const label = tile.querySelector('.plus-form-radio-label, .plus-form-checkbox-label, label').getBoundingClientRect();
        await expect(art.width).toBeGreaterThan(0);
        await expect(art.bottom).toBeLessThanOrEqual(label.top);
        await expect(art.left).toBeGreaterThanOrEqual(card.left);
        await expect(art.right).toBeLessThanOrEqual(card.right);
        await expect(art.top).toBeGreaterThanOrEqual(card.top);
        await expect(art.bottom).toBeLessThanOrEqual(card.bottom);
    }
};

/** Wrap: a label longer than its line takes more lines beside the box, which keeps its size and stays at the top. */
export const Overflow = {
    render: () => (
        <div style={{ width: '260px' /* demo frame */ }}>
            <Checkbox id="cb-overflow" label={LONG_SENTENCE} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const box = within(canvasElement).getByRole('checkbox');
        const row = canvasElement.querySelector('.plus-form-checkbox-row') || box.parentElement;
        await expectNoSilentClip(canvasElement);
        await expectInsideWell(row, canvasElement.firstElementChild);
        await expect(canvasElement).toHaveTextContent(LONG_SENTENCE);
        await expect(row.getBoundingClientRect().height).toBeGreaterThan(box.getBoundingClientRect().height * 2);
        await expect(box.getBoundingClientRect().width).toBe(box.getBoundingClientRect().height);
    },
};
