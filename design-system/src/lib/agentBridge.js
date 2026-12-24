import { createAgent } from '@ui-sdk/react/agent';
import { elementOf } from '@ui-sdk/react/observe';
import { assistantName, nameAssistant } from './assistantName';
import { PLAN_ENTRY } from './agentReview';
import { draftInHand, isTypedIn, letAgentRun, typingIn, watchTyping } from './personBusy';

/** Nobody can answer in a tab that is not on screen, or in a browser a program drives. */
const someoneIsThere = () => document.visibilityState === 'visible' && !navigator.webdriver;

const PRESSABLE = 'a[href], button, [role="button"], [role^="menuitem"], [role="option"], [role="tab"]';
/** What holds a field together with the controls that act on it. */
const BOXES = 'form, fieldset, dialog, aside, search, [role="dialog"], [role="alertdialog"], [role="complementary"], [role="group"], [role="search"]';

/** The controls among these that a step's first argument names: by the whole words of one, else by some of them. */
const namedBy = ({ args: [name] = [] }, controls) => {
    if (typeof name !== 'string' || !name.trim()) return [];
    const asked = name.trim().toLowerCase();
    const words = (el) => [el.textContent, el.getAttribute('aria-label') ?? ''].map((text) => text.replace(/\s+/g, ' ').trim().toLowerCase());
    const exact = controls.filter((el) => words(el).includes(asked));
    return exact.length ? exact : controls.filter((el) => words(el).some((text) => text.includes(asked)));
};

/** What a step presses: the control inside the component that it names, else the component itself. */
const controlOf = (step, el) => namedBy(step, [...el.querySelectorAll(PRESSABLE)])[0] ?? el;

/** The fields in a component that an agent could write to. */
const fieldsIn = (el) => [el, ...el.querySelectorAll('input, textarea, [contenteditable]')]
    .filter((field) => isTypedIn(field) && !field.readOnly && !field.closest('[hidden], [aria-hidden="true"]'));

/** A Frame holds the whole page, so what is in its Page is not part of it. */
const holds = (el, field) => el.contains(field) && !(el.querySelector('main') && field.closest('main'));

const pointsAt = (from, to) => (from.getAttribute('aria-controls') ?? '').split(/\s+/).some((id) => id && document.getElementById(id)?.contains(to));

const leavesPage = (control) => {
    const link = control.closest('a[href]');
    return Boolean(link) && link.target !== '_blank' && !link.hasAttribute('download') && !/^#(?!\/)/.test(link.getAttribute('href'));
};

/** Whether a control sits with a field: in one of its boxes, or in the smallest part of the page around the field that has a control at all. */
const isBeside = (control, field) => {
    for (let box = field.closest(BOXES); box; box = box.parentElement?.closest(BOXES)) if (box.contains(control)) return true;
    const own = field.closest('.plus-field-stack') ?? field;
    let near = own;
    while (near && (near === own || !near.querySelector(PRESSABLE))) near = near.parentElement;
    return Boolean(near?.contains(control));
};

/**
 * Whether a step could change the words in a field, or take the field away.
 * The page can't say what a press does, so one beside the field counts, as does
 * a link that leaves the page. A press elsewhere counts only when its
 * `aria-controls` names the field or something around it. A value set on
 * another control does not count.
 */
const couldChange = (step, el, field) => {
    const control = controlOf(step, el);
    if (holds(el, field) || pointsAt(el, field) || pointsAt(control, field) || pointsAt(field, control)) return true;
    if (/^set(Value|Checked)$/.test(step.action) || (step.action !== 'press' && fieldsIn(el).length)) return false;
    return leavesPage(control) || isBeside(control, field);
};

/** Whether a step writes to a field, whichever one it is. */
const writesTo = ({ action }, el) => (/^(press|open|close|setOpen)$/.test(action) || el.querySelector('main') ? [] : fieldsIn(el));

const labelOf = (field) => {
    if (field.closest('[data-agent-hidden]')) return 'a field';
    const by = field.getAttribute('aria-labelledby')?.split(/\s+/).map((id) => document.getElementById(id)?.textContent).join(' ');
    const name = (field.getAttribute('aria-label') ?? (by || field.labels?.[0]?.textContent || field.getAttribute('placeholder')) ?? '').replace(/\s+/g, ' ').trim();
    return name ? `"${name}"` : 'a field';
};

