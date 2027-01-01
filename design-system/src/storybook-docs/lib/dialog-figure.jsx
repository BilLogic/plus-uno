import React from 'react';
import PropTypes from 'prop-types';
import { FigureScreen } from '../ds-docs-layout.jsx';
import { FitStage } from './fit-stage.jsx';

/**
 * A lone Dialog in a Do or Don't well: centered, and scaled down where the well
 * is narrower than it. The stage holds a 6-col Dialog of the figure screen with
 * a little room for its shadow.
 */
const STAGE_WIDTH = 424;

export const DialogFigure = ({ short = false, children }) => (
    // Held to the stage's width: in a wider well the stage would otherwise sit at its left edge.
    <div style={{ inlineSize: '100%', maxInlineSize: STAGE_WIDTH, marginInline: 'auto' }}>
        <FitStage width={STAGE_WIDTH} reflow={false}>
            <FigureScreen short={short}>
                <div style={{ display: 'flex', justifyContent: 'center' }}>{children}</div>
            </FigureScreen>
        </FitStage>
    </div>
);

DialogFigure.propTypes = {
    /** Caps the Dialog low, so a long body scrolls. */
    short: PropTypes.bool,
    children: PropTypes.node,
};
