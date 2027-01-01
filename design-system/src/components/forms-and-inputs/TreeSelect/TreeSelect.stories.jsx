import { expectMenuExit } from '@/storybook-docs/lib/overlay-motion-plays';
import { withReducedMotion } from '@/storybook-docs/lib/reduced-motion.js';
import { px, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import React, { useEffect, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { expectRest, expectHovered, expectFocused, expectDisabled, expectInvalid } from '../_internal/fieldStatePlays';
import TreeSelect from './TreeSelect';
import { LONG_TOPIC, expectNoSilentClip, expectInsideWell, expectFullTextReachable } from '../../_internal/overflowPlays';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import { groupArgTypes } from '@/lib/propGroups.js';

export default {
    title: 'Components/Forms and inputs/Select/Tree select',
    component: TreeSelect,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Tree select allows selection from hierarchical data. The trigger input opens a panel of expandable tree nodes; in single mode clicking a node selects it, while with `multiple` checkboxes cascade through the branch with indeterminate parent states.',
            },
        },
    },
    argTypes: groupArgTypes(TreeSelect, {
        children: {
            storyOnly: true,
            table: { disable: true },
        },
        onClick: {
            storyOnly: true,
            table: { disable: true },
        },
        style: { table: { disable: true } },
        contentPreset: {
            storyOnly: true,
            control: 'select',
            options: ['empty', 'preselected'],
            table: { disable: true },
        },
        options: {
            table: { disable: true, category: 'Development' },
        },
        value: {
            table: { disable: true, category: 'Development' },
        },
        label: {
            control: 'text',
            table: { category: 'Content' },
        },
        multiple: {
            control: 'boolean',
            table: { category: 'Design' },
        },
        spacing: {
            control: { type: 'inline-radio' },
            options: ['default', 'compact'],
            table: { category: 'Design' },
        },
        disabled: {
            control: 'boolean',
            table: { category: 'Behavior' },
        },
        invalid: {
            control: 'boolean',
            table: { category: 'Behavior' },
        },
        onValueChange: {
            table: { disable: true, category: 'Development' },
        },
        placeholder: {
            control: 'text',
            table: { category: 'Content' },
        },
    }),
};

const sampleOptions = [
    {
        label: 'Algebra',
        value: 'algebra',
        children: [
            {
                label: 'Linear equations',
                value: 'linear-equations',
                children: [
                    { label: 'Two-step equations', value: 'two-step' },
                    { label: 'Slope and intercept', value: 'slope-intercept' },
                ],
            },
            {
                label: 'Quadratics',
                value: 'quadratics',
                children: [
                    { label: 'Factoring', value: 'factoring' },
                    { label: 'Quadratic formula', value: 'quadratic-formula' },
                ],
            },
        ],
    },
    {
        label: 'Geometry',
        value: 'geometry',
        children: [
            {
                label: 'Triangles',
                value: 'triangles',
                children: [
                    { label: 'Pythagorean theorem', value: 'pythagorean' },
                    { label: 'Congruence and similarity', value: 'congruence' },
                ],
            },
            { label: 'Circles and arcs', value: 'circles' },
        ],
    },
];

export const Overview = () => {
    const [value, setValue] = useState([]);

    return (
        <div style={{ maxWidth: '400px' /* demo frame */ }}>
            <TreeSelect
                id="tree-select-overview"
                aria-label="Topic"
                value={value}
                options={sampleOptions}
                onValueChange={setValue}
                multiple
                placeholder="Please select"
            />
        </div>
    );
};

const fieldWrap = { maxWidth: '400px' /* demo frame */ };

/** Single select: clicking any node selects it and closes the panel. */
export const SingleSelect = () => {
    const [value, setValue] = useState('');
    return (
        <div style={fieldWrap}>
            <TreeSelect id="tree-select-single" label="Topic" value={value} options={sampleOptions} onValueChange={setValue} />
        </div>
    );
};

