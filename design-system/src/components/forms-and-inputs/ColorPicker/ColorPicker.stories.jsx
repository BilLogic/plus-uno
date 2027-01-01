import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import { Card } from '@/components';
import ColorPicker from './ColorPicker';
import { groupArgTypes } from '@/lib/propGroups.js';

const OWN_PRESETS = [
    { value: '#ffffff', label: 'White' },
    { value: '#f2c94c', label: 'Sun' },
    { value: '#2272ba', label: 'Blue' },
    { value: '#222222', label: 'Ink' },
];

export default {
    title: 'Components/Forms and inputs/Color picker',
    component: ColorPicker,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: 'Choose a color by picking a preset, dragging or typing.',
            },
        },
    },
    argTypes: groupArgTypes(ColorPicker, {
        label: { control: 'text' },
        labelMarker: {
            control: 'select',
            options: ['required', 'optional'],
        },
        isLabelHidden: { control: 'boolean' },
        caption: { control: 'text' },
        value: { control: 'text' },
        defaultValue: { control: 'text' },
        disabled: { control: 'boolean' },
        invalid: { control: 'boolean' },
        errorMessage: { control: 'text' },
        open: { control: 'boolean' },
        defaultOpen: { control: 'boolean' },
    }),
};

export const InUse = {
    render: () => (
        <Card>
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--stack-lg)',
                    maxWidth: '340px' /* demo frame */,
                }}
            >
                <span style={typeStyle('heading-xs')}>Lincoln Middle School</span>
                <ColorPicker
                    id="cp-in-use"
                    label="School color"
                    defaultValue="#2a6fb0"
                    caption="Shows beside the school’s name."
                />
            </div>
        </Card>
    ),
};

export const Closed = {
    render: () => (
        <div style={{ maxWidth: '340px' /* demo frame */ }}>
            <ColorPicker id="cp-closed" label="School color" defaultValue="#2272ba" />
        </div>
    ),
};

export const Presets = {
    render: () => (
        <div style={{ maxWidth: '340px' /* demo frame */, minHeight: '420px' /* demo frame */ }}>
            <ColorPicker
                id="cp-presets"
                label="School color"
                defaultValue="#2272ba"
                defaultOpen
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const dialog = await within(document.body).findByRole('dialog', { name: 'School color' });
        await waitFor(() => {
            expect(getComputedStyle(dialog).opacity).toBe('1');
        });

        const options = within(dialog).getAllByRole('option');
        const firstTop = options[0].getBoundingClientRect().top;

        for (const option of options) {
            const rect = option.getBoundingClientRect();
            await expect(Math.round(rect.width)).toBe(24);
            await expect(Math.round(rect.height)).toBe(24);
            await expect(Math.abs(rect.top - firstTop)).toBeLessThanOrEqual(1);

            const check = option.querySelector('.plus-color-picker__check');
            if (option.getAttribute('aria-label') === 'Blue') {
                await expect(option).toHaveAttribute('aria-selected', 'true');
                await expect(getComputedStyle(check).visibility).toBe('visible');
            } else {
                await expect(option).not.toHaveAttribute('aria-selected', 'true');
                await expect(getComputedStyle(check).visibility).toBe('hidden');
            }
        }

        const blueOption = within(dialog).getByRole('option', { name: 'Blue' });
        await inEveryColorModeOf(canvasElement, async (mode) => {
            await expect(getComputedStyle(blueOption).backgroundColor, mode).toBe('rgb(34, 114, 186)');
        });
    },
};

