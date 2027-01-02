import React, { Children, cloneElement, isValidElement, useState } from 'react';
import PropTypes from 'prop-types';
import { Button, FileItem } from '@/components';
import { isDocsView } from './docs-open-at-top.js';

/**
 * Small wrappers that let a reader use a docs example whose component leaves the
 * next value to its caller. Each draws exactly its child until the reader presses,
 * and calls the child's own handler too, so a play can still watch it. A button
 * that brings a thing back takes focus as it appears: the press that removed the
 * thing would otherwise leave focus on the page.
 */

const alsoCall = (own, then) => (...args) => {
    own?.(...args);
    then();
};

/** A toggle: `isSelected` flips on each press. */
export const Toggleable = ({ children }) => {
    const [selected, setSelected] = useState(Boolean(children.props.isSelected));
    return cloneElement(children, {
        isSelected: selected,
        onClick: alsoCall(children.props.onClick, () => setSelected((was) => !was)),
    });
};

Toggleable.propTypes = { children: PropTypes.element.isRequired };

/** Something a reader can remove, with a way to bring it back. `on` names the handler that asks. */
export const Removable = ({ on = 'onAfterRemoveAction', restore = 'Restore', children }) => {
    const [removed, setRemoved] = useState(false);
    if (removed) return <Button text={restore} appearance="link" spacing="compact" autoFocus onClick={() => setRemoved(false)} />;
    return cloneElement(children, { [on]: alsoCall(children.props[on], () => setRemoved(true)) });
};

Removable.propTypes = {
    on: PropTypes.string,
    restore: PropTypes.string,
    children: PropTypes.element.isRequired,
};

/**
 * Something that closes on its own control, with a button that brings it back.
 * `children` is called with the function that closes it.
 */
export const Closable = ({ reopen = 'Show again', children }) => {
    const [open, setOpen] = useState(true);
    if (!open) return <Button text={reopen} appearance="link" spacing="compact" autoFocus onClick={() => setOpen(true)} />;
    return children(() => setOpen(false));
};

Closable.propTypes = { reopen: PropTypes.string, children: PropTypes.func.isRequired };

/**
 * A FileItem whose Remove, Cancel and Retry do what they say: removing leaves a
 * button that restores the row, and Retry starts the upload again.
 */
export const LiveFileItem = ({ onRemove, onRetry, ...props }) => {
    const [removed, setRemoved] = useState(false);
    const [retried, setRetried] = useState(false);
    if (removed) return <Button text={`Restore ${props.name}`} appearance="link" spacing="compact" autoFocus onClick={() => setRemoved(false)} />;
    const retrying = retried ? { status: 'uploading', progress: 0, error: undefined, removal: 'cancel' } : {};
    return (
        <FileItem
            {...props}
            {...retrying}
            onRemove={alsoCall(onRemove, () => setRemoved(true))}
            onRetry={alsoCall(onRetry, () => setRetried(true))}
        />
    );
};

LiveFileItem.propTypes = { name: PropTypes.string.isRequired, onRemove: PropTypes.func, onRetry: PropTypes.func };

const live = (node) => {
    if (!isValidElement(node)) return node;
    const { isSelected, isRemovable, disabled, children } = node.props;
    if (typeof isSelected === 'boolean' && !disabled) return <Toggleable key={node.key}>{node}</Toggleable>;
    if (isRemovable && !disabled) return <Removable key={node.key}>{node}</Removable>;
    return children === undefined ? node : cloneElement(node, undefined, ...[].concat(children).map(walk));
};
const walk = (child) => (Array.isArray(child) ? Children.map(child, live) : live(child));

/**
 * Every `isSelected` and `isRemovable` element written in `children` toggles or removes on a press,
 * on a docs page. A story on its own stays as written, for its play.
 */
export const TryIt = ({ children }) => (isDocsView() ? walk(children) : children);

TryIt.propTypes = { children: PropTypes.node };
