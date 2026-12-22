import React, { cloneElement, createContext, useContext, useRef } from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import {
    MenuCheckboxItem,
    MenuGroup as SdkMenuGroup,
    MenuGroupLabel,
    MenuItem,
    MenuRadioGroup,
    MenuRadioItem,
} from '@ui-sdk/react/menu';
import { mergeProps } from '@ui-sdk/react/primitive';
import ClippedTooltip from '../ClippedTooltip';
import { useAgentLayer } from '../agentLayer';
import './MenuGroup.scss';

/**
 * True inside a DropdownMenu. Every row is a ui-sdk menu item, which only works
 * inside a ui-sdk `MenuContent`; that menu owns the one tab stop, the arrow
 * keys and typing to jump to a row.
 */
const MenuRowsContext = createContext(false);

/** Wraps a DropdownMenu's rows. Internal. */
export const MenuRowsProvider = ({ children }) => (
    <MenuRowsContext.Provider value>{children}</MenuRowsContext.Provider>
);

MenuRowsProvider.propTypes = { children: PropTypes.node };

/** Rows only work inside a DropdownMenu, so one outside it says so by name. */
function useMenuOnly(name) {
    const inMenu = useContext(MenuRowsContext);
    if (!inMenu && process.env.NODE_ENV !== 'production') {
        throw new Error('[' + name + '] must be used inside a DropdownMenu.');
    }
}

/** The chosen value of a `Section` that is a radio group, so a radio row can report if it is chosen. */
const RadioValueContext = createContext(undefined);

/**
 * MenuGroup: the scrollable list a DropdownMenu's sections and rows sit in. It
 * draws the list and nothing else.
 */
export const MenuGroup = ({ spacing = 'default', maxHeight, minWidth, children }) => (
    <div className={clsx('plus-menu-group', 'plus-menu-group--' + spacing)} style={{ maxHeight, minWidth }}>
        {children}
    </div>
);

MenuGroup.propTypes = {
    /** `default` (32 rows) or `compact` (24), the row height. */
    spacing: PropTypes.oneOf(['default', 'compact']),
    maxHeight: PropTypes.string,
    minWidth: PropTypes.string,
    children: PropTypes.node,
};

/**
 * Section: a titled, optionally separated group of items inside a DropdownMenu.
 * With `value` and `onValueChange` it is a radio group for `RadioItem` rows.
 */
export const Section = ({ title, hasSeparator = false, className, children, value, onValueChange, ...props }) => {
    useMenuOnly('Section');
    const classes = clsx('plus-menu-section', hasSeparator && 'plus-menu-section--separated', className);
    const label = title && <MenuGroupLabel className="plus-menu-section-title">{title}</MenuGroupLabel>;

    if (value !== undefined || onValueChange) {
        return (
            <RadioValueContext.Provider value={value}>
                <MenuRadioGroup value={value ?? ''} onValueChange={onValueChange} className={classes} {...props}>
                    {label}
                    {children}
                </MenuRadioGroup>
            </RadioValueContext.Provider>
        );
    }
    return (
        <SdkMenuGroup className={classes} {...props}>
            {label}
            {children}
        </SdkMenuGroup>
    );
};

Section.propTypes = {
    title: PropTypes.node,
    /** Draws a divider above the section. */
    hasSeparator: PropTypes.bool,
    /** Makes the section a radio group: the value of the chosen `RadioItem`, kept by the caller. */
    value: PropTypes.string,
    /** Called with the next value, and ui-sdk's change details, when a `RadioItem` is chosen. */
    onValueChange: PropTypes.func,
    className: PropTypes.string,
    children: PropTypes.node,
};

/** The row shared by every item. */
const ItemRow = ({ elemBefore, elemAfter, description, labelRef, children }) => (
    <>
        {elemBefore && <span className="plus-menu-item-icon plus-menu-item-icon--before">{elemBefore}</span>}
        <span className="plus-menu-item-content">
            <span ref={labelRef} className="plus-menu-item-label">{children}</span>
            {description && <span className="plus-menu-item-description">{description}</span>}
        </span>
        {elemAfter && <span className="plus-menu-item-icon plus-menu-item-icon--after">{elemAfter}</span>}
    </>
);

ItemRow.propTypes = {
    elemBefore: PropTypes.node,
    elemAfter: PropTypes.node,
    description: PropTypes.node,
    labelRef: PropTypes.oneOfType([PropTypes.func, PropTypes.shape({ current: PropTypes.any })]),
    children: PropTypes.node,
};

/**
 * A label that does not fit ends in an ellipsis, and its full text opens in a
 * Tooltip on hover and focus, only while it is clipped. Only a string label can
 * be shown that way.
 */
