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
    let waiting = [];
    return {
        /** The value being saved, as `{ value, send, reason, key }`, or `null`. */
        get sending() { return sending; },
        /**
         * @param {any} value
         * @param {object} how
         * @param {(value: any) => Promise<string|null|undefined|void>} how.send saves
         *   the value. Resolve with a message to refuse it; throw or reject when it fails
         * @param {any} [how.reason]
         * @param {any} [how.key]
         */
        async save(value, { send, reason, key } = {}) {
            const target = key ?? send;
            const entry = { value, send, reason, ...(key !== undefined ? { key } : {}) };
            if (sending) {
                const sendingTarget = sending.key ?? sending.send;
                if (target === sendingTarget && Object.is(value, sending.value)) {
                    waiting = waiting.filter((item) => (item.key ?? item.send) !== target);
                    return;
                }
                const index = waiting.findIndex((item) => (item.key ?? item.send) === target);
                if (index !== -1) {
                    if (!Object.is(value, waiting[index].value)) {
                        waiting[index] = entry;
                    }
                    return;
                }
                if (!waiting.some((item) => Object.is(value, item.value))) {
                    waiting.push(entry);
                }
                return;
            }
            let next = entry;
            let last;
            let error;
            while (next) {
                last = next;
                sending = next;
                try {
                    error = (await next.send(next.value)) || null;
                } catch (failure) {
                    error = failure?.message || SAVE_FAILED;
                }
                next = waiting.shift() || null;
            }
            sending = null;
            done({ value: last.value, reason: last.reason, error });
        },
    };
}
