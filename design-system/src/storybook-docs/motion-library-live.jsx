import React, { cloneElement, isValidElement, useState } from 'react';
import PropTypes from 'prop-types';

/* The Motion library's subjects are real PLUS components held at one frame: each is controlled
 * by the demo's step and hands back nothing. This lets a reader's own press change them, so the
 * component's real motion answers. A new step or event starts from the demo's value again. */

/** Rows whose motion is a menu or picker opening. A demo that opened one by itself would take
 * the reader's focus, so these wait for a press. */
const OPENS_ON_PRESS = new Set([
    'DropdownMenu', 'Select', 'PopupSelect', 'FilterMenu',
    'DatePicker', 'DateTimePicker', 'TimePicker', 'Cascader', 'TreeSelect',
]);

export const opensOnPress = (row) => row.tier === 'component' && OPENS_ON_PRESS.has(row.name);

/** A controlled prop, and the handler the component reports its next value through. */
const PAIRS = [
    ['value', 'onValueChange'],
    ['checked', 'onCheckedChange'],
    ['open', 'onOpenChange'],
    ['expanded', 'onExpandedChange'],
    ['value', 'onChange'],
];

const sameList = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

/** What a text control reports: the value itself, or the change event that holds it. */
const reported = (next) => (next?.target ? next.target.value : next);

const live = (node, path, held, hold) => {
    if (Array.isArray(node)) {
        const list = node.map((child, i) => live(child, `${path}.${i}`, held, hold));
        return sameList(node, list) ? node : list;
    }
    if (!isValidElement(node)) return node;
    const { props } = node;
    const key = `${path}:${node.key ?? ''}`;
    const next = {};
    PAIRS.forEach(([prop, handler]) => {
        if (next[handler] || props[prop] === undefined || typeof props[handler] !== 'function') return;
        const id = `${key}:${prop}`;
        if (id in held) next[prop] = held[id];
        next[handler] = (value, ...rest) => {
            hold(id, reported(value));
            props[handler](value, ...rest);
        };
    });
    if (typeof props.isSelected === 'boolean' && typeof props.onClick === 'function') {
        const id = `${key}:isSelected`;
        const selected = id in held ? held[id] : props.isSelected;
        next.isSelected = selected;
        next.onClick = (...args) => {
            hold(id, !selected);
            props.onClick(...args);
        };
    }
    // Elements passed as props (a row's control, a popup's trigger) are walked too.
    Object.entries(props).forEach(([name, value]) => {
        if (name === 'children') return;
        if (isValidElement(value)) next[name] = live(value, `${key}.${name}`, held, hold);
    });
    const children = live(props.children, key, held, hold);
    const changed = children !== props.children;
    if (!changed && !Object.keys(next).length) return node;
    // Siblings written side by side go back as separate arguments, so React asks them for no keys.
    if (changed && Array.isArray(children)) return cloneElement(node, next, ...children);
    if (changed) next.children = children;
    return cloneElement(node, next);
};

/** `resetKey` names the frame the demo is on: when it changes, the reader's values are dropped. */
const LiveSubject = ({ resetKey, children }) => {
    const [state, setState] = useState({ resetKey, held: {} });
    if (state.resetKey !== resetKey) setState({ resetKey, held: {} });
    const held = state.resetKey === resetKey ? state.held : {};
    const hold = (id, value) =>
        setState((prior) => {
            const current = prior.resetKey === resetKey ? prior.held : {};
            const was = current[id];
            if (Array.isArray(was) && Array.isArray(value) && sameList(was, value)) return prior;
            return { resetKey, held: { ...current, [id]: value } };
        });
    return live(children, 'root', held, hold);
};

LiveSubject.propTypes = {
    resetKey: PropTypes.string.isRequired,
    children: PropTypes.node,
};

export default LiveSubject;
