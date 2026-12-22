import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Modal } from '@/components';
import { OverOpenModal } from './overlay';

/** What the agent is about to do, in the words on the control. */
const questionFor = ({ label, action, args }) => {
    // A menu's item and a message's action are named by the first argument; the label is what holds them.
    const isPress = action === 'press' || action === 'choose';
    const name = isPress && typeof args?.[0] === 'string' ? args[0] : label;
    if (!name) return 'An agent wants to change this page';
    return `An agent wants to ${isPress ? 'press' : 'change'} “${name}”`;
};

/** Calls `onGone` when the Modal around it has finished closing. */
const WhenGone = ({ onGone, children }) => {
    useEffect(() => onGone, [onGone]);
    return children;
};

const Question = ({ step, signal, onAnswered }) => {
    const [isOpen, setOpen] = useState(true);
    const isAllowed = useRef(false);
    const answer = useCallback((allowed) => {
        isAllowed.current = allowed;
        setOpen(false);
    }, []);
    const onGone = useCallback(() => onAnswered(isAllowed.current), [onAnswered]);

    // The bridge stops waiting when nobody answers in time.
    useEffect(() => {
        const refuse = () => answer(false);
        signal.addEventListener('abort', refuse);
        return () => signal.removeEventListener('abort', refuse);
    }, [signal, answer]);

    return (
        <OverOpenModal>
            <Modal
                type="confirm"
                open={isOpen}
                width="4-col"
                title={questionFor(step)}
                onClose={() => answer(false)}
                secondaryButton={{ text: 'Cancel', onClick: () => answer(false) }}
                primaryButton={{ text: 'Allow', onClick: () => answer(true) }}
                // Solid, unlike other Modals: this one can lie over an open Modal, whose text would show through.
                style={{ backgroundColor: 'var(--ds-surface-overlay)' }}
                data-agent-hidden=""
            >
                <WhenGone onGone={onGone}>{`${step.confirm}.`}</WhenGone>
            </Modal>
        </OverOpenModal>
    );
};

/**
 * Asks the person in a PLUS Modal whether an agent may run a marked action.
 * It opens over whatever is open, a Modal included, and the agent can neither
 * read nor press it. Resolves once the Modal has left the page, because a
 * control behind an open one counts as disabled.
 *
 * @param {{ label?: string, action: string, args?: unknown[], confirm: string }} step
 * @param {AbortSignal} signal
 * @returns {Promise<boolean>} true only for Allow
 */
export const askPerson = (step, signal) => new Promise((resolve) => {
    const root = createRoot(document.createElement('div'));
    root.render(
        <Question
            step={step}
            signal={signal}
            // React can't unmount a root from inside its own update.
            onAnswered={(isAllowed) => setTimeout(() => {
                root.unmount();
                resolve(isAllowed);
            })}
        />,
    );
});
