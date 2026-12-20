import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import {
    Carousel as SdkCarousel,
    CarouselContent,
    CarouselItem,
    CarouselNext,
    CarouselPlayToggle,
    CarouselPrevious,
    CarouselViewport,
    createCarouselController,
} from '@ui-sdk/react/carousel';
// Component folders, not the barrel: the barrel exports Carousel itself, so
// importing it from here would read Carousel before it is defined.
import IconButton from '@/components/forms-and-inputs/IconButton';
import Icon from '@/components/images-and-icons/Icon';
import Heading from '@/components/text-and-data-display/Heading';
import ProgressIndicator from '@/components/status-indicators/ProgressIndicator';
import { headingTag, useHeadingLevel } from '@/lib/headingLevel';
import { useMotionReduced } from '@/lib/motionPreference';
import './Carousel.scss';

const IMAGE_PATH = /\.(jpg|jpeg|png|gif|webp|svg)$/i;

// Where slide `k` sits relative to the active one: wrapped around the ring
// when there are enough slides for a neighbor on each side, plain otherwise.
const offsetOf = (k, active, count, wraps) => {
    const d = k - active;
    if (!wraps) return d;
    const half = count / 2;
    return ((d + half + count) % count) - half;
};

// How long the caption takes to fade out: the appearance.fast duration, which
// is a fade in every mode.
const captionOutMs = (element) => {
    const value = element ? getComputedStyle(element).getPropertyValue('--ds-motion-appearance-fast-duration') : '';
    const ms = parseFloat(value);
    return Number.isFinite(ms) ? ms : 0;
};

// The caption fades out, swaps its text, then fades back in, in place.
const useCaptionSwap = (index, animate, elementRef) => {
    const [shown, setShown] = useState(index);
    const [phase, setPhase] = useState('in');
    const shownRef = useRef(index);
    useEffect(() => {
        if (index === shownRef.current || !animate) {
            shownRef.current = index;
            setShown(index);
            setPhase('in');
            return undefined;
        }
        setPhase('out');
        let frame = 0;
        const timer = setTimeout(() => {
            shownRef.current = index;
            setShown(index);
            setPhase('pre');
            frame = requestAnimationFrame(() => {
                frame = requestAnimationFrame(() => setPhase('in'));
            });
        }, captionOutMs(elementRef.current));
        return () => {
            clearTimeout(timer);
            cancelAnimationFrame(frame);
        };
    }, [index, animate, elementRef]);
    return [shown, phase];
};

const SlideMedia = ({ item, index }) => {
    if (typeof item.media === 'string' && IMAGE_PATH.test(item.media)) {
        return (
            <img
                className="plus-carousel-image"
                src={item.media}
                alt={item.alt ?? item.title ?? `Slide ${index + 1}`}
            />
        );
    }
    // A string renders as text, never as markup: `slides` is a public prop, so
    // whatever a caller pipes through it stays escaped. A caller holding
    // trusted HTML passes their own element and owns that decision.
    return <div className="plus-carousel-content">{item.media}</div>;
};

const CarouselCaption = ({ slides, index, playing, reduced, fade }) => {
    const captionRef = useRef(null);
    const [captionIndex, captionPhase] = useCaptionSwap(index, !reduced, captionRef);
    // Reduced motion has no fade-out to wait for, so the new text fades in from the first frame.
    const caption = slides[reduced ? index : captionIndex];
    const captionTag = headingTag(useHeadingLevel() + 1);

    return (
        <div ref={captionRef} className="plus-carousel-caption" aria-live={playing ? 'off' : 'polite'}>
            <div className={`plus-carousel-caption-inner plus-carousel-caption-inner--${captionPhase}`} data-fade={reduced ? fade : undefined}>
                {caption?.title && <Heading as={captionTag} size="sm">{caption.title}</Heading>}
                {caption?.description && <p className="plus-carousel-caption-description">{caption.description}</p>}
            </div>
        </div>
    );
};

/**
 * Carousel
 * A centered stage of slides: the active one full size and, with `peek`, one
 * neighbor on each side, smaller, faded, drained of color and turned toward
 * it. Built on ui-sdk's Carousel for native scrolling, drag, keyboard, loop,
 * autoplay holding and agent access. Under it, a play button whose ring fills
 * over the slide's time, a progress indicator whose current dot stretches into
 * a bar that fills on the same CSS clock, and a caption that changes with the
 * slide. Under reduced motion it never moves on its own: arrows replace the
 * play button, the current bar shows full and every move fades in place.
 *
 * - **Old props:** `defaultIndex` (0-based) and `onSlideChange` still work;
 *   `defaultPage` (1-based) wins when both are given, and both callbacks run.
 */
