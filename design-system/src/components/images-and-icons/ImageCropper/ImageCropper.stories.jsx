import React, { useEffect, useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { tokenColor } from '@/storybook-docs/lib/style-probes.js';
import { Button, Image, Modal } from '@/components';
import tutor from '@/assets/images/lessons/banners/prompting-students-to-explain.webp';
import lesson from '@/assets/images/lessons/banners/generating-trust.webp';
import ImageCropper, { cropImage } from './index';
import { groupArgTypes } from '@/lib/propGroups.js';

const FACE = { x: 625, y: 45, width: 380, height: 380 };

const drawn = (width, height) =>
    `data:image/svg+xml,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="lightsteelblue"/><circle cx="50%" cy="50%" r="60" fill="goldenrod"/></svg>`,
    )}`;

const drag = async (target, dx, dy, { release = true, user = userEvent } = {}) => {
    const rect = target.getBoundingClientRect();
    const startX = rect.left + rect.width / 2;
    const startY = rect.top + rect.height / 2;
    const steps = [
        { keys: '[MouseLeft>]', target, coords: { clientX: startX, clientY: startY } },
        { target, coords: { clientX: startX + dx / 2, clientY: startY + dy / 2 } },
        { target, coords: { clientX: startX + dx, clientY: startY + dy } },
    ];
    if (release) {
        steps.push({ keys: '[/MouseLeft]', target, coords: { clientX: startX + dx, clientY: startY + dy } });
    }
    await user.pointer(steps);
    return { endX: startX + dx, endY: startY + dy };
};

/** The two magnifiers beside the Zoom slider look as usable as the slider is. */
const expectZoomIcons = async (canvasElement, { disabled }) => {
    const slider = within(canvasElement).getByRole('slider', { name: 'Zoom' });
    await waitFor(() => (disabled ? expect(slider).toBeDisabled() : expect(slider).toBeEnabled()));
    const icons = canvasElement.querySelectorAll('.plus-image-cropper__toolbar > .plus-icon');
    await expect(icons).toHaveLength(2);
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        const color = token(disabled ? '--ds-icon-disabled' : '--ds-icon-subtle');
        for (const icon of icons) await expect(getComputedStyle(icon).color, `${mode}: zoom icon`).toBe(color);
    });
};

export default {
    title: 'Components/Images and icons/Image cropper',
    component: ImageCropper,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            // The wheel zooms the picture, which would hold the docs page still over every example.
            pageKeepsWheel: true,
            description: {
                component: 'Choose the part of a picture to keep by dragging, zooming or using the keyboard.',
            },
        },
    },
    argTypes: groupArgTypes(ImageCropper, {
        label: { control: 'text' },
        src: { control: 'text' },
        alt: { control: 'text' },
        shape: {
            control: 'select',
            options: ['rectangle', 'circle'],
        },
        mode: {
            control: 'select',
            options: ['box', 'frame'],
        },
        aspectRatio: { control: 'number' },
        minWidth: { control: 'number' },
        minHeight: { control: 'number' },
        maxZoom: { control: 'number' },
        showReset: { control: 'boolean' },
        disabled: { control: 'boolean' },
        onCropChange: { control: false },
        onCropCommit: { control: false },
        controller: { control: false },
    }),
};

export const InUse = {
    render: () => (
        <Modal
            inline="static"
            open
            title="Crop your photo"
            width="6-col"
            screenWidth={720}
            screenHeight={640}
            onOpenChange={() => {}}
            primaryButton={{ text: 'Save photo' }}
            secondaryButton={{ text: 'Cancel' }}
            body={(
                <ImageCropper
                    label="Profile photo"
                    src={tutor}
                    shape="circle"
                    defaultCrop={FACE}
                    alt="Tutor with a hand to their ear"
                />
            )}
        />
    ),
};

export const ProfilePhoto = {
    render: () => (
        <div style={{ maxWidth: '475px' /* demo frame */ }}>
            <ImageCropper
                label="Profile photo"
                src={tutor}
                shape="circle"
                defaultCrop={FACE}
                alt="Tutor with a hand to their ear"
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const crop = await canvas.findByRole('slider', { name: 'Crop' });
        await waitFor(() => expect(crop).toBeVisible());
        await expectZoomIcons(canvasElement, { disabled: false });

        const viewport = canvasElement.querySelector('.plus-image-cropper__viewport');
        const grid = canvasElement.querySelector('.plus-image-cropper__grid');
        const circleBefore = crop.getBoundingClientRect();
        const vpRect = viewport.getBoundingClientRect();

        await expect(Math.abs(circleBefore.width - circleBefore.height)).toBeLessThanOrEqual(1);
        await expect(Math.abs(circleBefore.top - vpRect.top - 20)).toBeLessThanOrEqual(1);
        await expect(Math.abs(vpRect.bottom - circleBefore.bottom - 20)).toBeLessThanOrEqual(1);

        const initialText = crop.getAttribute('aria-valuetext');
        const user = userEvent.setup(); // one session, so the later release knows the button is down
        const { endX, endY } = await drag(viewport, 60, 0, { release: false, user });

        await waitFor(() => {
            expect(getComputedStyle(grid).opacity).toBe('1');
        });

        await user.pointer([
            { keys: '[/MouseLeft]', target: viewport, coords: { clientX: endX, clientY: endY } },
        ]);

        await waitFor(() => {
            expect(getComputedStyle(grid).opacity).toBe('0');
        });

        const circleAfter = crop.getBoundingClientRect();
        await expect(Math.round(circleAfter.left)).toBe(Math.round(circleBefore.left));
        await expect(Math.round(circleAfter.top)).toBe(Math.round(circleBefore.top));
        await expect(crop.getAttribute('aria-valuetext')).not.toBe(initialText);

        await drag(viewport, 2000, 0);
        await expect(crop).toHaveAttribute('aria-valuetext', expect.stringContaining('0 from the left'));
    },
};

export const WideBox = {
    render: () => (
        <div style={{ maxWidth: '475px' /* demo frame */ }}>
            <ImageCropper
                label="Lesson banner"
                src={lesson}
                alt="A tutor and a student bump fists through a laptop screen"
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const crop = await canvas.findByRole('slider', { name: 'Crop' });
        await waitFor(() => expect(crop).toBeVisible());

        const handles = Array.from(canvasElement.querySelectorAll('.plus-image-cropper__handle'));
        await expect(handles).toHaveLength(8);
        for (const handle of handles) {
            const r = handle.getBoundingClientRect();
            await expect(Math.round(r.width)).toBe(16);
            await expect(Math.round(r.height)).toBe(16);
        }

        const beforeMove = crop.getAttribute('aria-valuetext');
        await drag(crop, 40, 20);
        await expect(crop.getAttribute('aria-valuetext')).not.toBe(beforeMove);

        const seHandle = canvas.getByRole('slider', { name: 'Bottom right corner' });
        const beforeResize = crop.getAttribute('aria-valuetext');
        await drag(seHandle, -60, -60);
        await expect(crop.getAttribute('aria-valuetext')).not.toBe(beforeResize);

        await drag(seHandle, 1000, 1000);

        const viewport = canvasElement.querySelector('.plus-image-cropper__viewport');
        const img = canvasElement.querySelector('.plus-image-cropper__image');
        const vpRect = viewport.getBoundingClientRect();
        const imgRect = img.getBoundingClientRect();
        const boxRect = crop.getBoundingClientRect();
        const seRect = seHandle.getBoundingClientRect();

        await expect(Math.abs(boxRect.right - imgRect.right)).toBeLessThanOrEqual(2);
        await expect(Math.abs(boxRect.bottom - imgRect.bottom)).toBeLessThanOrEqual(2);
        await expect(seRect.left).toBeGreaterThanOrEqual(vpRect.left - 0.5);
        await expect(seRect.top).toBeGreaterThanOrEqual(vpRect.top - 0.5);
        await expect(seRect.right).toBeLessThanOrEqual(vpRect.right + 0.5);
        await expect(seRect.bottom).toBeLessThanOrEqual(vpRect.bottom + 0.5);
    },
};

export const LockedShape = {
    render: () => (
        <div style={{ maxWidth: '475px' /* demo frame */ }}>
            <ImageCropper
                label="Lesson banner"
                src={lesson}
                aspectRatio={16 / 9}
                showReset
                alt="A tutor and a student bump fists through a laptop screen"
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const crop = await canvas.findByRole('slider', { name: 'Crop' });
        await waitFor(() => expect(crop).toBeVisible());

        const firstText = crop.getAttribute('aria-valuetext');
        const rightHandle = canvas.getByRole('slider', { name: 'Right edge' });
        await drag(rightHandle, -80, 0);

        const match = crop.getAttribute('aria-valuetext')?.match(/^(\d+) by (\d+) pixels/);
        await expect(match).not.toBeNull();
        const width = Number(match[1]);
        const height = Number(match[2]);
        await expect(Math.abs(width / height - 16 / 9)).toBeLessThanOrEqual(0.01);

        await userEvent.click(canvas.getByRole('button', { name: 'Reset' }));
        await expect(crop).toHaveAttribute('aria-valuetext', firstText);
    },
};

export const Moving = {
    render: () => (
        <div style={{ maxWidth: '475px' /* demo frame */ }}>
            <ImageCropper
                label="Profile photo"
                src={tutor}
                shape="circle"
                defaultCrop={FACE}
                alt="Tutor with a hand to their ear"
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const crop = await canvas.findByRole('slider', { name: 'Crop' });
        await waitFor(() => expect(crop).toBeVisible());

        const viewport = canvasElement.querySelector('.plus-image-cropper__viewport');
        const grid = canvasElement.querySelector('.plus-image-cropper__grid');
        await drag(viewport, 40, 20, { release: false });

        await waitFor(() => {
            expect(getComputedStyle(grid).opacity).toBe('1');
        });
    },
};

export const Focused = {
    render: () => (
        <div style={{ maxWidth: '475px' /* demo frame */ }}>
            <ImageCropper
                label="Profile photo"
                src={tutor}
                shape="circle"
                defaultCrop={FACE}
                alt="Tutor with a hand to their ear"
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const crop = await canvas.findByRole('slider', { name: 'Crop' });
        await waitFor(() => expect(crop).toBeVisible());

        await userEvent.tab();
        await waitFor(() => {
            expect(getComputedStyle(crop).outlineStyle).toBe('solid');
            expect(getComputedStyle(crop).outlineWidth).not.toBe('0px');
        });
    },
};

export const BoxFocused = {
    render: () => (
        <div style={{ maxWidth: '475px' /* demo frame */ }}>
            <ImageCropper
                label="Lesson banner"
                src={lesson}
                alt="A tutor and a student bump fists through a laptop screen"
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const crop = await canvas.findByRole('slider', { name: 'Crop' });
        await waitFor(() => expect(crop).toBeVisible());

        const firstHandle = canvas.getByRole('slider', { name: 'Top left corner' });
        await userEvent.tab();
        await userEvent.tab();

        await waitFor(() => {
            expect(firstHandle).toHaveFocus();
            expect(getComputedStyle(firstHandle).outlineStyle).toBe('solid');
        });
    },
};

export const Loading = {
    render: () => (
        <div style={{ maxWidth: '475px' /* demo frame */ }}>
            <ImageCropper label="Profile photo" shape="circle" />
        </div>
    ),
    play: ({ canvasElement }) => expectZoomIcons(canvasElement, { disabled: true }),
};

export const Failed = {
    render: () => (
        <div style={{ maxWidth: '475px' /* demo frame */ }}>
            <ImageCropper
                label="Profile photo"
                src="data:image/png;base64,AAAA"
                shape="circle"
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByText('This photo didn’t load.');

        await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
        await canvas.findByText('This photo didn’t load.');

        const group = canvas.getByRole('group', { name: 'Profile photo' });
        await expect(group.contains(document.activeElement)).toBe(true);
        await expectZoomIcons(canvasElement, { disabled: true });
    },
};

export const VeryWide = {
    render: () => (
        <div style={{ maxWidth: '475px' /* demo frame */ }}>
            <ImageCropper
                label="Wide panorama"
                src={drawn(1600, 200)}
                alt="Wide graphic"
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const crop = await canvas.findByRole('slider', { name: 'Crop' });
        await waitFor(() => expect(crop).toBeVisible());

        const frame = canvasElement.firstElementChild;
        const img = canvasElement.querySelector('.plus-image-cropper__image');
        const frameRect = frame.getBoundingClientRect();
        const imgRect = img.getBoundingClientRect();

        await expect(imgRect.height).toBeLessThanOrEqual(400 + 1);
        await expect(imgRect.width).toBeLessThanOrEqual(frameRect.width + 1);
        await expect(Math.abs(imgRect.width / imgRect.height - 1600 / 200)).toBeLessThanOrEqual(0.2);
    },
};

export const VeryTall = {
    render: () => (
        <div style={{ maxWidth: '475px' /* demo frame */ }}>
            <ImageCropper
                label="Tall poster"
                src={drawn(300, 1500)}
                alt="Tall graphic"
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const crop = await canvas.findByRole('slider', { name: 'Crop' });
        await waitFor(() => expect(crop).toBeVisible());

        const frame = canvasElement.firstElementChild;
        const img = canvasElement.querySelector('.plus-image-cropper__image');
        const frameRect = frame.getBoundingClientRect();
        const imgRect = img.getBoundingClientRect();

        await expect(imgRect.height).toBeLessThanOrEqual(400 + 1);
        await expect(imgRect.width).toBeLessThanOrEqual(frameRect.width + 1);
        await expect(Math.abs(imgRect.width / imgRect.height - 300 / 1500)).toBeLessThanOrEqual(0.05);
    },
};

export const TallPhoto = {
    render: () => (
        <div style={{ maxWidth: '475px' /* demo frame */ }}>
            <ImageCropper
                label="Tall portrait"
                src={drawn(300, 1500)}
                shape="circle"
                alt="Tall graphic"
            />
        </div>
    ),
};

export const Disabled = {
    render: () => (
        <div style={{ maxWidth: '475px' /* demo frame */ }}>
            <ImageCropper
                label="Profile photo"
                src={tutor}
                shape="circle"
                defaultCrop={FACE}
                alt="Tutor with a hand to their ear"
                disabled
            />
        </div>
    ),
    play: ({ canvasElement }) => expectZoomIcons(canvasElement, { disabled: true }),
};

export const DisabledBox = {
    render: () => (
        <div style={{ maxWidth: '475px' /* demo frame */ }}>
            <ImageCropper
                label="Lesson banner"
                src={lesson}
                alt="A tutor and a student bump fists through a laptop screen"
                disabled
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const crop = await canvas.findByRole('slider', { name: 'Crop' });
        await waitFor(() => expect(crop).toBeVisible());

        const handles = Array.from(canvasElement.querySelectorAll('.plus-image-cropper__handle'));
        expect(handles).toHaveLength(8);
        await inEveryColorModeOf(canvasElement, async (mode) => {
            for (const handle of handles) {
                expect(handle).toHaveAttribute('data-disabled');
                const style = getComputedStyle(handle);
                expect(style.backgroundColor, `${mode}: disabled handle fill`).toBe(tokenColor(handle, '--ds-background-disabled'));
                expect(style.borderTopColor, `${mode}: disabled handle border`).toBe(tokenColor(handle, '--ds-border-disabled'));
            }
        });
    },
};

export const Narrow = {
    render: () => (
        <div
            style={{
                boxSizing: 'border-box',
                width: '320px' /* demo frame */,
                maxWidth: '100%',
                padding: 'var(--pad-x-lg)',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--stack-xl)',
            }}
        >
            <ImageCropper
                label="Profile photo"
                src={tutor}
                shape="circle"
                defaultCrop={FACE}
                alt="Tutor with a hand to their ear"
            />
            <ImageCropper
                label="Lesson banner"
                src={lesson}
                alt="A tutor and a student bump fists through a laptop screen"
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const crops = await canvas.findAllByRole('slider', { name: 'Crop' });
        for (const crop of crops) {
            await waitFor(() => expect(crop).toBeVisible());
        }

        const frame = canvasElement.firstElementChild;
        const frameRect = frame.getBoundingClientRect();
        const parts = canvasElement.querySelectorAll(
            '.plus-image-cropper, .plus-image-cropper__viewport, .plus-image-cropper__toolbar',
        );
        for (const part of parts) {
            const rect = part.getBoundingClientRect();
            await expect(rect.left).toBeGreaterThanOrEqual(frameRect.left - 1);
            await expect(rect.right).toBeLessThanOrEqual(frameRect.right + 1);
        }
    },
};

export const MakeFile = {
    render: () => {
        const [crop, setCrop] = useState(FACE);
        const [result, setResult] = useState(null);

        useEffect(() => () => {
            if (result?.url) {
                URL.revokeObjectURL(result.url);
            }
        }, [result]);

        const handleMake = async () => {
            if (!crop) return;
            const file = await cropImage(tutor, crop, { width: 128, shape: 'circle' });
            const url = URL.createObjectURL(file);
            setResult({ name: file.name, url });
        };

        return (
            <div
                style={{
                    maxWidth: '475px' /* demo frame */,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--stack-lg)',
                    alignItems: 'flex-start',
                }}
            >
                <ImageCropper
                    label="Profile photo"
                    src={tutor}
                    shape="circle"
                    defaultCrop={FACE}
                    alt="Tutor with a hand to their ear"
                    onCropChange={setCrop}
                />
                <Button onClick={handleMake}>Make file</Button>
                {result && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                        <span>{`${result.name}, 128 by 128`}</span>
                        <Image src={result.url} alt="Cropped profile preview" />
                    </div>
                )}
            </div>
        );
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const crop = await canvas.findByRole('slider', { name: 'Crop' });
        await waitFor(() => expect(crop).toBeVisible());

        await userEvent.click(canvas.getByRole('button', { name: 'Make file' }));
        await canvas.findByText(/128 by 128/);

        const preview = await canvas.findByAltText('Cropped profile preview');
        await waitFor(() => {
            expect(preview.naturalWidth).toBe(128);
        });
    },
};

export const Interactive = {
    args: {
        label: 'Profile photo',
        shape: 'circle',
        src: tutor,
        alt: 'Tutor with a hand to their ear',
        showReset: false,
        disabled: false,
        onCropChange: fn(),
        onCropCommit: fn(),
    },
    render: (args) => (
        <div style={{ maxWidth: '475px' /* demo frame */ }}>
            <ImageCropper {...args} />
        </div>
    ),
};
