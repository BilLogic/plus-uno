import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { announce } from '@ui-sdk/core';
import { Dialog as UiDialog, DialogViewport, DialogContent } from '@ui-sdk/react/dialog';
import Dialog, { DIALOG_HEIGHTS, DIALOG_WIDTH_PX, DIALOG_WIDTH_SCREENS, DIALOG_WIDTHS } from '../../messaging/Dialog';
import { DialogStepContext } from '../../messaging/Dialog/DialogStep';
import { devWarn } from '@/lib/devWarn';
import { useMotionReduced } from '@/lib/motionPreference';
import { useOverlaySlot, reportFocusLost, useOpenSurface, useSurfaceLayer, useTooltipEscapeClaim, getOverlayPortalRoot, changeDetails, hostModalStep, useHeldOpen, useQuestion, isPressSpent } from '@/lib/overlay';
import { isPressHeld, useReadFirst } from '@/lib/readFirst';
import { focusSuccessor } from '@/lib/focusSuccessor';
import { useOverlayOrigin, useOverlayPresence } from '@/lib/overlayMotion';
import Blanket from './Blanket';
import { inertBehind } from './inertBehind';
import './Modal.scss';

/** The Dialog's `width` steps, screens, `height` modes and pixel table, which the Modal shares. */
export const MODAL_WIDTHS = DIALOG_WIDTHS;
export const MODAL_WIDTH_SCREENS = DIALOG_WIDTH_SCREENS;
export const MODAL_HEIGHTS = DIALOG_HEIGHTS;
export const MODAL_WIDTH_PX = DIALOG_WIDTH_PX;

const warn = devWarn('Modal');

/** Footer buttons that are never the safe choice: an action's emphasis, or a mark for a person. */
const NOT_SAFE = '.plus-btn--primary, .plus-btn--warning, [class*="plus-btn--danger"], .plus-btn--discovery, .plus-btn--ai, [data-agent-confirm], [data-agent-confirm] *';

/**
 * Where focus starts in a confirm: the Modal's own `secondaryButton`, or in a
 * custom `footer` the one button left beside an action. When that button is
 * missing, disabled or not safe, or the footer leaves more than one, it is
 * Close, then the panel. So Enter never presses a button drawn or marked as
 * the action; a plain button that loses something is the caller's to draw as
 * danger.
 */
const safeChoiceIn = (panel) => {
    const buttons = [...(panel?.querySelectorAll('.plus-dialog-footer button') ?? [])];
    const plain = buttons.filter((button) => !button.matches(NOT_SAFE));
    const safe = buttons.find((button) => button.matches('.plus-dialog-button-secondary'))
        ?? (plain.length === 1 && buttons.length > 1 ? plain[0] : undefined);
    return (plain.includes(safe) && !safe.disabled ? safe : panel?.querySelector('.plus-dialog-close-btn')) ?? panel;
};

/** A press on the Blanket never sends focus to the page: it may close only a menu, or nothing. */
const keepFocus = (event) => {
    if (event.target === event.currentTarget) event.preventDefault();
};

const CONTROLS = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]';

/** Where an in-place Modal starts focus: a question on its safe choice, else the control marked `data-autofocus`, else the first one. */
const startOf = (panel, isConfirm) => (isConfirm
    ? safeChoiceIn(panel)
    : panel?.querySelector('[data-autofocus]') ?? panel?.querySelector(CONTROLS) ?? panel);

/** The control the page itself focused as the Modal closed, so ui-sdk's later hand-back keeps it. Nothing when focus is still inside, or lost. */
const movedOutOf = (panel) => {
    const now = document.activeElement;
    return now && now !== document.body && !panel?.contains(now) ? now : undefined;
};

/**
 * A question asked in the open Modal in place of its content (`showModalStep`).
 * Answering brings the content back first, then focus, then reports the
 * answer, so an allowed action finds its control on screen.
 */
