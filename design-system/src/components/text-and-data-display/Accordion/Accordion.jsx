import { HeightPanel } from '@/lib/heightMotion';
import React from 'react';
import PropTypes from 'prop-types';
import Icon from '../../images-and-icons/Icon';
import {
    Accordion as SdkAccordion,
    AccordionHeader as SdkAccordionHeader,
    AccordionItem as SdkAccordionItem,
    AccordionPanel as SdkAccordionPanel,
    AccordionTrigger as SdkAccordionTrigger,
} from '@ui-sdk/react/accordion';
import { headingTag, useHeadingLevel } from '@/lib/headingLevel';
import { holdInPlace } from '@/lib/holdInPlace';
import './Accordion.scss';

// ui-sdk's `value` is always an array of string item keys; the public API
// keeps the single-key-or-array shape, and `null` means nothing open (`[]`).
const toValueArray = (key) => {
    if (key === undefined) return undefined;
    if (key === null) return [];
    return Array.isArray(key) ? key.map(String) : [String(key)];
};

/** Accordion: stacked headings that each open to show their content. Closing a section keeps what was typed or picked in it. */
const Accordion = ({
    // Content
    items = [],
    children,
    defaultValue,
    value,

    // Design
    appearance = 'separated',
    flush = false,

    // Behavior
    multiple = false,
    onValueChange,

    // Accessibility
    label,

    // Development
    className = '',
    id,
    ...props
}) => {
    // Named, the items are one group for a person and an agent alike; unnamed, a plain box.
    const named = Boolean(label || props['aria-label'] || props['aria-labelledby']);
    const accordionClasses = [
        'plus-accordion',
        // `flush` is the grouped look with the outer box dropped.
        flush ? 'plus-accordion--flush' : `plus-accordion--${appearance}`,
        className
    ].filter(Boolean).join(' ');

    // Map ui-sdk string values back to the caller's original keys (e.g. numbers).
    const keyMap = new Map();
    if (children) {
        React.Children.forEach(children, (child) => {
            if (!React.isValidElement(child)) return;
            const rawKey = child.props.value;
            if (rawKey !== undefined && rawKey !== null) {
                keyMap.set(String(rawKey), rawKey);
            }
        });
    } else {
        items.forEach((item, index) => {
            const rawKey = item.value !== undefined ? item.value : String(index);
            keyMap.set(String(rawKey), rawKey);
        });
    }

    const renderItems = () => {
        if (children) return children;

        return items.map((item, index) => {
            const rawKey = item.value !== undefined ? item.value : String(index);
            return (
                <AccordionItem
                    key={String(rawKey)}
                    value={rawKey}
                    header={item.header}
                    summary={item.summary}
                    elemBefore={item.elemBefore}
                    disabled={item.disabled}
                >
                    {item.body}
                </AccordionItem>
            );
        });
    };

    const handleValueChange = (nextValues, details) => {
        if (!onValueChange) return;
        const mappedList = nextValues.map((k) => (keyMap.has(k) ? keyMap.get(k) : k));
        const mapped = multiple ? mappedList : (mappedList[0] ?? null);
        onValueChange(mapped, details);
    };

    return (
        <SdkAccordion
            id={id}
            defaultValue={toValueArray(defaultValue)}
            value={toValueArray(value)}
            onValueChange={handleValueChange}
            multiple={multiple}
            className={accordionClasses}
            role={named ? 'group' : undefined}
            aria-label={props['aria-labelledby'] ? undefined : label}
            {...props}
        >
            {renderItems()}
        </SdkAccordion>
    );
};

/**
 * AccordionItem Component
 * Individual collapsible section within an Accordion.
 */
