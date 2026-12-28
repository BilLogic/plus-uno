import React, { useId } from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import Button from '@/components/buttons/Button';
import Tooltip from '@/components/messaging/Tooltip';
import { ClippedTooltip } from '@/lib/ClippedTooltip';
import { devWarn } from '@/lib/devWarn';
import { isSelectingText, openRow } from './rowPress';
import './RowParts.scss';

const warn = devWarn('RowAction');

/** The width of a column that holds a `RowAction`: the word's box and the cell's own padding. */
export const ROW_ACTION_WIDTH = 'calc(var(--table-row-action-width) + 2 * var(--table-pad-x-cell))';

/** The same for a `RowAction` with a `menu`: the narrow word, the menu beside it, and the cell's own padding. */
export const ROW_ACTION_MENU_WIDTH = 'calc(var(--table-row-action-width-narrow) + var(--control-sm) + 2 * var(--table-pad-x-cell))';

const ROW_ACTION_WIDTHS = ['default', 'narrow', 'fill'];

/**
 * The name of a row that opens, as its one link. The row around it hands its
 * own presses to this link, so a screen reader and the Tab key meet the row
 * once. A `DynamicTable` row with `href` draws it by itself; use it directly
 * only inside a `ListRow`.
 */
export const RowLink = ({ href, onOpen, children, className, ref, ...props }) => {
    const open = (event) => {
        if (isSelectingText(event, event.currentTarget)) {
            event.preventDefault();
            return undefined;
        }
        // With a key held the browser opens the link itself, in a tab or a window.
        if (!onOpen || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return undefined;
        event.preventDefault();
        return onOpen(event);
    };
    const readable = typeof children === 'string' || typeof children === 'number';
    return (
        <ClippedTooltip text={readable ? String(children) : ''}>
            {({ measureRef }) => (
                <Button
                    // The tooltip measures the link, and a caller may hold it too.
                    ref={(node) => {
                        measureRef.current = node;
                        if (typeof ref === 'function') ref(node);
                        else if (ref) ref.current = node;
                    }}
                    appearance="link"
                    href={href}
                    onClick={open}
                    // A link is dragged by default, which would stop its text from being selected.
                    draggable={false}
                    data-row-link=""
                    className={clsx('plus-row-link', className)}
                    {...props}
                >
                    {children}
                </Button>
            )}
        </ClippedTooltip>
    );
};

RowLink.propTypes = {
    /** The link itself, for moving focus back to the row. */
    ref: PropTypes.oneOfType([PropTypes.func, PropTypes.object]),
    /** Where the row goes. It makes the name a real link, so it opens in a new tab too. */
    href: PropTypes.string.isRequired,
    /** Opens the row in place. Without it the browser follows `href`. */
    onOpen: PropTypes.func,
    /** The row's name. */
    children: PropTypes.node.isRequired,
    className: PropTypes.string,
};

/**
 * What a row asks of the person: one short word, only while it is their turn,
 * and a "…" menu for anything else. The word starts at the same place on every
 * row, and its box appears around it while the row is pointed at, so nothing
 * moves. With neither a `word` nor a `menu` it draws nothing.
 */
export const RowAction = ({
    word,
    label,
    onClick,
    tip,
    menu,
    width = 'default',
    className,
    ...props
}) => {
    if (word && !label?.toLowerCase().includes(word.toLowerCase())) {
        warn(`the label "${label ?? ''}" leaves out the word people see, "${word}". Someone who says the word aloud could not press it.`);
    }
    const tipId = useId();
    if (!word && !menu) return null;
    const button = word && (
        <Button
            appearance="link"
            spacing="compact"
            text={word}
            aria-label={label}
            aria-describedby={tip ? tipId : undefined}
            onClick={onClick}
            className="plus-row-action__word"
            {...props}
        />
    );
    return (
        <span className={clsx('plus-row-action', `plus-row-action--${width}`, className)}>
            {tip && word ? <Tooltip text={tip}>{button}</Tooltip> : button}
            {tip && word && <span id={tipId} className="visually-hidden">{tip}</span>}
            {menu && <span className="plus-row-action__menu">{menu}</span>}
        </span>
    );
};

RowAction.propTypes = {
    /** One verb, such as "Write" or "Sign up". Leave it out on a row that needs nothing from this person. */
    word: PropTypes.string,
    /** The full sentence a screen reader and an agent get, with the word in it: "Report what happened for Mon, Nov 9". Required with `word`. */
    label: PropTypes.string,
    /** Called when the word is pressed. It never opens the row too. */
    onClick: PropTypes.func,
    /** Where the word leads or when it opens, shown on hover and focus and read as its description. */
    tip: PropTypes.string,
    /** The row's other actions: a `DropdownMenu` whose trigger is a compact, subtle `ellipsis` `IconButton`. It sits at the row's end whether or not the row has a word. */
    menu: PropTypes.node,
    /** The word's box: `default` is 80 wide, `narrow` 64, for a word beside a menu, and `fill` the whole cell, for words that share a column with a field. */
    width: PropTypes.oneOf(ROW_ACTION_WIDTHS),
    className: PropTypes.string,
};

/**
 * A row in a list, outside a table, that opens the way a table row does. It
 * holds one `RowLink`, and a `RowAction` when it is the person's turn. The
 * press is the row's own, so it takes no `onClick`: `RowLink` has `onOpen`.
 */
export const ListRow = ({ as: Element = 'div', className, children, ...props }) => (
    <Element className={clsx('plus-list-row', className)} {...props} onClick={openRow}>
        {children}
    </Element>
);

ListRow.propTypes = {
    /** The element to draw, such as `li` in a list. */
    as: PropTypes.elementType,
    className: PropTypes.string,
    children: PropTypes.node,
};
