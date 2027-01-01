import React, { useEffect, useRef, useState } from 'react';

import { Button, FooterActions, PanelBody, PanelCloseAction, PanelContainer, PanelHeader, ProgressTracker, Section, SectionMessage, Skeleton, TextField } from '@/components';
import Modal from './Modal.jsx';
import { BrowserWindow } from '@/storybook-docs/lib/docs-page-parts.jsx';
import { stepItems } from '@/storybook-docs/lib/multi-step-task.jsx';
import { FormFields, FILLED } from '@/storybook-docs/patterns/Forms/formHosts.jsx';
import { typeStyle } from '../../../storybook-docs/lib/type-style.js';

/**
 * The Modal container's examples: the real PLUS parts, placed the way each type
 * lays them out. Every footer uses the 4-track FooterActions layout inside the
 * container padding.
 */

/** The stand-in screen the docs draw the Blanket at (docs geometry, px). */
export const SCREEN = { width: 1024, height: 480 }; // docs-literal

const text = (copy) => <p style={{ margin: 0, ...typeStyle('body-default'), color: 'var(--ds-text)' }}>{copy}</p>;

/** A Modal at a width step, centered in its Blanket at the stand-in screen. */
export const ModalStage = ({ children, width = '6-col', height = 'hug', screenWidth = SCREEN.width, screenHeight = SCREEN.height, ...modal }) => (
    <Modal inline="static" open width={width} height={height} screenWidth={screenWidth} screenHeight={screenHeight} onOpenChange={() => {}} {...modal}>
        {children}
    </Modal>
);

/** Two buttons: 50/50 split across the full width, secondary (Default) left, Primary or Danger right. */
export const TwoCells = ({ secondary = 'Discard', cancel, action, appearance = 'primary', buttonSpacing, disabled = false, onAction, onSecondary, onCancel }) => (
    <FooterActions>
        <Button text={cancel ?? secondary} spacing={buttonSpacing} onClick={onSecondary ?? onCancel} />
        <Button text={action} appearance={appearance} spacing={buttonSpacing} disabled={disabled} onClick={onAction} />
    </FooterActions>
);

/** One button: the right half (tracks 3–4), or full width when narrow. */
export const OneCell = ({ action, buttonSpacing, onAction }) => (
    <FooterActions>
        <Button text={action} appearance="primary" spacing={buttonSpacing} onClick={onAction} />
    </FooterActions>
);

/** Three buttons: a quarter each in tracks 2, 3 and 4; only the rightmost is Primary. */
export const ThreeCells = ({ labels = ['Discard', 'Save draft', 'Schedule'] }) => (
    <FooterActions>
        <Button text={labels[0]} onClick={() => {}} />
        <Button text={labels[1]} onClick={() => {}} />
        <Button text={labels[2]} appearance="primary" onClick={() => {}} />
    </FooterActions>
);

/** A danger side action hugging the left content edge; filled buttons in tracks 3 and 4. */
export const LeadingCells = ({ elemBefore = 'Delete draft', secondary = 'Save draft', action = 'Schedule' }) => (
    <FooterActions>
        <Button text={elemBefore} appearance="danger" onClick={() => {}} />
        <Button text={secondary} onClick={() => {}} />
        <Button text={action} appearance="primary" onClick={() => {}} />
    </FooterActions>
);

export const Passive = () => (
    <ModalStage title="Session notes">
        {text('Ana worked through fractions and asked to start ratios next week.')}
    </ModalStage>
);

export const Active = () => (
    <ModalStage type="confirm" title="Move session?" footer={<TwoCells action="Move session" />}>
        {text('Move Thursday’s session with Ana Ruiz to 4:30 PM? Ana and her tutor get an email with the new time.')}
    </ModalStage>
);

export const Acknowledge = () => (
    <ModalStage title="Your session was moved" footer={<OneCell action="Got it" />}>
        {text('Ana and her tutor have the new time: Thursday at 4:30 PM.')}
    </ModalStage>
);

const STEP_LABELS = ['Student', 'When', 'Review'];

/** Steps at 10-col: the tracker in the body, Back and Next split 50/50 in the footer. */
export const Steps = ({ start = 1 }) => {
    const [at, setAt] = useState(start);
    const last = at === STEP_LABELS.length - 1;
    return (
        <ModalStage
            width="10-col"
            title="Schedule a session"
            footer={(
                <FooterActions>
                    <Button text="Back" disabled={at === 0} onClick={() => setAt(at - 1)} />
                    <Button text={last ? 'Schedule' : 'Next'} appearance="primary" onClick={() => setAt(Math.min(at + 1, STEP_LABELS.length - 1))} />
                </FooterActions>
            )}
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--modal-stack-md)' }}>
                <ProgressTracker
                    label="Steps"
                    orientation="horizontal"
                    items={stepItems(STEP_LABELS, at, setAt)}
                />
                <Skeleton preset="text" lines={3} />
            </div>
        </ModalStage>
    );
};

/** Active, 8-col, with its fields (40px) and 32px footer buttons: every part once. */
export const ActiveForm = () => (
    <ModalStage width="8-col" screenHeight={640} title="Log a session" footer={<TwoCells action="Save session" buttonSpacing="default" />}>
        <FormFieldsStatic />
    </ModalStage>
);

const FormFieldsStatic = () => {
    const [values, setValues] = useState(FILLED);
    return <FormFields values={values} onChange={setValues} />;
};

