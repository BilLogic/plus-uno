import { announce, createChange, createSpans, definePrimitive, isRTL, spansMessage, stackSpans } from '@ui-sdk/core';

let made = 0;
/** An id for a block that arrives without one, as a new one from `createBlock` may. */
const newId = () => {
    made += 1;
    return `time-block-${made}`;
};

/** What a block is called. It starts with the words it shows, label then times, and ends with its track. */
export const describeBlock = (block, trackLabel, format) => `${block.label}, ${format(block.start)} to ${format(block.end)}, ${trackLabel}`;

/** Where a new block of `size` fits on `track`: the first gap, else the start when blocks may overlap. */
export const freeStart = (blocks, track, { min, max, size, overlap }) => {
    let start = min;
    for (const block of blocks.filter((item) => item.track === track).sort((a, b) => a.start - b.start)) {
        if (block.start - start >= size) return start;
        start = Math.max(start, block.end);
    }
    if (start + size <= max) return start;
    return overlap && min + size <= max ? min : null;
};

/**
 * The behavior of Time tracks. ui-sdk's `createSpans` draws, moves, resizes and
 * removes blocks, by pointer and by arrow key. PLUS adds what it leaves out:
 * a key for the start edge (Alt and Shift with an arrow), a way to add a block
 * without a pointer, and a selected block.
 *
 * `options()` gives `trackLabel(id)`, `format(value)` and `createBlock` beside
 * the range (`min`, `max`, `step`, `minSize`, `maxSize`, `newSize`, `overlap`).
 */
export const timeTracks = definePrimitive({
    name: 'TimeTracks',
    controlled: ['value', 'selected', 'disabled', 'readOnly'],
    state: (options) => ({
        value: options.value ?? options.defaultValue ?? [],
        selected: options.selected ?? options.defaultSelected ?? null,
        draft: null,
        // In state so a new range applies in the same draw: `spanStyle` reads it there.
        min: options.min,
        max: options.max,
        disabled: Boolean(options.disabled),
        readOnly: Boolean(options.readOnly),
    }),
    sync: (options) => ({
        ...(options.value === undefined ? {} : { value: options.value }),
        ...(options.selected === undefined ? {} : { selected: options.selected }),
        min: options.min,
        max: options.max,
        disabled: Boolean(options.disabled),
        readOnly: Boolean(options.readOnly),
    }),
    api: (context) => {
        const change = createChange(context);
        const get = () => context.store.get();
        const options = () => context.options();
        const min = () => get().min;
        const max = () => get().max;
        const step = () => options().step ?? 1;
        const minSize = () => Math.max(options().minSize ?? step(), step());
        const overlap = () => options().overlap !== false;
        const find = (id) => get().value.find((block) => block.id === id);
        const locked = (block) => get().disabled || get().readOnly || Boolean(block?.disabled);
        const describe = (block) => describeBlock(block, options().trackLabel(block.track), options().format);

        const spans = createSpans(context, {
            key: 'value',
            draft: 'draft',
            set: (value, details) => change('value', value, details),
            // Read each time, so a later prop applies.
            get axis() { return options().orientation === 'vertical' ? 'y' : 'x'; },
            min,
            max,
            step,
            minSize,
            maxSize: () => options().maxSize ?? max() - min(),
            size: () => options().newSize,
            get overlap() { return overlap(); },
            disabled: locked,
            label: describe,
            create: (span) => {
                if (locked()) return null;
                const block = options().createBlock?.(span);
                return block ? { ...span, ...block, id: block.id ?? newId() } : null;
            },
        });

        /** Moves the start edge alone, which `createSpans` does only by pointer. */
        const stepStart = (event, block, by) => {
            const longest = options().maxSize ?? max() - min();
            const start = Math.min(
                block.end - minSize(),
                Math.max(min(), block.end - longest, block.start + by),
            );
            if (start === block.start) return;
            const next = { ...block, start };
            const value = get().value.map((item) => (item.id === block.id ? next : item));
            const taken = !overlap() && get().value.some((other) => other.id !== block.id
                && other.track === block.track && other.start < next.end && other.end > next.start);
            if (taken) return;
            if (change('value', value, { reason: 'move-key', event, id: block.id, action: 'resize' })) {
                announce(spansMessage({ type: 'resize', span: next, label: describe(next) }));
            }
        };

        const startFor = (track) => freeStart(get().value, track, {
            min: min(),
            max: max(),
            size: options().newSize ?? minSize(),
            overlap: overlap(),
        });

        return {
            spans,
            /** Adds a block in the first free place on `track`, and returns it. */
            add(track, event) {
                const start = startFor(track);
                if (locked() || start === null) return null;
                const end = start + (options().newSize ?? minSize());
                const block = options().createBlock?.({ id: '', track, start, end });
                if (!block) return null;
                const added = { track, start, end, ...block, id: block.id ?? newId() };
                const ok = change('value', [...get().value, added], {
                    reason: event ? 'item-press' : 'imperative', event, id: added.id, action: 'draw',
                });
                if (!ok) return null;
                announce(spansMessage({ type: 'draw', span: added, label: describe(added) }));
                return added;
            },
            /** Changes a block's `start`, `end` or `track`, as a form would. */
            update: (id, patch) => !locked(find(id)) && spans.update(id, patch),
            remove: (id) => !locked(find(id)) && options().removable !== false && spans.remove(id),
            select(id, event) {
                if (get().disabled || !find(id) || get().selected === id) return false;
                return change('selected', id, { reason: event ? 'item-press' : 'imperative', event });
            },

            blockKeydown(event, id) {
                const block = find(id);
                if (!block || get().draft || locked(block) || event.ctrlKey || event.metaKey) return;
                if (event.altKey) {
                    if (!event.shiftKey) return;
                    const vertical = options().orientation === 'vertical';
                    const [left, right] = isRTL(event.target) ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight'];
                    const [back, forward] = vertical ? ['ArrowUp', 'ArrowDown'] : [left, right];
                    if (event.key !== forward && event.key !== back) return;
                    event.preventDefault();
                    stepStart(event, block, event.key === forward ? step() : -step());
                    return;
                }
                if (options().removable === false && (event.key === 'Delete' || event.key === 'Backspace')) return;
                spans.keydown(event, id);
            },
        };
    },
    slots: (slot) => ({
        root: slot({
            state: (state) => ({
                value: state.value, draft: state.draft, selected: state.selected, min: state.min, max: state.max, disabled: state.disabled, readOnly: state.readOnly,
            }),
        }),
        track: slot({
            props: { value: 'string' },
            bind: (el, { api, key }) => api.spans.bindTrack(el, key),
            on: { pointerdown: (event, { api, key }) => api.spans.trackPointerdown(event, key) },
        }),
        block: slot({
            props: { value: 'string' },
            // Placed here, so the style is worked out from the state being drawn.
            attrs: (state, { api, key }) => {
                const block = api.spans.spans(state).find((item) => item.id === key);
                const lanes = stackSpans(api.spans.spansOn(state, block?.track));
                return {
                    ...api.spans.spanAttrs(state, key),
                    style: block && api.spans.spanStyle(block, lanes.get(key)),
                };
            },
            bind: (el, { api, key }) => api.spans.bindSpan(el, key),
            on: {
                pointerdown: (event, { api, key }) => api.spans.spanPointerdown(event, key),
                keydown: (event, { api, key }) => api.blockKeydown(event, key),
            },
        }),
    }),
    agent: { actions: ['add', 'update', 'remove', 'select'] },
});
