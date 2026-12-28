import {
    createChange, createConnect, createMove, createRovingFocus, createViewport, definePrimitive, live,
} from '@ui-sdk/core';

/** A node's size on the canvas, in canvas pixels; the styles match it. */
export const NODE = { width: 160, height: 48 };

export const leaving = (at) => ({ x: at.x + NODE.width, y: at.y + NODE.height / 2 });
export const entering = (at) => ({ x: at.x, y: at.y + NODE.height / 2 });
export const curve = (from, to) => {
    const bend = Math.max(Math.abs(to.x - from.x) / 2, 32);
    return `M ${from.x} ${from.y} C ${from.x + bend} ${from.y} ${to.x - bend} ${to.y} ${to.x} ${to.y}`;
};

/**
 * The behavior of the Canvas: a surface that pans and zooms, nodes moved by
 * dragging or the arrows, and lines drawn from one node to another.
 *
 * `positions` is `{ [id]: { x, y } }` and `edges` is `[{ from, to }]`.
 */
export const canvas = definePrimitive({
    name: 'Canvas',
    controlled: ['positions', 'edges', 'labels', 'readOnly'],
    state: (options) => ({
        positions: options.positions ?? {}, edges: options.edges ?? [], labels: options.labels ?? {},
        readOnly: Boolean(options.readOnly), viewport: { x: 0, y: 0, zoom: 1 }, moving: null, connecting: null, focused: null,
    }),
    sync: (options) => ({
        positions: options.positions ?? {}, edges: options.edges ?? [], labels: options.labels ?? {},
        readOnly: Boolean(options.readOnly),
    }),
    live: ['viewport', 'moving', 'connecting'],
    api: (context) => {
        const change = createChange(context);
        const get = () => context.store.get();
        const viewport = createViewport(context, {
            key: 'viewport', surface: () => context.element('root'), minZoom: () => 0.25, maxZoom: () => 2,
        });
        const move = createMove(context, {
            key: 'positions',
            draft: 'moving',
            set: (value, details) => !get().readOnly && change('positions', value, details),
            step: () => 8,
            largeStep: () => 40,
            scale: () => get().viewport.zoom,
            disabled: () => get().readOnly,
            label: (key) => get().labels[key],
        });
        const linked = (from, to) => get().edges.some((edge) => edge.from === from && edge.to === to);
        const canConnect = (from, to) => !get().readOnly && from !== to && !linked(from, to);
        const link = (from, to, details) => canConnect(from, to) && change('edges', [...get().edges, { from, to }], details);
        const connect = createConnect(context, {
            slot: 'node',
            draft: 'connecting',
            canConnect,
            point: (x, y) => viewport.toCanvas(x, y),
            connect: link,
            label: (key) => get().labels[key],
        });
        const roving = createRovingFocus(context, { slot: 'node', key: 'focused', orientation: () => 'both' });
        const fit = () => {
            const points = Object.values(get().positions);
            if (!points.length) return false;
            return viewport.fit({
                left: Math.min(...points.map((point) => point.x)),
                top: Math.min(...points.map((point) => point.y)),
                right: Math.max(...points.map((point) => point.x)) + NODE.width,
                bottom: Math.max(...points.map((point) => point.y)) + NODE.height,
            }, { padding: 24, maxZoom: 1 });
        };

        return {
            viewport,
            move,
            connect,
            roving,
            fit,
            /** Puts a node at a place on the canvas. */
            place: (id, x, y) => !get().readOnly && move.moveTo(id, { x, y }),
            /** Draws a line from one node to another. */
            link: (from, to) => link(from, to, { reason: 'imperative' }),
            /** Removes the line from one node to another. */
            unlink: (from, to) => !get().readOnly && linked(from, to) && change(
                'edges', get().edges.filter((edge) => edge.from !== from || edge.to !== to), { reason: 'imperative' },
            ),
            nodeKeydown(event, el, key) {
                if (event.target !== el || connect.keydown(event)) return;
                if (event.key.toLowerCase() === 'c' && !event.metaKey && !event.ctrlKey && !get().readOnly) {
                    event.preventDefault();
                    connect.start(key);
                } else if (!move.keydown(event, key)) {
                    // Alt and an arrow moved it above; an arrow alone goes to the next node.
                    roving.keydown(event, el);
                }
            },
        };
    },
    slots: (slot) => ({
        root: slot({
            on: {
                wheel: (event, { api }) => api.viewport.wheel(event),
                pointerdown: (event, { el, api }) => event.target === el && api.viewport.pointerdown(event),
                keydown: (event, { el, api }) => event.target === el && api.viewport.keydown(event),
            },
            bind: (el, { api }) => api.viewport.bindPan(el),
        }),
        world: slot({
            live: live((state, { api }) => ({ style: api.viewport.style(state) })),
        }),
        node: slot({
            props: { value: 'string' },
            attrs: (state, part) => ({ tabindex: part.api.roving.tabIndex(state, part) }),
            live: live((state, { api, key }) => ({
                style: `left:${state.positions[key]?.x ?? 0}px;top:${state.positions[key]?.y ?? 0}px;${api.move.style(state, key) ?? ''}`,
                'data-dragging': api.move.dragging(state, key) ? '' : undefined,
                'data-connect': api.connect.role(state, key),
            })),
            on: {
                keydown: (event, { el, api, key }) => api.nodeKeydown(event, el, key),
                pointerdown: (event, { el, api, key }) => api.move.pointerdown(event, key, el),
            },
            bind: (el, part) => part.api.roving.bind(el, part),
        }),
        port: slot({
            props: { value: 'string' },
            on: {
                pointerdown: (event, { el, api, key }) => {
                    event.stopPropagation();
                    api.connect.pointerdown(event, key, el);
                },
            },
        }),
        draft: slot({
            live: live((state) => {
                const line = state.connecting;
                if (!line || !state.positions[line.from]) return { d: '' };
                const end = line.to && state.positions[line.to] ? entering(state.positions[line.to]) : line;
                return { d: curve(leaving(state.positions[line.from]), end) };
            }),
        }),
    }),
    agent: { actions: ['place', 'link', 'unlink', 'fit'] },
});
