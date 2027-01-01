import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import { coveredShare } from '@/storybook-docs/lib/style-probes.js';
import { Icon } from '@/components';
import Carousel from './Carousel';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import { groupArgTypes } from '@/lib/propGroups.js';

export default {
    title: 'Components/Text and data display/Carousel',
    component: Carousel,
    tags: ['!dev', '!autodocs'],
    args: { onPageChange: fn() },
    parameters: {
        docs: {
            description: {
                component: 'A centered stage of slides, the neighbors turned toward the center, with a play button in a progress ring, a progress indicator whose current dot fills over the time each slide shows, and a caption that changes with the slide.',
            },
        },
    },
    argTypes: groupArgTypes(Carousel, {
        slides: { table: { disable: true } },
        style: { table: { disable: true } },
        className: { table: { disable: true } },
        page: { table: { disable: true } },
        defaultPage: { table: { disable: true } },
        onPageChange: { table: { disable: true } },
        'aria-label': { table: { disable: true } },
        'aria-labelledby': { table: { disable: true } },
        autoplay: { control: 'boolean', table: { category: 'Behavior' } },
        interval: { control: { type: 'number', min: 2000, max: 12000, step: 500 }, table: { category: 'Behavior' } },
        loop: { control: 'boolean', table: { category: 'Behavior' } },
        peek: { control: 'boolean', table: { category: 'Layout' } },
        aspectRatio: { control: { type: 'number', min: 1, max: 2.4, step: 0.1 }, table: { category: 'Layout' } },
    }),
};

/* ------------------------------------------------------------------ content */

const SlideArt = ({ accent, icon, eyebrow }) => (
    <div style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'var(--stack-lg)',
        background: `var(--ds-background-accent-${accent}-subtler)`,
        color: `var(--ds-icon-accent-${accent})`,
    }}>
        <Icon name={icon} iconStyle="solid" style={{ fontSize: 'var(--image-md)' }} />
        <span style={{ ...typeStyle('heading-xs'), color: 'var(--ds-text-subtle)' }}>{eyebrow}</span>
    </div>
);

const featureSlides = [
    {
        id: 'session-prep',
        title: 'Prep a session in two minutes',
        description: 'Open a student before you join and see their goals, last notes and the lesson you planned.',
        media: <SlideArt accent="blue" icon="clipboard-list" eyebrow="Session prep" />,
    },
    {
        id: 'reflection',
        title: 'Reflect while it is fresh',
        description: 'A short reflection after each session records what worked and what to try next time.',
        media: <SlideArt accent="green" icon="pen-to-square" eyebrow="Reflection" />,
    },
    {
        id: 'training',
        title: 'Training that fits between sessions',
        description: 'Lessons run ten minutes or less, so you can finish one in the gap before your next student.',
        media: <SlideArt accent="purple" icon="graduation-cap" eyebrow="Training" />,
    },
    {
        id: 'skills',
        title: 'See your skills grow',
        description: 'Each lesson you finish and each session you reflect on fills in your skills profile.',
        media: <SlideArt accent="orange" icon="chart-line" eyebrow="Skills" />,
    },
    {
        id: 'schedule',
        title: 'Your week at a glance',
        description: 'Upcoming sessions, open shifts and call-offs sit on one schedule you can check from your phone.',
        media: <SlideArt accent="teal" icon="calendar-days" eyebrow="Schedule" />,
    },
];

const frame = { width: '100%' };

const CarouselFrame = (props) => (
    <div style={frame}>
        <Carousel aria-label="What's new for tutors" slides={featureSlides} {...props} />
    </div>
);

/* ----------------------------------------------------------------- examples */

/** Autoplay: the ring round the play button fills over each slide's time, then the next slide comes to the front. */
export const Overview = {
    render: (args) => <CarouselFrame {...args} />,
    args: { autoplay: true, interval: 5000 },
    parameters: { docs: { source: { language: 'jsx', code: webAppSourceSnippets.carousel } } },
};

