/** What a failed save says when the error carries no message of its own. */
export const SAVE_FAILED = 'Couldn’t save. Try again.';

/**
 * One save at a time, in order, for one field instance. Inline edit and the
 * subtle fields share it, so both keep these rules:
 *   - asking to save the same value again consecutively does nothing
 *   - asking to save a newer value queues it behind the earlier ones, keeping
 *     the `send` handler captured when it was confirmed
 *   - a waiting save still goes out after the field unmounts
 *   - a failed save is reported even when a newer one is waiting
 *
 * Each keeps its own draft and what it shows. A draft that differs from the
 * `value` given to `done` was typed during the save and is not saved yet.
 *
 * @param {object} options
 * @param {(result: { value: any, reason: any, error: string|null }) => void} options.done
 *   called once nothing is left to send, with the last value sent, the reason
 *   given with it, and why it was not saved
 * @param {(result: { value: any, reason: any, error: string }) => void} [options.onError]
 *   called when a save fails while a newer save is already waiting behind it
 */
export function createSaveQueue({ done, onError }) {
    let sending = null;
    let waiting = [];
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
        async save(value, { send, reason } = {}) {
            const entry = { value, send, reason };
            if (sending) {
                const last = waiting.length ? waiting[waiting.length - 1] : sending;
                if (Object.is(value, last.value)) return;
                waiting.push(entry);
                return;
            }
            let next = entry;
            let last;
            let error = null;
            while (next) {
                last = next;
                sending = next;
                try {
                    error = (await next.send(next.value)) || null;
                } catch (failure) {
                    error = failure?.message || SAVE_FAILED;
                }
                if (error && waiting.length > 0) {
                    if (onError) onError({ value: next.value, reason: next.reason, error });
                    else console.error(error);
                }
                next = waiting.shift() || null;
            }
            sending = null;
            done({ value: last.value, reason: last.reason, error });
        },
    };
}
