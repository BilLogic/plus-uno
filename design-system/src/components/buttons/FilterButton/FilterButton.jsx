import React from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import Icon from '../../images-and-icons/Icon';
import ClippedTooltip from '@/lib/ClippedTooltip';
import { Button } from '../Button/Button';
import './FilterButton.scss';

export const FILTER_BUTTON_APPEARANCES = ['default', 'subtle'];

/**
 * Filter button: opens or toggles a filter. It shows the filter's name, an
 * optional count of what is applied, and an angle when it opens a menu.
 */
export const FilterButton = ({
    label,
    text,
    trailingMetric,
    hasChevronDown = true,
    appearance = 'default',
    isSelected,
    className,
    ...props
}) => {
    const hasMetric = trailingMetric !== undefined && trailingMetric !== null;
    // A menu trigger reports aria-expanded only; the selected fill stays, aria-pressed goes.
    const isMenuTrigger = props['aria-expanded'] !== undefined || props['aria-haspopup'] !== undefined;
    // A value longer than the button ends in an ellipsis; the name and the count keep
    // their places, and the full text opens in a Tooltip on hover and focus.
    return (
        <ClippedTooltip text={label ? `${label}: ${text}` : text} placement="top">
            {({ measureRef }) => (
                <Button
                    appearance={appearance}
                    iconAfter={hasChevronDown ? <Icon name="angle-down" size={12} /> : undefined}
                    className={clsx('plus-filter-btn', {
                        'plus-btn--selected': Boolean(isSelected) && isMenuTrigger,
                    }, className)}
                    isSelected={isMenuTrigger ? undefined : isSelected}
                    {...props}
                >
                    {label ? <span className="plus-filter-btn__label">{`${label}:`}</span> : null}
                    {/* The space stays for the accessible name; the flex row draws the gap. */}
                    {label ? ' ' : null}
                    <span ref={measureRef} className={label ? 'plus-filter-btn__value' : 'plus-filter-btn__text'}>{text}</span>
                    {hasMetric && <span className="plus-filter-btn__metric">{trailingMetric}</span>}
                </Button>
            )}
        </ClippedTooltip>
    );
};

FilterButton.propTypes = {
    /** The field the filter narrows, such as "Status". With it the button reads "Status: Upcoming": the label quiet, `text` the value in ink. */
    label: PropTypes.string,
    /** The filter's name, or its value when `label` is set. */
    text: PropTypes.string.isRequired,
    /** The count shown after the name. `0` shows; leave it out to hide it. */
    trailingMetric: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    /** The icon before the name, passed to Button: a Font Awesome name or a node. */
    iconBefore: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
    /** The angle that says a menu opens. */
    hasChevronDown: PropTypes.bool,
    appearance: PropTypes.oneOf(FILTER_BUTTON_APPEARANCES),
    /** `default` draws 32. `compact` draws 24. */
    spacing: PropTypes.oneOf(['default', 'compact']),
    isSelected: PropTypes.bool,
    /** Prevents interaction. Leave the filter enabled where you can, and say what is missing beside it. */
    disabled: PropTypes.bool,
    isLoading: PropTypes.bool,
    onClick: PropTypes.func,
    className: PropTypes.string,
};

export default FilterButton;