/** Autoplay off: arrows on either side of the dots, and the slides wait to be chosen. */
export const Static = {
    render: (args) => <CarouselFrame {...args} />,
    args: { autoplay: false },
};

/** Without `loop`, the arrows stop at the first and last slide. */
export const NoLoop = {
    render: (args) => <CarouselFrame {...args} />,
    args: { autoplay: false, loop: false },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('button', { name: 'Previous slide' })).toHaveAttribute('aria-disabled', 'true');
        // The first slide has no neighbor on its left: nothing wraps round.
        await expect(slideAt(canvasElement, 4)).toHaveClass('plus-carousel-slide--away');
        await userEvent.click(canvas.getByRole('button', { name: /^Slide 5 of 5/ }));
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Next slide' })).toHaveAttribute('aria-disabled', 'true'));
        await expect(slideAt(canvasElement, 0)).toHaveClass('plus-carousel-slide--away');
    },
};

/** The caption fades to the next slide's words in place: it has no vertical travel at any point of the change. */
export const CaptionFadesInPlace = {
    render: (args) => <CarouselFrame {...args} />,
    args: { autoplay: false },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const inner = canvasElement.querySelector('.plus-carousel-caption-inner');
        const transforms = new Set();
        let sampling = true;
        const sample = () => {
            transforms.add(getComputedStyle(inner).transform);
            if (sampling) requestAnimationFrame(sample);
        };
        sample();
        await userEvent.click(canvas.getByRole('button', { name: 'Next slide' }));
        await new Promise((resolve) => setTimeout(resolve, 900));
        sampling = false;
        await expect([...transforms].every((value) => value === 'none')).toBe(true);
    },
};

/** Two slides: no neighbor wraps round, so one side of the stage stays open. */
export const FewSlides = {
    render: (args) => <CarouselFrame {...args} slides={featureSlides.slice(0, 2)} />,
    args: { autoplay: true },
};

/* Reduced motion is the viewer's setting, so the story fakes the query for
   as long as it is on screen. */
/*
 * The clock stories share one browser page with every other story file, so
 * they set their own ground: full motion (another file may have emulated
 * reduced motion), the carousel counted as in view, and the pointer off the
 * stage (it may rest wherever the last file left it).
 */
const clockReady = () => {
    const realMatch = window.matchMedia;
    const realObserver = window.IntersectionObserver;
    window.matchMedia = (query) => ({
        ...realMatch.call(window, query),
        matches: query.includes('prefers-reduced-motion') ? false : realMatch.call(window, query).matches,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
    });
    window.IntersectionObserver = class {
        constructor(callback) { this.callback = callback; }
        observe(target) {
            this.callback([{ isIntersecting: true, intersectionRatio: 1, intersectionRect: target.getBoundingClientRect(), target }]);
        }
        unobserve() {}
        disconnect() {}
        takeRecords() { return []; }
    };
    return () => {
        window.matchMedia = realMatch;
        window.IntersectionObserver = realObserver;
    };
};

const pointerOffStage = async (canvasElement) => {
    await userEvent.unhover(canvasElement.querySelector('.plus-carousel-stage'));
};

const ringProgressOf = (canvasElement) => {
    const ring = canvasElement.querySelector('.plus-carousel-ring-progress');
    if (!ring) return 0;
    const offset = parseFloat(getComputedStyle(ring).strokeDashoffset || '1');
    return 1 - offset;
};
const slideAt = (canvasElement, k) => canvasElement.querySelectorAll('.plus-carousel-slide')[k];
const activeLabel = (canvasElement) => (
    canvasElement.querySelector('.plus-carousel-item[data-active]')?.getAttribute('aria-label')
);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Waits for the CSS clock to pass `min`. The real cursor's hover can land after
// the story's own unhover, so each check takes the pointer off the stage again.
const clockPasses = (canvasElement, min) => waitFor(async () => {
    await pointerOffStage(canvasElement);
    expect(ringProgressOf(canvasElement)).toBeGreaterThan(min);
}, { timeout: 4000 });

const fakeReducedMotion = () => {
    const real = window.matchMedia;
    window.matchMedia = (query) => ({
        matches: query.includes('prefers-reduced-motion'),
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
    });
    return () => { window.matchMedia = real; };
};

