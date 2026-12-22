import React, { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Button } from '@ui-sdk/react/button';
import { animate } from 'motion';
import { bindDrag, createChange, createTransfer, definePrimitive, dragThreshold } from '@ui-sdk/core';
import { usePrimitive } from '@ui-sdk/react/primitive';
import { useReducedMotion } from 'motion/react';

import { Icon } from '@/components';
import { CORNER_TOKEN, PAINT } from './paint.js';
import { Pointer, Trail } from './primitives-motion.jsx';
import { springFor } from './motion.jsx';
import { dropInto, dropOnto, locate, orderKey } from './drag-model.js';

/**
 * Reorder items, with a hand on them: drag within a list, drag between two
 * lists, or move by keyboard through each item's grab handle. ui-sdk follows
 * the pointer, and does the whole keyboard move: the keys, what is read out,
 * and where focus goes. Every motion reads a spring token, never a time of its own.
 *
 *  - What you carry follows by weight (02-physics § Weight): a tag trails on
 *    `spatial.fast`, a card on `spatial.default`. Neither bounces.
 *  - On drop the item settles on `spatial.fast`, started from the release velocity.
 *  - Neighbors close up on `spatial.default`.
 *  - Reduced motion: no travel; what moved fades in place on `appearance.fast`.
 *
 * Blocked out in kit paint, no words. The order is exposed as `data-order` on
 * each list and the demo's state as `data-phase` on the root, which the stories read.
 */

const LISTS = {
  single: { a: ['a', 'b', 'c'] },
  between: { left: ['a', 'b', 'c'], right: ['x', 'y', 'z'] },
};
const WEIGHT = { tag: 'spatial.fast', card: 'spatial.default' };
const SUBJECT = 'a';
const LABEL = (id) => `Item ${id.toUpperCase()}`;

/** What a screen reader hears at each step; a pair of lists names the list too. */
const said = ({ type, label, list, position, total, between }) => {
  const at = `${between ? `${list} list, ` : ''}position ${position} of ${total}`;
  if (type === 'grab') return `${label} grabbed at ${at}. Use the arrow keys to move it, Space to drop, Escape to cancel.`;
  if (type === 'move') return `${label} moved to ${at}.`;
  if (type === 'drop') return `${label} dropped at ${at}.`;
  return `${label} returned to ${at}.`;
};

/** Moving an item by keyboard. The pointer drag below has its own weight, so it stays on `bindDrag`. */
const keyboardMove = definePrimitive({
  name: 'docs-reorder',
  options: { value: 'value', between: 'boolean', onValueChange: 'callback', onStep: 'callback' },
  state: (options) => ({ value: options.value, moving: null }),
  sync: (options) => ({ value: options.value }),
  api: (context) => {
    const change = createChange(context);
    return createTransfer(context, {
      key: 'value',
      draft: 'moving',
      set: (value, details) => change('value', value, details),
      label: LABEL,
      message: (step) => said({ ...step, between: context.options().between }),
      step: (commit) => {
        context.options().onStep?.();
        commit();
      },
    });
  },
  slots: (slot) => ({ root: slot({}) }),
});

const px = (n) => `${n}px`;
const rectOf = (el) => el.getBoundingClientRect();
const containsPoint = (box, x, y) => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;

const Item = ({ id, kind, held, accent, grabbed, onKeyDown, onPointerDown, register }) => {
  const ref = useRef(null);
  const handle = useRef(null);
  useEffect(() => register(id, ref.current, handle.current, kind), [id, kind, register]);
  return (
    <li
      ref={ref}
      data-item={id}
      data-kind={kind}
      data-held={held ? 'true' : undefined}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--stack-md)',
        height: px(kind === 'tag' ? 24 : 40),
        width: '100%',
        padding: '0 var(--stack-md)',
        background: PAINT.cardSurface,
        boxShadow: PAINT.cardShadow,
        borderRadius: CORNER_TOKEN.card,
        outline: accent ? `var(--border-width-default) solid ${PAINT.accent}` : undefined,
        // The slot stays while the copy travels: a held item reads as an empty place.
        opacity: held ? 0.35 : 1,
        listStyle: 'none',
        boxSizing: 'border-box',
      }}
    >
      <Button
        ref={handle}
        data-grab
        aria-label={`Grab ${LABEL(id)}`}
        aria-pressed={!!grabbed}
        onKeyDown={(e) => onKeyDown(e, id)}
        onPointerDown={(e) => onPointerDown(e, id)}
        style={{ all: 'unset', cursor: 'grab', touchAction: 'none', display: 'inline-flex', color: accent ? PAINT.accent : PAINT.placeholderText, outlineOffset: 2 }}
      >
        <Icon name="grip-vertical" />
      </Button>
      <span aria-hidden style={{ width: '55%', height: 6, borderRadius: CORNER_TOKEN.shape, background: accent ? PAINT.accent : PAINT.placeholderText }} />
    </li>
  );
};

