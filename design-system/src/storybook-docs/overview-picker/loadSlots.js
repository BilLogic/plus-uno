/** How many picture frames load at once: each is a whole preview page. */
export const SLOTS = 3;

let busy = 0;
const queue = [];

/** Runs `start` when a slot is free. Returns an idempotent release. */
export const requestSlot = (start) => {
    const entry = { start, running: false, released: false };
    const run = () => {
        busy += 1;
        entry.running = true;
        entry.start();
    };
    if (busy < SLOTS) run();
    else queue.push(Object.assign(entry, { run }));

    return () => {
        if (entry.released) return;
        entry.released = true;
        if (!entry.running) {
            const at = queue.indexOf(entry);
            if (at !== -1) queue.splice(at, 1);
            return;
        }
        busy -= 1;
        queue.shift()?.run();
    };
};