/** Reduced motion: no autoplay, no play button or ring, the current bar full; arrows show and every move is instant. */
export const ReducedMotion = {
    render: (args) => <CarouselFrame {...args} />,
    args: { autoplay: true, interval: 500 },
    beforeEach: fakeReducedMotion,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.queryByRole('button', { name: /^(Pause|Play)$/ })).toBeNull();
        await expect(canvas.getByRole('button', { name: 'Previous slide' })).toBeVisible();
        await expect(canvas.getByRole('button', { name: 'Next slide' })).toBeVisible();
        await expect(canvasElement.querySelector('.plus-carousel-ring')).toBeNull();
        await waitFor(() => expect(filled(currentDot(canvasElement))).toBe(1));

        // Nothing moves on its own, even past several intervals.
        await new Promise((resolve) => setTimeout(resolve, 1200));
        await expect(activeLabel(canvasElement)).toBe('1 of 5');

        // The same placement, with no movement between places.
        await expect(getComputedStyle(slideAt(canvasElement, 1)).transitionDuration).toBe('0s');

        await userEvent.click(canvas.getByRole('button', { name: 'Next slide' }));
        await waitFor(() => expect(activeLabel(canvasElement)).toBe('2 of 5'));
    },
};

/** Change the props in the table below. */
export const Interactive = {
    render: (args) => <CarouselFrame {...args} />,
    args: { autoplay: true, interval: 5000, loop: true, aspectRatio: 1.6 },
};

/** Without `peek`, only the current slide shows. */
export const NoPeek = {
    render: (args) => <CarouselFrame {...args} />,
    args: { autoplay: false, peek: false },
    play: async ({ canvasElement }) => {
        await expect(canvasElement.querySelector('.plus-carousel')).toHaveClass('plus-carousel--no-peek');
        await waitFor(() => expect(getComputedStyle(slideAt(canvasElement, 1)).visibility).toBe('hidden'));
    },
};

/* -------------------------------------------------------------------- tests */

/** The pause button stops rotation; Play starts a fresh interval. */
export const PauseStopsProgress = {
    render: () => <CarouselFrame interval={3000} />,
    beforeEach: clockReady,
    play: async ({ canvasElement }) => {
        await pointerOffStage(canvasElement);
        const canvas = within(canvasElement);
        await clockPasses(canvasElement, 0.03);

        const pause = canvas.getByRole('button', { name: 'Pause' });
        await expect(pause).not.toHaveAttribute('aria-pressed');
        pause.click();
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Play' })).toBeTruthy());
        await expect(canvasElement.querySelector('.plus-carousel')).toHaveClass('plus-carousel--paused');
        await expect(ringProgressOf(canvasElement)).toBe(0);

        canvas.getByRole('button', { name: 'Play' }).click();
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Pause' })).toBeTruthy());
        await clockPasses(canvasElement, 0.03);
    },
};

/** Choosing a dot moves to its slide and stops rotation until Play. */
export const DotStopsRotation = {
    render: () => <CarouselFrame interval={3000} />,
    beforeEach: clockReady,
    play: async ({ canvasElement }) => {
        await pointerOffStage(canvasElement);
        const canvas = within(canvasElement);
        await clockPasses(canvasElement, 0.05);

        const third = canvas.getByRole('button', { name: 'Slide 3 of 5: Training that fits between sessions' });
        await userEvent.click(third);
        await waitFor(() => expect(third).toHaveAttribute('aria-current', 'step'));
        await expect(activeLabel(canvasElement)).toBe('3 of 5');
        await expect(canvas.getByRole('button', { name: 'Play' })).toBeTruthy();
    },
};

/** ArrowRight and ArrowLeft on the viewport move a slide either way. */
export const ArrowKeysMove = {
    render: () => <CarouselFrame autoplay={false} />,
    play: async ({ canvasElement }) => {
        canvasElement.querySelector('.plus-carousel-viewport').focus();
        await userEvent.keyboard('{ArrowRight}');
        await waitFor(() => expect(activeLabel(canvasElement)).toBe('2 of 5'));
        await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
        await waitFor(() => expect(activeLabel(canvasElement)).toBe('5 of 5'));
    },
};