export const DragReorder = ({ between = false, reduced: forcedReduced, fastForward = 1 }) => {
  const prefersReduced = useReducedMotion();
  const reduced = forcedReduced ?? prefersReduced;
  const mode = reduced ? 'reduced' : 'productive';
  const [lists, setLists] = useState(() => LISTS[between ? 'between' : 'single']);
  const [phase, setPhase] = useState('idle');
  const [heldId, setHeldId] = useState(null);
  const [float, setFloat] = useState(null);
  const [over, setOver] = useState(null);
  const [hint, setHint] = useState(null);

  const nodes = useRef(new Map());
  const listNodes = useRef(new Map());
  const before = useRef(new Map());
  const origin = useRef(null);
  const motions = useRef(new Set());
  const root = useRef(null);
  const pointerTrail = useRef([]);

  // Cards in the single list; tags in the second list of the pair.
  const kindOf = (id, list) => (between && list === 'right' ? 'tag' : between ? 'tag' : 'card');

  /** Runs motion controls to the end, then marks the demo settled. */
  const track = useCallback((controls) => {
    motions.current.add(controls);
    controls.speed = fastForward;
    setPhase('settling');
    controls.finished.then(() => {
      motions.current.delete(controls);
      if (motions.current.size === 0) setPhase((p) => (p === 'settling' ? 'settled' : p));
    });
    return controls;
  }, [fastForward]);

  // Neighbors close up: every item that changed place springs from where it was.
  const snapshot = () => {
    before.current = new Map([...nodes.current].map(([id, { el }]) => [id, rectOf(el)]));
  };
  const keyboard = usePrimitive(keyboardMove, { value: lists, between, onValueChange: setLists, onStep: snapshot });
  useSyncExternalStore(keyboard.instance.subscribe, keyboard.instance.get, keyboard.instance.get);
  const transfer = keyboard.api;
  const grabbed = keyboard.state.moving?.keys.length ? keyboard.state.moving.key : null;
  /** The order on screen: the move in progress while an item is up, else the lists. */
  const shown = transfer.lists(keyboard.state);
  const latest = useRef(shown);
  latest.current = shown;
  const register = useCallback((id, el, handle, kind) => {
    nodes.current.set(id, { el, handle, kind });
    const unbind = transfer.bindItem(el, id);
    return () => {
      unbind?.();
      nodes.current.delete(id);
    };
  }, [transfer]);
  useLayoutEffect(() => {
    const moved = [];
    for (const [id, { el }] of nodes.current) {
      const was = before.current.get(id);
      if (!was || id === heldId) continue;
      const now = rectOf(el);
      const dx = was.left - now.left;
      const dy = was.top - now.top;
      if (dx || dy) moved.push([el, dx, dy]);
    }
    before.current = new Map();
    for (const [el, dx, dy] of moved) {
      if (reduced) {
        track(animate(0, 1, { ...springFor('appearance.fast', mode), onUpdate: (t) => { el.style.opacity = String(0.4 + 0.6 * t); }, onComplete: () => { el.style.opacity = ''; } }));
      } else {
        track(animate(1, 0, { ...springFor('spatial.default', mode), onUpdate: (t) => { el.style.transform = `translate(${dx * t}px, ${dy * t}px)`; }, onComplete: () => { el.style.transform = ''; } }));
      }
    }
  }, [shown]); // eslint-disable-line react-hooks/exhaustive-deps

  const dragCleanup = useRef(null);
  useEffect(() => () => {
    dragCleanup.current?.();
    dragCleanup.current = null;
  }, []);

  // ---- Pointer: ui-sdk ----
  const hitTarget = (x, y, id) => {
    // Over its own place, the order shown is the one to keep.
    if (containsPoint(rectOf(nodes.current.get(id).el), x, y)) return { type: 'own', id };
    for (const [targetId, { el }] of nodes.current) {
      if (containsPoint(rectOf(el), x, y)) {
        return { type: 'item', id: targetId };
      }
    }
    for (const [list, el] of listNodes.current) {
      if (containsPoint(rectOf(el), x, y)) {
        return { type: 'list', list };
      }
    }
    return null;
  };

  const targetOf = (hit, id, base) => {
    if (!hit) return base;
    if (hit.type === 'own') return latest.current;
    if (hit.type === 'item') return dropOnto(base, id, hit.id);
    return dropInto(base, id, hit.list);
  };

  const onPointerDown = (e, id) => {
    const slot = nodes.current.get(id);
    if (!slot?.el) return;
    dragCleanup.current?.();
    dragCleanup.current = null;

    let fx;
    let fy;
    let fxAnim;
    let fyAnim;

    const follow = (x, y) => {
      const current = nodes.current.get(id);
      if (!current) return;
      const box = rectOf(current.el);
      const target = [x - box.width / 2, y - box.height / 2];
      const cfg = { ...springFor(WEIGHT[current.kind], mode) };
      if (reduced) {
        fx = target[0];
        fy = target[1];
        setFloat({ id, x: fx, y: fy, w: box.width, h: box.height });
        return;
      }
      fxAnim?.stop();
      fyAnim?.stop();
      const at = (axis) => (axis === 0 ? fx : fy);
      const set = () => setFloat({ id, x: fx, y: fy, w: box.width, h: box.height });
      fxAnim = animate(at(0) ?? target[0], target[0], { ...cfg, onUpdate: (v) => { fx = v; set(); } });
      fyAnim = animate(at(1) ?? target[1], target[1], { ...cfg, onUpdate: (v) => { fy = v; set(); } });
    };

    const stopDrag = bindDrag(slot.el, e.nativeEvent, {
      threshold: dragThreshold,
      cancelOnEscape: true,
      onStart: (startEvent) => {
        origin.current = latest.current;
        pointerTrail.current = [];
        setHeldId(id);
        setHint(null);
        setPhase('dragging');
        const box = rectOf(slot.el);
        fx = box.left;
        fy = box.top;
        const startX = startEvent?.x ?? startEvent?.clientX ?? e.clientX;
        const startY = startEvent?.y ?? startEvent?.clientY ?? e.clientY;
        follow(startX, startY);
      },
      onMove: ({ x, y }) => {
        pointerTrail.current.push({ x, y, t: performance.now() });
        pointerTrail.current = pointerTrail.current.slice(-6);
        follow(x, y);
        const hit = hitTarget(x, y, id);
        setOver(hit ? (hit.type === 'list' ? hit.list : locate(latest.current, hit.id).list) : null);
        const next = targetOf(hit, id, origin.current);
        if (JSON.stringify(next) !== JSON.stringify(latest.current)) {
          snapshot();
          setLists(next);
        }
      },
      onEnd: (endEvent, canceled) => {
        dragCleanup.current = null;
        setOver(null);
        fxAnim?.stop();
        fyAnim?.stop();
        if (canceled) {
          if (origin.current && JSON.stringify(origin.current) !== JSON.stringify(latest.current)) {
            snapshot();
            setLists(origin.current);
          }
        } else {
          const endX = endEvent?.clientX ?? pointerTrail.current[pointerTrail.current.length - 1]?.x;
          const endY = endEvent?.clientY ?? pointerTrail.current[pointerTrail.current.length - 1]?.y;
          const hit = endX !== undefined && endY !== undefined ? hitTarget(endX, endY, id) : null;
          if (hit) {
            const next = targetOf(hit, id, origin.current);
            if (JSON.stringify(next) !== JSON.stringify(latest.current)) {
              snapshot();
              setLists(next);
            }
          }
        }
        // Release velocity, in px/s, from the last few pointer samples.
        const trail = pointerTrail.current;
        const a = trail[0];
        const b = trail[trail.length - 1];
        const dt = a && b && b.t > a.t ? (b.t - a.t) / 1000 : 0;
        const vx = canceled ? 0 : (dt ? (b.x - a.x) / dt : 0);
        const vy = canceled ? 0 : (dt ? (b.y - a.y) / dt : 0);
        requestAnimationFrame(() => {
          const targetSlot = nodes.current.get(id);
          if (!targetSlot) {
            setFloat(null);
            setHeldId(null);
            return;
          }
          const to = rectOf(targetSlot.el);
          const from = { x: fx ?? to.left, y: fy ?? to.top };
          const finish = () => {
            setFloat(null);
            setHeldId(null);
          };
          if (reduced) {
            finish();
            track(animate(0, 1, { ...springFor('appearance.fast', mode), onUpdate: (t) => { targetSlot.el.style.opacity = String(0.4 + 0.6 * t); }, onComplete: () => { targetSlot.el.style.opacity = ''; } }));
            return;
          }
          const cfg = springFor('spatial.fast', mode);
          const ax = animate(from.x, to.left, { ...cfg, velocity: vx, onUpdate: (v) => { fx = v; setFloat((f) => f && { ...f, x: v }); } });
          const ay = animate(from.y, to.top, { ...cfg, velocity: vy, onUpdate: (v) => { fy = v; setFloat((f) => f && { ...f, y: v }); } });
          track(ay);
          ax.speed = fastForward;
          Promise.all([ax.finished, ay.finished]).then(finish);
        });
        setPhase('settling');
      },
    });

    dragCleanup.current = () => {
      fxAnim?.stop();
      fyAnim?.stop();
      stopDrag?.();
    };
  };

  // ---- Keyboard: ui-sdk ----
  const onKeyDown = (e, id) => transfer.keydown(e.nativeEvent, id);
  useEffect(() => {
    if (grabbed) {
      setHint(null);
      setPhase('grabbed');
    } else {
      setPhase((p) => (p === 'grabbed' ? 'settled' : p));
    }
  }, [grabbed]);
  // Dropping with the keyboard has no flight to wait for: settled once the neighbors have closed up.
  useEffect(() => {
    if (phase === 'grabbed' || phase === 'dragging') return;
    if (motions.current.size === 0 && phase === 'settling') setPhase('settled');
  }, [phase, shown]);

  // Rest frame: the arrow from the dragged item to its landing spot, and the pointer on it.
  useEffect(() => {
    const src = nodes.current.get(SUBJECT);
    const rootBox = root.current && rectOf(root.current);
    if (!src || !rootBox) return;
    const from = rectOf(src.el);
    const rel = (x, y) => [x - rootBox.left, y - rootBox.top];
    if (between) {
      const dest = listNodes.current.get('right');
      const to = rectOf(dest);
      setHint({ points: [rel(from.right - 48, from.top + from.height / 2), rel(to.left + to.width * 0.35, from.top + from.height * 1.7)], pointer: rel(from.right - 48, from.top + from.height / 2 - 2) });
    } else {
      const last = rectOf(nodes.current.get('c').el);
      setHint({ points: [rel(from.right - 48, from.top + from.height / 2 + 10), rel(from.right - 48, last.top + last.height / 2)], pointer: rel(from.right - 48, from.top + from.height / 2 - 2) });
    }
  }, [between]);

  const listIds = Object.keys(shown);
  return (
    <div
      ref={root}
      data-reorder-root
      data-phase={phase}
      style={{ position: 'relative', display: 'flex', gap: 'var(--inline-xl)', padding: 'var(--stack-3xl)', background: PAINT.cardSunken, borderRadius: CORNER_TOKEN.section }}
    >
      {listIds.map((list) => (
        <ul
          key={list}
          ref={(el) => (el ? listNodes.current.set(list, el) : listNodes.current.delete(list))}
          data-reorder-list={list}
          data-order={orderKey(shown[list])}
          aria-label={between ? `${list} list` : 'List'}
          style={{ flex: 1, margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', minHeight: 140, borderRadius: CORNER_TOKEN.shape, background: over === list && between ? PAINT.rowSelected : 'transparent' }}
        >
          {shown[list].map((id) => (
            <Item key={id} id={id} kind={kindOf(id, list)} held={heldId === id} accent={id === SUBJECT || grabbed === id} grabbed={grabbed === id} onKeyDown={onKeyDown} onPointerDown={onPointerDown} register={register} />
          ))}
        </ul>
      ))}
      {hint && phase === 'idle' && (
        <svg aria-hidden data-hint width="100%" height="100%" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible' }}>
          <Trail points={hint.points} accent />
          <g transform={`translate(${hint.pointer[0]} ${hint.pointer[1]}) scale(1.6) translate(${-hint.pointer[0]} ${-hint.pointer[1]})`}>
            <Pointer x={hint.pointer[0]} y={hint.pointer[1]} accent />
          </g>
        </svg>
      )}
      {float && (
        <div
          aria-hidden
          data-float
          style={{
            position: 'fixed', left: 0, top: 0, width: float.w, height: float.h, pointerEvents: 'none', zIndex: 10,
            transform: `translate(${float.x}px, ${float.y}px)`,
            background: PAINT.cardSurface, border: `var(--border-width-default) solid ${PAINT.accent}`, borderRadius: CORNER_TOKEN.card, boxShadow: PAINT.cardShadow,
          }}
        >
          <svg width="20" height="24" viewBox="0 0 20 24" style={{ position: 'absolute', right: -8, bottom: -14 }}>
            <Pointer x={2} y={2} accent />
          </svg>
        </div>
      )}
    </div>
  );
};
