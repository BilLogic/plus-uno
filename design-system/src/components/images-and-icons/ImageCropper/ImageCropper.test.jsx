import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import ImageCropper from './ImageCropper';

const load = (width = 1200, height = 800) => {
    const img = document.querySelector('.plus-image-cropper__image');
    if (!img) {
        throw new Error('Could not find .plus-image-cropper__image');
    }
    Object.defineProperty(img, 'naturalWidth', { value: width, configurable: true });
    Object.defineProperty(img, 'naturalHeight', { value: height, configurable: true });
    act(() => {
        fireEvent.load(img);
    });
    return img;
};

/** What the live line says. The Spinner beside it is a status too, with no words of its own. */
const said = () => screen.getAllByRole('status', { hidden: true }).map((node) => node.textContent).join('');

const isDisabledElement = (element) =>
    element.hasAttribute('disabled') || element.getAttribute('aria-disabled') === 'true';

describe('ImageCropper', () => {
    it('names the group with label', () => {
        render(<ImageCropper label="Profile photo" src="photo.jpg" shape="circle" />);
        expect(screen.getByRole('group', { name: 'Profile photo' })).toBeInTheDocument();
    });

    it('shows loading state with src before load and disables frame controls', () => {
        render(<ImageCropper label="Profile photo" src="photo.jpg" shape="circle" />);
        const group = screen.getByRole('group', { name: 'Profile photo' });

        expect(group).toHaveAttribute('aria-busy', 'true');
        expect(said()).toBe('Loading photo');
        expect(screen.queryByRole('slider', { name: 'Crop' })).not.toBeInTheDocument();
        expect(isDisabledElement(screen.getByRole('slider', { name: 'Zoom' }))).toBe(true);
        expect(screen.getByRole('button', { name: 'Rotate' })).toBeDisabled();
    });

    it('shows loading state when src is omitted', () => {
        render(<ImageCropper label="Profile photo" shape="circle" />);
        const group = screen.getByRole('group', { name: 'Profile photo' });

        expect(group).toHaveAttribute('aria-busy', 'true');
        expect(said()).toBe('Loading photo');
        expect(screen.queryByRole('slider', { name: 'Crop' })).not.toBeInTheDocument();
        expect(isDisabledElement(screen.getByRole('slider', { name: 'Zoom' }))).toBe(true);
        expect(screen.getByRole('button', { name: 'Rotate' })).toBeDisabled();
    });

    it('starts a circle crop as the largest centered square on load', () => {
        const onCropChange = vi.fn();
        const onCropCommit = vi.fn();
        render(
            <ImageCropper
                label="Profile photo"
                src="photo.jpg"
                shape="circle"
                onCropChange={onCropChange}
                onCropCommit={onCropCommit}
            />,
        );

        load(1200, 800);

        expect(onCropChange).toHaveBeenCalledWith(
            expect.objectContaining({ x: 200, y: 0, width: 800, height: 800, rotation: 0 }),
            expect.objectContaining({ reason: 'image-load' }),
        );
        expect(onCropCommit).toHaveBeenCalledWith(
            expect.objectContaining({ x: 200, y: 0, width: 800, height: 800, rotation: 0 }),
            expect.objectContaining({ reason: 'image-load' }),
        );
        expect(screen.queryByRole('slider', { name: 'Top left corner' })).not.toBeInTheDocument();
    });

    it('starts a box crop at four fifths with eight named handles', () => {
        const onCropChange = vi.fn();
        render(
            <ImageCropper
                label="Lesson banner"
                src="banner.jpg"
                onCropChange={onCropChange}
            />,
        );

        load(1200, 800);

        expect(onCropChange).toHaveBeenCalledWith(
            expect.objectContaining({ x: 120, y: 80, width: 960, height: 640 }),
            expect.objectContaining({ reason: 'image-load' }),
        );

        const handleNames = [
            'Top left corner',
            'Top edge',
            'Top right corner',
            'Right edge',
            'Bottom right corner',
            'Bottom edge',
            'Bottom left corner',
            'Left edge',
        ];
        for (const name of handleNames) {
            expect(screen.getByRole('slider', { name })).toBeInTheDocument();
        }
    });

    it('moves the crop with ArrowRight and Shift+ArrowRight and updates aria-valuetext', async () => {
        const user = userEvent.setup();
        render(
            <ImageCropper
                label="Lesson banner"
                src="banner.jpg"
                defaultCrop={{ x: 100, y: 100, width: 400, height: 400 }}
            />,
        );

        load(1200, 800);

        const cropSlider = screen.getByRole('slider', { name: 'Crop' });
        cropSlider.focus();

        await user.keyboard('{ArrowRight}');
        expect(cropSlider).toHaveAttribute(
            'aria-valuetext',
            '400 by 400 pixels, 101 from the left, 100 from the top',
        );

        await user.keyboard('{Shift>}{ArrowRight}{/Shift}');
        expect(cropSlider).toHaveAttribute(
            'aria-valuetext',
            '400 by 400 pixels, 111 from the left, 100 from the top',
        );
    });

    it('keeps the crop inside the picture bounds', async () => {
        const user = userEvent.setup();
        const onCropChange = vi.fn();
        const onCropCommit = vi.fn();
        render(
            <ImageCropper
                label="Lesson banner"
                src="banner.jpg"
                defaultCrop={{ x: 0, y: 0, width: 400, height: 400 }}
                onCropChange={onCropChange}
                onCropCommit={onCropCommit}
            />,
        );

        load(1200, 800);
        onCropChange.mockClear();
        onCropCommit.mockClear();

        const cropSlider = screen.getByRole('slider', { name: 'Crop' });
        cropSlider.focus();

        await user.keyboard('{ArrowLeft}{ArrowUp}');

        expect(onCropChange).not.toHaveBeenCalled();
        expect(onCropCommit).not.toHaveBeenCalled();
        expect(cropSlider).toHaveAttribute(
            'aria-valuetext',
            '400 by 400 pixels, 0 from the left, 0 from the top',
        );
    });

    it('resizes via handle arrows and maintains aspectRatio within 1 pixel', async () => {
        const user = userEvent.setup();
        const onCropChange = vi.fn();
        render(
            <ImageCropper
                label="Lesson banner"
                src="banner.jpg"
                aspectRatio={16 / 9}
                onCropChange={onCropChange}
            />,
        );

        load(1200, 800);
        const before = onCropChange.mock.calls.at(-1)[0];

        const rightEdge = screen.getByRole('slider', { name: 'Right edge' });
        rightEdge.focus();
        await user.keyboard('{Shift>}{ArrowLeft}{/Shift}');

        const after = onCropChange.mock.calls.at(-1)[0];
        expect(after.width).toBeLessThan(before.width);
        expect(Math.abs(after.width - after.height * (16 / 9))).toBeLessThanOrEqual(1);
    });

    it('zooms with + and - keys on Crop', async () => {
        const user = userEvent.setup();
        const onCropChange = vi.fn();
        render(
            <ImageCropper
                label="Profile photo"
                src="photo.jpg"
                shape="circle"
                onCropChange={onCropChange}
            />,
        );

        load(1200, 800);
        const initial = onCropChange.mock.calls.at(-1)[0];

        const cropSlider = screen.getByRole('slider', { name: 'Crop' });
        cropSlider.focus();

        await user.keyboard('+');
        const zoomedIn = onCropChange.mock.calls.at(-1)[0];
        expect(zoomedIn.width).toBeLessThan(initial.width);

        await user.keyboard('-');
        const zoomedOut = onCropChange.mock.calls.at(-1)[0];
        expect(zoomedOut.width).toBeGreaterThan(zoomedIn.width);
    });

    it('zooms with the Zoom slider ArrowRight and calls onCropCommit once', async () => {
        const user = userEvent.setup();
        const onCropCommit = vi.fn();
        render(
            <ImageCropper
                label="Profile photo"
                src="photo.jpg"
                shape="circle"
                onCropCommit={onCropCommit}
            />,
        );

        load(1200, 800);
        onCropCommit.mockClear();

        const zoomSlider = screen.getByRole('slider', { name: 'Zoom' });
        zoomSlider.focus();
        await user.keyboard('{ArrowRight}');

        expect(onCropCommit).toHaveBeenCalledTimes(1);
        expect(onCropCommit.mock.calls[0][0].width).toBeLessThan(800);
    });

    it('rotates 90 degrees and includes turned text in aria-valuetext', async () => {
        const user = userEvent.setup();
        const onCropCommit = vi.fn();
        render(
            <ImageCropper
                label="Profile photo"
                src="photo.jpg"
                shape="circle"
                onCropCommit={onCropCommit}
            />,
        );

        load(1200, 800);

        await user.click(screen.getByRole('button', { name: 'Rotate' }));

        expect(onCropCommit.mock.calls.at(-1)[0].rotation).toBe(90);
        expect(screen.getByRole('slider', { name: 'Crop' })).toHaveAttribute(
            'aria-valuetext',
            expect.stringContaining('turned 90 degrees'),
        );
    });

    it('hides Reset by default and restores starting crop when showReset is true', async () => {
        const user = userEvent.setup();
        const { rerender } = render(
            <ImageCropper label="Lesson banner" src="banner.jpg" />,
        );
        load(1200, 800);
        expect(screen.queryByRole('button', { name: 'Reset' })).not.toBeInTheDocument();

        rerender(<ImageCropper label="Lesson banner" src="banner.jpg" showReset />);
        const cropSlider = screen.getByRole('slider', { name: 'Crop' });
        const startText = cropSlider.getAttribute('aria-valuetext');

        cropSlider.focus();
        await user.keyboard('{Shift>}{ArrowRight}{/Shift}');
        expect(cropSlider.getAttribute('aria-valuetext')).not.toBe(startText);

        await user.click(screen.getByRole('button', { name: 'Reset' }));
        expect(cropSlider).toHaveAttribute('aria-valuetext', startText);
    });

    it('resets to the new picture’s crop after a controlled cropper changes picture', async () => {
        const user = userEvent.setup();
        const onCropChange = vi.fn();
        const first = { x: 0, y: 0, width: 400, height: 400 };
        const second = { x: 100, y: 50, width: 300, height: 300 };
        const view = (src, crop) => <ImageCropper label="Lesson banner" showReset src={src} crop={crop} onCropChange={onCropChange} />;
        const { rerender } = render(view('one.jpg', first));
        load();
        rerender(view('two.jpg', second));
        load();
        rerender(view('two.jpg', { ...second, x: 140 }));
        await user.click(screen.getByRole('button', { name: 'Reset' }));
        expect(onCropChange).toHaveBeenLastCalledWith(expect.objectContaining(second), expect.anything());
    });

    it('reads out size, place and turn on a handle too', async () => {
        const user = userEvent.setup();
        render(<ImageCropper label="Lesson banner" src="banner.jpg" defaultCrop={{ x: 100, y: 100, width: 400, height: 300 }} />);
        load();
        const corner = screen.getByRole('slider', { name: 'Top left corner' });
        corner.focus();
        await user.keyboard('{ArrowLeft}');
        expect(corner).toHaveAttribute('aria-valuetext', '401 by 300 pixels, 99 from the left, 100 from the top');
        await user.keyboard('r');
        expect(corner.getAttribute('aria-valuetext')).toContain('turned 90 degrees');
    });

    it('restores defaultCrop when Reset is pressed', async () => {
        const user = userEvent.setup();
        render(
            <ImageCropper
                label="Lesson banner"
                src="banner.jpg"
                defaultCrop={{ x: 100, y: 100, width: 400, height: 400 }}
                showReset
            />,
        );
        load(1200, 800);

        const cropSlider = screen.getByRole('slider', { name: 'Crop' });
        const startText = cropSlider.getAttribute('aria-valuetext');

        cropSlider.focus();
        await user.keyboard('{Shift>}{ArrowRight}{/Shift}');
        expect(cropSlider.getAttribute('aria-valuetext')).not.toBe(startText);

        await user.click(screen.getByRole('button', { name: 'Reset' }));
        expect(cropSlider).toHaveAttribute('aria-valuetext', startText);
    });

    it('shows error state and retries with a new img while focusing the group', async () => {
        const user = userEvent.setup();
        render(<ImageCropper label="Profile photo" src="bad.jpg" shape="circle" />);

        const firstImg = document.querySelector('.plus-image-cropper__image');
        act(() => {
            fireEvent.error(firstImg);
        });

        expect(said()).toBe('Couldn’t load this photo.');
        const tryAgainBtn = screen.getByRole('button', { name: 'Try again' });
        expect(tryAgainBtn).toBeInTheDocument();

        await user.click(tryAgainBtn);

        const group = screen.getByRole('group', { name: 'Profile photo' });
        const secondImg = document.querySelector('.plus-image-cropper__image');

        expect(secondImg).not.toBe(firstImg);
        expect(said()).toBe('Loading photo');
        expect(document.activeElement).toBe(group);

        load(1200, 800);
        expect(screen.getByRole('slider', { name: 'Crop' })).toBeInTheDocument();
        expect(said()).toBe('');
    });

    it('keeps a controlled crop when the parent does not update it', async () => {
        const user = userEvent.setup();
        const fixed = { x: 50, y: 50, width: 300, height: 300, rotation: 0, flipX: false, flipY: false };
        render(<ImageCropper label="Lesson banner" src="banner.jpg" crop={fixed} />);

        load(1200, 800);
        const cropSlider = screen.getByRole('slider', { name: 'Crop' });
        cropSlider.focus();

        await user.keyboard('{ArrowRight}');
        expect(cropSlider).toHaveAttribute(
            'aria-valuetext',
            '300 by 300 pixels, 50 from the left, 50 from the top',
        );
    });

    it('keeps the previous crop when details.cancel() is called', async () => {
        const user = userEvent.setup();
        render(
            <ImageCropper
                label="Lesson banner"
                src="banner.jpg"
                defaultCrop={{ x: 100, y: 100, width: 400, height: 400 }}
                onCropChange={(_next, details) => {
                    if (details.reason !== 'image-load') {
                        details.cancel();
                    }
                }}
            />,
        );

        load(1200, 800);
        const cropSlider = screen.getByRole('slider', { name: 'Crop' });
        cropSlider.focus();

        await user.keyboard('{ArrowRight}');
        expect(cropSlider).toHaveAttribute(
            'aria-valuetext',
            '400 by 400 pixels, 100 from the left, 100 from the top',
        );
    });

    it('computes its own crop when crop is null and image loads', () => {
        const onCropChange = vi.fn();
        render(
            <ImageCropper
                label="Lesson banner"
                src="banner.jpg"
                crop={null}
                onCropChange={onCropChange}
            />,
        );

        load(1200, 800);
        expect(onCropChange).toHaveBeenCalledWith(
            expect.objectContaining({ x: 120, y: 80, width: 960, height: 640 }),
            expect.objectContaining({ reason: 'image-load' }),
        );
    });

    it('starts a new crop when src changes', () => {
        const onCropChange = vi.fn();
        const { rerender } = render(
            <ImageCropper label="Lesson banner" src="first.jpg" onCropChange={onCropChange} />,
        );
        load(1200, 800);
        onCropChange.mockClear();

        rerender(<ImageCropper label="Lesson banner" src="second.jpg" onCropChange={onCropChange} />);
        load(800, 600);

        expect(onCropChange).toHaveBeenCalledWith(
            expect.objectContaining({ x: 80, y: 60, width: 640, height: 480 }),
            expect.objectContaining({ reason: 'image-load' }),
        );
    });

    it('prevents focus and interaction when disabled', async () => {
        const user = userEvent.setup();
        const onCropChange = vi.fn();
        render(
            <ImageCropper
                label="Profile photo"
                src="photo.jpg"
                shape="circle"
                showReset
                disabled
                onCropChange={onCropChange}
            />,
        );

        load(1200, 800);
        onCropChange.mockClear();

        const cropSlider = screen.getByRole('slider', { name: 'Crop' });
        expect(cropSlider).toHaveAttribute('aria-disabled', 'true');
        expect(isDisabledElement(screen.getByRole('slider', { name: 'Zoom' }))).toBe(true);
        expect(screen.getByRole('button', { name: 'Rotate' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Reset' })).toBeDisabled();

        await user.tab();
        expect(cropSlider).not.toHaveFocus();

        cropSlider.focus();
        await user.keyboard('{ArrowRight}');
        expect(onCropChange).not.toHaveBeenCalled();
    });

    it('disables handles when disabled in box mode', () => {
        render(<ImageCropper label="Lesson banner" src="banner.jpg" disabled />);
        load(1200, 800);
        const handles = document.querySelectorAll('.plus-image-cropper__handle');
        expect(handles).toHaveLength(8);
        for (const handle of handles) {
            expect(handle).toHaveAttribute('data-disabled');
            expect(handle).toHaveAttribute('aria-disabled', 'true');
        }
    });

    it('exposes agent state and responds to setCrop', async () => {
        render(<ImageCropper label="Profile photo" src="photo.jpg" shape="circle" />);
        load(1200, 800);

        const agent = createAgent();
        const entry = agent.snapshot().find((item) => item.component === 'image-cropper');

        expect(entry).toBeDefined();
        expect(entry.label).toBe('Profile photo');
        expect(entry.crop).toMatchObject({ x: 200, y: 0, width: 800, height: 800 });
        expect(entry.disabled).toBeUndefined(); // ui-sdk lists `disabled` only when it is true
        expect(entry.actions).toEqual(expect.arrayContaining(['setCrop', 'rotate', 'flip', 'setZoom']));

        await act(async () => {
            await agent.act({
                steps: [
                    {
                        ref: entry.ref,
                        action: 'setCrop',
                        args: [{ x: 10, y: 20, width: 300, height: 300 }],
                    },
                ],
            });
        });

        expect(screen.getByRole('slider', { name: 'Crop' })).toHaveAttribute(
            'aria-valuetext',
            '300 by 300 pixels, 10 from the left, 20 from the top',
        );
    });

    it('tells agents when it is disabled, and offers them no actions', () => {
        render(<ImageCropper label="Profile photo" src="photo.jpg" shape="circle" disabled />);
        load(1200, 800);

        const entry = createAgent().snapshot().find((item) => item.component === 'image-cropper');

        expect(entry).toMatchObject({ label: 'Profile photo', disabled: true });
        expect(entry.actions ?? []).toEqual([]);
    });
});
