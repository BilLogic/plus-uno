import React, { useCallback, useLayoutEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { ClippedTooltip } from '@/lib/ClippedTooltip';
import { useDisabled } from '@/lib/disabled';
import VisuallyHidden from '@/components/utilities/VisuallyHidden';
import { alignName } from './TableParts';
import Icon from '../../images-and-icons/Icon';
import './Table.scss';

const classes = (...names) => names.filter(Boolean).join(' ');

/** What a press asks for next: ascending, then descending, then no sort. */
const NEXT_SORT = { none: 'ascending', ascending: 'descending', descending: 'none' };

/** Per sort state: the glyph, what a screen reader hears, and the sort button's tooltip. */
const SORTS = {
    none: { glyph: 'sort', state: 'not sorted', action: 'Remove sort' },
    ascending: { glyph: 'sort-up', state: 'sorted ascending', action: 'Sort ascending' },
    descending: { glyph: 'sort-down', state: 'sorted descending', action: 'Sort descending' },
};

/**
 * `_Table head cell`. A column header: a label, an optional type icon, and
 * when `isSortable` a real button that follows the WAI-ARIA sortable table
 * pattern (`aria-sort` on the `th`, the button inside it).
 *
 * - `label`: the column name. Required, since it names the column for
 *   assistive technology even when `isIconOnlyHeader` hides it.
 * - `shortLabel`: a shorter label drawn in place of `label`. `label` stays the
 *   full name: it is the accessible name, and the tooltip always shows it
 *   (with the sort action on a sortable header), on hover and focus.
 * - `icon`: Font Awesome Free name for the column's data type, such as
 *   `calendar`. Drawn at the small icon size.
 * - `isSortable`: renders the sort button. `sort` is `none` | `ascending` |
 *   `descending`; the page owns it and gets the requested direction from
 *   `onSort`. The unsorted arrow shows on hover and focus; a sorted column
 *   keeps its arrow.
 * - `shouldTruncate`: a header always stays on one line and its column is never
 *   narrower than the label and sort icon. Turn this on to let the column be
 *   narrower than its label: it ends in an ellipsis, with a tooltip holding the
 *   full label while it is clipped. Pass `width` (or fix the column elsewhere)
 *   so there is a width to clip against.
 * - `align`: `text` | `number` | `icon`
 * - `isIconOnlyHeader`: draws the icon alone; the label rides in
 *   VisuallyHidden.
 *
 * Header links and buttons other than the sort button are not allowed.
 */
const HeadCell = ({
    label,
    shortLabel,
    icon,
    isSortable = false,
    sort = 'none',
    onSort,
    shouldTruncate = false,
    align = 'text',
    width,
    isIconOnlyHeader = false,
    disabled = false,
    resizeHandle,
    className = '',
    style,
    ...props
}) => {
    const [isDisabled, groupRef] = useDisabled(disabled);
    // Under a plain `<fieldset disabled>`, `useDisabled` reads the DOM on commit;
    // wait for that layout check before binding a sort button's tooltip trigger.
    const [mounted, setMounted] = useState(false);
    useLayoutEffect(() => { setMounted(true); }, []);
    const { ref: forwardedRef, ...thProps } = props;
    const setThRef = useCallback((el) => {
        groupRef(el);
        if (typeof forwardedRef === 'function') forwardedRef(el);
        else if (forwardedRef) forwardedRef.current = el;
    }, [groupRef, forwardedRef]);

    const sortState = SORTS[sort] ? sort : 'none';
    const showLabel = !isIconOnlyHeader;
    const truncate = shouldTruncate && showLabel;

    const cellStyle = {
        width,
        // A clipped label needs a width to clip against.
        maxWidth: truncate ? width : undefined,
        ...style,
    };

    const typeIcon = icon ? (
        <Icon name={icon} className="plus-table-head-cell-type" />
    ) : null;

    const cellClass = classes(
        'plus-table-head-cell',
        `plus-table-cell--align-${alignName(align)}`,
        truncate && 'plus-table-head-cell--truncate',
        isSortable && 'plus-table-head-cell--sortable',
        className
    );

    // The tooltip goes on whatever takes focus: the sort button, or, on a
    // header with nothing to press, the label's own box while it is clipped or short.
    const action = SORTS[NEXT_SORT[sortState]].action;
    const hasShortLabel = Boolean(shortLabel) && showLabel;
    const fullText = isSortable ? `${label}. ${action}` : label;
    // A short label always has more to say; a full one that fits leaves the sort button its action.
    const actionText = isSortable ? action : undefined;
    const textWhenFits = hasShortLabel ? fullText : actionText;
    // Only a disabled sort button drops its tooltip; a non-sortable header has no button and keeps its toggletip.
    const tooltipOn = !isSortable || (!isDisabled && mounted);

    const inner = (
        <ClippedTooltip
            text={tooltipOn && (truncate || hasShortLabel) ? fullText : ''}
            textWhenFits={tooltipOn ? textWhenFits : undefined}
            deps={[truncate, tooltipOn]}
            plainText={!isSortable}
        >
            {({ measureRef }) => {
                const body = (
                    <>
                        {typeIcon}
                        {showLabel ? (
                            <>
                                <span
                                    aria-hidden={hasShortLabel ? 'true' : undefined}
                                    ref={measureRef}
                                    className={classes('plus-table-head-cell-label', truncate && 'plus-table-head-cell-label--truncate')}
                                >
                                    {hasShortLabel ? shortLabel : label}
                                </span>
                                {hasShortLabel && <VisuallyHidden>{label}</VisuallyHidden>}
                            </>
                        ) : (
                            <VisuallyHidden>{label}</VisuallyHidden>
                        )}
                        {isSortable && (
                            <>
                                <Icon name={SORTS[sortState].glyph} className="plus-table-head-cell-sort" />
                                <VisuallyHidden>{`, ${SORTS[sortState].state}`}</VisuallyHidden>
                            </>
                        )}
                    </>
                );
                if (isSortable) {
                    return (
                        <button
                            type="button"
                            disabled={isDisabled || undefined}
                            className={classes(
                                'plus-table-head-cell-button',
                                sortState !== 'none' && 'plus-table-head-cell-button--sorted'
                            )}
                            onClick={() => !isDisabled && onSort && onSort(NEXT_SORT[sortState])}
                        >
                            {body}
                        </button>
                    );
                }
                return (
                    <div className="plus-table-head-cell-inner">
                        {body}
                    </div>
                );
            }}
        </ClippedTooltip>
    );

    return (
        <th
            ref={setThRef}
            scope="col"
            className={cellClass}
            style={cellStyle}
            aria-sort={isSortable ? sortState : undefined}
            {...thProps}
        >
            {inner}
            {resizeHandle}
        </th>
    );
};

HeadCell.propTypes = {
    /** The column name. Read by assistive technology even when only the icon shows. */
    label: PropTypes.string.isRequired,
    /** Font Awesome Free name for the column's data type, such as `calendar`. */
    icon: PropTypes.string,
    /** Renders the sort button and sets `aria-sort` on the header. */
    isSortable: PropTypes.bool,
    /** The column's current sort, owned by the page. */
    sort: PropTypes.oneOf(['none', 'ascending', 'descending']),
    /** Called with the direction a press asks for: `ascending`, `descending` or `none`. */
    onSort: PropTypes.func,
    /** A shorter label drawn in place of `label`; the full `label` stays the accessible name and the tooltip. */
    shortLabel: PropTypes.string,
    /** Let the column be narrower than its label: an ellipsis and a tooltip while clipped. Off by default: the column fits its label. */
    shouldTruncate: PropTypes.bool,
    /** `text`, `number` or `icon`; the older `left`, `right`, `center`, `start`, `end` still map. */
    align: PropTypes.oneOf(['text', 'number', 'icon', 'left', 'right', 'center', 'start', 'end']),
    /** Column width as a CSS length; the label clips against it. */
    width: PropTypes.string,
    /** Draw the icon alone and keep the label for screen readers. */
    isIconOnlyHeader: PropTypes.bool,
    /** Disables the header control and drops its tooltip. */
    disabled: PropTypes.bool,
    /** A node drawn after the content, on the column's end edge: the handle that resizes the column. */
    resizeHandle: PropTypes.node,
    className: PropTypes.string,
    style: PropTypes.object,
};

export default HeadCell;