export const Custom = {
    render: () => (
        <div style={{ maxWidth: '340px' /* demo frame */, minHeight: '420px' /* demo frame */ }}>
            <ColorPicker id="cp-custom" label="School color" defaultValue="#2a6fb0" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: /School color/ }));

        const dialog = await within(document.body).findByRole('dialog', { name: 'School color' });
        await waitFor(() => {
            expect(getComputedStyle(dialog).opacity).toBe('1');
        });

        await userEvent.click(within(dialog).getByRole('button', { name: 'Custom color' }));

        const area = dialog.querySelector('.plus-color-picker__area');
        const hue = dialog.querySelector('.plus-color-picker__hue');
        const thumbs = Array.from(dialog.querySelectorAll('.plus-color-picker__thumb'));

        await expect(Math.round(area.getBoundingClientRect().height)).toBe(128);
        await expect(Math.round(hue.getBoundingClientRect().height)).toBe(12);
        for (const thumb of thumbs) {
            const rect = thumb.getBoundingClientRect();
            await expect(Math.round(rect.width)).toBe(16);
            await expect(Math.round(rect.height)).toBe(16);
        }

        const hexInput = within(dialog).getByRole('textbox', { name: 'Hex' });
        const areaRect = area.getBoundingClientRect();
        const beforeAreaHex = hexInput.value;

        await userEvent.pointer([
            {
                keys: '[MouseLeft>]',
                target: area,
                coords: {
                    clientX: areaRect.left + areaRect.width / 2,
                    clientY: areaRect.top + areaRect.height / 2,
                },
            },
            {
                target: area,
                coords: { clientX: areaRect.right, clientY: areaRect.top },
            },
            {
                keys: '[/MouseLeft]',
                target: area,
                coords: { clientX: areaRect.right, clientY: areaRect.top },
            },
        ]);

        await expect(hexInput.value).not.toBe(beforeAreaHex);
        const areaThumbRect = thumbs[0].getBoundingClientRect();
        await expect(Math.abs(areaThumbRect.left + areaThumbRect.width / 2 - areaRect.right)).toBeLessThanOrEqual(1);
        await expect(Math.abs(areaThumbRect.top + areaThumbRect.height / 2 - areaRect.top)).toBeLessThanOrEqual(1);

        const hueRect = hue.getBoundingClientRect();
        const targetHueX = hueRect.left + hueRect.width * 0.5;
        const targetHueY = hueRect.top + hueRect.height / 2;
        const beforeHueHex = hexInput.value;

        await userEvent.pointer([
            {
                keys: '[MouseLeft>]',
                target: hue,
                coords: { clientX: hueRect.left + 2, clientY: targetHueY },
            },
            {
                target: hue,
                coords: { clientX: targetHueX, clientY: targetHueY },
            },
            {
                keys: '[/MouseLeft]',
                target: hue,
                coords: { clientX: targetHueX, clientY: targetHueY },
            },
        ]);

        await expect(hexInput.value).not.toBe(beforeHueHex);
        const hueThumbRect = thumbs[1].getBoundingClientRect();
        await expect(Math.abs(hueThumbRect.left + hueThumbRect.width / 2 - targetHueX)).toBeLessThanOrEqual(1);

        await userEvent.clear(hexInput);
        await userEvent.type(hexInput, '#147d6a{Enter}');
        await expect(hexInput.value.toLowerCase()).toBe('#147d6a');
    },
};

/** Escape while a color is being dragged closes the popup and ends the drag: the last color stays and is reported once. */
export const EscapeEndsADrag = {
    args: { onValueChange: fn(), onValueCommit: fn() },
    render: (args) => (
        <div style={{ maxWidth: '340px' /* demo frame */, minHeight: '620px' /* demo frame */ }}>
            <ColorPicker id="cp-drag" label="School color" defaultValue="#2272ba" {...args} />
        </div>
    ),
    play: async ({ canvasElement, args }) => {
        const field = within(canvasElement).getByRole('button', { name: /School color/ });
        const page = within(canvasElement.ownerDocument.body);
        const drag = (target, type, at) => {
            const box = target.getBoundingClientRect();
            target.dispatchEvent(new PointerEvent(type, {
                bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, pointerType: 'mouse', button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1,
                clientX: box.left + box.width * at, clientY: box.top + box.height / 2,
            }));
        };
        for (const name of ['Color', 'Hue']) {
            await userEvent.click(field);
            await userEvent.click(await page.findByRole('button', { name: 'Custom color' }));
            const surface = canvasElement.ownerDocument.querySelector(name === 'Hue' ? '.plus-color-picker__hue' : '.plus-color-picker__area');
            args.onValueCommit.mockClear();
            drag(surface, 'pointerdown', 0.3);
            drag(surface, 'pointermove', 0.6);
            await waitFor(() => expect(args.onValueChange.mock.lastCall[1].reason).toBe('drag'));
            await userEvent.keyboard('{Escape}');
            const [kept] = args.onValueChange.mock.lastCall;
            const steps = args.onValueChange.mock.calls.length;

            // The pointer is still down, and goes on moving.
            drag(surface, 'pointermove', 0.9);
            await waitFor(() => expect(page.queryByRole('dialog')).toBeNull());
            drag(canvasElement, 'pointermove', 0.1);
            await new Promise((resolve) => { requestAnimationFrame(() => requestAnimationFrame(resolve)); });
            drag(canvasElement, 'pointerup', 0.1);
            await expect(args.onValueChange, `${name}: no color after the close`).toHaveBeenCalledTimes(steps);
            await expect(field).toHaveAccessibleName(new RegExp(kept));
            await expect(args.onValueCommit.mock.calls.map(([color]) => color)).toEqual([kept]);
            await expect(field).toHaveFocus();
        }
    },
};

