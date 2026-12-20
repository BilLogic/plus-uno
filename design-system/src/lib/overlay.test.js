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
    useFloatingOverlay,
    useLayer,
    useLegacySurface,
    escapeIsTaken,
    useOverlaySlot,
    useTooltipEscapeClaim,
    isPressInRaisedOverlay,
    isOverlayRaisedOver,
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

describe('isPressInRaisedOverlay', () => {
    const build = () => {
        document.body.innerHTML = `
            <button id="chat"></button>
            <div id="popup"><span id="popup-text"></span></div>
            <div class="plus-modal-blanket" id="blanket">
                <div role="dialog"><p id="modal-text"></p><button id="inner"></button></div>
            </div>
            <main id="page"></main>`;
        const el = (id) => document.getElementById(id);
        return el;
    };
    afterEach(() => { document.body.innerHTML = ''; });

    it('is true for a press in a Modal the owner sits outside of', () => {
        const el = build();
        expect(isPressInRaisedOverlay(el('modal-text'), el('chat'))).toBe(true);
        expect(isPressInRaisedOverlay(el('blanket'), el('popup'))).toBe(true);
    });

    it('is false for a press on the page or in the popup itself', () => {
        const el = build();
        expect(isPressInRaisedOverlay(el('page'), el('chat'))).toBe(false);
        expect(isPressInRaisedOverlay(el('popup-text'), el('chat'))).toBe(false);
    });

    it('is false when the owner sits inside that same Modal', () => {
        const el = build();
        expect(isPressInRaisedOverlay(el('modal-text'), el('inner'))).toBe(false);
    });

    it('is false without a target, and true in a Modal when there is no owner', () => {
        const el = build();
        expect(isPressInRaisedOverlay(null, el('chat'))).toBe(false);
        expect(isPressInRaisedOverlay(el('modal-text'), null)).toBe(true);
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

    it('returns the container, boundary and side-pinned collision avoidance inside an OverlayContainer', () => {
        const canvas = document.createElement('div');
        const card = document.createElement('div');
        const wrapper = ({ children }) => React.createElement(OverlayContainer, { container: canvas, boundary: card }, children);
        const { result } = renderHook(() => useBoundedOverlay(), { wrapper });
        expect(result.current).toEqual({
            container: canvas,
            collisionBoundary: card,
            collisionAvoidance: { side: 'none', align: 'shift', fallbackAxisSide: 'none' },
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

describe('useFloatingOverlay', () => {
    afterEach(() => { document.body.innerHTML = ''; });

    it('cancels and skips onOpenChange when not dismissible for dismiss reasons', () => {
        const onOpenChange = vi.fn();
        const { result } = renderHook(() => useFloatingOverlay({
            dismissible: false,
            onOpenChange,
        }));

        for (const reason of ['outside-press', 'escape-key', 'focus-out']) {
            const cancel = vi.fn();
            result.current.onOpenChange(false, { reason, cancel });
            expect(cancel).toHaveBeenCalledTimes(1);
        }
        expect(onOpenChange).not.toHaveBeenCalled();

        const triggerCancel = vi.fn();
        const details = { reason: 'trigger-press', cancel: triggerCancel };
        result.current.onOpenChange(false, details);
        expect(triggerCancel).not.toHaveBeenCalled();
        expect(onOpenChange).toHaveBeenCalledWith(false, details);
    });

    it('cancels and skips onOpenChange for an outside press inside a raised overlay', () => {
        document.body.innerHTML = `
            <button id="owner"></button>
            <div class="plus-modal-blanket"><button id="in-modal"></button></div>
            <main id="page"></main>`;
        const owner = document.getElementById('owner');
        const inModal = document.getElementById('in-modal');
        const page = document.getElementById('page');
        const onOpenChange = vi.fn();

        const { result } = renderHook(() => useFloatingOverlay({
            anchor: { current: owner },
            onOpenChange,
        }));

        const cancel = vi.fn();
        result.current.onOpenChange(false, {
            reason: 'outside-press',
            event: { target: inModal },
            cancel,
        });
        expect(cancel).toHaveBeenCalledTimes(1);
        expect(onOpenChange).not.toHaveBeenCalled();

        const pageCancel = vi.fn();
        const acceptedDetails = { reason: 'outside-press', event: { target: page }, cancel: pageCancel };
        result.current.onOpenChange(false, acceptedDetails);
        expect(pageCancel).not.toHaveBeenCalled();
        expect(onOpenChange).toHaveBeenCalledWith(false, acceptedDetails);
    });

    it('cancels escape-key and focus-out while an overlay is raised over the owner, and allows accepted closes', () => {
        document.body.innerHTML = '<button id="owner"></button>';
        const owner = document.getElementById('owner');
        const onOpenChange = vi.fn();
        const { result } = renderHook(() => useFloatingOverlay({
            anchor: { current: owner },
            onOpenChange,
        }));

        const handle = open();
        for (const reason of ['escape-key', 'focus-out']) {
            const cancel = vi.fn();
            result.current.onOpenChange(false, { reason, cancel });
            expect(cancel).toHaveBeenCalledTimes(1);
        }
        expect(onOpenChange).not.toHaveBeenCalled();

        handle.release();
        const acceptedCancel = vi.fn();
        const details = { reason: 'escape-key', cancel: acceptedCancel };
        result.current.onOpenChange(false, details);
        expect(acceptedCancel).not.toHaveBeenCalled();
        expect(onOpenChange).toHaveBeenCalledWith(false, details);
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

    it('keeps a moved layer open on press, focus-out, and Escape while a child or nested legacy surface is open', () => {
        const popupEl = document.createElement('div');
        const menuTrigger = document.createElement('button');
        popupEl.appendChild(menuTrigger);
        const menuEl = document.createElement('div');
        const selectTrigger = document.createElement('button');
        menuEl.appendChild(selectTrigger);
        const selectList = document.createElement('div');
        const option = document.createElement('div');
        selectList.appendChild(option);
        document.body.append(popupEl, menuEl, selectList);

        const onOpenChange = vi.fn();
        const { result } = renderHook(() => {
            const layer = useLayer({ open: true, onOpenChange });
            useLegacySurface(true, menuTrigger, menuEl);
            useLegacySurface(true, selectTrigger, selectList);
            return layer;
        });

        act(() => { result.current.contentProps.ref(popupEl); });

        for (const [reason, event] of [
            ['outside-press', { target: option }],
            ['focus-out', { type: 'focusout', relatedTarget: option }],
            ['escape-key', new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })],
        ]) {
            const cancel = vi.fn();
            result.current.onOpenChange(false, { reason, event, cancel });
            expect(cancel).toHaveBeenCalledTimes(1);
        }
        expect(onOpenChange).not.toHaveBeenCalled();
    });
});
