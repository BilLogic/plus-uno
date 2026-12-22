import React from 'react';

import { Modal } from '@/components';

/**
 * Draws a printed Modal example inside its picture. A consumer's Modal opens
 * over the screen; a docs picture has to sit in flow, which `inline="static"` does, and
 * that prop is staging, so the printed example never carries it. The case calls
 * the example for its element tree and this puts `inline` on each Modal in it.
 *
 * @param {React.ReactNode} node  what a hook-free example returned
 */
export const inlineModals = (node) => React.Children.map(node, (child) => {
    if (!React.isValidElement(child)) return child;
    if (child.type === Modal) return React.cloneElement(child, { inline: 'static' });
    if (child.type === React.Fragment) return <>{inlineModals(child.props.children)}</>;
    return child;
});

/**
 * Like `inlineModals`, for an example that opens from a trigger: a picture has
 * no click, so each Modal is drawn open (`open`) and the trigger beside it is
 * left out. `open` and `inline` are staging, so the printed example never
 * carries them.
 *
 * @param {React.ReactNode} node  what an example returned
 */
export const openModals = (node) => React.Children.toArray(node).flatMap((child) => {
    if (!React.isValidElement(child)) return [];
    if (child.type === Modal) return [React.cloneElement(child, { inline: 'static', open: true })];
    if (child.type === React.Fragment) return openModals(child.props.children);
    return [];
});
