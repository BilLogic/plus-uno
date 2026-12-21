import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import Carousel from './Carousel';
import { installCarouselLayout } from './carouselTestLayout';

const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock('@/lib/motionPreference', () => ({ useMotionReduced: () => motion.reduced }));

const SLIDES = [
    { id: 'one', title: 'One', description: 'First slide', media: 'Slide 1' },
    { id: 'two', title: 'Two', description: 'Second slide', media: 'Slide 2' },
    { id: 'three', title: 'Three', description: 'Third slide', media: 'Slide 3' },
    { id: 'four', title: 'Four', description: 'Fourth slide', media: 'Slide 4' },
    { id: 'five', title: 'Five', description: 'Fifth slide', media: 'Slide 5' },
];

const activeItem = (container) => container.querySelector('.plus-carousel-item[data-active]');

describe('Carousel (ui-sdk)', () => {
    let cleanupLayout;

    beforeEach(() => {
        motion.reduced = false;
        cleanupLayout = installCarouselLayout();
    });

    afterEach(() => {
        cleanupLayout();
        vi.useRealTimers();
    });

    it('supports old and new page/callback props with new winning when both are given', () => {
        const onPageChange = vi.fn();
        const onSlideChange = vi.fn();
        const { container } = render(
            <Carousel
                aria-label="Tour"
                slides={SLIDES}
                autoplay={false}
                defaultIndex={1}
                defaultPage={3}
                onPageChange={onPageChange}
                onSlideChange={onSlideChange}
            />
        );

        expect(activeItem(container)).toHaveAttribute('aria-label', '3 of 5');

        fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
        expect(onPageChange).toHaveBeenCalledWith(4, expect.objectContaining({ reason: 'next-press' }));
        expect(onSlideChange).toHaveBeenCalledWith(3);
    });

    it('supports old defaultIndex (0-based) and controlled page prop', () => {
        const onPageChange = vi.fn();
        const { container, rerender } = render(
            <Carousel aria-label="Tour" slides={SLIDES} autoplay={false} defaultIndex={2} />
        );
        expect(activeItem(container)).toHaveAttribute('aria-label', '3 of 5');

        rerender(
            <Carousel aria-label="Tour" slides={SLIDES} autoplay={false} page={5} onPageChange={onPageChange} />
        );
        expect(activeItem(container)).toHaveAttribute('aria-label', '5 of 5');
    });

    it('navigates with arrow keys, dots, and neighbor clicks', () => {
        const { container } = render(<Carousel aria-label="Tour" slides={SLIDES} autoplay={false} />);
        const viewport = container.querySelector('.plus-carousel-viewport');

        viewport.focus();
        fireEvent.keyDown(viewport, { key: 'ArrowRight' });
        expect(activeItem(container)).toHaveAttribute('aria-label', '2 of 5');

        fireEvent.keyDown(viewport, { key: 'ArrowLeft' });
        expect(activeItem(container)).toHaveAttribute('aria-label', '1 of 5');

        const dots = container.querySelectorAll('button.plus-progress-indicator__dot');
        fireEvent.click(dots[3]);
        expect(activeItem(container)).toHaveAttribute('aria-label', '4 of 5');

        const slides = container.querySelectorAll('.plus-carousel-slide');
        fireEvent.click(slides[2]);
        expect(activeItem(container)).toHaveAttribute('aria-label', '3 of 5');
    });

    it('respects loop and no-loop across 2, 3, and 5 slides', async () => {
        const { container, rerender } = render(
            <Carousel aria-label="Tour" slides={SLIDES} autoplay={false} loop={false} />
        );

        const prev = screen.getByRole('button', { name: 'Previous slide' });
        const next = screen.getByRole('button', { name: 'Next slide' });
        expect(prev).toHaveAttribute('aria-disabled', 'true');
        expect(next).not.toHaveAttribute('aria-disabled');

        fireEvent.click(container.querySelectorAll('button.plus-progress-indicator__dot')[4]);
        expect(next).toHaveAttribute('aria-disabled', 'true');
        expect(prev).not.toHaveAttribute('aria-disabled');

        // 2 slides
        rerender(<Carousel key="two" aria-label="Tour" slides={SLIDES.slice(0, 2)} autoplay={false} loop />);
        fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
        expect(activeItem(container)).toHaveAttribute('aria-label', '2 of 2');
        fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
        expect(activeItem(container)).toHaveAttribute('aria-label', '1 of 2');

        // 3 slides
        rerender(<Carousel key="three" aria-label="Tour" slides={SLIDES.slice(0, 3)} autoplay={false} loop />);
        fireEvent.click(screen.getByRole('button', { name: 'Previous slide' }));
        expect(activeItem(container)).toHaveAttribute('aria-label', '3 of 3');
    });

    it('autoplays, pauses on hover, stops on keyboard focus, dot, and Pause, and Play restarts', () => {
        vi.useFakeTimers();
        const { container } = render(<Carousel aria-label="Tour" slides={SLIDES} interval={3000} />);
        const root = container.querySelector('.plus-carousel');
        const viewport = container.querySelector('.plus-carousel-viewport');

        expect(root).toHaveAttribute('data-playing', '');
        act(() => { vi.advanceTimersByTime(3000); });
        expect(activeItem(container)).toHaveAttribute('aria-label', '2 of 5');

        // Hover pauses without stopping playing
        fireEvent.pointerEnter(root, { pointerType: 'mouse' });
        expect(root).toHaveAttribute('data-paused', '');
        expect(root).toHaveAttribute('data-playing', '');
        act(() => { vi.advanceTimersByTime(3000); });
        expect(activeItem(container)).toHaveAttribute('aria-label', '2 of 5');

        fireEvent.pointerLeave(root, { pointerType: 'mouse' });
        expect(root).not.toHaveAttribute('data-paused');

        // Pause button stops rotation; Play restarts
        fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
        expect(root).not.toHaveAttribute('data-playing');
        expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Play' }));
        expect(root).toHaveAttribute('data-playing', '');

        // Dot click stops rotation
        fireEvent.click(container.querySelectorAll('button.plus-progress-indicator__dot')[2]);
        expect(root).not.toHaveAttribute('data-playing');

        // Restart, then keyboard focus in stops rotation
        fireEvent.click(screen.getByRole('button', { name: 'Play' }));
        expect(root).toHaveAttribute('data-playing', '');
        fireEvent.keyDown(document, { key: 'Tab' });
        fireEvent.focusIn(viewport);
        expect(root).not.toHaveAttribute('data-playing');
    });

    it('keeps only the active slide usable and reads caption once', () => {
        const { container } = render(<Carousel aria-label="Tour" slides={SLIDES} autoplay={false} />);

        const items = [...container.querySelectorAll('.plus-carousel-item')];
        items.forEach((item, k) => {
            const slide = item.querySelector('.plus-carousel-slide');
            const card = item.querySelector('.plus-carousel-card');
            if (k === 0) {
                expect(slide).not.toHaveAttribute('aria-hidden');
                expect(card).not.toHaveAttribute('inert');
            } else {
                expect(slide).toHaveAttribute('aria-hidden', 'true');
                expect(card).toHaveAttribute('inert');
            }
        });

        expect(container.querySelector('.plus-carousel-track')).toHaveAttribute('aria-live', 'off');
        expect(container.querySelector('.plus-carousel-caption')).toHaveAttribute('aria-live', 'polite');

        // Without captions, CarouselContent keeps ui-sdk's live region
        const untitled = SLIDES.map(({ id, media }) => ({ id, media }));
        const { container: noCap } = render(<Carousel aria-label="Untitled" slides={untitled} autoplay={false} />);
        expect(noCap.querySelector('.plus-carousel-track')).toHaveAttribute('aria-live', 'polite');
    });

    it('forwards ref and rest props to the root element', () => {
        const ref = React.createRef();
        const { container } = render(
            <Carousel ref={ref} aria-label="Tour" slides={SLIDES} data-testid="my-carousel" />
        );
        expect(ref.current).toBe(container.querySelector('.plus-carousel'));
        expect(ref.current).toHaveAttribute('data-testid', 'my-carousel');
    });

    it('exposes agent layer with name (aria-label and aria-labelledby), state, and actions', async () => {
        const agent = createAgent();
        const { container, rerender } = render(
            <div>
                <h2 id="carousel-heading">Featured tour</h2>
                <Carousel aria-label="Tour" slides={SLIDES} interval={3000} />
            </div>
        );

        let snap = agent.snapshot().find((c) => c.component === 'carousel');
        expect(snap).toMatchObject({
            component: 'carousel',
            label: 'Tour',
            page: 1,
            playing: true,
        });
        expect(snap.actions).toEqual(expect.arrayContaining(['next', 'previous', 'setPage', 'pause', 'play']));

        await agent.act({ steps: [{ ref: snap.ref, action: 'next' }] });
        expect(activeItem(container)).toHaveAttribute('aria-label', '2 of 5');

        await agent.act({ steps: [{ ref: snap.ref, action: 'setPage', args: [4] }] });
        expect(activeItem(container)).toHaveAttribute('aria-label', '4 of 5');

        await agent.act({ steps: [{ ref: snap.ref, action: 'previous' }] });
        expect(activeItem(container)).toHaveAttribute('aria-label', '3 of 5');

        await agent.act({ steps: [{ ref: snap.ref, action: 'pause' }] });
        expect(container.querySelector('.plus-carousel')).not.toHaveAttribute('data-playing');

        await agent.act({ steps: [{ ref: snap.ref, action: 'play' }] });
        expect(container.querySelector('.plus-carousel')).toHaveAttribute('data-playing', '');

        // aria-labelledby
        rerender(
            <div>
                <h2 id="carousel-heading">Featured tour</h2>
                <Carousel aria-labelledby="carousel-heading" slides={SLIDES} />
            </div>
        );
        snap = agent.snapshot().find((c) => c.component === 'carousel');
        expect(snap.label).toBe('Featured tour');
    }, 15000);
});
