import React from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import Icon from '../../images-and-icons/Icon';
import VisuallyHidden from '../../utilities/VisuallyHidden';

/** The classes that draw a button, for `Button` and for `Toggle`, which looks like one. */
export const buttonClasses = ({ appearance, spacing, shouldFitContainer, selected, iconOnly }) => clsx(
    'plus-btn',
    `plus-btn--${appearance}`,
    {
        'plus-btn--compact': spacing === 'compact',
        'plus-btn--spacious': spacing === 'spacious',
        'plus-btn--fit-container': shouldFitContainer,
        'plus-btn--selected': selected,
        'plus-btn--icon-only': iconOnly,
    },
);

/** The icon slots and the label, in order. */
const ButtonContent = ({ children, text, iconBefore, iconAfter }) => {
    const content = text || children;
    // A name nobody sees gets no label box: the box would take the row's gap and push the icon off the middle.
    const unseen = content?.type === VisuallyHidden;

    const renderIcon = (icon, position) => {
        if (!icon) return null;
        const glyph = typeof icon === 'string'
            ? <Icon name={icon} />
            : icon;
        return <span className={`plus-btn-visual plus-btn-visual--${position}`}>{glyph}</span>;
    };

    return (
        <>
            {renderIcon(iconBefore, 'before')}
            {content && (unseen ? content : <span className="plus-btn-text">{content}</span>)}
            {renderIcon(iconAfter, 'after')}
        </>
    );
};

ButtonContent.propTypes = {
    children: PropTypes.node,
    text: PropTypes.string,
    iconBefore: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
    iconAfter: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
};

export default ButtonContent;