const ItemTooltip = ({ label, children }) => (
    <ClippedTooltip text={typeof label === 'string' ? label : ''} placement="right">
        {({ measureRef, truncated }) => children(measureRef, truncated)}
    </ClippedTooltip>
);

ItemTooltip.propTypes = {
    label: PropTypes.node,
    children: PropTypes.func.isRequired,
};

/**
 * Gives a row its agent layer. The Tooltip around a row clones its handlers and
 * ref onto this component, which passes them on to the row's element.
 */
const AgentRow = ({ element, state, ...passed }) => {
    const nodeRef = useRef(null);
    return useAgentLayer({
        name: 'menu-item',
        state,
        // Not `press`: ui-sdk keeps that name for its own press of a button by its text.
        actions: { choose: () => nodeRef.current?.click() },
    }, cloneElement(element, mergeProps(passed, element.props, { ref: nodeRef })));
};

AgentRow.propTypes = {
    element: PropTypes.element.isRequired,
    state: PropTypes.object.isRequired,
};

const PARTS = { item: MenuItem, checkbox: MenuCheckboxItem, radio: MenuRadioItem };

/**
 * Every row: one ui-sdk item part with the row's markup
 * and the tooltip for a clipped label.
 */
const SdkRow = ({
    part = 'item', agentState, render, label, elemBefore, elemAfter, description, partProps, children,
}) => (
    <ItemTooltip label={label}>
        {(labelRef) => {
            const Part = PARTS[part];
            const element = (
                <Part {...partProps} render={render}>
                    <ItemRow elemBefore={elemBefore} elemAfter={elemAfter} description={description} labelRef={labelRef}>{children}</ItemRow>
                </Part>
            );
            return agentState ? <AgentRow element={element} state={agentState} /> : element;
        }}
    </ItemTooltip>
);

SdkRow.propTypes = {
    part: PropTypes.oneOf(['item', 'checkbox', 'radio']),
    agentState: PropTypes.object,
    render: PropTypes.oneOfType([PropTypes.func, PropTypes.element]),
    label: PropTypes.node,
    elemBefore: PropTypes.node,
    elemAfter: PropTypes.node,
    description: PropTypes.node,
    partProps: PropTypes.object,
    children: PropTypes.node,
};

/**
 * What every row takes from the caller's props: `disabled`,
 * `closeOnSelect` (and `data-keep-open`), and an onClick a disabled row never runs.
 */
function resolveRow(name, props) {
    const { disabled, onClick, closeOnSelect, ...rest } = props;
    const keepOpen = rest['data-keep-open'];
    delete rest['data-keep-open'];
    const keepsOpen = keepOpen === true || keepOpen === 'true';
    return {
        disabled: Boolean(disabled),
        close: closeOnSelect !== undefined ? closeOnSelect : (keepsOpen ? false : undefined),
        keepOpen,
        onClick: disabled ? undefined : onClick,
        rest,
    };
}

const selectedState = (isSelected, disabled) => (
    typeof isSelected === 'boolean' ? { selected: isSelected, disabled } : undefined
);

/** The props every ui-sdk row part gets. */
const partPropsOf = (row, extra) => ({
    disabled: row.disabled,
    closeOnSelect: row.close,
    onClick: row.onClick,
    'data-keep-open': row.keepOpen,
    ...extra,
    ...row.rest,
});

/** ButtonItem: a menu row that performs an action. */
export const ButtonItem = (props) => {
    useMenuOnly('ButtonItem');
    const {
        elemBefore, elemAfter, description, isSelected, testId, className, children, ...others
    } = props;
    const row = resolveRow('ButtonItem', others);
    const { disabled } = row;
    const classes = clsx('plus-menu-item', isSelected && 'plus-menu-item--selected', className);

    return (
        <SdkRow
            label={children}
            elemBefore={elemBefore}
            elemAfter={elemAfter}
            description={description}
            agentState={selectedState(isSelected, disabled)}
            partProps={partPropsOf(row, {
                'aria-current': isSelected || undefined,
                'data-testid': testId,
                className: classes,
            })}
        >
            {children}
        </SdkRow>
    );
};

const rowPropTypes = {
    elemBefore: PropTypes.node,
    elemAfter: PropTypes.node,
    description: PropTypes.node,
    /** Draws the row as the current one and sets `aria-current`. */
    isSelected: PropTypes.bool,
    disabled: PropTypes.bool,
    /** Pass `false` to keep the menu open when the row is chosen. */
    closeOnSelect: PropTypes.bool,
    onClick: PropTypes.func,
    testId: PropTypes.string,
    className: PropTypes.string,
    children: PropTypes.node,
};

