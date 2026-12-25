import { isComposing } from '@ui-sdk/core';

/**
 * Keeps a held Backspace or Delete from removing tags. A key held to clear the
 * typed text repeats once the text is gone, and each repeat would remove a tag:
 * ui-sdk's combobox does not tell a repeat from a new press. Text in the entry
 * still goes for as long as the key is held, and a new press removes one tag.
 *
 * Put it on the field's box as `onKeyDownCapture`, so it is ahead of the entry
 * and of every tag.
 *
 * @param {React.KeyboardEvent} event
 * @param {string} typed what the person has typed in the entry
 */
export function stopHeldRemoval(event, typed) {
    if (!event.repeat || (event.key !== 'Backspace' && event.key !== 'Delete') || isComposing(event)) return;
    if (typed && event.target.matches('input')) return;
    event.preventDefault();
    event.stopPropagation();
}