export const Disabled = {
    render: () => (
        <div style={{ maxWidth: '340px' /* demo frame */ }}>
            <ColorPicker id="cp-disabled" label="School color" defaultValue="#2272ba" disabled />
        </div>
    ),
};

export const Invalid = {
    render: () => (
        <div style={{ maxWidth: '340px' /* demo frame */ }}>
            <ColorPicker
                id="cp-invalid"
                label="School color"
                defaultValue="#2272ba"
                invalid
                errorMessage="Pick a color no other school uses."
            />
        </div>
    ),
};

export const Focused = {
    render: () => (
        <div style={{ maxWidth: '340px' /* demo frame */ }}>
            <ColorPicker id="cp-focused" label="School color" defaultValue="#2272ba" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const button = within(canvasElement).getByRole('button', { name: /School color/ });
        await userEvent.tab();
        await expect(button).toHaveFocus();
        await waitFor(() => {
            expect(getComputedStyle(button).outlineWidth).toBe('2px');
            expect(getComputedStyle(button).outlineStyle).not.toBe('none');
        });
    },
};

export const Narrow = {
    render: () => (
        <div style={{ maxWidth: '320px' /* demo frame */, minHeight: '420px' /* demo frame */ }}>
            <ColorPicker
                id="cp-narrow"
                label="School color"
                defaultValue="#2272ba"
                defaultOpen
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const frame = canvasElement.querySelector('div[style*="320px"]');
        const dialog = await within(document.body).findByRole('dialog', { name: 'School color' });
        await waitFor(() => {
            expect(getComputedStyle(dialog).opacity).toBe('1');
        });

        const dialogRect = dialog.getBoundingClientRect();
        await expect(Math.round(dialogRect.width)).toBe(Math.round(frame.getBoundingClientRect().width));
        await expect(dialogRect.right).toBeLessThanOrEqual(window.innerWidth);
        await expect(dialog.scrollWidth).toBeLessThanOrEqual(dialog.clientWidth + 1);

        const options = within(dialog).getAllByRole('option');
        const firstRowTop = options[0].getBoundingClientRect().top;
        const secondRowTop = options[5].getBoundingClientRect().top;

        await expect(secondRowTop).toBeGreaterThan(options[0].getBoundingClientRect().bottom);
        for (const option of options.slice(0, 5)) {
            await expect(Math.abs(option.getBoundingClientRect().top - firstRowTop)).toBeLessThanOrEqual(1);
        }
        for (const option of options.slice(5)) {
            await expect(Math.abs(option.getBoundingClientRect().top - secondRowTop)).toBeLessThanOrEqual(1);
        }
    },
};

export const OwnPresets = {
    render: () => (
        <div style={{ maxWidth: '340px' /* demo frame */, minHeight: '420px' /* demo frame */ }}>
            <ColorPicker
                id="cp-own-presets"
                label="School color"
                defaultValue="#ffffff"
                presets={OWN_PRESETS}
                defaultOpen
            />
        </div>
    ),
};

export const Interactive = {
    args: {
        id: 'cp-interactive',
        label: 'School color',
        defaultValue: '#2272ba',
        caption: 'Shows beside the school’s name.',
        disabled: false,
        invalid: false,
        errorMessage: '',
        onValueChange: fn(),
        onValueCommit: fn(),
        onOpenChange: fn(),
    },
    render: (args) => (
        <div style={{ maxWidth: '340px' /* demo frame */ }}>
            <ColorPicker {...args} />
        </div>
    ),
};
