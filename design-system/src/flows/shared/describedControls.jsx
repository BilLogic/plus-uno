import React from 'react';
import PropTypes from 'prop-types';

import { Button, StatusTag, Tooltip } from '@/components';

/**
 * Controls that say more on hover and focus: a tooltip whose text is also the
 * control's accessible description. Several Flows draw them (Sessions, the
 * week grid, Coaching, Reflections, onboarding), so they live here.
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
 * description: a button named by `children` that looks like the text it holds,
 * built as a toggletip. Hover, focus or a press shows the tip, so a tablet can
 * show it too, and a press does nothing else. It carries any other props
 * (`style`). A span would take focus with no role, so a screen reader would read
 * neither its name nor the tip. For text or a tag; never around a control,
 * which would nest one focus stop in another. Where the text on screen is
 * shortened, `status` is what it says in full: the shown tip starts with it,
 * and a screen reader, which hears it in the name, does not hear it again.
 */
export const DescribedText = ({ id, tip, status, children, ...textProps }) => (
    <>
        <Tooltip
            text={status ? <><span aria-hidden="true">{`${status.replace(/\.$/, '')}. `}</span>{tip}</> : tip}
            toggleable
            tabIndex={0}
            aria-describedby={id}
            {...textProps}
        >
            {children}
        </Tooltip>
        <span id={id} hidden>{tip}</span>
    </>
);

/**
 * The buttons in `element` that act, leaving out content with a tip: pressing
 * that only shows the tip. A row that offers no action may still hold a tip.
 *
 * @param {Element} element
 * @returns {Element[]}
 */
export const actionsIn = (element) => [...element.querySelectorAll('button, [role="button"]')]
    .filter((button) => !button.classList.contains('plus-tooltip-toggletip') && !button.closest('[aria-hidden="true"]'));

DescribedText.propTypes = {
    id: PropTypes.string.isRequired,
    tip: PropTypes.string.isRequired,
    status: PropTypes.string,
    children: PropTypes.node.isRequired,
};

/** A StatusTag that takes focus, with a tooltip that is also its accessible description. */
export const TipTag = ({ id, tip, status, appearance, children }) => (
    <DescribedText id={id} tip={tip} status={status}>
        <StatusTag appearance={appearance}>{children}</StatusTag>
    </DescribedText>
);

TipTag.propTypes = {
    id: PropTypes.string.isRequired,
    tip: PropTypes.string.isRequired,
    status: PropTypes.string,
    appearance: PropTypes.string,
    children: PropTypes.node.isRequired,
};
