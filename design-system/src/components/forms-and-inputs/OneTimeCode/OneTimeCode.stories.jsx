import React, { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import { Button, Link } from '@/components';
import { Card } from '@/templates';
import OneTimeCode from './OneTimeCode';

export default {
    title: 'Components/Forms and inputs/One-time code',
    component: OneTimeCode,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: 'Separate boxes for a short code sent by email or text.',
            },
        },
    },
    argTypes: {
        label: { control: 'text' },
        labelMarker: {
            control: 'select',
            options: [undefined, 'required', 'optional'],
        },
        isLabelHidden: { control: 'boolean' },
        caption: { control: 'text' },
        maxLength: { control: 'number' },
        value: { control: 'text' },
        defaultValue: { control: 'text' },
        required: { control: 'boolean' },
        disabled: { control: 'boolean' },
        invalid: { control: 'boolean' },
        errorMessage: { control: 'text' },
        isLoading: { control: 'boolean' },
        loadingLabel: { control: 'text' },
    },
};

export const InUse = {
    render: () => {
        const [code, setCode] = useState('');
        return (
            <Card>
                <form
                    onSubmit={(event) => event.preventDefault()}
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--stack-lg)',
                    }}
                >
                    <div
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 'var(--stack-xs)',
                        }}
                    >
                        <span style={typeStyle('heading-xs')}>Check your email</span>
                        <span
                            style={{
                                ...typeStyle('body-default'),
                                color: 'var(--ds-text-subtle)',
                            }}
                        >
                            We sent a 6-digit code to jordan.diaz@example.edu.
                        </span>
                    </div>
                    <OneTimeCode
                        id="otc-in-use"
                        label="Code"
                        value={code}
                        onValueChange={setCode}
                    />
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 'var(--inline-md)',
                        }}
                    >
                        <Link href="#new-code">Send a new code</Link>
                        <Button appearance="primary" type="submit">Continue</Button>
                    </div>
                </form>
            </Card>
        );
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const boxes = Array.from(canvasElement.querySelectorAll('.plus-one-time-code__box'));
        const rects = boxes.map((box) => box.getBoundingClientRect());

        for (const rect of rects) {
            await expect(Math.round(rect.width)).toBe(40);
            await expect(Math.round(rect.height)).toBe(40);
        }

        await expect(Math.round(rects[1].left - rects[0].right)).toBe(8);
        await expect(Math.round(rects[3].left - rects[2].right)).toBe(24);

        const input = canvas.getByRole('textbox', { name: 'Code' });
        await userEvent.type(input, '482');

        await expect(boxes[3]).toHaveAttribute('data-active');
        await waitFor(() => {
            expect(getComputedStyle(boxes[3]).outlineWidth).toBe('2px');
        });
    },
};

export const Empty = {
    render: () => <OneTimeCode id="otc-empty" label="Code" />,
    play: async ({ canvasElement }) => {
        const box = canvasElement.querySelector('.plus-one-time-code__box');
        await inEveryColorModeOf(canvasElement, async (mode, token) => {
            await waitFor(() => {
                expect(getComputedStyle(box).borderTopColor, mode).toBe(token('--ds-border-input'));
                expect(getComputedStyle(box).backgroundColor, mode).toBe(token('--ds-background-input'));
            });
        });
    },
};

export const Full = {
    render: () => <OneTimeCode id="otc-full" label="Code" defaultValue="482913" />,
};

export const Checking = {
    render: () => <OneTimeCode id="otc-checking" label="Code" defaultValue="482913" isLoading />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const input = canvas.getByRole('textbox', { name: 'Code' });
        const boxes = Array.from(canvasElement.querySelectorAll('.plus-one-time-code__box'));

        await inEveryColorModeOf(canvasElement, async (mode, token) => {
            await waitFor(() => {
                expect(getComputedStyle(boxes[0]).backgroundColor, mode).toBe(token('--ds-background-neutral'));
            });
        });

        await userEvent.type(input, '{Backspace}9');
        await expect(boxes.map((box) => box.textContent).join('')).toBe('482913');
    },
};