/**
 * Refuses a step that would type over a person. A draft in hand, words they
 * wrote in the field that has focus, is theirs however long they pause. While
 * they type in any field, a write to any other waits too: one that Undo can take
 * back borrows focus for an instant, and a field that saves on blur would save.
 */
const refuseTypingOver = (step, el) => {
    const draft = draftInHand();
    if (draft && couldChange(step, el, draft)) {
        throw new Error(writesTo(step, el).includes(draft)
            ? `Someone is writing in ${labelOf(draft)}, so this did not run. Offer your text in the chat, or try again when they leave the field.`
            : `Someone is writing in ${labelOf(draft)}, and this could change or lose their words, so it did not run. Try again when they leave the field.`);
    }
    const typed = typingIn();
    if (typed && (writesTo(step, el).length || couldChange(step, el, typed))) {
        throw new Error(`Someone is typing in ${labelOf(typed)}, so this did not run. Try again in a few seconds, once they pause.`);
    }
};

/** The marked controls a question is about. ui-sdk gives an agent's step no element for the button it presses. */
const markedFor = (step) => {
    const marked = [...document.querySelectorAll('[data-agent-confirm]')]
        .filter((el) => step.confirm.includes(el.dataset.agentConfirm.trim().slice(0, 200)))
        .flatMap((el) => [el, ...el.querySelectorAll(PRESSABLE)]);
    const named = namedBy(step, marked);
    return named.length ? named : marked;
};

/**
 * Starts the ui-sdk agent bridge on `window.agent` once, before the page
 * renders. An action marked `data-agent-confirm` asks the person through `ask`,
 * and is refused with no `ask`, nobody there or no answer in time. A plan of
 * several changes (`useAgentReview`) opens without that question, since the
 * person answers each change in the review; it is still refused with nobody
 * there. A step that would type over a person is refused with the reason, and
 * so is one whose control left while they were being asked. Call this from Storybook and prototypes only — never from the components barrel or product code.
 *
 * @param {{ ask?: (step: object, signal: AbortSignal) => Promise<boolean>, isPersonThere?: () => boolean, assistant?: string, timeout?: number }} [options]
 *   `ask` puts the question: pass `askPerson` from `@/components`;
 *   `isPersonThere` replaces the check for someone to ask; `assistant` is
 *   the name the question uses, "Claude" where the browser says so and "the AI
 *   assistant" otherwise; `timeout` is how long
 *   the question waits, in milliseconds, 5 minutes unless set
 * @returns {ReturnType<typeof createAgent> | undefined}
 */
export const startAgentBridge = ({ ask, isPersonThere = someoneIsThere, assistant, timeout } = {}) => {
    if (typeof window === 'undefined') return undefined;
    if (assistant) nameAssistant(assistant);
    if (window.agent) return window.agent;
    watchTyping({ isFromStart: true });
    window.agent = createAgent({
        timeout,
        allow: async (step, { signal }) => {
            const el = elementOf(step.ref);
            if (el) refuseTypingOver(step, el);
            if (step.confirm) {
                if (!ask || !isPersonThere()) {
                    throw new Error(`Needs a person: "${step.confirm.replace('\n', '. ')}". Nobody is there to answer, so it did not run. Ask them to do it themselves.`);
                }
                if (step.component !== PLAN_ENTRY) {
                    const marked = markedFor(step);
                    if (!await ask({ ...step, assistant: assistantName() }, signal)) return false;
                    // ui-sdk presses what it found before the question, on the page or not.
                    if (!el?.isConnected || (marked.length && !marked.some((each) => each.isConnected))) {
                        throw new Error(`${step.label ? `"${step.label}"` : 'What this step acts on'} left the page while the person was being asked, so it did not run. Look at the page again before you go on.`);
                    }
                    refuseTypingOver(step, el);
                }
            }
            letAgentRun(el ? writesTo(step, el) : []);
            return true;
        },
    });
    return window.agent;
};
