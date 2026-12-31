/**
 * The selected Flow and step, kept in the address as `&flow=<id>&step=<n>` so a reload or a shared link opens the
 * same view. Like the component pages' `tab`, they live in the manager's query, and Storybook may move them behind
 * the hash when a page loads, so both places are read.
 */
const OURS = /^(flow|step)=/;

/** The window whose address holds the selection: the manager's, or this one when there is none to reach. */
export const addressWindow = (win = window) => {
    try {
        if (win.parent && win.parent !== win && typeof win.parent.location.search === 'string') return win.parent;
    } catch {
        // Cross-origin parent: use our own window.
    }
    return win;
};

export const readSelection = ({ search, hash }) => {
    const query = new URLSearchParams(search);
    const moved = new URLSearchParams(hash.slice(1).split('&').slice(1).join('&'));
    const read = (key) => query.get(key) ?? moved.get(key);
    return { flowId: read('flow'), step: Number(read('step')) || 1 };
};

/** Replaces the selection in the address. Every other parameter keeps its exact bytes. */
export const writeSelection = (win, flowId, step) => {
    try {
        const { pathname, search, hash } = win.location;
        const kept = search.replace(/^\?/, '').split('&').filter((pair) => pair && !OURS.test(pair));
        kept.push(`flow=${flowId}`, `step=${step}`);
        const rest = hash.slice(1).split('&').filter((part) => !OURS.test(part)).join('&');
        win.history.replaceState(win.history.state, '', `${pathname}?${kept.join('&')}${rest ? `#${rest}` : ''}`);
    } catch {
        // A read-only location: the selection still changes, it just cannot be linked to.
    }
};
