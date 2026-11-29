import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Carousel from './Carousel';

const motion = vi.hoisted(() => ({ reduced: true }));
vi.mock('@/lib/motionPreference', () => ({ useMotionReduced: () => motion.reduced }));

const SLIDES = [{ id: 1, title: 'One' }, { id: 2, title: 'Two' }, { id: 3, title: 'Three' }];

const point = (element, type, clientX) => fireEvent(element, new MouseEvent(type, { bubbles: true, button: 0, clientX, clientY: 0 }));
const activeLabel = (container) => container.querySelector('.plus-carousel-slide--active').getAttribute('aria-label');

describe('Carousel drag', () => {
    beforeEach(() => { motion.reduced = false; });

    it('follows the pointer, then settles on the next slide', () => {
        const { container } = render(<Carousel aria-label="Tour" slides={SLIDES} autoplay={false} loop />);
        const stage = container.querySelector('.plus-carousel-stage');
        const track = container.querySelector('.plus-carousel-track');
        point(stage, 'pointerdown', 300);
        point(stage, 'pointermove', 180);
        expect(track.style.getPropertyValue('--carousel-drag')).toBe('-0.2500');
        expect(track.dataset.dragging).toBe('true');
        point(stage, 'pointerup', 180);
        expect(track.style.getPropertyValue('--carousel-drag')).toBe('');
        expect(track.dataset.dragging).toBeUndefined();
        expect(activeLabel(container)).toBe('2 of 3');
    });

    it('settles back when the drag is short', () => {
        const { container } = render(<Carousel aria-label="Tour" slides={SLIDES} autoplay={false} loop />);
        const stage = container.querySelector('.plus-carousel-stage');
        point(stage, 'pointerdown', 300);
        point(stage, 'pointermove', 280);
        point(stage, 'pointerup', 280);
        expect(activeLabel(container)).toBe('1 of 3');
    });

    it('does not follow the pointer under reduced motion, and still moves on a swipe', () => {
        motion.reduced = true;
        const { container } = render(<Carousel aria-label="Tour" slides={SLIDES} loop />);
        const stage = container.querySelector('.plus-carousel-stage');
        const track = container.querySelector('.plus-carousel-track');
        point(stage, 'pointerdown', 300);
        point(stage, 'pointermove', 180);
        expect(track.dataset.dragging).toBeUndefined();
        point(stage, 'pointerup', 180);
        expect(activeLabel(container)).toBe('2 of 3');
    });
});

describe('Carousel under reduced motion', () => {
    beforeEach(() => { motion.reduced = true; });

    it('shows the new caption in the same commit as the fade', () => {
        const { container } = render(<Carousel aria-label="Tour" slides={SLIDES} loop />);
        fireEvent.click(container.querySelectorAll('button.plus-progress-indicator__dot')[1]);
        expect(container.querySelector('.plus-carousel-caption-inner')).toHaveTextContent('Two');
    });

    it('keeps no fade while motion is on, so turning reduced motion on later plays nothing', () => {
        motion.reduced = false;
        const { container, rerender } = render(<Carousel aria-label="Tour" slides={SLIDES} autoplay={false} loop />);
        fireEvent.click(container.querySelectorAll('button.plus-progress-indicator__dot')[1]);
        motion.reduced = true;
        rerender(<Carousel aria-label="Tour" slides={SLIDES} autoplay={false} loop />);
        expect(container.querySelector('.plus-carousel-track').dataset.fade).toBeUndefined();
    });

    it('does not fade on first render, and restarts the fade on every step, a wrap included', () => {
        const { container } = render(<Carousel aria-label="Tour" slides={SLIDES} loop />);
        const track = container.querySelector('.plus-carousel-track');
        const caption = container.querySelector('.plus-carousel-caption-inner');
        const dots = container.querySelectorAll('button.plus-progress-indicator__dot');
        expect(track.dataset.fade).toBeUndefined();
        const seen = [];
        for (const k of [1, 2, 0]) {
            fireEvent.click(dots[k]);
            seen.push(track.dataset.fade);
            expect(caption.dataset.fade).toBe(track.dataset.fade);
        }
        expect(seen[0]).toBeDefined();
        expect(seen[1]).not.toBe(seen[0]);
        expect(seen[2]).not.toBe(seen[1]);
    });
});
