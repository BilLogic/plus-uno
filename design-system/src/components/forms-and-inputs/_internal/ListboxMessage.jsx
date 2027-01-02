import React, { useEffect } from 'react';
import PropTypes from 'prop-types';
import { announce } from '@ui-sdk/core';
import Spinner from '@/components/progress-and-loading/Spinner/Spinner';
import Icon from '../../images-and-icons/Icon';

/**
 * A message row in a list's body or footer: loading, no results, failed to
 * load, a count ("Showing 50 of 312") or a limit ("You can pick up to 5").
 *
 * @param {object} props
 * @param {'loading'|'empty'|'error'|'count'|'limit'} props.kind
 * @param {() => void} [props.onRetry] an error row shows a Retry button that calls it
 * @param {React.ReactNode} props.children
 * @returns {JSX.Element}
 */
export const ListboxMessage = ({ kind, onRetry, children }) => {
    // The row is not in the list's tree, so a screen reader hears the wait only if it is said.
    const waiting = kind === 'loading' && typeof children === 'string' ? children : null;
    useEffect(() => {
        if (waiting) announce(waiting);
    }, [waiting]);

    return (
        <div className={`plus-listbox-message plus-listbox-message--${kind}`} role="presentation">
            {kind === 'loading' && <Spinner size={16} label="" />}
            {kind === 'error' && <Icon name="circle-exclamation" size={12} />}
            <span>{children}</span>
            {kind === 'error' && onRetry && (
                <button type="button" className="plus-listbox-retry" tabIndex={-1} onClick={onRetry}>Retry</button>
            )}
        </div>
    );
};

ListboxMessage.propTypes = {
    kind: PropTypes.oneOf(['loading', 'empty', 'error', 'count', 'limit']).isRequired,
    onRetry: PropTypes.func,
    children: PropTypes.node,
};

export default ListboxMessage;
