/**
 * What ui-sdk's shared announcer is saying now, or '' when it is quiet.
 * `priority` picks the `polite` region or the `assertive` one. The words
 * arrive about 100ms after the change, so wait for them. Tests and stories
 * only; a component calls `announce` from `@ui-sdk/core`.
 */
export const heard = (priority = 'polite') => document
    .querySelector(`[data-ui-sdk-announcer][aria-live="${priority}"]`)?.textContent ?? '';
