import React from 'react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import {
    openOverlay,
    openOverlayCount,
    subscribeOverlays,
    reportFocusLost,
    reportTooltipEscape,
    getOverlayPortalRoot,
    overlayMountOf,
    OverlayContainer,
    useBoundedOverlay,
    useLayer,
    escapeIsTaken,
    giveEscapeToInner,
    useSurfaceLayer,
    useOverlaySlot,
    useTooltipEscapeClaim,
    isOverlayRaisedOver,
    isAnythingOpen,
    readPx,
} from './overlay';

const opened = [];
const open = () => {
    const handle = openOverlay();
    if (handle) opened.push(handle);
    return handle;
};

afterEach(() => {
    while (opened.length) opened.pop().release();
    vi.restoreAllMocks();
});

describe('isAnythingOpen', () => {
    it.each([
        ['a Modal', () => { open(); return () => opened.pop().release(); }, true],
        ['a menu or popup', () => renderHook(() => useLayer({ open: true })).unmount, true],
        ['a pinned popup', () => renderHook(() => useLayer({ open: true, dismissible: false })).unmount, true],
        ['a Tooltip', () => renderHook(() => useLayer({ open: true, takesFocus: false })).unmount, false],
        ['a floating Panel', () => renderHook(() => useSurfaceLayer({ open: true, anywhere: true })).unmount, true],
        ['a docked Panel', () => renderHook(() => useSurfaceLayer({ open: true })).unmount, false],
    ])('%s: %s', (_, show, expected) => {
        const close = show();
        expect(isAnythingOpen()).toBe(expected);
        close();
        expect(isAnythingOpen()).toBe(false);
    });
});

describe('openOverlay', () => {
    it('refuses a Modal while one is open, and warns in development', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(open()).not.toBeNull();
        expect(open()).toBeNull();
        expect(openOverlayCount()).toBe(1);
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0][0]).toMatch(/never opens on another Modal/);
    });

    it('lets a Modal open again once the first closes, and a release is idempotent', () => {
        const first = open();
        first.release();
        first.release();
        expect(openOverlayCount()).toBe(0);
        expect(open()).not.toBeNull();
        expect(openOverlayCount()).toBe(1);
    });

    it('refuses the second Modal through the hook and calls onRefused', () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        open();
        const onRefused = vi.fn();
        const { result } = renderHook(() => useOverlaySlot(true, onRefused));
        expect(result.current[0]).toBe(false);
        expect(onRefused).toHaveBeenCalledTimes(1);
    });
});

describe('subscribeOverlays', () => {
    it('tells a subscriber when a Modal opens and closes, with the count', () => {
        const events = [];
        const unsubscribe = subscribeOverlays((event) => events.push(event));
        const first = open();
        first.release();
        unsubscribe();
        open();
        expect(events).toEqual([
            { type: 'open', count: 1 },
            { type: 'close', count: 0 },
        ]);
    });

    it('says nothing for a refused Modal', () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        open();
        const events = [];
        const unsubscribe = subscribeOverlays((event) => events.push(event));
        open();
        unsubscribe();
        expect(events).toEqual([]);
    });

    it('passes on a closed overlay whose trigger is gone', () => {
        const events = [];
        const unsubscribe = subscribeOverlays((event) => events.push(event));
        reportFocusLost();
        unsubscribe();
        expect(events).toEqual([{ type: 'focus-lost', count: 0 }]);
    });

    it('passes on an Escape that only closed a Tooltip', () => {
        const events = [];
        const unsubscribe = subscribeOverlays((event) => events.push(event));
        const fresh = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
        fresh.preventDefault();
        reportTooltipEscape(fresh);
        reportTooltipEscape(undefined);
        unsubscribe();
        expect(events).toEqual([{ type: 'tooltip-escape', count: 0, keyEvent: fresh }]);
    });

    it.each(['inner', 'outer'])('hands a Tooltip Escape to the innermost open layer around its trigger, and passes on the rest, when %s mounts first', (first) => {
        const outer = document.createElement('div');
        const inner = document.createElement('div');
        const trigger = document.createElement('button');
        const elsewhere = document.createElement('button');
        inner.append(trigger);
        outer.append(inner);
        document.body.append(outer, elsewhere);
        const escapeFrom = (node) => {
            const keyEvent = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
            Object.defineProperty(keyEvent, 'target', { value: node });
            reportTooltipEscape(keyEvent);
        };
        const claimed = [];
        const events = [];
        const unsubscribe = subscribeOverlays((event) => events.push(event.type));
        // Both mount orders run, so registration order cannot be what picks the inner layer.
        const mountInner = () => renderHook(({ active }) => useTooltipEscapeClaim({ current: inner }, active, () => claimed.push('inner')), { initialProps: { active: true } });
        const mountOuter = () => renderHook(() => useTooltipEscapeClaim({ current: outer }, true, () => claimed.push('outer')));
        const [innerClaim, outerClaim] = first === 'inner'
            ? (() => { const i = mountInner(); return [i, mountOuter()]; })()
            : (() => { const o = mountOuter(); return [mountInner(), o]; })();
        try {
            escapeFrom(trigger);
            escapeFrom(elsewhere);
            innerClaim.rerender({ active: false });
            escapeFrom(trigger);
            outerClaim.unmount();
            escapeFrom(trigger);
            expect(claimed).toEqual(['inner', 'outer']);
            expect(events).toEqual(['tooltip-escape', 'tooltip-escape']);
        } finally {
            innerClaim.unmount();
            unsubscribe();
            outer.remove();
            elsewhere.remove();
        }
    });
});

