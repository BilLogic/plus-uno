/** What a failed save says when the error carries no message of its own. */
export const SAVE_FAILED = 'Couldn’t save. Try again.';

/**
 * Runs each confirmed save immediately and lets only the newest save decide the
 * field's status (`saving` and `error`).
 *
 * Inline edit and the subtle fields share it so a confirm never waits behind an
 * earlier save — by the time a queued save ran, the host might have moved on to
 * another record under the same handler or field id.
 *
 * @param {object} options
 * @param {(result: { value: any, reason: any, error: string|null }) => void} options.done
 *   called only when the newest save finishes, with its value, reason, and error
 */
export function createLatestSave({ done }) {
    let latestId = 0;
    let current = null;

    return {
        /** The newest in-flight save (`{ value, reason }`), or `null` when none is active. */
        get current() { return current; },
        /**
         * Run `send` immediately for `value`. Older in-flight saves that settle
         * later are ignored.
         *
         * @param {any} value
         * @param {object} how
         * @param {(value: any) => Promise<string|null|undefined|void>} how.send saves
         *   the value. Resolve with a message to refuse it; throw or reject when it fails
         * @param {any} [how.reason]
         */
        async save(value, { send, reason } = {}) {
            const id = ++latestId;
            current = { value, reason };
            let error = null;
            try {
                error = (await send(value)) || null;
            } catch (failure) {
                error = failure?.message || SAVE_FAILED;
            }
            if (id !== latestId) return;
            current = null;
            done({ value, reason, error });
        },
    };
}
