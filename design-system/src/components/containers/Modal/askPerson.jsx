import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { KeepsSidebar, showModalStep, untilAskable } from '@/lib/overlay';
import Modal from './Modal';

/** The words on the control, where the step gives them. A menu's item and a message's action are the first argument; the label is what holds them. */
const nameOf = ({ label, action, args }) => {
    const isPress = action === 'press' || action === 'choose';
    return isPress && typeof args?.[0] === 'string' ? args[0] : label;
};

/** "Finishes" as "finish": a mark's sentence says what the action does, and the question asks to do it. */
const baseVerb = (verb) => {
    if (/[^aeiou]ies$/.test(verb)) return verb.replace(/ies$/, 'y');
    return verb.replace(/(sh|ch|ss|x|zz|o)es$|s$/, '$1');
};

const lowerFirst = (text) => text.charAt(0).toLowerCase() + text.slice(1);

/** Second words that are not the thing acted on: "Undo all", "Take it", "Sign up". */
const NOT_A_THING = new Set(['all', 'it', 'this', 'them', 'me', 'up', 'out', 'off', 'in', 'on', 'back', 'again', 'now', 'anyway']);

/**
 * What the action does, to follow "Let Claude". A mark on two lines gives the
 * first. A mark on one gives the control's own words where they are its verb
 * and one thing ("Delete student" is "delete this student"), else itself,
 * since a control may read only "Send" or "Absent".
 */
const actionFor = (step, does, isWhole) => {
    const [, adverb = '', verb, rest] = lowerFirst(does.trim()).match(/^(\w+ly )?(\S+)(.*)$/);
    const base = baseVerb(verb);
    const [, own, thing] = (isWhole && nameOf(step)?.match(/^(\w+) ([a-z]+)$/)) || [];
    if (own?.toLowerCase() === base && !NOT_A_THING.has(thing)) {
        return `${base} ${/[^s]s$/.test(thing) ? 'these' : 'this'} ${thing}`;
    }
    return `${adverb}${base}${rest}`;
};

/**
 * The question's title, and the line under it. A mark's first line says what
 * the action does and is the title; its second says what else to know and is
 * the line. With no second line, the line is the whole mark, so nothing the
 * title leaves out is lost. The assistant is named only where it is known.
 */
export const wordsFor = (step) => {
    const [does, more] = step.confirm.split('\n');
    return {
        title: `Let ${step.assistant ?? 'the AI assistant'} ${actionFor(step, does, !more)}?`,
        // A line may end in a name that has its own period, such as "Sam R."
        text: (more || does).replace(/\.?$/, '.'),
    };
};

const FOCUSABLE = 'button, a[href], input, select, textarea, [tabindex]';

/** The control the step is about: the one marked with this sentence and, where several are, with these words. ui-sdk gives no element. */
const controlFor = (step) => {
    const name = nameOf(step);
    const marked = [...document.querySelectorAll('[data-agent-confirm]')].filter((el) => step.confirm.includes(el.dataset.agentConfirm));
    const el = marked.find((each) => name && each.textContent.includes(name)) ?? marked[0];
    if (!el || el.matches(FOCUSABLE)) return el ?? null;
    const inside = [...el.querySelectorAll(FOCUSABLE)];
    return inside.find((each) => name && each.textContent.includes(name)) ?? inside[0] ?? null;
};

/** Allow looks as serious as the control it answers for. */
const toneOf = (control) => (control?.matches('[class*="plus-btn--danger"]') ? 'danger' : 'primary');

/** What asking gives when something else took the question's place before anyone saw it. */
const UNSEEN = Symbol('unseen');

/** Calls `onSeen` once the Modal around it is on the page, and `onGone` when that Modal has finished closing. */
const WhenGone = ({ onSeen, onGone, children }) => {
    useEffect(() => {
        onSeen();
        return onGone;
    }, [onSeen, onGone]);
    return children;
};

const Question = ({ title, text, tone, signal, onAnswered }) => {
    const [isOpen, setOpen] = useState(true);
    const isAllowed = useRef(false);
    const isRefused = useRef(false);
    const answer = useCallback((allowed) => {
        // A no holds, whatever is pressed while it closes.
        if (!allowed) isRefused.current = true;
        isAllowed.current = allowed && !isRefused.current;
        setOpen(false);
    }, []);
    const isSeen = useRef(false);
    const onSeen = useCallback(() => { isSeen.current = true; }, []);
    const onGone = useCallback(() => onAnswered(isAllowed.current), [onAnswered]);
    // Taken back before it showed, it has nothing to leave the page.
    useEffect(() => {
        if (!isOpen && !isSeen.current) onAnswered(false);
    }, [isOpen, onAnswered]);

    // The bridge stops waiting when nobody answers in time.
    useEffect(() => {
        const refuse = () => answer(false);
        signal.addEventListener('abort', refuse);
        // It may have aborted before this ran.
        if (signal.aborted) refuse();
        return () => signal.removeEventListener('abort', refuse);
    }, [signal, answer]);

    return (
        <KeepsSidebar>
            <Modal
                type="confirm"
                open={isOpen}
                width="4-col"
                title={title}
                onOpenChange={(open, details) => {
                    if (open) return;
                    // Another Modal opened first.
                    if (details?.reason === 'refused') onAnswered(UNSEEN);
                    else answer(false);
                }}
                secondaryButton={{ text: "Don't allow", onClick: () => answer(false) }}
                primaryButton={{ text: 'Allow', appearance: tone, onClick: () => answer(true) }}
                data-agent-hidden=""
                data-agent-question="true"
            >
                <WhenGone onSeen={onSeen} onGone={onGone}>{text}</WhenGone>
            </Modal>
        </KeepsSidebar>
    );
};

/** Asks in a Modal of its own. Resolves once it has left the page, because a control behind an open one counts as disabled. */
const askInOwnModal = (question, signal) => new Promise((resolve) => {
    const root = createRoot(document.createElement('div'));
    root.render(
        <Question
            {...question}
            signal={signal}
            // React can't unmount a root from inside its own update.
            onAnswered={(isAllowed) => setTimeout(() => {
                root.unmount();
                resolve(isAllowed);
            })}
        />,
    );
});

/** Asks as a step inside the open Modal; null when none can show one. */
const askInOpenModal = (question, control, signal) => {
    let takeAway = null;
    const answered = new Promise((resolve) => {
        takeAway = showModalStep({ ...question, returnFocus: control, onAnswer: resolve, onUnseen: () => resolve(UNSEEN) });
    });
    if (!takeAway) return null;
    signal.addEventListener('abort', takeAway);
    return answered.finally(() => signal.removeEventListener('abort', takeAway));
};

/**
 * Asks the person whether an agent may run a marked action: as a step inside
 * the open Modal, whose content comes back afterward, or in a confirm Modal
 * when none is open. The agent can neither read the question nor press it.
 *
 * It always resolves. When a Modal opens or closes at the same moment and
 * takes the question's place, it asks again there, or once that Modal has closed.
 *
 * @param {{ label?: string, action: string, args?: unknown[], confirm: string, assistant?: string }} step
 * @param {AbortSignal} signal
 * @returns {Promise<boolean>} true only for Allow
 */
export const askPerson = async (step, signal) => {
    const control = controlFor(step);
    const question = { ...wordsFor(step), tone: toneOf(control) };
    while (!signal.aborted) {
        const answer = await (askInOpenModal(question, control, signal) ?? askInOwnModal(question, signal));
        if (answer !== UNSEEN) return answer;
        await untilAskable(signal);
    }
    return false;
};