/** A sideways drag on the viewport past the threshold moves one slide; a short, slow one does not. */
export const SwipeMoves = {
    render: () => <CarouselFrame autoplay={false} />,
    play: async ({ canvasElement }) => {
        const viewport = canvasElement.querySelector('.plus-carousel-viewport');
        const box = viewport.getBoundingClientRect();
        const y = box.top + box.height / 2;
        const drag = async (fromX, toX, stepMs = 0) => {
            const at = (type, x) => viewport.dispatchEvent(new PointerEvent(type, {
                bubbles: true, button: 0, pointerId: 1, pointerType: 'mouse', clientX: x, clientY: y,
            }));
            at('pointerdown', fromX);
            const steps = 4;
            for (let i = 1; i <= steps; i++) {
                if (stepMs) await wait(stepMs);
                at('pointermove', fromX + ((toX - fromX) * i) / steps);
            }
            if (stepMs) await wait(stepMs);
            at('pointerup', toX);
        };
        const mid = box.left + box.width / 2;
        await drag(mid, mid - 16, 40);
        await wait(200);
        await expect(activeLabel(canvasElement)).toBe('1 of 5');
        await drag(mid + 160, mid - 160, 16);
        await waitFor(() => expect(activeLabel(canvasElement)).toBe('2 of 5'));
        await wait(500);
        await drag(mid - 160, mid + 160, 16);
        await waitFor(() => expect(activeLabel(canvasElement)).toBe('1 of 5'));
    },
};

/** The pointer resting on the carousel pauses the clock; leaving lets it run on. */
export const HoverHolds = {
    render: () => <CarouselFrame interval={3000} />,
    beforeEach: clockReady,
    play: async ({ canvasElement }) => {
        await pointerOffStage(canvasElement);
        await clockPasses(canvasElement, 0.03);
        const stage = canvasElement.querySelector('.plus-carousel-stage');
        const ring = canvasElement.querySelector('.plus-carousel-ring-progress');

        await userEvent.hover(stage);
        await waitFor(() => expect(getComputedStyle(ring).animationPlayState).toBe('paused'));
        const held = ringProgressOf(canvasElement);
        await wait(300);
        await expect(Math.abs(ringProgressOf(canvasElement) - held)).toBeLessThan(0.02);

        await userEvent.unhover(stage);
        await waitFor(() => expect(getComputedStyle(ring).animationPlayState).toBe('running'));
        await waitFor(() => expect(ringProgressOf(canvasElement)).toBeGreaterThan(held), { timeout: 4000 });
    },
};

/** Only the active slide's content is in the accessibility tree; the others' is hidden and inert. */
export const InactiveSlidesHidden = {
    render: () => <CarouselFrame autoplay={false} />,
    play: async ({ canvasElement }) => {
        const items = [...canvasElement.querySelectorAll('.plus-carousel-item')];
        await expect(items).toHaveLength(5);
        items.forEach((item, k) => {
            expect(item).toHaveAttribute('role', 'group');
            expect(item).toHaveAttribute('aria-roledescription', 'slide');
            expect(item).toHaveAttribute('aria-label', `${k + 1} of 5`);
            const slide = item.querySelector('.plus-carousel-slide');
            const card = item.querySelector('.plus-carousel-card');
            if (k === 0) {
                expect(slide).not.toHaveAttribute('aria-hidden');
                expect(card.inert).toBe(false);
            } else {
                expect(slide).toHaveAttribute('aria-hidden', 'true');
                expect(card.inert).toBe(true);
            }
        });

        // A neighbor is a way forward for a pointer: clicking it brings it to the front.
        slideAt(canvasElement, 1).click();
        await waitFor(() => expect(activeLabel(canvasElement)).toBe('2 of 5'));
    },
};

