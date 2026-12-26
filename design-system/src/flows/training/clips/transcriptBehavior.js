import { createRovingFocus, definePrimitive } from '@ui-sdk/core';

/**
 * The lines of a transcript share one tab stop: a whole session has hundreds, and what comes after
 * them has to stay near. Up and Down move between lines, Home and End go to the first and last, and
 * Enter moves the video. Tab comes back to the line it left.
 */
export const transcriptLines = definePrimitive({
    name: 'transcript-lines',
    state: () => ({ focused: null }),
    api: (context) => ({
        roving: createRovingFocus(context, { slot: 'line', key: 'focused' }),
    }),
    slots: (slot) => ({
        line: slot({
            props: { value: { kind: 'key', required: true } },
            attrs: (state, part) => ({ tabindex: part.api.roving.tabIndex(state, part) }),
            bind: (el, part) => part.api.roving.bind(el, part),
            on: { keydown: (event, { el, api }) => api.roving.keydown(event, el) },
        }),
    }),
    agent: { actions: [] },
});

export default transcriptLines;
