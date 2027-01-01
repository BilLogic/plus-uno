import React from 'react';
import { DialogFigure } from '@/storybook-docs/lib/dialog-figure.jsx';
import { openModals } from '@/storybook-docs/lib/inline-modals.jsx';
import { FitStage } from '@/storybook-docs/lib/fit-stage.jsx';
import { SCREEN } from './modalDemo.jsx';
import { showCode } from '@/storybook-docs/lib/show-code.js';
import * as Example from './ModalExamples.jsx';
import examplesSource from './ModalExamples.jsx?raw';

/**
 * The live do and don't examples on the Modal container page, composed from
 * `Modal`, `FooterActions`, `ProgressTracker` and `Button`, drawn open over a
 * stand-in screen by `openModals`.
 */

/** The Show code for each example, read from `ModalExamples.jsx`. */
export const CODE = showCode(examplesSource, [
    'ConfirmsInside',
    'ModalOnModal',
    'FooterPinned',
    'ButtonInBody',
    'StepsWithBackAndNext',
    'NumberedTabsAsSteps',
    'DialogWidthMatchesContent',
    'DialogWidthTooWide',
    'DialogWithCloseButton',
    'DialogWithoutCloseButton',
    'DialogDividersScrolling',
    'DialogDividersShortBody',
    'DialogWithFooterAction',
    'DialogWithoutFooterAction',
]);

/** A screen short enough that the Session notes body runs past the Modal's cap and scrolls. Docs geometry, px. */
const SHORT_SCREEN = 340; // docs-literal

/** The stand-in screen the Blanket is drawn on, scaled to the example's card so the Modal's width step reads against it. */
const OnScreen = ({ children, height = SCREEN.height }) => (
    <FitStage width={SCREEN.width} reflow={false}>
        <div className="sb-ds-modal-stack" style={{ '--plus-overlay-screen': `${SCREEN.width}px`, '--plus-overlay-screen-height': `${height}px` }}>
            {children}
        </div>
    </FitStage>
);

/** One Modal that confirms inside itself, with a message and its own buttons. */
export const ConfirmsInside = () => <OnScreen>{openModals(Example.ConfirmsInside())}</OnScreen>;

/** A Modal opened on another Modal, a second Blanket dimming the first. */
export const ModalOnModal = () => <OnScreen>{openModals(Example.ModalOnModal())}</OnScreen>;

/** Past the cap the body scrolls while header and footer stay pinned. */
export const FooterPinnedModal = () => <OnScreen height={SHORT_SCREEN}>{openModals(Example.FooterPinned())}</OnScreen>;

/** The Save button sits inside the scrolling body instead of a pinned footer. */
export const ButtonInBodyModal = () => <OnScreen height={SHORT_SCREEN}>{openModals(Example.ButtonInBody())}</OnScreen>;

/** Sequential steps use ProgressTracker and Back / Next split across the footer. */
export const StepsFooterModal = () => <OnScreen>{openModals(Example.StepsWithBackAndNext())}</OnScreen>;

/** Numbered tabs used as steps with one Save button and no Back. */
export const TabsForStepsModal = () => <OnScreen>{openModals(Example.NumberedTabsAsSteps())}</OnScreen>;

/** A Dialog drawn against the full stand-in screen and scaled to its card, so both widths share one scale and neither is cut. */
const AtWidth = ({ children }) => (
    <FitStage width={SCREEN.width} reflow={false}>
        <div style={{ '--plus-overlay-screen': `${SCREEN.width}px`, display: 'flex', justifyContent: 'center', padding: 'var(--section-stack-md)' }}>{children}</div>
    </FitStage>
);

/** The narrowest step for a short question. */
export const DialogWidthMatchesContent = () => <AtWidth><Example.DialogWidthMatchesContent /></AtWidth>;

/** The widest step around one sentence. */
export const DialogWidthTooWide = () => <AtWidth><Example.DialogWidthTooWide /></AtWidth>;

/** Close stays on an informational dialog. */
export const DialogWithCloseButton = () => <DialogFigure><Example.DialogWithCloseButton /></DialogFigure>;

/** No way out of an informational dialog. */
export const DialogWithoutCloseButton = () => <DialogFigure><Example.DialogWithoutCloseButton /></DialogFigure>;

/** Dividers around a scrolling body. */
export const DialogDividersScrolling = () => <DialogFigure short><Example.DialogDividersScrolling /></DialogFigure>;

/** Dividers around a short body. */
export const DialogDividersShortBody = () => <DialogFigure short><Example.DialogDividersShortBody /></DialogFigure>;

/** A confirm dialog passes primaryButton for its decision. */
export const DialogWithFooterAction = () => <DialogFigure><Example.DialogWithFooterAction /></DialogFigure>;

/** A confirm dialog with no footer action. */
export const DialogWithoutFooterAction = () => <DialogFigure><Example.DialogWithoutFooterAction /></DialogFigure>;
