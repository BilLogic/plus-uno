import { expect, within } from 'storybook/test';

import { Checkbox, ChoiceGrid, DynamicTable, Radio } from '@/components';
import OptionRow from '@/lib/menu/OptionRow.jsx';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes';
import { contrastRatio, paintedOver } from '@/storybook-docs/lib/contrast';
import { withForcedPseudo } from '@/storybook-docs/lib/force-pseudo';
import { appliedTo, conditionRules } from '@/storybook-docs/lib/media-rules';

/**
 * The checkbox and radio mark: one drawing (`styles/_choice-mark.scss`) in a
 * form, a menu and a grid.
 *
 * A form's mark is a control with an element inside it and a menu's is one
 * element with a `::before`, so `inkOf` reads either. A selected radio is open:
 * a ring, the ground, and a dot. Its parts are whole pixels, which is what keeps
 * the dot round and in the middle at 1x.
 */
export default {
    title: 'Components/Forms and inputs/Choice mark',
    tags: ['!dev', '!autodocs'],
    parameters: { docs: { disable: true } },
};

const px = (value) => parseFloat(value);
const TRANSPARENT = 'rgba(0, 0, 0, 0)';

/** The check, dash or dot inside a mark: its style, and its box measured from the mark's own corner. */
const inkOf = (mark) => {
    const child = mark.querySelector('.plus-form-checkbox-indicator, .plus-form-radio-indicator');
    const style = getComputedStyle(child ?? mark, child ? null : '::before');
    const edge = px(getComputedStyle(mark).borderTopWidth);
    return {
        style,
        left: px(style.left) + edge,
        top: px(style.top) + edge,
        width: px(style.width),
        height: px(style.height),
    };
};

/** What a person sees of a mark. */
const drawingOf = (mark) => {
    const { width, height, borderTopWidth, borderTopColor, borderTopLeftRadius, backgroundColor } = getComputedStyle(mark);
    const { style, ...box } = inkOf(mark);
    return {
        width, height, borderTopWidth, borderTopColor, borderTopLeftRadius, backgroundColor,
        ink: { ...box, color: style.backgroundColor, mask: style.maskImage, transform: style.transform },
    };
};

const menuMark = (canvasElement, name) => within(canvasElement).getByRole('option', { name }).querySelector('.plus-option-row-check');

/** A form and a menu draw the same mark, in every state both have. */
export const OneDrawing = () => (
    <div style={{ display: 'flex', gap: 'var(--inline-lg)' }}>
        <div>
            <Checkbox label="Box" />
            <Checkbox label="Box, selected" defaultChecked />
            <Checkbox label="Box, mixed" isIndeterminate />
            <Checkbox label="Box, selected, disabled" defaultChecked disabled />
            <Radio name="mark-1" label="Ring" />
            <Radio name="mark-2" label="Ring, selected" defaultChecked />
            <Radio name="mark-3" label="Ring, selected, disabled" defaultChecked disabled />
        </div>
        <div role="listbox" aria-label="Marks" aria-multiselectable="true">
            <OptionRow label="Box" elemBefore={<OptionRow.Checkbox checked={false} />} />
            <OptionRow label="Box, selected" elemBefore={<OptionRow.Checkbox checked />} />
            <OptionRow label="Box, mixed" elemBefore={<OptionRow.Checkbox checked={false} indeterminate />} />
            <OptionRow label="Box, selected, disabled" disabled elemBefore={<OptionRow.Checkbox checked />} />
            <OptionRow label="Ring" elemBefore={<OptionRow.Radio checked={false} />} />
            <OptionRow label="Ring, selected" elemBefore={<OptionRow.Radio checked />} />
            <OptionRow label="Ring, selected, disabled" disabled elemBefore={<OptionRow.Radio checked />} />
        </div>
    </div>
);
OneDrawing.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const control = (name) => canvas.getByRole(name.startsWith('Box') ? 'checkbox' : 'radio', { name });
    const names = canvas.getAllByRole('option').map((row) => row.textContent);
    await expect(names).toHaveLength(7);
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        for (const name of names) {
            await expect(drawingOf(menuMark(canvasElement, name)), `${mode}: ${name}`).toEqual(drawingOf(control(name)));
        }

        // The edge is thin and the check is a stroke on the selected fill.
        const box = drawingOf(control('Box, selected'));
        await expect(box.borderTopWidth).toBe('1px');
        await expect(box.backgroundColor, `${mode}: the selected fill`).toBe(token('--ds-background-selected-bold'));
        await expect(box.ink.color, `${mode}: the check`).toBe(token('--ds-icon-inverse'));
        await expect(box.ink.mask, 'the check has round ends').toContain("stroke-linecap='round'");

        const mixed = drawingOf(control('Box, mixed'));
        await expect(mixed.ink.mask, 'the dash is drawn with the stroke of the check').toBe(box.ink.mask.replace('M4 8.3l2.8 2.8 5.2-6.1', 'M4 8h8'));
        await expect(mixed.ink.mask).not.toBe(box.ink.mask);

        // The radio is open: the ground shows between the ring and the dot.
        const ring = drawingOf(control('Ring, selected'));
        await expect(ring.borderTopWidth).toBe('1px');
        await expect(ring.backgroundColor, `${mode}: no fill behind the dot`).toBe(TRANSPARENT);
        await expect(ring.borderTopColor, `${mode}: the ring`).toBe(token('--ds-border-selected'));
        await expect(ring.ink.color, `${mode}: the dot`).toBe(token('--ds-background-selected-bold'));
    });
};