const Carousel = ({
    slides = [],
    autoplay = true,
    interval = 5000,
    peek = true,
    loop = true,
    aspectRatio = 16 / 10,
    page: controlledPage,
    defaultPage,
    onPageChange,
    defaultIndex = 0,
    onSlideChange,
    className,
    style,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    ...props
}) => {
    const count = slides.length;
    const reduced = useMotionReduced();
    const [controller] = useState(createCarouselController);

    const autoplays = autoplay && !reduced && count > 1 && interval > 0;
    const isStatic = !autoplays;
    const wraps = loop || autoplays;
    // A neighbor wraps round the ends only when the carousel itself wraps and
    // there are enough slides for one on each side.
    const ringWraps = wraps && count >= 3;

    const initialPage = defaultPage ?? Math.min(Math.max(defaultIndex + 1, 1), Math.max(count, 1));
    const [restedPage, setRestedPage] = useState(controlledPage ?? initialPage);
    const [wantsToPlay, setWantsToPlay] = useState(true);
    // Flips on each step so the reduced-motion fade restarts, a wrap included.
    const [fade, setFade] = useState(undefined);

    useEffect(() => {
        if (!reduced) setFade(undefined);
    }, [reduced]);

    const playing = autoplays && wantsToPlay;
    const hasCaption = slides.some((item) => item.title || item.description);

    const handlePageChange = (nextPage, details) => {
        onPageChange?.(nextPage, details);
        onSlideChange?.(nextPage - 1);
        if (reduced) setFade((current) => (current === 'on' ? 'off' : 'on'));
    };

    return (
        <SdkCarousel
            controller={controller}
            align="center"
            slidesPerPage={1}
            loop={wraps}
            interval={interval}
            page={controlledPage}
            defaultPage={controlledPage === undefined ? initialPage : undefined}
            onPageChange={handlePageChange}
            onPageChangeComplete={setRestedPage}
            playing={playing}
            onPlayingChange={(nextPlaying) => setWantsToPlay(nextPlaying)}
            style={style}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            {...props}
            className={(sdkState) => [
                'plus-carousel',
                autoplays && !sdkState.playing && 'plus-carousel--paused',
                isStatic && 'plus-carousel--static',
                !peek && 'plus-carousel--no-peek',
                reduced && 'plus-carousel--reduced',
                className,
            ].filter(Boolean).join(' ')}
        >
            {({ page, playing: isPlaying }) => {
                const activeIndex = Math.min(Math.max(page - 1, 0), Math.max(count - 1, 0));
                const restedIndex = Math.min(Math.max(restedPage - 1, 0), Math.max(count - 1, 0));
                const traveled = offsetOf(activeIndex, restedIndex, count, ringWraps);

                return (
                    <>
                        <div className="plus-carousel-stage">
                            <CarouselViewport className="plus-carousel-viewport">
                                <CarouselContent
                                    className="plus-carousel-track"
                                    data-fade={reduced ? fade : undefined}
                                    style={{ '--carousel-aspect': aspectRatio }}
                                    render={hasCaption ? (contentProps) => <div {...contentProps} aria-live="off" /> : undefined}
                                >
                                    {slides.map((item, k) => {
                                        const active = k === activeIndex;
                                        const offset = offsetOf(k, activeIndex, count, ringWraps);
                                        // ui-sdk re-orders a looping row only once it rests, so a slide that
                                        // must change sides waits out of sight until then.
                                        const changesSides = offsetOf(k, restedIndex, count, ringWraps) !== traveled + offset;
                                        const side = Math.max(-1, Math.min(1, offset));
                                        const away = Math.abs(offset) >= 2 || (!active && changesSides);
                                        return (
                                            <CarouselItem
                                                key={item.id ?? k}
                                                className="plus-carousel-item"
                                                style={{ '--carousel-offset': side }}
                                                // ui-sdk also reads out a neighbor that is half in view; only the
                                                // active slide is for use here.
                                                render={(itemProps) => <div {...itemProps} aria-hidden={active ? undefined : true} />}
                                            >
                                                <div
                                                    className={[
                                                        'plus-carousel-slide',
                                                        active && 'plus-carousel-slide--active',
                                                        away && 'plus-carousel-slide--away',
                                                    ].filter(Boolean).join(' ')}
                                                    onClick={active ? undefined : (event) => controller.setPage(k + 1, { reason: 'item-press', event: event.nativeEvent })}
                                                >
                                                    <div className="plus-carousel-card" inert={!active}>
                                                        <SlideMedia item={item} index={k} />
                                                    </div>
                                                </div>
                                            </CarouselItem>
                                        );
                                    })}
                                </CarouselContent>
                            </CarouselViewport>
                        </div>

                        {count > 1 && (
                            <div className="plus-carousel-controls">
                                {autoplays && (
                                    /*
                                     * The pause control comes first (WCAG 2.2.2). Its name says
                                     * what a press will do; the ring around it is the slide's
                                     * clock.
                                     */
                                    <span className="plus-carousel-play">
                                        <svg key={page} className="plus-carousel-ring" viewBox="0 0 44 44" aria-hidden="true" focusable="false">
                                            <circle className="plus-carousel-ring-track" cx="22" cy="22" r="20" />
                                            <circle className="plus-carousel-ring-progress" cx="22" cy="22" r="20" pathLength="1" />
                                        </svg>
                                        <CarouselPlayToggle
                                            render={(toggleProps) => (
                                                <IconButton
                                                    {...toggleProps}
                                                    icon={isPlaying ? 'pause' : 'play'}
                                                    label={isPlaying ? 'Pause' : 'Play'}
                                                    appearance="subtle"
                                                    shape="circle"
                                                />
                                            )}
                                        />
                                    </span>
                                )}
                                {isStatic && (
                                    <CarouselPrevious
                                        render={(prevProps) => (
                                            <IconButton
                                                {...prevProps}
                                                icon={<Icon name="chevron-left" size={12} />}
                                                label="Previous slide"
                                                shape="circle"
                                            />
                                        )}
                                    />
                                )}
                                {/*
                                 * A dot per slide. The current one stretches into a bar
                                 * that fills on the slide's CSS clock; under reduced motion
                                 * or without autoplay it shows full.
                                 */}
                                <ProgressIndicator
                                    values={slides.map((item, k) => `Slide ${k + 1} of ${count}${item.title ? `: ${item.title}` : ''}`)}
                                    selectedIndex={activeIndex}
                                    progress={1}
                                    onSelect={({ index: k }) => controller.setPage(k + 1, { reason: 'item-press' })}
                                    label="Choose a slide"
                                />
                                {isStatic && (
                                    <CarouselNext
                                        render={(nextProps) => (
                                            <IconButton
                                                {...nextProps}
                                                icon={<Icon name="chevron-right" size={12} />}
                                                label="Next slide"
                                                shape="circle"
                                            />
                                        )}
                                    />
                                )}
                            </div>
                        )}

                        {hasCaption && (
                            <CarouselCaption
                                slides={slides}
                                index={activeIndex}
                                playing={isPlaying}
                                reduced={reduced}
                                fade={fade}
                            />
                        )}
                    </>
                );
            }}
        </SdkCarousel>
    );
};

