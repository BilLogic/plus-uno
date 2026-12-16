import React from 'react';
import PropTypes from 'prop-types';

import { Button, StatusTag, Tooltip } from '@/components';

/**
 * The Sessions list's controls that say more on hover and focus: a tooltip
 * whose text is also the control's accessible description. The list and the
 * Calendar's week grid both draw them.
 */

/** A Button with a tooltip that is also its accessible description. */
export const DescribedButton = ({ id, tip, ...buttonProps }) => (
    <>
        <Tooltip text={tip}>
            <Button aria-describedby={id} {...buttonProps} />
        </Tooltip>
        <span id={id} className="visually-hidden">{tip}</span>
    </>
);

DescribedButton.propTypes = {
    id: PropTypes.string.isRequired,
    tip: PropTypes.string.isRequired,
};

/**
 * Content that takes focus, with a tooltip that is also its accessible
 * description: a span around `children`, which carries any other props
 * (`className`, `style`). For text or a tag; never around a control, which
 * would nest one focus stop in another.
 */
export const DescribedText = ({ id, tip, children, ...spanProps }) => (
    <>
        <Tooltip text={tip}>
            <span tabIndex={0} aria-describedby={id} {...spanProps}>{children}</span>
        </Tooltip>
        <span id={id} className="visually-hidden">{tip}</span>
    </>
);

DescribedText.propTypes = {
    id: PropTypes.string.isRequired,
    tip: PropTypes.string.isRequired,
    children: PropTypes.node.isRequired,
};

/** A StatusTag that takes focus, with a tooltip that is also its accessible description. */
export const TipTag = ({ id, tip, appearance, children }) => (
    <DescribedText id={id} tip={tip}>
        <StatusTag appearance={appearance}>{children}</StatusTag>
    </DescribedText>
);

TipTag.propTypes = {
    id: PropTypes.string.isRequired,
    tip: PropTypes.string.isRequired,
    appearance: PropTypes.string,
    children: PropTypes.node.isRequired,
};
