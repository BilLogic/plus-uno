import React from 'react';
import PropTypes from 'prop-types';

import { ListRow, RowAction, RowLink, StatusTag } from '@/components';
import './ToDoRows.scss';

/**
 * One To do line. With `href` the row opens; `word` is what it asks of the
 * person, and `label` the full sentence a screen reader and an agent get. Only
 * what is due within the hour, or overdue, takes a color (`dueTone`).
 */
const ToDoRow = ({ mark, title, href, onOpen, fact, due, dueTone, word, label, onWord, confirm, isQuiet = false, linkRef, ...props }) => (
    <ListRow as="li" role="listitem" className="plus-todo-row" {...props}>
        <span className="plus-todo-row__mark">{mark}</span>
        <span className="plus-todo-row__title" style={isQuiet ? { color: 'var(--ds-text-subtle)', fontWeight: 'var(--type-weight-regular)' } : undefined}>
            {href ? <RowLink ref={linkRef} href={href} onOpen={onOpen}>{title}</RowLink> : title}
        </span>
        <span className="plus-todo-row__fact">{fact}</span>
        <span className="plus-todo-row__due">
            {dueTone && due ? <StatusTag appearance={dueTone}>{due}</StatusTag> : due}
        </span>
        <span className="plus-todo-row__word">
            {word && <RowAction word={word} label={label} onClick={onWord} data-agent-confirm={confirm} />}
        </span>
    </ListRow>
);

ToDoRow.propTypes = {
    /** The row's link, for moving focus back to it. */
    linkRef: PropTypes.func,
    mark: PropTypes.node,
    title: PropTypes.string.isRequired,
    href: PropTypes.string,
    onOpen: PropTypes.func,
    fact: PropTypes.node,
    due: PropTypes.string,
    dueTone: PropTypes.oneOf(['warning', 'danger']),
    word: PropTypes.string,
    label: PropTypes.string,
    onWord: PropTypes.func,
    confirm: PropTypes.string,
    /** A done row: quiet, and nothing asked. */
    isQuiet: PropTypes.bool,
};

export default ToDoRow;