const useStep = (canHost, panelRef, { panel, openedAt, inPlace, isQuestion, isOpen }) => {
    const [step, setStep] = useState(null);
    const asked = useRef(null);
    const answered = useRef(null);
    const cameFrom = useRef(null);
    // The question that is on screen. One taken back before that never renders, so nothing after a render can answer it.
    const seen = useRef(null);
    const isUp = useRef(canHost);
    isUp.current = canHost;
    const answer = useCallback((isAllowed) => {
        const last = asked.current;
        if (!last) return;
        asked.current = null;
        setStep(null);
        if (seen.current === last) answered.current = { step: last, isAllowed };
        else last.onAnswer(isAllowed);
    }, []);

    // A Modal of its own asks until it has left the page, so what waited does not open before focus is back.
    // Before focus moves, so what the question hides does not take that as its cue to close.
    const isStep = canHost && Boolean(step);
    useQuestion(isQuestion || isStep, panel, openedAt, inPlace);
    // Only until the answer: the page is in reach again while a Modal of its own fades.
    useReadFirst((isQuestion && isOpen) || isStep, panel, step);
    useLayoutEffect(() => {
        const last = answered.current;
        answered.current = null;
        if (step) {
            // The next question came before the last one's answer was drawn.
            last?.step.onAnswer(last.isAllowed);
            if (!isUp.current) return;
            seen.current = step.source;
            announce(`${step.title}. ${step.text}`);
            panelRef.current?.querySelector('.plus-dialog-step-refuse')?.focus({ preventScroll: true });
            return;
        }
        if (!last) return;
        // A person who went to a Flag meanwhile stays there.
        const at = document.activeElement;
        if (at === document.body || panelRef.current?.contains(at)) {
            // The control it was about, else where the person was. Never the page, which what opens next would give focus back to.
            const panel = panelRef.current;
            [last.step.returnFocus, cameFrom.current, panel?.querySelector('.plus-dialog-close-btn'), panel]
                .find((el) => { el?.focus?.(); return el && document.activeElement === el; });
        }
        last.step.onAnswer(last.isAllowed);
    }, [step, panelRef]);

    useEffect(() => {
        if (!canHost) return undefined;
        const withdraw = hostModalStep((next) => {
            // One at a time: the next waits until this one is answered.
            if (asked.current) return null;
            asked.current = next;
            if (!answered.current) cameFrom.current = panelRef.current?.contains(document.activeElement) ? document.activeElement : null;
            setStep({ ...next, source: next, onAnswer: answer });
            return () => { if (asked.current === next) answer(false); };
        });
        return () => {
            withdraw();
            // The Modal closed or left the page with the question open, or before it showed.
            const left = asked.current;
            const last = answered.current;
            asked.current = null;
            answered.current = null;
            setStep(null);
            last?.step.onAnswer(false);
            if (left && seen.current === left) left.onAnswer(false);
            else left?.onUnseen();
        };
    }, [canHost, answer, panelRef]);

    return [step, answer];
};

/**
 * Modal container (`@/components`): a Dialog on a Blanket with modal behavior on
 * ui-sdk's Dialog (portal, focus trap, Escape, scroll lock, and the
 * blanket-press rule). `type="confirm"` gives it an alert dialog's role and
 * rules. It opens in the browser's top layer. One Modal is open at a time (`useOverlaySlot`), so
 * an agent's question about a control in it is a step inside it (`useStep`).
 *
 * `inline` keeps it where it is in the page: it covers its nearest positioned
 * ancestor and works as any Modal does inside it, with what is behind it out of
 * reach and the page around it still usable. `inline="static"` draws a picture
 * of a Modal in flow, for docs and stories: it takes no focus and hears no key.
 */