/** Multi select: a parent's check cascades to its children; a partly checked branch is indeterminate. */
export const MultiSelect = () => {
    const [value, setValue] = useState(['factoring', 'quadratic-formula', 'quadratics']);
    return (
        <div style={fieldWrap}>
            <TreeSelect id="tree-select-multi" label="Topics" value={value} options={sampleOptions} onValueChange={setValue} multiple />
        </div>
    );
};
MultiSelect.play = async ({ canvasElement }) => {
    // Its picks read as one line of text, so the field stays at the control height however many are picked.
    const box = within(canvasElement).getByRole('combobox', { name: 'Topics' }).closest('.plus-field');
    await expect(box.getBoundingClientRect().height).toBe(40);
};

export const SpacingDefault = () => (
    <div style={fieldWrap}>
        <TreeSelect id="tree-select-default" label="Topics" value={[]} options={sampleOptions} onValueChange={() => {}} multiple />
    </div>
);

export const SpacingCompact = () => (
    <div style={fieldWrap}>
        <TreeSelect id="tree-select-compact" label="Topics" spacing="compact" value={[]} options={sampleOptions} onValueChange={() => {}} multiple />
    </div>
);

export const Interactive = (args) => {
    const presetValue = args.contentPreset === 'preselected'
        ? (args.multiple ? ['factoring', 'quadratic-formula', 'quadratics'] : 'factoring')
        : (args.multiple ? [] : '');
    const [value, setValue] = useState(presetValue);

    useEffect(() => {
        setValue(args.contentPreset === 'preselected'
            ? (args.multiple ? ['factoring', 'quadratic-formula', 'quadratics'] : 'factoring')
            : (args.multiple ? [] : ''));
    }, [args.contentPreset, args.multiple]);

    const selectionSummary = args.multiple
        ? (Array.isArray(value) && value.length > 0 ? value.join(', ') : '')
        : (value || '');

    return (
        <div style={{ maxWidth: '400px' /* demo frame */ }}>
            <TreeSelect
                id="tree-select-interactive"
                label={args.label}
                value={value}
                options={sampleOptions}
                onValueChange={setValue}
                multiple={args.multiple}
                spacing={args.spacing}
                disabled={args.disabled}
                invalid={args.invalid}
                errorMessage={args.invalid ? 'Pick a topic.' : undefined}
                placeholder={args.placeholder}
            />
            {selectionSummary && (
                <p style={{ marginTop: 'var(--stack-md)', ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                    Selected: {selectionSummary}
                </p>
            )}
        </div>
    );
};

Interactive.args = {
    contentPreset: 'empty',
    label: 'Topic',
    multiple: true,
    spacing: 'default',
    disabled: false,
    invalid: false,
    placeholder: 'Please select',
};

/** One story per state, for the Examples tab. */
const controlOf = (canvasElement) => within(canvasElement).getByRole('combobox', { name: 'Topic' });
const wrap = { maxWidth: '400px' /* demo frame */, minHeight: '40px' /* demo frame */ };

export const Rest = {
    render: () => <div style={wrap}><TreeSelect id="treeselect-ex-rest" label="Topic" options={sampleOptions} value={[]} onValueChange={() => {}} placeholder="Please select" /></div>,
    play: async ({ canvasElement }) => {
        await expectRest(canvasElement, controlOf(canvasElement));
        await expect(px(getComputedStyle(canvasElement.querySelector('.plus-tree-select-arrow')).fontSize), 'tree select caret is --icon-sm').toBe(tokenLength(canvasElement, '--icon-sm'));
    },
};

export const Hovered = {
    render: () => <div style={wrap}><TreeSelect id="treeselect-ex-hover" label="Topic" options={sampleOptions} value={[]} onValueChange={() => {}} placeholder="Please select" /></div>,
    play: async ({ canvasElement }) => expectHovered(canvasElement, controlOf(canvasElement)),
};

export const Focused = {
    render: () => <div style={wrap}><TreeSelect id="treeselect-ex-focus" label="Topic" options={sampleOptions} value={[]} onValueChange={() => {}} placeholder="Please select" /></div>,
    play: async ({ canvasElement }) => expectFocused(canvasElement, controlOf(canvasElement)),
};

export const FieldDisabled = {
    render: () => <div style={wrap}><TreeSelect id="treeselect-ex-disabled" label="Topic" options={sampleOptions} value={[]} onValueChange={() => {}} placeholder="Please select" disabled /></div>,
    play: async ({ canvasElement }) => expectDisabled(canvasElement, controlOf(canvasElement)),
};

export const FieldInvalid = {
    render: () => <div style={wrap}><TreeSelect id="treeselect-ex-invalid" label="Topic" options={sampleOptions} value={[]} onValueChange={() => {}} placeholder="Please select" invalid errorMessage="Pick a topic." /></div>,
    play: async ({ canvasElement }) => expectInvalid(canvasElement, controlOf(canvasElement)),
};

const motionTreeOptions = [{ value: 'school', label: 'Lincoln School', children: [{ value: 'student', label: 'Ana Ruiz' }] }];
/** It opens and closes with a plain fade on appearance.fast: no clip, scale or travel. */
export const OpensWithAFade = {
    render: () => <TreeSelect label="Student" options={motionTreeOptions} />,
    play: async ({ canvasElement }) => {
        await userEvent.click(within(canvasElement).getByRole('combobox'));
        const parent = await within(canvasElement.ownerDocument.body).findByRole('treeitem', { name: 'Lincoln School' });
        const surface = parent.closest('.plus-tree-select-menu');
        await expectMenuExit(surface, () => parent.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })), false);
    },
};

