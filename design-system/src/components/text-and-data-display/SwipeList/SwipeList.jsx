import React, { useMemo, useRef } from 'react';
import PropTypes from 'prop-types';
import { usePart, usePrimitive } from '@ui-sdk/react/primitive';
import Button from '@/components/buttons/Button';
import { useDisabled } from '@/lib/disabled';
import { useFocusRecovery } from '@/lib/useFocusRecovery';
import { swipeList } from './swipeListBehavior';
import './SwipeList.scss';

const SIDES = ['start', 'end'];

const Content = ({ value, children }) => usePart(swipeList, 'content', { value }, {
    className: 'plus-swipe-list__content', render: <div />, children,
});

Content.propTypes = { value: PropTypes.string.isRequired, children: PropTypes.node };

const Actions = ({ row, side, children }) => usePart(swipeList, 'actions', { value: `${side}:${row}`, row, side }, {
    className: `plus-swipe-list__actions plus-swipe-list__actions--${side}`, render: <div />, children,
});

Actions.propTypes = { row: PropTypes.string.isRequired, side: PropTypes.oneOf(SIDES).isRequired, children: PropTypes.node };

const Row = ({ value, children }) => usePart(swipeList, 'row', { value }, {
    className: 'plus-swipe-list__row', render: <li />, children,
});

Row.propTypes = { value: PropTypes.string.isRequired, children: PropTypes.node };

/**
 * SwipeList: rows with actions behind them, shown by swiping a row or with the arrow keys.
 */
const SwipeList = ({
    label,
    items,
    startActions = [],
    endActions = [],
    onAction,
    disabled: disabledProp = false,
    className = '',
    ...props
}) => {
    const [disabled, groupRef] = useDisabled(disabledProp);
    const sides = { start: startActions, end: endActions };
    const labels = useMemo(() => Object.fromEntries(items.map((item) => [item.id, item.label])), [items]);

    const handle = usePrimitive(swipeList, {
        labels,
        choices: [...startActions, ...endActions].map((action) => action.id),
        disabled,
        onAction,
    });
    const { api } = handle;

    // A row that an action takes away hands focus to the next row, not to its
    // action, so that a second press of Enter does not run on another row.
    const listRef = useRef(null);
    useFocusRecovery(listRef, { items: '.plus-swipe-list__row', onto: (row) => row });

    const list = usePart(handle, 'root', {}, {
        ref: groupRef,
        className: 'plus-swipe-list__list',
        'aria-label': label,
        render: <ul />,
        children: items.map((item) => (
            <Row key={item.id} value={item.id}>
                {SIDES.filter((side) => sides[side].length > 0).map((side) => (
                    <Actions key={side} row={item.id} side={side}>
                        {sides[side].map((action) => (
                            <Button
                                key={action.id}
                                appearance={action.appearance ?? 'default'}
                                disabled={disabled}
                                aria-label={`${action.label}, ${item.label}`}
                                onClick={() => api.run(item.id, action.id)}
                            >
                                {action.label}
                            </Button>
                        ))}
                    </Actions>
                ))}
                <Content value={item.id}>
                    <span className="plus-swipe-list__label">{item.label}</span>
                    {item.description && <span className="plus-swipe-list__description">{item.description}</span>}
                </Content>
            </Row>
        )),
    });

    return (
        <div ref={listRef} className={['plus-swipe-list', className].filter(Boolean).join(' ')} {...props}>
            {list}
        </div>
    );
};

const actionShape = PropTypes.shape({
    /** Unique string of the action. */
    id: PropTypes.string.isRequired,
    /** Text of its button. */
    label: PropTypes.string.isRequired,
    /** `default`, `primary` or `danger`. */
    appearance: PropTypes.oneOf(['default', 'primary', 'danger']),
});

SwipeList.propTypes = {
    /** Accessible name of the list. */
    label: PropTypes.string.isRequired,
    /** The rows. */
    items: PropTypes.arrayOf(PropTypes.shape({
        /** Unique string of the row. */
        id: PropTypes.string.isRequired,
        /** Name of the row. */
        label: PropTypes.string.isRequired,
        /** A short second line. */
        description: PropTypes.string,
    })).isRequired,
    /** Actions at the start of each row. */
    startActions: PropTypes.arrayOf(actionShape),
    /** Actions at the end of each row. */
    endActions: PropTypes.arrayOf(actionShape),
    /** Called with `(rowId, actionId)` when an action is pressed. */
    onAction: PropTypes.func,
    /** No row opens and no action runs. */
    disabled: PropTypes.bool,
    /** Additional class name on the wrapper. */
    className: PropTypes.string,
};

export default SwipeList;