const DAYS = [{ id: 'mon', label: 'Monday' }];
const TIMES = [{ id: 'am', label: 'Morning' }, { id: 'pm', label: 'Evening' }];
/** `size`, and the ring, gap and dot it draws. */
const SIZES = [
    [undefined, { ring: 16, gap: 3, dot: 8 }],
    [12, { ring: 10, gap: 2, dot: 4 }],
    [14, { ring: 12, gap: 2, dot: 6 }],
    [16, { ring: 12, gap: 2, dot: 6 }],
];

/** At every size a Choice grid draws, the dot is round, whole and in the middle of its ring. */
export const DotInTheMiddle = () => (
    <div style={{ display: 'grid', gap: 'var(--stack-lg)' }}>
        {SIZES.map(([size]) => (
            <div key={size ?? 'default'} data-size-case={size ?? 'default'}>
                <ChoiceGrid id={`mark-grid-${size}`} type="radio" size={size} rows={DAYS} columns={TIMES} value={{ mon: 'am' }} onValueChange={() => {}} />
            </div>
        ))}
    </div>
);
DotInTheMiddle.play = async ({ canvasElement }) => {
    for (const [size, { ring, gap, dot }] of SIZES) {
        const label = `size ${size ?? 'default'}`;
        const mark = canvasElement.querySelector(`[data-size-case="${size ?? 'default'}"] [role="radio"][aria-checked="true"]`);
        const box = mark.getBoundingClientRect();
        const ink = mark.querySelector('.plus-form-radio-indicator').getBoundingClientRect();
        await expect([box.width, box.height], `${label}: the ring`).toEqual([ring, ring]);
        await expect([ink.width, ink.height], `${label}: the dot`).toEqual([dot, dot]);
        const around = [ink.left - box.left, box.right - ink.right, ink.top - box.top, box.bottom - ink.bottom]
            .map((side) => Math.round(side * 1000) / 1000);
        // One pixel of each side is the ring itself.
        await expect(around, `${label}: the same gap on every side`).toEqual(Array(4).fill(gap + 1));
    }
};

/** A mark and the first line of its label share a middle. */
export const LevelWithItsLabel = () => (
    <div>
        <Checkbox label="Box" defaultChecked />
        <Radio name="mark-level" label="Ring" defaultChecked />
        <div role="listbox" aria-label="Marks">
            <OptionRow label="Row box" elemBefore={<OptionRow.Checkbox checked />} />
            <OptionRow label="Row ring" elemBefore={<OptionRow.Radio checked />} />
            <OptionRow label="Small row ring" spacing="compact" elemBefore={<OptionRow.Radio checked />} />
        </div>
    </div>
);
LevelWithItsLabel.play = async ({ canvasElement }) => {
    const middle = (el) => {
        const { top, bottom } = el.getBoundingClientRect();
        return (top + bottom) / 2;
    };
    const pairs = [
        ...[...canvasElement.querySelectorAll('.plus-form-checkbox-row, .plus-form-radio-row')]
            .map((row) => [row.querySelector('[role]'), row.querySelector('label')]),
        ...[...canvasElement.querySelectorAll('.plus-option-row')]
            .map((row) => [row.querySelector('.plus-option-row-check'), row.querySelector('.plus-option-row-label')]),
    ];
    await expect(pairs).toHaveLength(5);
    for (const [mark, label] of pairs) {
        await expect(middle(mark), label.textContent).toBeCloseTo(middle(label), 1);
    }
};

/** The surfaces a mark is drawn on, and what a row lays over them. */
const SURFACES = ['--ds-surface', '--ds-surface-sunken', '--ds-surface-overlay', '--ds-surface-raised'];
const AT_REST = [null, '--ds-background-neutral-subtle-hovered'];
const PICKED = ['--ds-background-selected', '--ds-background-selected-hovered', '--ds-background-selected-pressed'];