/** The region is named, announced as a carousel, and its caption speaks only when it is not autoplaying. */
export const RegionIsNamed = {
    render: () => <CarouselFrame autoplay={false} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const region = canvas.getByRole('region', { name: "What's new for tutors" });
        await expect(region).toHaveAttribute('aria-roledescription', 'carousel');
        await expect(canvas.getByRole('group', { name: 'Choose a slide' })).toBeTruthy();
        await expect(canvasElement.querySelector('.plus-carousel-caption')).toHaveAttribute('aria-live', 'polite');
    },
};

/** One neighbor each side, turned toward the center; the rest wait off stage, and the ring wraps round. */
export const NeighborsWrap = {
    render: () => <CarouselFrame autoplay={false} />,
    play: async ({ canvasElement }) => {
        const offsets = [...canvasElement.querySelectorAll('.plus-carousel-item')]
            .map((item) => item.style.getPropertyValue('--carousel-offset'));
        await expect(offsets).toEqual(['0', '1', '1', '-1', '-1']);
        await expect(slideAt(canvasElement, 4)).not.toHaveClass('plus-carousel-slide--away');
        await expect(slideAt(canvasElement, 2)).toHaveClass('plus-carousel-slide--away');
        await expect(getComputedStyle(slideAt(canvasElement, 1)).transform).toContain('matrix3d');
    },
};

/** With three slides, the neighbor that changes sides stays out of sight until the row rests. */
export const ThreeSlidesWrap = {
    render: () => <CarouselFrame autoplay={false} slides={featureSlides.slice(0, 3)} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const last = slideAt(canvasElement, 2);
        await expect(last).not.toHaveClass('plus-carousel-slide--away');
        await userEvent.click(canvas.getByRole('button', { name: 'Next slide' }));
        await expect(activeLabel(canvasElement)).toBe('2 of 3');
        // It sat on the left and belongs on the right now.
        await expect(last).toHaveClass('plus-carousel-slide--away');
        await waitFor(() => expect(last).not.toHaveClass('plus-carousel-slide--away'));
        await userEvent.click(canvas.getByRole('button', { name: 'Next slide' }));
        await waitFor(() => expect(activeLabel(canvasElement)).toBe('3 of 3'));
        await waitFor(() => canvasElement.querySelectorAll('.plus-carousel-slide').forEach((slide) => {
            expect(slide).not.toHaveClass('plus-carousel-slide--away');
        }));
    },
};

const dotsOf = (canvasElement) => [...canvasElement.querySelectorAll('.plus-progress-indicator__dot')];
const currentDot = (canvasElement) => canvasElement.querySelector('.plus-progress-indicator__dot--selected');
const fillOf = (dot) => dot.querySelector('.plus-progress-indicator__fill');
const filled = (dot) => coveredShare(dot, fillOf(dot));

/** The current slide's dot is a 32px bar whose fill slides in on the ring's clock; the others are 8px dots. */
export const DotFills = {
    render: () => <CarouselFrame interval={3000} />,
    beforeEach: clockReady,
    play: async ({ canvasElement }) => {
        await pointerOffStage(canvasElement);
        const dots = dotsOf(canvasElement);
        await expect(dots).toHaveLength(5);
        await expect(dots[0]).toHaveAttribute('aria-current', 'step');
        await waitFor(() => expect(dots[0].getBoundingClientRect().width).toBe(32));
        await expect(dots[1].getBoundingClientRect().width).toBe(8);

        await clockPasses(canvasElement, 0.1);
        await waitFor(() => expect(filled(dots[0])).toBeGreaterThan(0.05));
        // The bar and the ring read the same clock.
        await expect(Math.abs(filled(dots[0]) - ringProgressOf(canvasElement))).toBeLessThan(0.15);
        await expect(filled(dots[1])).toBe(0);
        // The fill slides along the bar at its own length, so its end stays round.
        await expect(fillOf(dots[0]).getBoundingClientRect().width).toBeCloseTo(32, 1);
    },
};

