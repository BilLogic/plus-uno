/** What a failed save says when the error carries no message of its own. */
export const SAVE_FAILED = 'Couldn’t save. Try again.';

/**
 * One save at a time, for a value that can go on changing while it saves.
 * Inline edit and the subtle fields share it, so both keep these rules:
 *   - asking to save the same value again does nothing
 *   - asking to save a newer value sends it, as it was then, once the save in
 *     hand is done, whether that one worked or not. The latest one asked for wins
 *   - a value goes to the `send` it was asked for with. By the time it is sent,
 *     the page may show another record, whose handler must not get it
 *
 * Each keeps its own draft and what it shows. A draft that differs from the
 * `value` given to `done` was typed during the save and is not saved yet.
 *
 * @param {object} options
 * @param {(result: { value: any, reason: any, error: string|null }) => void} options.done
 *   called once nothing is left to send, with the last value sent, the reason
 *   given with it, and why it was not saved
 */
export function createSaveQueue({ done }) {
    let sending = null;
    let waiting = null;
    return {
        /** The value being saved, as `{ value, send, reason }`, or `null`. */
        get sending() { return sending; },
        /**
         * @param {any} value
         * @param {object} how
         * @param {(value: any) => Promise<string|null|undefined|void>} how.send saves
         *   the value. Resolve with a message to refuse it; throw or reject when it fails
         * @param {any} [how.reason]
         */
        async save(value, { send, reason }) {
            if (sending) {
                if (Object.is(value, sending.value)) waiting = null;
                else if (!waiting || !Object.is(value, waiting.value)) waiting = { value, send, reason };
                return;
            }
            let next = { value, send, reason };
            let last;
            let error;
            while (next) {
                last = next;
                sending = next;
                waiting = null;
                try {
                    error = (await next.send(next.value)) || null;
                } catch (failure) {
                    error = failure?.message || SAVE_FAILED;
                }
                next = waiting;
            }
            sending = null;
            done({ value: last.value, reason: last.reason, error });
        },
    };
}
