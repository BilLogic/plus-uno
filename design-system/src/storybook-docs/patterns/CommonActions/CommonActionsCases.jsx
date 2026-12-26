import React from 'react';
import { inlineModals } from '@/storybook-docs/lib/inline-modals.jsx';
import { CaseSurface } from '@/storybook-docs/lib/case-surface.jsx';
import { FitStage } from '@/storybook-docs/lib/fit-stage.jsx';
import { showCode } from '@/storybook-docs/lib/show-code.js';
import * as Example from './CommonActionsExamples.jsx';
import examplesSource from './CommonActionsExamples.jsx?raw';

/**
 * The live do and don't examples on the Common actions pattern page: each one
 * is an example from `CommonActionsExamples.jsx`, staged here on a
 * `CaseSurface` or a stand-in screen, and Show code prints the example's own
 * source.
 */

export const CODE = showCode(examplesSource, ['SendReturned', 'SendDropped', 'OnePrimary', 'TwoPrimaries', 'PageButtonsLeft', 'PageButtonsFarRight', 'ModalFooterTracks', 'ModalFooterInset', 'OneWordPerRow', 'ButtonOnEveryRow']);

/** The stand-in screen a Modal example is drawn on. Docs geometry, px. */
const SCREEN = { width: 1024, height: 460 }; // docs-literal

const OnSurface = ({ children }) => <CaseSurface>{children}</CaseSurface>;

const OnScreen = ({ children }) => (
    <FitStage width={SCREEN.width} reflow={false}>
        <div className="sb-ds-modal-stack" style={{ '--plus-overlay-screen': `${SCREEN.width}px`, '--plus-overlay-screen-height': `${SCREEN.height}px` }}>
            {children}
        </div>
    </FitStage>
);

/** Do: one Primary, with the second action Default beside it. */
/** Do: the press returns the save, so the button waits for it. */
export const SendReturnedCase = () => <OnSurface><Example.SendReturned /></OnSurface>;

/** Don't: the save is dropped, so a second press sends it again. */
export const SendDroppedCase = () => <OnSurface><Example.SendDropped /></OnSurface>;

export const OnePrimaryCase = () => <OnSurface><Example.OnePrimary /></OnSurface>;

/** Don't: two Primary buttons in one row; neither reads as the next step. */
export const TwoPrimariesCase = () => <OnSurface><Example.TwoPrimaries /></OnSurface>;

/** Do: Primary first, then Cancel, left-aligned under the fields. */
export const PageButtonsLeftCase = () => <OnSurface><Example.PageButtonsLeft /></OnSurface>;

/** Don't: buttons pushed to the far end of the page, away from the fields, with Primary last. */
export const PageButtonsFarRightCase = () => <OnSurface><Example.PageButtonsFarRight /></OnSurface>;

/** A table outside a Storybook canvas keeps its own borders and padding with `.sb-unstyled`; half a page is under its minimum width. */
const OnTable = ({ children }) => <div className="sb-unstyled" style={{ '--content-min-width': '0px' /* docs-literal: half a page is under a table's minimum width */ }}>{children}</div>;

/** Do: rows that open, and one word on the two that wait for this person. */
export const OneWordPerRowCase = () => <OnTable><Example.OneWordPerRow /></OnTable>;

/** Don't: a boxed button on every row, each a different width, and View on a row that is done. */
export const ButtonOnEveryRowCase = () => <OnTable><Example.ButtonOnEveryRow /></OnTable>;

/** Do: two buttons filling the Modal footer's four equal tracks. */
export const ModalFooterTracksCase = () => <OnScreen>{inlineModals(Example.ModalFooterTracks())}</OnScreen>;

/** Don't: small buttons in a group, with spare footer around them instead of filling the tracks. */
export const ModalFooterInsetCase = () => <OnScreen>{inlineModals(Example.ModalFooterInset())}</OnScreen>;
