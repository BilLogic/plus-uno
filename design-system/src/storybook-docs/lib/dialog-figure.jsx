import React from 'react';
import PropTypes from 'prop-types';
import { FigureScreen } from '../ds-docs-layout.jsx';
import { FitStage } from './fit-stage.jsx';

/**
 * A lone Dialog in a Do or Don't well: centered, and scaled down where the well
 * is narrower than it. The stage holds a 6-col Dialog of the figure screen with
 * a little room for its shadow.
 */
export const DialogFigure = ({ short = false, children }) => (
    <FitStage width={424} reflow={false}>
        <FigureScreen short={short}>
            <div style={{ display: 'flex', justifyContent: 'center' }}>{children}</div>
        </FigureScreen>
    </FitStage>
);

DialogFigure.propTypes = {
    /** Caps the Dialog low, so a long body scrolls. */
    short: PropTypes.bool,
    children: PropTypes.node,
};