/** The three destructive tiers, in the words Common actions uses. */
export const TierActive = () => (
    <ModalStage type="confirm" title="Remove from this week?" footer={<TwoCells action="Remove from this week" />}>
        {text('Ana’s Thursday session moves to the waitlist. You can add it back.')}
    </ModalStage>
);

export const TierDanger = () => (
    <ModalStage type="confirm" title="Delete note?" footer={<TwoCells secondary="Archive instead" action="Delete note" appearance="danger" />}>
        {text('This removes the note from Ana’s record. This cannot be undone.')}
    </ModalStage>
);

const GROUP_NAME = 'Fractions group';

export const TierTypeName = () => {
    const [typed, setTyped] = useState('');
    return (
        <ModalStage
            type="confirm"
            title="Delete group?"
            footer={<TwoCells secondary="Archive instead" action="Delete group" appearance="danger" disabled={typed !== GROUP_NAME} />}
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--modal-stack-md)' }}>
                {text('This removes the group and its sessions. This cannot be undone.')}
                <TextField label="Group name" value={typed} onChange={(e) => setTyped(e.target.value)} caption={`Type ${GROUP_NAME} to enable Delete group.`} />
            </div>
        </ModalStage>
    );
};

/** A Modal that confirms inside itself: the view swaps, a warning SectionMessage above the danger button. */
export const ConfirmInside = ({ start = 'details' }) => {
    const [confirming, setConfirming] = useState(start === 'confirm');
    return (
        <ModalStage
            type={confirming ? 'confirm' : 'default'}
            title={confirming ? 'Delete session?' : 'Session details'}
            footer={confirming
                ? <TwoCells secondary="Back" action="Delete session" appearance="danger" onSecondary={() => setConfirming(false)} />
                : <TwoCells secondary="Keep session" action="Delete session" appearance="danger" onAction={() => setConfirming(true)} />}
        >
            {confirming
                ? <SectionMessage appearance="warning" dismissible={false}>This removes Thursday’s session for Ana and her tutor. This cannot be undone.</SectionMessage>
                : text('Thursday · 4:00–5:00 PM with Ana Ruiz.')}
        </ModalStage>
    );
};

/** Long content: the body scrolls between the pinned header and footer. */
export const LongContent = () => (
    <ModalStage title="Session history" screenHeight={360} footer={<TwoCells secondary="Discard" action="Export" />}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--modal-stack-md)' }}>
            {Array.from({ length: 14 }, (_, i) => text(`Session ${i + 1}: Ana Ruiz, fractions, 4:00–5:00 PM.`))}
        </div>
    </ModalStage>
);

/** Loading: no skeleton on the Modal itself; the body shows its content's own loading state. */
export const LoadingBody = () => (
    <ModalStage title="Session history" footer={<TwoCells secondary="Discard" action="Export" disabled />}>
        <Skeleton preset="text" lines={4} />
    </ModalStage>
);

/** A page behind the real dialogs: blocked out so the Modal is what reads. */
const PageBehind = () => (
    <Section title="Sessions">
        <Skeleton preset="text" lines={3} />
    </Section>
);

/**
 * A confirm Modal over a Panel, drawn open: the Panel open, the confirm over it,
 * and the confirm's own Blanket covering the Panel. The safer alternative or Escape
 * closes the confirm and hands focus back to the Panel's trigger.
 *
 * Until the Panel's button opens it, the confirm on load is a picture: a real one
 * would hold focus, and a reader tabbing down the page could not get past it. A
 * picture hears no key, so the example closes it on Escape once focus is in it.
 */
export const ConfirmOverPanel = () => {
    const [open, setOpen] = useState(true);
    const [asked, setAsked] = useState(false);
    const root = useRef(null);
    const close = () => setOpen(false);
    // Drawn open, nothing opened it, so the first close has no control to go back to.
    useEffect(() => {
        if (!open) root.current?.querySelector('.plus-panel .plus-btn--danger')?.focus();
    }, [open]);
    const confirm = {
        type: 'confirm',
        open: true,
        width: '6-col',
        title: 'Delete student?',
        onOpenChange: (next) => !next && close(),
        footer: (
            <FooterActions>
                <Button text="Archive instead" onClick={close} />
                <Button text="Delete student" appearance="danger" onClick={close} />
            </FooterActions>
        ),
    };
    const question = text('This removes Ana and her sessions. This cannot be undone.');
    return (
        <BrowserWindow address="app.plus.org/students" height={420}>
            <div ref={root} style={{ position: 'relative', blockSize: '100%' }}>
                <div style={{ display: 'flex', blockSize: '100%', background: 'var(--ds-surface)' }}>
                    <div style={{ flex: '1 1 auto', minInlineSize: 0, padding: 'var(--page-pad)' }}><PageBehind /></div>
                    <PanelContainer width="var(--panel-width-default)">
                        <PanelHeader title="Ana Ruiz" actions={<PanelCloseAction onClick={() => {}} />} />
                        <PanelBody>
                            <Button text="Delete student" appearance="danger" onClick={() => { setAsked(true); setOpen(true); }} />
                        </PanelBody>
                    </PanelContainer>
                </div>
                {open && !asked && (
                    <div
                        role="presentation"
                        style={{ position: 'absolute', inset: 0 }}
                        onKeyDown={(event) => { if (event.key === 'Escape') close(); }}
                    >
                        <Modal {...confirm} inline="static" screenWidth="100%" screenHeight="100%">
                            {question}
                        </Modal>
                    </div>
                )}
                {open && asked && (
                    <Modal {...confirm} inline>
                        {question}
                    </Modal>
                )}
            </div>
        </BrowserWindow>
    );
};