describe('getOverlayPortalRoot', () => {
    it('is document.body — no dedicated wrapper that would hide a portaled node a level deeper', () => {
        expect(getOverlayPortalRoot()).toBe(document.body);
    });
});

describe('overlayMountOf', () => {
    it('mounts in the nearest .plus-modal-blanket ancestor, when there is one', () => {
        const blanket = document.createElement('div');
        blanket.className = 'plus-modal-blanket';
        const trigger = document.createElement('button');
        blanket.appendChild(trigger);
        document.body.appendChild(blanket);
        expect(overlayMountOf(trigger)).toBe(blanket);
        blanket.remove();
    });

    it('falls back to the shared portal root outside a modal', () => {
        const trigger = document.createElement('button');
        document.body.appendChild(trigger);
        expect(overlayMountOf(trigger)).toBe(getOverlayPortalRoot());
        trigger.remove();
    });

    it('falls back to the shared portal root for a node-less trigger', () => {
        expect(overlayMountOf(null)).toBe(getOverlayPortalRoot());
        expect(overlayMountOf(undefined)).toBe(getOverlayPortalRoot());
    });
});

describe('overlayMountOf from a Flag', () => {
    it('mounts in the Flag group, which ui-sdk keeps above everything open', () => {
        document.body.innerHTML = '<section class="plus-flag-container"><button></button></section>';
        expect(overlayMountOf(document.querySelector('button'))).toBe(document.querySelector('section'));
        document.body.innerHTML = '';
    });
});

describe('useOverlaySlot', () => {
    it('takes a slot once active, and releases it on unmount', () => {
        const { result, unmount } = renderHook(({ active }) => useOverlaySlot(active), {
            initialProps: { active: true },
        });
        expect(openOverlayCount()).toBe(1);
        expect(result.current[0]).toBe(true);
        unmount();
        expect(openOverlayCount()).toBe(0);
    });

    it('refuses a second slot and calls onRefused, leaving the caller unplaced', () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        open();
        const onRefused = vi.fn();
        const { result } = renderHook(() => useOverlaySlot(true, onRefused));
        expect(result.current[0]).toBe(false);
        expect(onRefused).toHaveBeenCalledTimes(1);
        expect(openOverlayCount()).toBe(1);
    });

    it('takes no slot while inactive', () => {
        const { result } = renderHook(() => useOverlaySlot(false));
        expect(result.current[0]).toBe(false);
        expect(openOverlayCount()).toBe(0);
    });

    it('releases its own slot and frees it for the next one when active flips off', () => {
        const { result, rerender } = renderHook(({ active }) => useOverlaySlot(active), {
            initialProps: { active: true },
        });
        expect(openOverlayCount()).toBe(1);
        act(() => rerender({ active: false }));
        expect(result.current[0]).toBe(false);
        expect(openOverlayCount()).toBe(0);
    });
});

describe('isOverlayRaisedOver', () => {
    afterEach(() => { document.body.innerHTML = ''; });

    it('is false with no overlay open', () => {
        document.body.innerHTML = '<button id="chat"></button>';
        expect(isOverlayRaisedOver(document.getElementById('chat'))).toBe(false);
    });

    it('is true for an owner outside the open Modal, false for one inside it', () => {
        document.body.innerHTML = '<button id="chat"></button><div class="plus-modal-blanket"><button id="inner"></button></div>';
        open();
        expect(isOverlayRaisedOver(document.getElementById('chat'))).toBe(true);
        expect(isOverlayRaisedOver(document.getElementById('inner'))).toBe(false);
    });
});

