/**
 * Whether a click on a link, or Enter on it, is the app's to handle. Held with Cmd, Ctrl, Shift
 * or Alt it is the browser's: a new tab, a new window or a download. A middle
 * click never arrives as a click.
 *
 * @param {MouseEvent | React.MouseEvent | React.KeyboardEvent} event
 * @returns {boolean}
 */
export const isPlainClick = (event) => !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

/**
 * An `onClick` for a real link that the app opens itself. A plain click runs
 * `open` in place of the browser; any other click follows the link's `href`.
 *
 * @param {(event: React.MouseEvent) => void} open
 * @returns {(event: React.MouseEvent) => void}
 */
export const onPlainClick = (open) => (event) => {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    open(event);
};
