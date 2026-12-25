import React, { useLayoutEffect, useMemo, useRef } from 'react';
import PropTypes from 'prop-types';
import { RadioGroup as SdkRadioGroup } from '@ui-sdk/react/radio';
import { markOverflowEnd } from '@/lib/endFade';
import { ScrollRegion } from '@/lib/ScrollRegion';
import { isShownField } from '@/lib/shownField';
import Checkbox from '../Checkbox';
import Radio from '../Radio';
import useFieldId from '../useFieldId';
import './ChoiceGrid.scss';

/**
 * ChoiceGrid — the same question asked of several rows, as a table.
 * Each cell is the real Checkbox or Radio, named by its row and its column.
 */
const ChoiceGrid = ({
    id,
    name,
    type = 'radio', // 'radio' or 'checkbox'
    rows = [],
    columns = [],
    value, // { rowId: { columnId: boolean } } for checkbox, { rowId: columnId } for radio
    disabled = false,
    readOnly = false,
    /** Option-label font size in px (`12` · `14` · `16`), and the control width that goes with it (`10` · `12` · `12`). Unset keeps the default rendering. */
    size,
    onValueChange,
    className = '',
    style,
    ...props
}) => {

    // `null` is an empty value, as it is in every field.
    const values = value ?? {};

    const colMap = useMemo(() => {
        const map = new Map();
        for (const col of columns) {
            map.set(String(col.id), col.id);
        }
        return map;
    }, [columns]);

    const handleChange = (rowId, columnId, checked, details) => {
        if (disabled || readOnly) return;

        if (type === 'radio') {
            const nextValues = { ...values, [rowId]: columnId };
            onValueChange?.(nextValues, details);
        } else {
            /*
             * #325. Copy the ROW as well as the top level. A spread of
             * `value` shares its row objects, so writing into
             * `newValues[rowId]` wrote into the object the caller passed in
             * — the previous state and the next one were the same object
             * one level down, which defeats an identity comparison and
             * silently rewrites history for anything holding the old value.
             */
            const nextValues = {
                ...values,
                [rowId]: { ...(values[rowId] || {}), [columnId]: checked },
            };
            onValueChange?.(nextValues, details);
        }
    };

    const isChecked = (rowId, columnId) => {
        if (type === 'radio') {
            return values[rowId] === columnId;
        }
        return values[rowId]?.[columnId] === true;
    };

    const wrapperClasses = [
        'plus-choice-grid-wrapper',
        `plus-choice-grid-${type}`,
        disabled ? 'plus-choice-grid-disabled' : '',
        className,
    ].filter(Boolean).join(' ');

    /*
     * One base per grid. It used to fall back to the literal 'choice-grid', so
     * two grids without an id shared every cell id and, in radio mode, every
     * row's radio name: answering a row in one grid cleared it in the other.
     */
    const fieldId = useFieldId(id);
    const baseId = id || name || fieldId;
    // While the grid scrolls, the row labels stay and the choices move under them. The end fades
    // while more columns lie past it, as a scrolling Tabs strip does.
    const tableRef = useRef(null);
    useLayoutEffect(() => {
        const table = tableRef.current;
        const wrapper = table.parentElement;
        const corner = table.querySelector('.plus-choice-grid-row-header');
        const mark = () => {
            markOverflowEnd(wrapper);
            // The start fades beside the labels once choices lie under them.
            wrapper.toggleAttribute('data-overflow-start', wrapper.hasAttribute('data-labels-stay') && wrapper.scrollLeft > 1);
        };
        const measure = () => {
            const scrolls = wrapper.scrollWidth > wrapper.clientWidth;
            wrapper.toggleAttribute('data-scrolls', scrolls);
            // A choice reached with the keyboard stops this far in, clear of the labels.
            wrapper.style.setProperty('--_choice-grid-label-width', `${corner.offsetWidth}px`);
            // The labels stay only when a choice has room between them and the end, clear of the
            // fade on each side. Else they would cover choices for good, and scroll away instead.
            const fade = parseFloat(getComputedStyle(wrapper).scrollPaddingRight) || 0;
            const choice = table.querySelector('.plus-choice-grid-cell [role]')?.offsetWidth ?? 0;
            const room = wrapper.clientWidth - corner.offsetWidth - 2 * fade;
            wrapper.toggleAttribute('data-labels-stay', scrolls && room >= choice);
            mark();
        };
        measure();
        wrapper.addEventListener('scroll', mark, { passive: true });
        const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
        observer?.observe(wrapper);
        // A label that grows widens the table with it.
        observer?.observe(table);
        return () => {
            wrapper.removeEventListener('scroll', mark);
            observer?.disconnect();
        };
    }, []);

    // The browser leaves a choice that is already partly in view where it is, so a choice
    // focused by the keyboard is brought the rest of the way. A press moves nothing, and a
    // blocked submit scrolls to the choice itself.
    const reveal = ({ target }) => {
        if (isShownField(target)) return;
        if (tableRef.current.parentElement.hasAttribute('data-scrolls') && target.matches(':focus-visible')) {
            target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
    };

    const rowHeaderId = `${baseId}-row-header`;

    // While the columns run past the edge the area has a role and a name, as a
    // Table's does: it is the tab stop when the choices are disabled. A grid with
    // no name of its own is a group, because two regions may not share a name.
    const scrollingProps = props['aria-label'] || props['aria-labelledby']
        ? { role: 'region' }
        : { role: 'group', 'aria-label': 'Choice grid' };

    return (
        <ScrollRegion className={wrapperClasses} style={style} data-size={size} scrollingProps={scrollingProps} {...props}>
            <table ref={tableRef} className="plus-choice-grid-table" onFocus={reveal}>
                <thead>
                    <tr>
                        <th className="plus-choice-grid-row-header">
                            <span className="plus-choice-grid-visually-hidden" id={rowHeaderId}>Row</span>
                        </th>
                        {columns.map((column) => (
                            <th
                                key={column.id}
                                id={`${baseId}-col-${column.id}`}
                                className="plus-choice-grid-column-header"
                            >
                                {column.label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => {
                        const rowLabelId = `${baseId}-row-${row.id}-label`;

                        const cells = columns.map((column) => {
                            const checked = isChecked(row.id, column.id);
                            const inputId = `${baseId}-${row.id}-${column.id}`;
                            const inputName = type === 'radio' ? `${baseId}-${row.id}` : inputId;
                            const columnHeaderId = `${baseId}-col-${column.id}`;
                            const Control = type === 'radio' ? Radio : Checkbox;

                            return (
                                <td key={column.id} className="plus-choice-grid-cell">
                                    <Control
                                        id={inputId}
                                        name={inputName}
                                        value={column.id}
                                        grouped={type === 'radio' ? true : undefined}
                                        checked={type === 'radio' ? undefined : checked}
                                        disabled={disabled}
                                        readOnly={readOnly}
                                        className="plus-choice-grid-control"
                                        aria-labelledby={`${rowLabelId} ${columnHeaderId}`}
                                        onCheckedChange={type === 'radio' ? undefined : (nextChecked, details) => handleChange(
                                            row.id,
                                            column.id,
                                            nextChecked,
                                            details,
                                        )}
                                    />
                                </td>
                            );
                        });

                        const rowLabelCell = (
                            <td id={rowLabelId} className="plus-choice-grid-row-label">
                                <span className="plus-choice-grid-row-text">{row.label}</span>
                            </td>
                        );

                        // A radio row shares one real ui-sdk RadioGroup, rendered
                        // as the `<tr>` itself (`render`) — ui-sdk's roving
                        // tabindex needs one real ancestor to coordinate across,
                        // which a `<td>`-per-cell row cannot give it any other
                        // way without breaking valid table markup. A checkbox
                        // row keeps independent checkboxes.
                        if (type === 'radio') {
                            const rowValue = values[row.id];
                            return (
                                <SdkRadioGroup
                                    key={row.id}
                                    name={`${baseId}-${row.id}`}
                                    value={rowValue !== undefined && rowValue !== null ? String(rowValue) : null}
                                    onValueChange={(colStr, details) => handleChange(
                                        row.id,
                                        colMap.get(colStr) ?? colStr,
                                        true,
                                        details,
                                    )}
                                    disabled={disabled}
                                    readOnly={readOnly}
                                    aria-labelledby={rowLabelId}
                                    render={<tr className="plus-choice-grid-row" />}
                                >
                                    {rowLabelCell}
                                    {cells}
                                </SdkRadioGroup>
                            );
                        }

                        return (
                            <tr key={row.id} className="plus-choice-grid-row">
                                {rowLabelCell}
                                {cells}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </ScrollRegion>
    );
};

ChoiceGrid.propTypes = {
    id: PropTypes.string,
    name: PropTypes.string,
    /** `radio` (default) lets one column be chosen per row; `checkbox` lets any number of columns be chosen per row. */
    type: PropTypes.oneOf(['radio', 'checkbox']),
    rows: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
        label: PropTypes.node.isRequired,
    })).isRequired,
    columns: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
        label: PropTypes.node.isRequired,
    })).isRequired,
    /** Radio: `{ rowId: columnId }`. Checkbox: `{ rowId: { columnId: boolean } }`. */
    value: PropTypes.object,
    /** Disables every control in the grid. */
    disabled: PropTypes.bool,
    /** Shown and focusable, not changeable. */
    readOnly: PropTypes.bool,
    /** Option-label font size in px, and the control width that goes with it. Unset keeps the default rendering. */
    size: PropTypes.oneOf([12, 14, 16]),
    /** Called with `(nextValues, details)` when any cell changes. */
    onValueChange: PropTypes.func,
    className: PropTypes.string,
    style: PropTypes.object,
};

export default ChoiceGrid;
