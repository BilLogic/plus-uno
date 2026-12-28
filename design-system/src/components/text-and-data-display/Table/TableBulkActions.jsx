import React, { useState } from 'react';
import PropTypes from 'prop-types';
import Button from '@/components/buttons/Button';
import IconButton from '@/components/buttons/IconButton';
import DropdownMenu from '@/components/buttons/DropdownMenu';
import { ButtonItem } from '@/lib/menu';

/** How many bulk actions show as buttons before the rest move to the overflow menu. */
const VISIBLE_ACTIONS = 3;

/**
 * `_Table bulk actions`. What the Dynamic table's head row holds while rows
 * are selected: "N selected", then up to three actions with an overflow menu
 * for the rest, all at the start. `DynamicTable` draws it from its
 * `bulkActions`; there is no Clear, since the checkboxes clear the selection.
 * The table announces the count, so this text is not read twice.
 */
const TableBulkActions = ({ count, allRowsAction, actions = [], disabled = false, className = '', ...props }) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    // An open menu closes once its actions have to wait.
    if (disabled && isMenuOpen) setIsMenuOpen(false);
    const shown = actions.slice(0, VISIBLE_ACTIONS);
    const overflow = actions.slice(VISIBLE_ACTIONS);
    return (
        <div className={['plus-table-bulk-actions', className].filter(Boolean).join(' ')} {...props}>
            <span className="plus-table-bulk-actions__count">{`${count} selected`}</span>
            {allRowsAction && (
                // One button, so focus stays on it when its words change.
                <Button
                    text={allRowsAction.label}
                    appearance="link"
                    spacing="compact"
                    disabled={disabled}
                    focusableWhenDisabled
                    onClick={allRowsAction.onClick}
                />
            )}
            {shown.map((action) => (
                <Button
                    key={action.label}
                    ref={action.ref}
                    text={action.label}
                    appearance="subtle"
                    spacing="compact"
                    disabled={disabled}
                    focusableWhenDisabled
                    onClick={action.onClick}
                    data-agent-confirm={action['data-agent-confirm']}
                />
            ))}
            {overflow.length > 0 && (
                <DropdownMenu
                    trigger={<IconButton icon="ellipsis" label="More actions" spacing="compact" appearance="subtle" disabled={disabled} focusableWhenDisabled />}
                    open={isMenuOpen}
                    onOpenChange={setIsMenuOpen}
                    placement="bottom-end"
                >
                    {overflow.map((action) => (
                        <ButtonItem
                            key={action.label}
                            // The menu takes a moment to close, and its items wait at once.
                            onClick={disabled ? undefined : action.onClick}
                            data-agent-confirm={action['data-agent-confirm']}
                        >
                            {action.label}
                        </ButtonItem>
                    ))}
                </DropdownMenu>
            )}
        </div>
    );
};

TableBulkActions.propTypes = {
    /** How many rows are selected; read as "N selected". */
    count: PropTypes.number.isRequired,
    /** A `{ label, onClick }` that picks or clears the rows on every page; it sits after the count. */
    allRowsAction: PropTypes.shape({ label: PropTypes.string.isRequired, onClick: PropTypes.func.isRequired }),
    /** One `{ label, onClick }` per action, with `data-agent-confirm` when only a person may run it. The first three show; the rest go in the overflow menu. */
    actions: PropTypes.arrayOf(PropTypes.shape({
        label: PropTypes.string.isRequired,
        onClick: PropTypes.func,
        'data-agent-confirm': PropTypes.string,
    })),
    /** The rows are on their way, so no action can say what it acts on. */
    disabled: PropTypes.bool,
    className: PropTypes.string,
};

export default TableBulkActions;