describe('useBoundedOverlay', () => {
    afterEach(() => { document.body.innerHTML = ''; });

    it('returns null outside an OverlayContainer so real app placement and collision rules stay untouched', () => {
        const { result } = renderHook(() => useBoundedOverlay());
        expect(result.current).toBeNull();
    });

    it('returns the container and boundary inside an OverlayContainer', () => {
        const canvas = document.createElement('div');
        const card = document.createElement('div');
        const wrapper = ({ children }) => React.createElement(OverlayContainer, { container: canvas, boundary: card }, children);
        const { result } = renderHook(() => useBoundedOverlay(), { wrapper });
        expect(result.current).toEqual({
            container: canvas,
            collisionBoundary: card,
        });
    });

    it('yields to an explicit container prop or a Modal Blanket ancestor', () => {
        const canvas = document.createElement('div');
        const explicit = document.createElement('div');
        const blanket = document.createElement('div');
        blanket.className = 'plus-modal-blanket';
        const trigger = document.createElement('button');
        blanket.appendChild(trigger);
        document.body.appendChild(blanket);

        const wrapper = ({ children }) => React.createElement(OverlayContainer, { container: canvas }, children);
        expect(renderHook(() => useBoundedOverlay({ container: explicit }), { wrapper }).result.current).toBeNull();
        expect(renderHook(() => useBoundedOverlay({ fromNode: trigger }), { wrapper }).result.current).toBeNull();
    });
});

describe('useLayer and escapeIsTaken', () => {
    afterEach(() => { document.body.innerHTML = ''; });

    it('cancels dismissible=false Escape and lets the event go so escapeIsTaken is false', () => {
        const modalSurface = document.createElement('div');
        document.body.appendChild(modalSurface);
        const onOpenChange = vi.fn();
        const { result } = renderHook(() => useLayer({
            dismissible: false,
            open: true,
            onOpenChange,
        }));

        const keyEvent = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
        keyEvent.preventDefault();
        const cancel = vi.fn();
        result.current.onOpenChange(false, { reason: 'escape-key', event: keyEvent, cancel });

        expect(cancel).toHaveBeenCalledTimes(1);
        expect(onOpenChange).not.toHaveBeenCalled();
        expect(escapeIsTaken(keyEvent, modalSurface)).toBe(false);
    });

    it.each([
        ['stops the Escape that closed it, so a page\'s own handler does not close something else', () => {}, 1],
        ['lets the Escape go on when the caller keeps it open', (_open, details) => details.cancel(), 0],
    ])('%s', (_, onOpenChange, stops) => {
        const { result } = renderHook(() => useLayer({ open: true, onOpenChange }));
        const event = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
        const stop = vi.spyOn(event, 'stopPropagation');
        const details = { reason: 'escape-key', event, canceled: false, cancel() { details.canceled = true; } };
        result.current.onOpenChange(false, details);
        expect(stop).toHaveBeenCalledTimes(stops);
    });

    it('reports escapeIsTaken true when a dismissible layer opened inside surface is still open, and false when pinned', () => {
        const surface = document.createElement('div');
        const trigger = document.createElement('button');
        surface.appendChild(trigger);
        document.body.appendChild(surface);

        const fresh = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
        const { result, rerender, unmount } = renderHook(
            ({ open, dismissible }) => useLayer({ triggerNode: trigger, open, dismissible }),
            { initialProps: { open: true, dismissible: true } },
        );
        expect(result.current.contentProps).toBeDefined();
        expect(escapeIsTaken(fresh, surface)).toBe(true);

        rerender({ open: true, dismissible: false });
        expect(escapeIsTaken(fresh, surface)).toBe(false);

        rerender({ open: false, dismissible: true });
        expect(escapeIsTaken(fresh, surface)).toBe(false);
        unmount();
    });

    it('reports escapeIsTaken true for any surface while the press comes from an open layer trigger', () => {
        const elsewhere = document.createElement('div');
        const trigger = document.createElement('button');
        document.body.append(elsewhere, trigger);
        const press = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
        trigger.dispatchEvent(press);

        const { rerender, unmount } = renderHook(
            ({ open }) => useLayer({ triggerNode: trigger, open }),
            { initialProps: { open: true } },
        );
        expect(escapeIsTaken(press, elsewhere)).toBe(true);
        rerender({ open: false });
        expect(escapeIsTaken(press, elsewhere)).toBe(false);
        unmount();
        elsewhere.remove();
        trigger.remove();
    });

    it('re-renders with the element when an anchor ref arrives after first render', () => {
        const anchorRef = { current: null };
        const { result, rerender } = renderHook(() => useLayer({ anchor: anchorRef }));
        expect(result.current.contentProps.anchor).toBeUndefined();

        const el = document.createElement('button');
        anchorRef.current = el;
        rerender();
        expect(result.current.contentProps.anchor).toBe(el);
    });

    it('uses bounded container and -10000 collisionPadding inside OverlayContainer', () => {
        const canvas = document.createElement('div');
        const wrapper = ({ children }) => React.createElement(OverlayContainer, { container: canvas }, children);
        const { result } = renderHook(() => useLayer({ placement: 'top' }), { wrapper });
        expect(result.current.container).toBe(canvas);
        expect(result.current.contentProps.collisionPadding).toBe(-10000);
    });
});

