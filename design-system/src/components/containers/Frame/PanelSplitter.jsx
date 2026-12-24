import React, { useCallback, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { bindDrag } from '@ui-sdk/core';
import { dampedStretch, springBack } from '@/lib/damping';
import { useAgentLayer } from '@/lib/agentLayer';
import { useDisabled } from '@/lib/disabled';
import { useSurfaceLayer } from '@/lib/overlay';
import { clamp } from './frameLayout';

/** Keyboard steps, in pixels: an arrow moves 16, Shift with an arrow 64. */
export const SPLITTER_STEP = 16;
export const SPLITTER_STEP_LARGE = 64;

const RESIZE_KEYS = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];

const prefersReducedMotion = () => typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Where the drag draws the Panel's edge: 1:1 between min and max, damped past
 * either, so the edge resists and stops instead of hitting a wall.
 */
const dampedWidth = (raw, min, max) => {
    if (raw > max) return max + dampedStretch(raw, { limit: max });
    if (raw < min) return min - dampedStretch(-raw, { limit: -min });
    return raw;
};

/**
 * The Panel's splitter: the resize handle on its start edge, a window-splitter
 * separator. A drag follows the pointer between `min` and `max`, resists past
 * them through the damping unit, and springs back on release; the committed
 * width is always inside the range, so a drag never collapses the Sidebar.
 * Arrows step 16 (Shift 64): the left arrow widens the Panel, the right
 * narrows it. Home goes to the minimum, End to the maximum.
 *
 * Escape cancels a resize still under way, a drag or a held key, and leaves the
 * Panel open. Letting go completes the resize: the width stays, and Escape
 * closes the Panel as it does from anywhere inside it.
 *
 * ui-sdk's `bindDrag` follows the pointer and cancels on Escape. Its Resizable
 * does not fit: it reports percent of a shared group where people hear pixels,
 * points `aria-controls` at its own box instead of the Panel, stops dead at a
 * limit, and shares one space between two panels, which a Panel that floats over
 * the Page does not have.
 */
const PanelSplitter = ({ width, min, max, controls, onCommit, onPreview }) => {
    const [handle, setHandle] = useState(null);
    const [disabled, groupRef] = useDisabled();
    const setNode = useCallback((node) => {
        setHandle(node);
        groupRef(node);
    }, [groupRef]);
    // The width before a held key changed it, while Escape can still bring it back.
    const [keysFrom, setKeysFrom] = useState(null);
    const stopDrag = useRef(null);
    const cancelSpring = useRef(() => {});
    // What a drag reads and calls: the values of the latest render, not of the press.
    const latest = useRef(null);
    latest.current = { min, max, onCommit, onPreview };
    useEffect(() => () => {
        cancelSpring.current();
        stopDrag.current?.();
        // Leaving mid-drag or mid-spring: the Panel must not reopen at a width that was only being drawn.
        latest.current.onPreview(null);
    }, []);

    const onKeyDown = (e) => {
        const step = e.shiftKey ? SPLITTER_STEP_LARGE : SPLITTER_STEP;
        let next;
        if (e.key === 'ArrowLeft') next = width + step;
        else if (e.key === 'ArrowRight') next = width - step;
        else if (e.key === 'Home') next = min;
        else if (e.key === 'End') next = max;
        else return;
        e.preventDefault();
        if (disabled || stopDrag.current) return;
        if (keysFrom === null) setKeysFrom(width);
        onCommit(clamp(next, min, max));
    };

    // The Panel hands an Escape to the innermost layer inside it, so a resize by a held key is one until the key is up.
    useSurfaceLayer({
        open: keysFrom !== null && keysFrom !== width,
        owner: handle,
        surface: handle,
        onEscape: () => {
            setKeysFrom(null);
            onCommit(clamp(keysFrom, min, max));
        },
    });

    /** Settles on `to`, and springs the drawn edge back to it from `shown`. */
    const settle = (shown, to) => {
        const sign = shown >= to ? 1 : -1;
        cancelSpring.current = springBack(Math.abs(shown - to), {
            reducedMotion: prefersReducedMotion(),
            onUpdate: (stretch) => latest.current.onPreview(to + sign * stretch),
            onDone: () => latest.current.onPreview(null),
        });
    };

    const onPointerDown = (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        if (disabled || stopDrag.current) return;
        cancelSpring.current();
        setKeysFrom(null);
        e.currentTarget.focus();
        const startX = e.clientX;
        let raw = width;
        stopDrag.current = bindDrag(e.currentTarget, e.nativeEvent, {
            cancelOnEscape: true,
            onMove: ({ x }) => {
                raw = width + (startX - x);
                latest.current.onPreview(dampedWidth(raw, latest.current.min, latest.current.max));
            },
            onEnd: (event, canceled) => {
                stopDrag.current = null;
                const { min: lo, max: hi } = latest.current;
                const shown = dampedWidth(raw, lo, hi);
                // A pointer the browser takes away keeps the width it reached; only Escape gives it up.
                if (canceled && event.type !== 'pointercancel') {
                    settle(shown, width);
                    return;
                }
                const committed = clamp(raw, lo, hi);
                latest.current.onCommit(committed);
                settle(shown, committed);
            },
        });
    };

    return useAgentLayer({
        name: 'panel-splitter',
        state: { width, min, max },
        actions: {
            setWidth: (next) => {
                if (typeof next !== 'number' || !Number.isFinite(next)) return;
                setKeysFrom(null);
                onCommit(clamp(next, min, max));
            },
        },
    }, (
        <div
            ref={setNode}
            className="plus-frame__splitter"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize panel"
            aria-controls={controls}
            aria-valuenow={width}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuetext={`${width} pixels`}
            tabIndex={disabled ? -1 : 0}
            aria-disabled={disabled || undefined}
            onKeyDown={onKeyDown}
            onKeyUp={(e) => { if (RESIZE_KEYS.includes(e.key)) setKeysFrom(null); }}
            onBlur={() => setKeysFrom(null)}
            onPointerDown={onPointerDown}
        />
    ));
};

PanelSplitter.propTypes = {
    /** The committed Panel width, in pixels. */
    width: PropTypes.number.isRequired,
    min: PropTypes.number.isRequired,
    max: PropTypes.number.isRequired,
    /** The Panel area's id. */
    controls: PropTypes.string,
    /** Called with the new width, always inside min..max. */
    onCommit: PropTypes.func.isRequired,
    /** Called with the width to draw during a drag or spring-back, and null once it settles. */
    onPreview: PropTypes.func.isRequired,
};

export default PanelSplitter;