const Modal = ({
    id,
    type,
    open = false,
    show: _show,
    blanket = true,
    keyboard = true,
    inline = false,
    screenWidth,
    screenHeight,
    onOpenChange,
    className = '',
    children,
    // The defaults the Dialog already has, named here so the generated docs show them.
    width = '6-col',
    height = 'hug',
    showCloseButton = true,
    showBottomButtons = true,
    dividers = false,
    loading = false,
    ...dialogProps
}) => {
    const reduced = useMotionReduced();
    const [isOpen, openedAt] = useHeldOpen(Boolean(open), { inline: Boolean(inline) });
    // Read only while open, so a caller that resets it as it closes the Modal doesn't cut the exit short.
    const shownType = useRef(type);
    if (isOpen) shownType.current = type;
    // Not ui-sdk's alert dialog: that is a separate part, so asking in an open Modal would draw a new panel and lose what was typed.
    const isConfirm = shownType.current === 'confirm';
    const isUnsaid = isOpen && type === undefined && dialogProps.primaryButton?.appearance === 'danger';
    useEffect(() => {
        if (isUnsaid) warn('a danger primaryButton with no `type`: pass type="confirm" when it answers the title\'s question, or type="default" when it does not.');
    }, [isUnsaid]);
    const onOpenChangeRef = useRef(onOpenChange);
    onOpenChangeRef.current = onOpenChange;

    const isPicture = inline === 'static';
    const inPlace = Boolean(inline) && !isPicture;
    const slotOpen = !inline && isOpen;
    const [placed, triggerRef] = useOverlaySlot(slotOpen, () => {
        onOpenChangeRef.current?.(false, changeDetails('refused'));
    });
    const visible = inline ? isOpen : (isOpen && placed);

    const panelRef = useRef(null);
    const [panelNode, setPanelNode] = useState(null);
    const setPanel = useCallback((node) => {
        panelRef.current = node;
        setPanelNode(node);
    }, []);
    const present = useOverlayPresence(visible, panelRef);
    useOverlayOrigin(visible, panelRef, panelNode);

    // Asking in an open Modal keeps its panel, so nothing opens for assistive tech to read: say the question, and leave the action.
    const wasConfirm = useRef(null);
    useLayoutEffect(() => {
        const before = wasConfirm.current;
        wasConfirm.current = visible ? isConfirm : null;
        const panel = panelRef.current;
        if (!visible || !panel || before === null || before === isConfirm) return;
        if (isConfirm) {
            announce(panel.querySelector('.plus-dialog-title')?.textContent);
            safeChoiceIn(panel).focus({ preventScroll: true });
        } else if (!panel.contains(document.activeElement)) {
            (panel.querySelector('.plus-dialog-close-btn') ?? panel).focus({ preventScroll: true });
        }
    }, [visible, isConfirm]);

    const blanketRef = useRef(null);
    useLayoutEffect(() => (inPlace && visible && blanketRef.current ? inertBehind(blanketRef.current) : undefined), [inPlace, visible]);

    // A question of its own shows no other: the next waits its turn.
    const isQuestion = Boolean(dialogProps['data-agent-question']);
    const [step, answerStep] = useStep(visible && !isPicture && !isQuestion, panelRef, { panel: panelNode, openedAt, inPlace, isQuestion: present && isQuestion, isOpen: visible });
    const blanketCloses = !step && !isConfirm && blanket !== false && blanket !== 'static';
    // In place, the Blanket hears the click, which also ends a drag that began in the panel or a popup.
    const isFromInside = useRef(false);
    const requestClose = (details) => onOpenChange?.(false, details);
    const closeOnEscape = (event) => {
        if (step) answerStep(false);
        else if (keyboard) requestClose(changeDetails('escape-key', event));
    };
    useTooltipEscapeClaim(blanketRef, inPlace && visible && (keyboard || Boolean(step)), closeOnEscape);
    useOpenSurface(inPlace && visible, null, true);
    useSurfaceLayer({
        open: visible && !isPicture,
        // Set in a layout effect; the panel's arrival renders again, so this is the trigger by then.
        owner: triggerRef.current,
        // Popups mount in the blanket beside the panel.
        surface: panelNode?.closest?.('.plus-modal-blanket') ?? null,
        onEscape: closeOnEscape,
    });

    // ui-sdk captures focus before opening and returns it to the trigger on close. A trigger that left with
    // what held it, such as a floating Sidebar, is reported, and whoever took it away finds focus a place.
    const wasVisible = useRef(false);
    useEffect(() => {
        if (inline) return;
        if (!visible && wasVisible.current && triggerRef.current && !triggerRef.current.isConnected) reportFocusLost();
        wasVisible.current = visible;
    }, [visible, inline, triggerRef]);

    const finalFocus = () => {
        // A row of a menu that went with a floating Sidebar is still in the page, out of reach. Whoever
        // closed the Sidebar is told, and picks the place.
        if (triggerRef.current?.closest('[role="menu"][inert], [inert] [role="menu"]')) {
            reportFocusLost();
            return false;
        }
        // A trigger that went with its row hands over to the row that takes its place.
        const successor = focusSuccessor(triggerRef.current);
        if (successor) return successor;
        if (triggerRef.current?.isConnected) return triggerRef.current;
        return undefined;
    };

    const handleOpenChange = (nextOpen, details) => {
        if (nextOpen) return;
        if (details?.reason === 'outside-press' && (isPressSpent(details.event) || isPressHeld(details.event))) {
            details.cancel?.();
            return;
        }
        // Closing answers the question in it, and an agent may not answer for the person, not even with a no.
        if (details?.source === 'agent' && step) throw new Error('Only the person can answer this question. Wait for their answer.');
        if (step) {
            details?.cancel?.();
            answerStep(false);
            return;
        }
        if (details?.reason === 'escape-key' && !keyboard) {
            details.cancel?.();
            return;
        }
        requestClose(details);
    };

    const modalClassName = ['plus-modal', className].filter(Boolean).join(' ');

    const panelProps = { ...dialogProps, width, height, showCloseButton, showBottomButtons, dividers, loading, onClose: (event) => requestClose(changeDetails('close-press', event)), className: modalClassName };

    if (isPicture) {
        if (!present && !visible) return null;
        return (
            <Blanket
                show={visible}
                inline
                screenWidth={screenWidth}
                screenHeight={screenHeight}
                onBlanketClick={blanketCloses ? (event) => requestClose(changeDetails('outside-press', event)) : undefined}
            >
                <Dialog
                    {...panelProps}
                    id={id}
                    ref={panelRef}
                    role={isConfirm ? 'alertdialog' : 'dialog'}
                    aria-modal="false"
                    tabIndex={isConfirm ? -1 : undefined}
                    data-reduced={reduced ? 'true' : undefined}
                    data-ending-style={!visible ? '' : undefined}
                >
                    {children}
                </Dialog>
            </Blanket>
        );
    }

    // ui-sdk names the panel from its own title; the Dialog names itself from its title or `ariaLabel`.
    const drawPanel = ({ 'aria-labelledby': _labelledBy, 'aria-describedby': _describedBy, 'aria-label': _label, id: theirId, ...theirs }) => (
        <DialogStepContext.Provider value={step}>
            <Dialog {...theirs} {...panelProps} id={id ?? theirId} role={step || isConfirm ? 'alertdialog' : theirs.role}>
                {children}
            </Dialog>
        </DialogStepContext.Provider>
    );

    if (inPlace) {
        return (
            // A press outside the container is the page's own, so only the Blanket hears one.
            <UiDialog open={visible} onOpenChange={handleOpenChange} modal="trap-focus" dismissible={keyboard || Boolean(step)} closeOnOutsidePress={false}>
                {(present || visible) && (
                    <Blanket
                        ref={blanketRef}
                        show={visible}
                        inline
                        className="plus-modal-blanket-in-place"
                        screenWidth={screenWidth ?? '100%'}
                        screenHeight={screenHeight ?? '100%'}
                        onPointerDown={(event) => { isFromInside.current = event.target !== event.currentTarget; }}
                        onMouseDown={keepFocus}
                        onBlanketClick={blanketCloses ? (event) => {
                            if (!isFromInside.current && !isPressSpent(event.nativeEvent)) requestClose(changeDetails('outside-press', event));
                        } : undefined}
                    >
                        <DialogContent
                            inline
                            initialFocus={() => startOf(panelRef.current, isConfirm)}
                            finalFocus={() => movedOutOf(panelRef.current)}
                            data-reduced={reduced ? 'true' : undefined}
                            ref={setPanel}
                            render={drawPanel}
                        />
                    </Blanket>
                )}
            </UiDialog>
        );
    }

    return (
        <UiDialog
            open={visible}
            onOpenChange={handleOpenChange}
            dismissible={Boolean(step) || keyboard || blanketCloses}
            closeOnOutsidePress={blanketCloses}
            container={getOverlayPortalRoot()}
        >
            <DialogViewport
                render={(viewportProps) => <Blanket {...viewportProps} show={visible} onMouseDown={keepFocus} />}
            >
                <DialogContent
                    initialFocus={isConfirm ? () => safeChoiceIn(panelRef.current) : undefined}
                    finalFocus={finalFocus}
                    data-reduced={reduced ? 'true' : undefined}
                    ref={setPanel}
                    render={drawPanel}
                />
            </DialogViewport>
        </UiDialog>
    );
};