describe('useLayer and the top layer', () => {
    const given = (value) => ({ container: value });

    it('leaves a surface to ui-sdk, which opens it in the top layer', () => {
        const { result } = renderHook(() => useLayer());
        expect(result.current.contentProps.onBeforeToggleCapture).toBeUndefined();
        expect(result.current.contentProps.style).toBeUndefined();
    });

    it('keeps a surface in the container it was given, above what is there', () => {
        const props = renderHook(() => useLayer(given(document.createElement('div')))).result.current.contentProps;
        expect(props.style.zIndex).toBe('var(--layer-popup)');
        const el = document.createElement('div');
        const open = new Event('beforetoggle', { cancelable: true });
        open.newState = 'open';
        Object.defineProperty(open, 'target', { value: el });
        Object.defineProperty(open, 'currentTarget', { value: el });
        props.onBeforeToggleCapture(open);
        expect(open.defaultPrevented).toBe(true);
    });
});

describe('useSurfaceLayer', () => {
    afterEach(() => { document.body.innerHTML = ''; });

    const letGoEscape = (target, layerOptions) => {
        // A pinned layer's root lets the press go: it is prevented and marked as let go.
        const { result, unmount } = renderHook(() => useLayer({ dismissible: false, open: true, ...layerOptions }));
        const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
        event.preventDefault();
        result.current.onOpenChange(false, { reason: 'escape-key', event, cancel: () => {} });
        return { event, unmount, target };
    };

    it('hands a let-go Escape to onEscape once', () => {
        const surface = document.createElement('div');
        document.body.appendChild(surface);
        const onEscape = vi.fn();
        const { unmount } = renderHook(() => useSurfaceLayer({ open: true, surface, onEscape }));
        const { event, unmount: unmountLayer } = letGoEscape(surface);
        surface.dispatchEvent(event);
        expect(onEscape).toHaveBeenCalledTimes(1);
        unmountLayer();
        unmount();
    });

    it('does not hear an Escape that no layer let go, or after closing', () => {
        const surface = document.createElement('div');
        document.body.appendChild(surface);
        const onEscape = vi.fn();
        const { rerender } = renderHook(({ open }) => useSurfaceLayer({ open, surface, onEscape }), { initialProps: { open: true } });
        surface.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(onEscape).not.toHaveBeenCalled();
        const { event, unmount } = letGoEscape(surface);
        rerender({ open: false });
        surface.dispatchEvent(event);
        expect(onEscape).not.toHaveBeenCalled();
        unmount();
    });

    it('leaves the Escape to another open layer opened inside the surface', () => {
        const surface = document.createElement('div');
        const trigger = document.createElement('button');
        surface.appendChild(trigger);
        document.body.appendChild(surface);
        const onEscape = vi.fn();
        renderHook(() => useSurfaceLayer({ open: true, surface, onEscape }));
        const inner = renderHook(() => useLayer({ triggerNode: trigger, open: true }));
        const { event, unmount } = letGoEscape(surface);
        surface.dispatchEvent(event);
        expect(onEscape).not.toHaveBeenCalled();
        unmount();
        inner.unmount();
    });

    it('makes escapeIsTaken true for a press inside the Modal while open', () => {
        const surface = document.createElement('div');
        const inside = document.createElement('button');
        surface.appendChild(inside);
        document.body.appendChild(surface);
        const press = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
        inside.dispatchEvent(press);
        const { rerender } = renderHook(({ open }) => useSurfaceLayer({ open, surface }), { initialProps: { open: true } });
        expect(escapeIsTaken(press, null)).toBe(true);
        rerender({ open: false });
        expect(escapeIsTaken(press, null)).toBe(false);
    });
});

