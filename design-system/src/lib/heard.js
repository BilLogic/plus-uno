/**
 * What ui-sdk's shared announcer is saying now, or '' when it is quiet.
 * `priority` picks the `polite` region or the `assertive` one. The words
 * arrive about 100ms after the change, so wait for them. Tests and stories
 * only; a component calls `announce` from `@ui-sdk/core`.
 */
export const heard = (priority = 'polite') => document
    .querySelector(`[data-ui-sdk-announcer][aria-live="${priority}"]`)?.textContent ?? '';

/**
 * Collects everything a live region says from now on, in order, so a test can
 * count it: `said` grows as each message arrives. Call `stop` when done.
 *
 * A message asked for before this is not collected. The announcer speaks 100ms
 * after it is asked, so the last press of one story could otherwise be heard in
 * the next. Its regions go, and a waiting message goes with them; the next
 * `announce` makes new ones.
 */
export const listen = () => {
    document.querySelectorAll('[data-ui-sdk-announcer]').forEach((region) => region.remove());
    const said = [];
    const observer = new MutationObserver((records) => {
        const regions = new Set(records
            .filter(({ type, addedNodes }) => type === 'characterData' || addedNodes.length)
            // Text changed in place is reported on the text node, which has no `closest`.
            .map(({ target }) => (target.closest ? target : target.parentElement)?.closest('[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"], [role="log"]')));
        regions.forEach((region) => {
            if (region?.textContent) said.push(region.textContent);
        });
    });
    observer.observe(document.body, { childList: true, characterData: true, subtree: true });
    return { said, stop: () => observer.disconnect() };
};