/** An edge, a ring and a dot are at least 3 to 1 on every ground they sit on, rows under the pointer included. */
export const SeenOnEveryGround = () => (
    <div>
        <Radio name="mark-seen-1" label="Ring" />
        <Radio name="mark-seen-2" label="Ring, invalid" invalid />
        <Radio name="mark-seen-3" label="Ring, selected" defaultChecked />
        <div role="listbox" aria-label="Marks">
            <OptionRow label="Row ring" elemBefore={<OptionRow.Radio checked={false} />} />
        </div>
        <DynamicTable
            label="Students"
            isSelectable
            head={{ cells: [{ key: 'name', content: 'Name' }] }}
            rows={[{ key: 'row', cells: [{ key: 'name', content: 'Row' }] }]}
        />
    </div>
);
SeenOnEveryGround.play = async ({ canvasElement }) => {
    const radio = (name) => within(canvasElement).getByRole('radio', { name });
    const edge = (el) => getComputedStyle(el).borderTopColor;
    const row = within(canvasElement).getByRole('option', { name: 'Row ring' });
    const tableBox = canvasElement.querySelector('tbody [role="checkbox"]');
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        const dot = inkOf(radio('Ring, selected')).style.backgroundColor;
        const pressed = withForcedPseudo(row, ':active', () => edge(menuMark(canvasElement, 'Row ring')));
        const pressedInTable = withForcedPseudo(tableBox.closest('tr'), ':active', () => edge(tableBox));
        const cases = [
            ['an unselected edge', edge(radio('Ring')), AT_REST],
            ['an unselected edge in a pressed row', pressed, ['--ds-background-neutral-subtle-pressed']],
            ['an unselected edge in a pressed table row', pressedInTable, ['--ds-background-neutral-subtle-pressed']],
            ['an invalid edge', edge(radio('Ring, invalid')), AT_REST],
            ['the ring', edge(radio('Ring, selected')), [...AT_REST, ...PICKED]],
            ['the dot', dot, [...AT_REST, ...PICKED]],
        ];
        for (const surface of SURFACES) {
            for (const [part, color, rows] of cases) {
                for (const over of rows) {
                    const ground = over ? paintedOver(token(over), token(surface)) : token(surface);
                    await expect(contrastRatio(color, ground), `${mode}: ${part} on ${surface} ${over ?? ''}`).toBeGreaterThanOrEqual(3);
                }
            }
        }
    });
};

/** Focus adds the ring around a mark and leaves the mark as it was, so a radio that is not selected never shows two rings of one color. */
export const FocusLeavesTheMark = () => (
    <div>
        <Radio name="mark-focus-1" label="Ring" />
        <Radio name="mark-focus-2" label="Ring, selected" defaultChecked />
        <Checkbox label="Box" />
    </div>
);
FocusLeavesTheMark.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const marks = [canvas.getByRole('radio', { name: 'Ring' }), canvas.getByRole('radio', { name: 'Ring, selected' }), canvas.getByRole('checkbox')];
    await inEveryColorModeOf(canvasElement, async (mode) => {
        for (const mark of marks) {
            const resting = drawingOf(mark);
            mark.focus({ focusVisible: true });
            const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(mark);
            await expect({ outlineStyle, outlineWidth, outlineOffset }, mode).toEqual({ outlineStyle: 'solid', outlineWidth: '2px', outlineOffset: '2px' });
            await expect(drawingOf(mark), mode).toEqual(resting);
            mark.blur();
        }
    });
};

/**
 * Forced colors repaint every fill, so a mark that says nothing about them looks
 * empty when it is selected. The rules written for that mode are read rather than
 * the mode turned on: the runner can only do that for every story at once.
 */
export const KeptInForcedColors = () => (
    <div>
        <Checkbox label="Box, selected" defaultChecked />
        <Checkbox label="Box, disabled" defaultChecked disabled />
        <Radio name="mark-forced-1" label="Ring, selected" defaultChecked />
        <Radio name="mark-forced-2" label="Ring, disabled" defaultChecked disabled />
    </div>
);
KeptInForcedColors.play = async ({ canvasElement }) => {
    const rules = conditionRules(canvasElement.ownerDocument, /^\(forced-colors:\s*active\)$/);
    const last = (el, property) => appliedTo(rules, el).map((rule) => rule.style.getPropertyValue(property)).filter(Boolean).at(-1);
    const forced = (name) => {
        const mark = within(canvasElement).getByRole(name.startsWith('Box') ? 'checkbox' : 'radio', { name });
        return [last(mark, 'border-color'), last(mark, 'background-color'), last(mark.firstElementChild, 'background-color')]
            .map((color) => color?.toLowerCase());
    };
    // The edge, the inside, and the check or the dot.
    await expect(forced('Box, selected')).toEqual(['highlight', 'highlight', 'highlighttext']);
    await expect(forced('Ring, selected')).toEqual(['highlight', 'canvas', 'highlight']);
    await expect(forced('Box, disabled')).toEqual(['graytext', 'canvas', 'graytext']);
    await expect(forced('Ring, disabled')).toEqual(['graytext', 'canvas', 'graytext']);
};

/** Disabled wins over read-only, selected or not. */
export const DisabledAndReadOnly = () => (
    <div>
        <Radio name="mark-both-1" label="Ring" disabled readOnly />
        <Radio name="mark-both-2" label="Ring, selected" defaultChecked disabled readOnly />
        <Checkbox label="Box" disabled readOnly />
    </div>
);
DisabledAndReadOnly.play = async ({ canvasElement }) => {
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        for (const mark of canvasElement.querySelectorAll('[role="radio"], [role="checkbox"]')) {
            await expect(getComputedStyle(mark).backgroundColor, mode).toBe(token('--ds-background-disabled'));
        }
    });
};