/** Right to left, the bar fills from the right on the same clock. */
export const DotFillsRightToLeft = {
    render: () => <div dir="rtl"><CarouselFrame interval={3000} /></div>,
    beforeEach: clockReady,
    play: async ({ canvasElement }) => {
        const dot = dotsOf(canvasElement)[0];
        await waitFor(() => expect(dot.getBoundingClientRect().width).toBe(32));
        await clockPasses(canvasElement, 0.1);
        const share = filled(dot);
        await expect(share).toBeGreaterThan(0.05);
        await expect(share).toBeLessThan(1);
        await expect(fillOf(dot).getBoundingClientRect().left, 'the left end is still track').toBeGreaterThan(dot.getBoundingClientRect().left);
        await expect(fillOf(dot).getBoundingClientRect().width).toBeCloseTo(32, 1);
    },
};

/** Without autoplay the current bar shows full. */
export const StaticBarFull = {
    render: () => <CarouselFrame autoplay={false} />,
    play: async ({ canvasElement }) => {
        await waitFor(() => expect(filled(currentDot(canvasElement))).toBe(1));
    },
};

/** Every dot is a button with at least a 24px target, so a dot is easy to hit. */
export const DotTargets = {
    render: () => <CarouselFrame autoplay={false} />,
    play: async ({ canvasElement }) => {
        for (const dot of dotsOf(canvasElement)) {
            const area = getComputedStyle(dot, '::before');
            await expect(parseFloat(area.height), 'target height').toBeGreaterThanOrEqual(24);
            await expect(dot.getBoundingClientRect().width + 2 * -parseFloat(area.left), 'target width').toBeGreaterThanOrEqual(24);
        }
    },
};

const radiusOf = (root, selector) => getComputedStyle(root.querySelector(selector)).borderTopLeftRadius;
Static.play = async ({ canvasElement }) => {
    await expect(radiusOf(canvasElement, '.plus-carousel'), 'Carousel radius is 16').toBe('16px');
};

/** When the active slide moves on, focus moves to the new slide's matching control; focus outside stays outside. */
export const FocusRecovery = {
    render: () => {
        const [page, setPage] = React.useState(1);
        return (
            <div>
                {/* raw-button: a plain control for the focus test */}
                <button type="button" data-testid="outside-button" onClick={() => setPage(3)}>
                    Outside
                </button>
                <Carousel
                    aria-label="Features"
                    autoplay={false}
                    page={page}
                    onPageChange={setPage}
                    slides={[1, 2, 3].map((i) => ({
                        title: `Slide ${i}`,
                        media: (
                            // raw-button: a plain control for the focus test
                            <button
                                type="button"
                                onClick={() => setPage(i + 1)}
                            >
                                Read {i}
                            </button>
                        ),
                    }))}
                />
            </div>
        );
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const outside = canvas.getByTestId('outside-button');
        const read1 = canvas.getByRole('button', { name: 'Read 1' });

        read1.focus();
        await expect(read1).toHaveFocus();

        // Keyboard press on the focused button in the slide advances the carousel
        await userEvent.keyboard('{Enter}');

        // Focus should move to the matching control in the now active slide
        await waitFor(async () => {
            const read2 = canvas.getByRole('button', { name: 'Read 2' });
            await expect(read2).toHaveFocus();
        });

        // Focus outside the carousel should NOT be taken when slide advances
        outside.focus();
        await expect(outside).toHaveFocus();
        await userEvent.keyboard('{Enter}');

        // Focus remains on the outside button
        await expect(outside).toHaveFocus();
    },
};


/** Focus stays with the slides when the carousel keeps its own page. */
export const FocusRecoveryUncontrolled = {
    render: () => (
        <Carousel
            aria-label="Features"
            autoplay={false}
            // raw-button: a plain control for the focus test
            slides={[1, 2].map((i) => ({ title: `Slide ${i}`, media: <button type="button">Read {i}</button> }))}
        />
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        canvas.getByRole('button', { name: 'Read 1' }).focus();
        await userEvent.keyboard('{ArrowRight}');
        await waitFor(async () => {
            // The slide itself or its control: either way focus came along.
            await expect(document.activeElement.textContent).toContain('Read 2');
        });
    },
};