const treeMotionPlay = (reduced = false) => async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('combobox'));
    const popup = within(canvasElement.ownerDocument.body);
    const parent = await popup.findByRole('treeitem', { name: 'Lincoln School' });
    parent.focus();
    await userEvent.keyboard('{ArrowRight}');
    const child = await popup.findByRole('treeitem', { name: 'Ana Ruiz' });
    const reveal = child.parentElement;
    await expect(reveal.style.height).not.toBe('');
    if (reduced) await expect(reveal.style.height).toBe('auto');
    await waitFor(() => expect(reveal.getBoundingClientRect().height).toBeGreaterThan(0));
    await userEvent.keyboard('{ArrowLeft}');
    await expect(parent).toHaveAttribute('aria-expanded', 'false');
    await expect(child.isConnected).toBe(true);
    await waitFor(() => expect(child.isConnected).toBe(false));
    const surface = parent.closest('.plus-tree-select-menu');
    await expectMenuExit(surface, () => parent.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })), reduced);
};
export const MotionOpenClose = { render: () => <TreeSelect label="Student" options={motionTreeOptions} />, play: treeMotionPlay() };
export const MotionReduced = { ...MotionOpenClose, decorators: [withReducedMotion], play: treeMotionPlay(true) };

export const MotionKeyboardOpen = {
    ...MotionOpenClose,
    play: async ({ canvasElement }) => {
        const field = within(canvasElement).getByRole('combobox');
        field.focus();
        await userEvent.keyboard('{ArrowDown}');
        const surface = await waitFor(() => {
            const element = canvasElement.ownerDocument.querySelector('.plus-listbox');
            expect(element).not.toBeNull();
            return element;
        });
        await expect(getComputedStyle(surface).animationName).toBe('none');
        await expect(surface).toBeVisible();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(surface.isConnected).toBe(false));
    },
};

/** Truncate: a chosen path longer than the field keeps one line and the chevron keeps its place. */
export const Overflow = {
    render: () => (
        <div style={{ width: '240px' /* demo frame */ }}>
            <TreeSelect
                id="tree-select-overflow"
                label="Topic"
                value={'long'}
                options={[{ value: 'long', label: LONG_TOPIC }]}
                onValueChange={() => {}}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const box = canvasElement.querySelector('.plus-field');
        const clipped = await expectNoSilentClip(box);
        await expect(clipped.length, 'the long value is clipped, so the rule is exercised').toBeGreaterThan(0);
        await expectInsideWell(box, canvasElement.firstElementChild);
        await expect(Math.round(box.getBoundingClientRect().height)).toBe(40);
        const input = box.querySelector('input');
        await expect(input.value).toContain(LONG_TOPIC);
        await expectFullTextReachable(canvasElement, input, input.value);
    },
};
