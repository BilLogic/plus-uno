import React from 'react';
import PropTypes from 'prop-types';
import { Separator as SdkSeparator } from '@ui-sdk/react/separator';
import { devWarn } from '../../../lib/devWarn';
import './Separator.scss';

const warn = devWarn('Separator');

/**
 * A thin line between groups of content, horizontal or vertical. A horizontal
 * line can hold one short word, such as "or". It only divides: it takes no
 * focus and has no hover or disabled state.
 *
 * With a word, the word is plain text between two drawn lines. The `separator`
 * role hides its children from screen readers, so that line does not take it.
 */
const Separator = ({ orientation = 'horizontal', decorative = false, children, className = '', ...rest }) => {
    const isVertical = orientation === 'vertical';
    if (isVertical && children) warn('a vertical line holds no word; `children` is ignored.');
    const word = isVertical ? null : children;

    return (
        <SdkSeparator
            {...rest}
            orientation={orientation}
            decorative={decorative || Boolean(word)}
            className={['plus-separator', word && 'plus-separator--word', className].filter(Boolean).join(' ')}
        >
            {word || null}
        </SdkSeparator>
    );
};

Separator.propTypes = {
    /** Which way the line runs. A vertical line takes the height of the row it sits in. */
    orientation: PropTypes.oneOf(['horizontal', 'vertical']),
    /** Hides the line from assistive technology, for a line that only repeats what headings or spacing already say. */
    decorative: PropTypes.bool,
    /** One short word in the middle of a horizontal line, such as "or". */
    children: PropTypes.string,
    /** Extra classes for placement. */
    className: PropTypes.string,
};

export default Separator;