const requireName = (props, propName, componentName) => {
    if (!props['aria-label'] && !props['aria-labelledby']) {
        return new Error(`${componentName} needs an accessible name: pass \`aria-label\` or \`aria-labelledby\`.`);
    }
    if (props[propName] != null && typeof props[propName] !== 'string') {
        return new Error(`\`${propName}\` on ${componentName} must be a string.`);
    }
    return null;
};

Carousel.propTypes = {
    /** The slides, in order. `media` is the card; `title` and `description` fill the caption and name the slide's dot. A string `media` renders as text, or as an image when it is a path ending in an image extension (`alt` describes it). */
    slides: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        media: PropTypes.oneOfType([PropTypes.string, PropTypes.node]).isRequired,
        title: PropTypes.string,
        description: PropTypes.string,
        alt: PropTypes.string,
    })),
    /** Moves to the next slide on its own, with a play button to stop it. Off under reduced motion, where arrows show instead. Defaults to `true`. */
    autoplay: PropTypes.bool,
    /** Milliseconds each slide shows before the next. Defaults to `5000`. */
    interval: PropTypes.number,
    /** Shows the neighbors at each side, smaller and faded. Off, only the current slide shows. Defaults to `true`. */
    peek: PropTypes.bool,
    /** Lets the arrows and arrow keys wrap from the last slide to the first. Autoplay always wraps. Defaults to `true`. */
    loop: PropTypes.bool,
    /** Width over height of a slide. Defaults to `16 / 10`. */
    aspectRatio: PropTypes.number,
    /** The current page, 1-based. Pass it to control the carousel. */
    page: PropTypes.number,
    /** The page shown first, 1-based, when uncontrolled. Defaults to `1`. */
    defaultPage: PropTypes.number,
    /** Called with `(page, details)` whenever the page changes. */
    onPageChange: PropTypes.func,
    /** Old `defaultPage`: 0-based index of the slide shown first. Defaults to `0`. */
    defaultIndex: PropTypes.number,
    /** Old `onPageChange`: called with the 0-based index whenever the slide changes. */
    onSlideChange: PropTypes.func,
    /** Extra class names on the root, beside `plus-carousel`. */
    className: PropTypes.string,
    /** Inline styles on the root. */
    style: PropTypes.object,
    /** Names the carousel region. This or `aria-labelledby` is required. */
    'aria-label': requireName,
    /** Names the carousel region by another element's id. This or `aria-label` is required. */
    'aria-labelledby': requireName,
};

export default Carousel;
