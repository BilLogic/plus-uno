/**
 * A demo shown in the docs stays inside its canvas: an overlay that takes over
 * the page (a Modal, a Blanket, a Flag stack fixed to the screen) or
 * anything fixed to the viewport from inside the canvas covers the docs page
 * itself. Overlays anchored to a trigger (Popup, menus, tooltips) portal to the
 * body by design and are not counted. Neither is a field's floating list (the
 * Select or Combobox listbox anchored to its field) when it sits in an in-place
 * Blanket inside the canvas: an inline Modal's field lists portal there.
 *
 * Returns one line per escape; empty when the demo is contained.
 */
/** Clipped from every side to nothing: Base UI's visually hidden style, whatever size the box is drawn at. */
const CLIPPED_TO_NOTHING = /^inset\(50%\)$/;

/**
 * Visible and bigger than a visually hidden 1px box (Base UI parks its hidden
 * inputs that way), and not clipped to nothing (the Range thumb's input keeps
 * Base UI's clip at a full control size).
 */
const isShown = (el, win) => {
    const style = win.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
    if (CLIPPED_TO_NOTHING.test(style.clipPath)) return false;
    const box = el.getBoundingClientRect();
    return box.width > 2 && box.height > 2;
};

const describe = (el) => {
    const name = el.getAttribute('aria-label') || el.textContent?.trim().slice(0, 40) || '';
    return `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}${name ? ` "${name}"` : ''}`;
};

const TAKEOVER_SELECTOR = [
    '[aria-modal="true"]',
    '.plus-modal-blanket',
    '.plus-flag-container[data-container-position="fixed"]',
].join(', ');

/** A field's floating list anchored inside an in-place Blanket that is itself in the canvas. */
const isFieldListInPlace = (el, canvasElement) => {
    if (!el.classList.contains('plus-listbox--floating')) return false;
    const blanket = el.closest('.plus-modal-blanket');
    return Boolean(blanket) && canvasElement.contains(blanket);
};

export const findEscapes = (canvasElement, doc = canvasElement.ownerDocument) => {
    const win = doc.defaultView;
    const escapes = [];
    for (const el of doc.querySelectorAll(TAKEOVER_SELECTOR)) {
        if (!canvasElement.contains(el) && isShown(el, win)) escapes.push(`over the page: ${describe(el)}`);
    }
    for (const el of canvasElement.querySelectorAll('*')) {
        if (isFieldListInPlace(el, canvasElement)) continue;
        if (win.getComputedStyle(el).position === 'fixed' && isShown(el, win)) escapes.push(`fixed to the screen: ${describe(el)}`);
    }
    return escapes;
};

/**
 * Storybook `afterEach`: a story shown in the docs fails when its demo escapes.
 * Storybook resolves a `!dev` tag by removing `dev`, so a test-only story is one
 * whose resolved tags lack `dev`.
 */
export const assertContained = async ({ canvasElement, tags = [] }) => {
    if (!tags.includes('dev') || !canvasElement) return;
    const escapes = findEscapes(canvasElement);
    if (escapes.length) {
        throw new Error(`This docs demo leaves its canvas; render it in place (Dialog, Modal inline, FlagGroup containerPosition="static", or a frame):\n${escapes.join('\n')}`);
    }
};