const AccordionItem = ({
    value,
    header,
    summary,
    elemBefore,
    children,
    disabled = false,
    className = '',
    ...props
}) => {
    // The header's heading is one level below the section the accordion sits in.
    const Heading = headingTag(useHeadingLevel() + 1);
    const itemClasses = [
        'plus-accordion-item',
        disabled ? 'plus-accordion-item--disabled' : '',
        elemBefore ? 'plus-accordion-item--has-elem' : '',
        className
    ].filter(Boolean).join(' ');

    return (
        <SdkAccordionItem
            value={value !== undefined && value !== null ? String(value) : undefined}
            disabled={disabled}
            className={itemClasses}
            {...props}
        >
            <SdkAccordionHeader
                render={<Heading className="plus-accordion-header" />}
            >
                <SdkAccordionTrigger
                    className="plus-accordion-trigger"
                    // A section that folds above takes the page up with it: the header just pressed stays where it was.
                    onClick={(event) => holdInPlace(event.currentTarget)}
                >
                    {elemBefore && <span className="plus-accordion-elem">{elemBefore}</span>}
                    <span className="plus-accordion-text">
                        <span className="plus-accordion-title">{header}</span>
                        {summary && <span className="plus-accordion-summary">{summary}</span>}
                    </span>
                    <Icon name="chevron-down" size={12} className="plus-accordion-chevron" />
                </SdkAccordionTrigger>
            </SdkAccordionHeader>
            <SdkAccordionPanel keepMounted render={(panelProps, state) => (
                <div {...panelProps} hidden={undefined} className="plus-accordion-region" aria-hidden={!state.open ? true : undefined} inert={!state.open ? true : undefined}>
                    <HeightPanel open={state.open} className="plus-accordion-panel">
                        <div className="plus-accordion-body">{children}</div>
                    </HeightPanel>
                </div>
            )} />
        </SdkAccordionItem>
    );
};

AccordionItem.propTypes = {
    /** Unique key for this accordion item */
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    /** Header content (title text or node) */
    header: PropTypes.node.isRequired,
    /** One line of subtle text under the title, such as a status or a count. A longer line is cut with an ellipsis. */
    summary: PropTypes.node,
    /** An avatar or an icon before the title. In the separated appearance the open body indents to the title's start. */
    elemBefore: PropTypes.node,
    /** Body content when expanded */
    children: PropTypes.node,
    /** Disable this item */
    disabled: PropTypes.bool,
    /** Additional CSS classes */
    className: PropTypes.string
};

// Attach subcomponent
Accordion.Item = AccordionItem;

Accordion.propTypes = {
    // Content
    /** Array of accordion item configurations */
    items: PropTypes.arrayOf(PropTypes.shape({
        value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        header: PropTypes.node.isRequired,
        summary: PropTypes.node,
        elemBefore: PropTypes.node,
        body: PropTypes.node.isRequired,
        disabled: PropTypes.bool
    })),
    /** Child AccordionItem components (alternative to items array) */
    children: PropTypes.node,
    /** Initially expanded item(s) - single key or array with `multiple` */
    defaultValue: PropTypes.oneOfType([PropTypes.string, PropTypes.number, PropTypes.array]),
    /** Controlled open item key(s), or `null` for none */
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number, PropTypes.array]),

    // Design
    /** `separated` (default) gives each item its own container with a gap between; `grouped` is one bordered box with dividers, for an accordion inside a card or panel. */
    appearance: PropTypes.oneOf(['separated', 'grouped']),
    /** The grouped look with the outer border and corners dropped; takes the place of `appearance`. */
    flush: PropTypes.bool,

    // Behavior
    /** Allow multiple items to be open simultaneously */
    multiple: PropTypes.bool,
    /** Callback `(value, details)` when open items change */
    onValueChange: PropTypes.func,

    // Accessibility
    /** What the accordion is called: it becomes a named group, so a screen reader and an agent hear one name for its items. Pass it where more than one item sits together. Where a heading sits right above, pass `aria-labelledby` with the heading's id instead, so the name is the heading's own text. */
    label: PropTypes.string,

    // Development
    /** Additional CSS classes */
    className: PropTypes.string,
    /** HTML ID attribute */
    id: PropTypes.string
};

export default Accordion;
