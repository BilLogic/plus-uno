/** What a failed save says when the error carries no message of its own. */
export const SAVE_FAILED = 'Couldn’t save. Try again.';

/**
 * One save at a time, for a value that can go on changing while it saves.
 * Inline edit and the subtle fields share it, so both keep these rules:
 *   - asking to save the same value again does nothing
 *   - asking to save a newer value sends it, as it was then, once the save in
 *     hand is done, whether that one worked or not. The latest one asked for wins
 *
 * Each keeps its own draft and what it shows. A draft that differs from the
 * `value` given to `done` was typed during the save and is not saved yet.
 *
 * @param {object} options
 * @param {(value: any) => Promise<string|null|undefined|void>} options.send saves
 *   the value. Resolve with a message to refuse it; throw or reject when it fails
 * @param {(result: { value: any, reason: any, error: string|null }) => void} options.done
 *   called once nothing is left to send, with the last value sent, the reason
 *   given with it, and why it was not saved
 */
export function createSaveQueue({ send, done }) {
    let sending = null;
    let waiting = null;
    return {
        /** The value being saved, as `{ value, reason }`, or `null`. */
        get sending() { return sending; },
        async save(value, reason) {
            if (sending) {
                waiting = Object.is(value, sending.value) ? null : { value, reason };
                return;
            }
            let next = { value, reason };
            let last;
            let error;
            while (next) {
                last = next;
                sending = next;
                waiting = null;
                try {
                    error = (await send(next.value)) || null;
                } catch (failure) {
                    error = failure?.message || SAVE_FAILED;
                }
                next = waiting;
            }
            sending = null;
            done({ ...last, error });
        },
    };
}