describe('useSurfaceLayer with anywhere', () => {
    afterEach(() => { document.body.innerHTML = ''; });

    const escape = () => new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });

    it('hears a plain Escape once, and prevents it', () => {
        const onEscape = vi.fn();
        renderHook(() => useSurfaceLayer({ open: true, anywhere: true, onEscape }));
        const event = escape();
        document.body.dispatchEvent(event);
        expect(onEscape).toHaveBeenCalledTimes(1);
        expect(event.defaultPrevented).toBe(true);
    });

    it('does not hear an Escape that was already prevented', () => {
        const onEscape = vi.fn();
        renderHook(() => useSurfaceLayer({ open: true, anywhere: true, onEscape }));
        const event = escape();
        document.addEventListener('keydown', (e) => e.preventDefault(), { once: true });
        document.body.dispatchEvent(event);
        expect(onEscape).not.toHaveBeenCalled();
    });

    it('does not hear a plain Escape without anywhere', () => {
        const onEscape = vi.fn();
        renderHook(() => useSurfaceLayer({ open: true, onEscape }));
        document.body.dispatchEvent(escape());
        expect(onEscape).not.toHaveBeenCalled();
    });

    it('does not hear it while a Modal slot is taken', () => {
        const onEscape = vi.fn();
        renderHook(() => useSurfaceLayer({ open: true, anywhere: true, onEscape }));
        open();
        document.body.dispatchEvent(escape());
        expect(onEscape).not.toHaveBeenCalled();
    });

    it('still hears it after a surface without anywhere opens beside it', () => {
        const onEscape = vi.fn();
        renderHook(() => useSurfaceLayer({ open: true, anywhere: true, onEscape }));
        renderHook(() => useSurfaceLayer({ open: true, onEscape: () => {} }));
        document.body.dispatchEvent(escape());
        expect(onEscape).toHaveBeenCalledTimes(1);
    });

    it('lets only the last of two hosts hear it', () => {
        const first = vi.fn();
        const second = vi.fn();
        renderHook(() => useSurfaceLayer({ open: true, anywhere: true, onEscape: first }));
        renderHook(() => useSurfaceLayer({ open: true, anywhere: true, onEscape: second }));
        document.body.dispatchEvent(escape());
        expect(first).not.toHaveBeenCalled();
        expect(second).toHaveBeenCalledTimes(1);
    });
});

describe('giveEscapeToInner', () => {
    afterEach(() => { document.body.innerHTML = ''; });

    const node = (parent) => {
        const el = document.createElement('div');
        (parent ?? document.body).appendChild(el);
        return el;
    };
    const press = () => new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });

    it('gives the Escape to the latest layer opened from inside the surface, and says so', () => {
        const surface = node();
        const owner = node(surface);
        const innerSurface = node();
        const older = vi.fn();
        const latest = vi.fn();
        renderHook(() => useSurfaceLayer({ open: true, owner, surface: innerSurface, onEscape: older }));
        renderHook(() => useSurfaceLayer({ open: true, owner, surface: node(), onEscape: latest }));
        const event = press();
        expect(giveEscapeToInner(event, surface)).toBe(true);
        expect(latest).toHaveBeenCalledWith(event);
        expect(older).not.toHaveBeenCalled();
    });

    it('is false with no layer, one opened from outside, or the surface own layer', () => {
        const surface = node();
        const outside = node();
        const onEscape = vi.fn();
        expect(giveEscapeToInner(press(), surface)).toBe(false);
        renderHook(() => useSurfaceLayer({ open: true, owner: outside, surface: node(), onEscape }));
        expect(giveEscapeToInner(press(), surface)).toBe(false);
        renderHook(() => useSurfaceLayer({ open: true, owner: node(surface), surface, onEscape }));
        expect(giveEscapeToInner(press(), surface)).toBe(false);
        expect(giveEscapeToInner(press(), null)).toBe(false);
        expect(onEscape).not.toHaveBeenCalled();
    });
});

describe('readPx', () => {
    afterEach(() => {
        document.documentElement.style.removeProperty('--test-stack');
        document.documentElement.style.removeProperty('--test-space');
        document.documentElement.style.removeProperty('--test-loop-a');
        document.documentElement.style.removeProperty('--test-loop-b');
    });

    it('follows var() alias chains and falls back when unreadable', () => {
        document.documentElement.style.setProperty('--test-space', '12px');
        document.documentElement.style.setProperty('--test-stack', 'var(--test-space)');
        expect(readPx('--test-stack', 4)).toBe(12);
        expect(readPx('--missing-token', 7)).toBe(7);

        document.documentElement.style.setProperty('--test-loop-a', 'var(--test-loop-b)');
        document.documentElement.style.setProperty('--test-loop-b', 'var(--test-loop-a)');
        expect(readPx('--test-loop-a', 9)).toBe(9);
    });
});