const buttonShape = PropTypes.shape({
    text: PropTypes.string,
    onClick: PropTypes.func,
    appearance: PropTypes.string,
    spacing: PropTypes.string,
    icon: PropTypes.string,
    /** The secondary button only, while the primary's send is on its way. */
    disabled: PropTypes.bool,
    /** The primary button only, while a send started on an earlier opening is still on its way. */
    isLoading: PropTypes.bool,
    'data-agent-confirm': PropTypes.string,
    /** The drawn button, for code that moves focus to it: pass a ref instead of looking for the button in the Modal. */
    ref: PropTypes.oneOfType([PropTypes.func, PropTypes.shape({ current: PropTypes.any })]),
});

const tabShape = PropTypes.shape({
    key: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    label: PropTypes.node.isRequired,
    content: PropTypes.node.isRequired,
    disabled: PropTypes.bool,
});

// Written out in full, with literal enums: the generated docs read propTypes and defaults from this file, so a spread or an imported list would drop them from the Modal page.
Modal.propTypes = {
    /** The `id` attribute of the dialog panel. */
    id: PropTypes.string,
    /** Left out, the same as `default`. `confirm` for a Modal that asks one question and waits for its answer: an alert dialog that a press on the Blanket never closes, with focus starting on the secondary button, or on Close when the footer leaves the safe choice in doubt. Switch an open Modal to `confirm` to ask about the Modal itself: its panel stays, with what was typed in it. Not the page's Types, such as Passive and Active, which are layouts. */
    type: PropTypes.oneOf(['default', 'confirm']),
    /** The dialog's h1, and its accessible name.
     * @ds-context Used in: Modal.title (ds guide modal)
     */
    title: PropTypes.node,
    /** A line under the title, read as the dialog's description.
     * @ds-context Used in: Modal.description (ds guide modal)
     */
    description: PropTypes.node,
    /** The dialog's accessible name when it has no visible `title` or uses a custom `header`. */
    ariaLabel: PropTypes.string,
    /** Custom header slot replacing the title row (title and close button), so the caller owns both and names the dialog with `ariaLabel`.
     * @ds-context Used in: Modal.header (ds guide modal)
     */
    header: PropTypes.node,
    /** Icon buttons in the header, before the close button.
     * @ds-context Used in: Modal.headerActions (ds guide modal)
     */
    headerActions: PropTypes.node,
    /** The header's close button. Off for a dialog that has to be answered. */
    showCloseButton: PropTypes.bool,
    /** Tab group under the title (`{ key, label, content, disabled? }`). The body becomes the tab panel and shows the selected tab's `content`. */
    tabs: PropTypes.arrayOf(tabShape),
    /** Selected tab's key when controlled; update from `onTabChange`. */
    activeTab: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    /** Initial tab key when uncontrolled; defaults to the first enabled tab. */
    defaultActiveTab: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    /** Called with the key of the selected tab. */
    onTabChange: PropTypes.func,
    /** The main content of the dialog. A string is drawn as body text; a node is drawn as given. `children` is rendered after it. */
    body: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
    /** `hug` grows with the content to the cap and then scrolls its body; `fill` sits at that cap. */
    height: PropTypes.oneOf(['hug', 'fill']),
    /** Show the footer: `footer`, or the secondary and primary buttons. */
    showBottomButtons: PropTypes.bool,
    /** Custom footer content in place of the built-in pair, such as a three-button or leading-text FooterActions layout.
     * @ds-context Used in: Modal.footer (ds guide modal)
     * @ds-context Governed by: Common actions (ds guide common-actions)
     */
    footer: PropTypes.node,
    /** The confirming footer button, drawn on the right. Takes `text` (default "Confirm"), `onClick`, `appearance` (default `primary`), `spacing`, `icon`, `isLoading` (its send is still on its way, when the press that started it was made on an earlier opening) and `data-agent-confirm`, which says what the button does when only a person may press it. */
    primaryButton: buttonShape,
    /** The secondary footer button, drawn in the left half when a primary button is also given. Takes `text` (default "Discard"), `onClick`, `appearance` (default `default`), `spacing`, `icon`, `disabled` (only while the primary's send is on its way), `data-agent-confirm` and `ref` (the drawn button, to move focus to it). */
    secondaryButton: buttonShape,
    /** A rule under the header and over the footer. */
    dividers: PropTypes.bool,
    /** Skeleton bars in place of the body while its content loads. */
    loading: PropTypes.bool,
    /** Whether the modal is open. Controlled by the parent: set it to false in `onOpenChange` to close. */
    open: PropTypes.bool,
    /** `true` (default): a press on the Blanket closes. `static` or `false`: the Blanket shows but refuses to close on a press. A `confirm` always refuses. */
    blanket: PropTypes.oneOf([true, false, 'static']),
    /** Escape closes by default. `false` for a dialog that has to be answered. */
    keyboard: PropTypes.bool,
    /** `true` keeps the Modal in its nearest positioned ancestor, which it covers: focus stays in it, Escape closes it, and what is behind it there is out of reach. `static` draws a picture of a Modal in flow for docs and stories, with no focus or keyboard behavior. */
    inline: PropTypes.oneOf([true, false, 'static']),
    /** Stand-in screen width when `inline` is set. In place, it is the container's. */
    screenWidth: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    /** Stand-in screen height when `inline` is set. In place, it is the container's. */
    screenHeight: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    /** Called with `(open, details)` when the modal asks to close: Close button, Escape (unless `keyboard` is false) or a press on the Blanket (unless `blanket` blocks it). `open` is `false`, and `details` holds the `reason` (`close-press`, `escape-key` or `outside-press`) and the `event`. Leave `open` as it is to keep the modal open. A second modal that is refused reports `refused`. */
    onOpenChange: PropTypes.func,
    /** `4-col` · `6-col` · `8-col` · `10-col`: 4 · 6 · 8 · 10 columns of the screen grid plus the modal pad. */
    width: PropTypes.oneOfType([PropTypes.oneOf(['4-col', '6-col', '8-col', '10-col']), PropTypes.number, PropTypes.string]),
    /** Extra class names added to the dialog panel. */
    className: PropTypes.string,
    /** Inline styles for the dialog panel. */
    style: PropTypes.object,
    /** More content rendered in the body after `body`.
     * @ds-context Used in: Modal.children (ds guide modal)
     */
    children: PropTypes.node,
};

export default Modal;
