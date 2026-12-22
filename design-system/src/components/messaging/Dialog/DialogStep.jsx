import React, { createContext } from 'react';
import Button from '@/components/buttons/Button';
import FooterActions from '@/components/buttons/FooterActions';

/** The question the open Modal is asking in place of its content, or null. */
export const DialogStepContext = createContext(null);

/**
 * One question drawn in a Dialog's panel while its own content is hidden, not
 * unmounted. An agent can neither read it nor press it.
 */
const DialogStep = ({ titleId, textId, title, text, tone, onAnswer }) => (
    <>
        <div className="plus-dialog-header" data-agent-hidden="">
            <div className="plus-dialog-heading">
                <h1 id={titleId} className="plus-dialog-title">{title}</h1>
            </div>
        </div>
        <div className="plus-dialog-body" data-agent-hidden="">
            <div className="plus-dialog-content">
                <div id={textId} className="plus-dialog-body-text">{text}</div>
            </div>
        </div>
        <div className="plus-dialog-footer" data-agent-hidden="">
            <FooterActions>
                <Button text="Don't allow" onClick={() => onAnswer(false)} className="plus-dialog-button plus-dialog-step-refuse" />
                <Button text="Allow" appearance={tone} onClick={() => onAnswer(true)} className="plus-dialog-button" />
            </FooterActions>
        </div>
    </>
);

export default DialogStep;
