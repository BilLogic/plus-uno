import { isAnythingOpen } from './overlay';

/** Inputs nobody types in. */
const NOT_TYPED_IN = 'button, checkbox, color, file, image, radio, range, reset, submit'.split(', ');

const isTypedIn = (el) => {
    if (!el) return false;
    if (el.localName === 'input') return !NOT_TYPED_IN.includes(el.type);
    return el.localName === 'textarea' || Boolean(el.closest('[contenteditable]:not([contenteditable="false"])'));
};

/**
 * Whether a person is in the middle of something an agent must not disturb:
 * focus in a text field, a menu, popup, floating Panel or Modal open, a press
 * under way, or a tab they are not looking at.
 */
export const isPersonBusy = () => typeof document !== 'undefined' && (
    document.visibilityState === 'hidden'
    || isAnythingOpen()
    || isTypedIn(document.activeElement)
    || document.documentElement.matches(':active')
);

/** Whether focus is on nothing, so moving it takes it from nobody. */
export const isFocusNowhere = () => !document.activeElement || document.activeElement === document.body;

const LOOK_EVERY = 200;

/**
 * Calls `run` once the person has been free for two looks in a row: a press
 * has landed and a closed Modal has given focus back by then.
 * @returns {() => void} stops waiting
 */
export const oncePersonIsFree = (run) => {
    let wasFree = false;
    const timer = setInterval(() => {
        const isFree = !isPersonBusy();
        if (isFree && wasFree) {
            clearInterval(timer);
            run();
        }
        wasFree = isFree;
    }, LOOK_EVERY);
    return () => clearInterval(timer);
};