ButtonItem.propTypes = rowPropTypes;

/** LinkItem: a menu row that navigates. */
export const LinkItem = (props) => {
    useMenuOnly('LinkItem');
    const {
        href, elemBefore, elemAfter, description, isSelected, testId, className, children, ...others
    } = props;
    const row = resolveRow('LinkItem', others);
    const { disabled } = row;
    const classes = clsx(
        'plus-menu-item',
        isSelected && 'plus-menu-item--selected',
        disabled && 'plus-menu-item--disabled',
        className,
    );

    return (
        <SdkRow
            label={children}
            elemBefore={elemBefore}
            elemAfter={elemAfter}
            description={description}
            agentState={selectedState(isSelected, disabled)}
            render={(sdkProps) => <a {...sdkProps} href={disabled ? undefined : href} />}
            partProps={partPropsOf(row, {
                'aria-current': isSelected || undefined,
                'data-testid': testId,
                className: classes,
            })}
        >
            {children}
        </SdkRow>
    );
};

LinkItem.propTypes = { ...rowPropTypes, href: PropTypes.string.isRequired };

/** CustomItem: a menu row rendered through a caller's own component, for a row that isn't a button or a link. */
export const CustomItem = (props) => {
    useMenuOnly('CustomItem');
    const {
        component: Component, elemBefore, elemAfter, description, isSelected, testId, className, children, ...others
    } = props;
    const row = resolveRow('CustomItem', others);
    const { disabled } = row;
    const classes = clsx(
        'plus-menu-item',
        isSelected && 'plus-menu-item--selected',
        disabled && 'plus-menu-item--disabled',
        className,
    );

    // Without a component the row only says its words: it keeps the menu
    // open and has no pointer cursor or hover step, as it has none today.
    const plain = !Component;
    const partProps = partPropsOf(row, {
        'aria-current': isSelected || undefined,
        'data-testid': testId,
        className: classes,
    });
    if (plain) partProps.closeOnSelect = false;
    return (
        <SdkRow
            label={children}
            elemBefore={elemBefore}
            elemAfter={elemAfter}
            description={description}
            agentState={selectedState(isSelected, disabled)}
            render={Component ? (sdkProps) => <Component {...sdkProps} /> : undefined}
            partProps={partProps}
        >
            {children}
        </SdkRow>
    );
};

CustomItem.propTypes = {
    ...rowPropTypes,
    /** The element or component the row renders as. */
    component: PropTypes.elementType,
};

/** CheckboxItem: a menu row that ticks and unticks an option. It stays open when chosen. */
export const CheckboxItem = (props) => {
    useMenuOnly('CheckboxItem');
    const {
        checked = false, onCheckedChange, elemBefore, elemAfter, description, isSelected, testId, className, children, ...others
    } = props;
    const row = resolveRow('CheckboxItem', others);
    return (
        <SdkRow
            part="checkbox"
            label={children}
            elemBefore={elemBefore}
            elemAfter={elemAfter}
            description={description}
            agentState={{ checked, disabled: row.disabled }}
            partProps={partPropsOf(row, {
                checked,
                onCheckedChange,
                'data-testid': testId,
                className: clsx('plus-menu-item', isSelected && 'plus-menu-item--selected', className),
            })}
        >
            {children}
        </SdkRow>
    );
};

CheckboxItem.propTypes = {
    ...rowPropTypes,
    /** Whether the option is ticked, kept by the caller. */
    checked: PropTypes.bool,
    /** Called with the next checked state and ui-sdk's change details. */
    onCheckedChange: PropTypes.func,
};

/** RadioItem: a menu row that picks one value of its `Section`. */
export const RadioItem = (props) => {
    useMenuOnly('RadioItem');
    const groupValue = useContext(RadioValueContext);
    const {
        value, elemBefore, elemAfter, description, isSelected, testId, className, children, ...others
    } = props;
    const row = resolveRow('RadioItem', others);
    return (
        <SdkRow
            part="radio"
            label={children}
            elemBefore={elemBefore}
            elemAfter={elemAfter}
            description={description}
            agentState={{ checked: groupValue !== undefined && groupValue === value, disabled: row.disabled }}
            partProps={partPropsOf(row, {
                value,
                'data-testid': testId,
                className: clsx('plus-menu-item', isSelected && 'plus-menu-item--selected', className),
            })}
        >
            {children}
        </SdkRow>
    );
};

RadioItem.propTypes = {
    ...rowPropTypes,
    /** The value this row picks in its `Section`. */
    value: PropTypes.string.isRequired,
};

export default MenuGroup;
