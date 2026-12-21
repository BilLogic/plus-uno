/** Safety timeout so a story that never finishes cannot stall the queue. */
export const TURN_TIMEOUT_MS = 20_000;

let current = null;
const queue = [];

/**
 * Joins the turn queue and runs `onStart` when this frame is at the front.
 * Returns an idempotent `release` callback to give up the turn or leave the queue.
 */
export const requestTurn = (onStart) => {
    let settled = false;
    const entry = {
        start: () => {
            if (!settled) onStart();
        },
    };

    const release = () => {
        if (settled) return;
        settled = true;
        if (current === entry) {
            current = null;
            const next = queue.shift();
            if (next) {
                current = next;
                next.start();
            }
        } else {
            const index = queue.indexOf(entry);
            if (index !== -1) queue.splice(index, 1);
        }
    };

    if (!current) {
        current = entry;
        entry.start();
    } else {
        queue.push(entry);
    }

    return release;
};
