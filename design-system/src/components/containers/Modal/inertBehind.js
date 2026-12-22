/**
 * Puts everything behind `node` out of reach, inside the container it covers:
 * the nearest positioned ancestor, which `position: absolute` measures from.
 * What is behind takes no focus or press and is hidden from assistive tech;
 * the page around the container keeps working. With no positioned ancestor it
 * stops at the body. Returns a function that puts everything back.
 *
 * ui-sdk does this only for the whole document, so it can't serve a Modal that
 * covers one part of a page.
 *
 * @param {Element} node
 * @returns {() => void}
 */
export function inertBehind(node) {
    const undo = [];
    const { body } = node.ownerDocument;
    for (let el = node; el.parentElement && el.parentElement !== body; el = el.parentElement) {
        const parent = el.parentElement;
        for (const behind of parent.children) {
            if (behind === el || behind.hasAttribute('inert')) continue;
            const hidden = behind.getAttribute('aria-hidden');
            behind.setAttribute('inert', '');
            behind.setAttribute('aria-hidden', 'true');
            undo.push(() => {
                behind.removeAttribute('inert');
                if (hidden === null) behind.removeAttribute('aria-hidden');
                else behind.setAttribute('aria-hidden', hidden);
            });
        }
        if (getComputedStyle(parent).position !== 'static') break;
    }
    return () => undo.forEach((restore) => restore());
}