export const WrongCode = {
    render: () => (
        <OneTimeCode
            id="otc-wrong-code"
            label="Code"
            defaultValue="482913"
            invalid
            errorMessage="That code didn’t work. Check it, or send a new one."
        />
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const boxes = Array.from(canvasElement.querySelectorAll('.plus-one-time-code__box'));

        await expect(canvas.getByRole('alert')).toHaveTextContent(
            'That code didn’t work. Check it, or send a new one.',
        );

        await inEveryColorModeOf(canvasElement, async (mode, token) => {
            await waitFor(() => {
                for (const box of boxes) {
                    expect(getComputedStyle(box).borderTopColor, mode).toBe(token('--ds-border-danger'));
                }
            });
        });
    },
};

export const Disabled = {
    render: () => <OneTimeCode id="otc-disabled" label="Code" defaultValue="482913" disabled />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const input = canvas.getByRole('textbox', { name: 'Code' });
        const boxes = Array.from(canvasElement.querySelectorAll('.plus-one-time-code__box'));

        await inEveryColorModeOf(canvasElement, async (mode, token) => {
            await waitFor(() => {
                expect(getComputedStyle(boxes[0]).backgroundColor, mode).toBe(token('--ds-background-disabled'));
            });
        });

        await userEvent.type(input, '{Backspace}9');
        await expect(boxes.map((box) => box.textContent).join('')).toBe('482913');
    },
};

export const Focused = {
    render: () => <OneTimeCode id="otc-focused" label="Code" />,
    play: async ({ canvasElement }) => {
        const boxes = Array.from(canvasElement.querySelectorAll('.plus-one-time-code__box'));
        const beforeRect = boxes[0].getBoundingClientRect();

        await userEvent.tab();

        await waitFor(() => {
            expect(getComputedStyle(boxes[0]).outlineWidth).toBe('2px');
            expect(getComputedStyle(boxes[0]).outlineStyle).not.toBe('none');
        });

        for (const box of boxes.slice(1)) {
            await expect(getComputedStyle(box).outlineStyle).toBe('none');
        }

        const afterRect = boxes[0].getBoundingClientRect();
        await expect(afterRect.left).toBe(beforeRect.left);
        await expect(afterRect.top).toBe(beforeRect.top);
        await expect(afterRect.width).toBe(beforeRect.width);
        await expect(afterRect.height).toBe(beforeRect.height);
    },
};

export const Hovered = {
    render: () => <OneTimeCode id="otc-hovered" label="Code" />,
    play: async ({ canvasElement }) => {
        const row = canvasElement.querySelector('.plus-one-time-code__boxes');
        const boxes = Array.from(canvasElement.querySelectorAll('.plus-one-time-code__box'));

        await userEvent.hover(row);

        await inEveryColorModeOf(canvasElement, async (mode, token) => {
            await waitFor(() => {
                for (const box of boxes) {
                    expect(getComputedStyle(box).borderTopColor, mode).toBe(token('--ds-border-focused'));
                }
            });
        });
    },
};

export const FourDigits = {
    render: () => <OneTimeCode id="otc-four-digits" label="PIN" maxLength={4} />,
};

export const Narrow = {
    render: () => (
        <div style={{ width: '240px' /* demo frame */ }}>
            <OneTimeCode id="otc-narrow" label="Code" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const frame = canvasElement.querySelector('div[style*="240px"]');
        const boxesRow = canvasElement.querySelector('.plus-one-time-code__boxes');
        const boxes = Array.from(canvasElement.querySelectorAll('.plus-one-time-code__box'));

        const frameRect = frame.getBoundingClientRect();
        const rowRect = boxesRow.getBoundingClientRect();
        await expect(rowRect.right).toBeLessThanOrEqual(frameRect.right + 0.5);
        await expect(boxesRow.scrollWidth).toBeLessThanOrEqual(frame.clientWidth + 1);

        const widths = boxes.map((box) => box.getBoundingClientRect().width);
        for (const width of widths) {
            await expect(Math.abs(width - widths[0])).toBeLessThanOrEqual(1);
        }
    },
};

export const Interactive = {
    args: {
        id: 'otc-interactive',
        label: 'Code',
        maxLength: 6,
        caption: 'Enter the 6-digit code sent to your email.',
        required: false,
        disabled: false,
        invalid: false,
        errorMessage: '',
        isLoading: false,
        loadingLabel: 'Checking',
        onValueChange: fn(),
        onValueCommit: fn(),
    },
    render: (args) => <OneTimeCode {...args} />,
};
