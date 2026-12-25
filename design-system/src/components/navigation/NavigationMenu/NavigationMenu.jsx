import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import * as Sdk from '@ui-sdk/react/navigation-menu';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/react/collapsible';
import { useAgentLayer } from '@/lib/agentLayer';
import { useDisabled } from '@/lib/disabled';
import { escapeIsTaken, renderTrigger, useLayer } from '@/lib/overlay';
import { useFocusHandover } from '@/lib/useFocusHandover';
import { useKeyboardOpen } from '@/lib/overlayMotion';
import { useMotionReduced } from '@/lib/motionPreference';
import { isPlainClick } from '@/lib/plainClick';
import Button from '../../buttons/Button';
import IconButton from '../../buttons/IconButton';
import LinkButton from '../../buttons/LinkButton';
import Icon from '../../images-and-icons/Icon';
import './NavigationMenu.scss';

const PANEL_OFFSET = 8;

const isGroup = (item) => Array.isArray(item.links);

const NavAnchor = ({ current, href, children, ...props }) => useAgentLayer(
    {
        name: 'link',
        state: {
            href: href ?? null,
            current: Boolean(current),
        },
    },
    <a href={href} aria-current={current ? 'page' : undefined}>
        {children}
    </a>,
    props,
);

const NavRow = ({ link, showDescription = true, className, ...props }) => {
    const hasDescription = showDescription && Boolean(link.description);
    return (
        <NavAnchor
            href={link.href}
            current={link.current}
            {...props}
            className={clsx(
                'plus-navigation-menu__link',
                hasDescription && 'plus-navigation-menu__link--described',
                link.current && 'plus-navigation-menu__link--current',
                className,
            )}
        >
            <span className="plus-navigation-menu__link-label">{link.label}</span>
            {hasDescription && (
                <span className="plus-navigation-menu__link-description">
                    {link.description}
                </span>
            )}
        </NavAnchor>
    );
};

/** Whether the row is too long for its header, so the links move into the small menu. */
const useCollapsed = (rootRef, listRef, names) => {
    const [collapsed, setCollapsed] = useState(false);
    const neededWidthRef = useRef(null);

    useLayoutEffect(() => {
        neededWidthRef.current = null;
        setCollapsed(false);
    }, [names]);

    useLayoutEffect(() => {
        const root = rootRef.current;
        if (!root) return undefined;

        // The row is measured instead of using one fixed width, because names differ in length.
        const measure = () => {
            const list = listRef.current;
            if (list) {
                const extra = list.scrollWidth - list.clientWidth;
                if (extra > 1) {
                    neededWidthRef.current = root.clientWidth + extra;
                    setCollapsed(true);
                }
            } else if (
                collapsed
                && neededWidthRef.current !== null
                && root.clientWidth >= neededWidthRef.current
            ) {
                setCollapsed(false);
            }
        };

        measure();

        if (typeof ResizeObserver === 'undefined') {
            return undefined;
        }

        const observer = new ResizeObserver(measure);
        observer.observe(root);
        const list = listRef.current;
        if (list) {
            observer.observe(list);
            for (const item of list.children) {
                observer.observe(item);
            }
        }
        return () => observer.disconnect();
    }, [collapsed, names, rootRef, listRef]);

    return collapsed;
};

const SmallMenu = ({ label, items }) => {
    const [open, setOpen] = useState(false);
    const buttonRef = useRef(null);

    const handleKeyDown = (event) => {
        if (
            event.key === 'Escape'
            && open
            && !escapeIsTaken(event.nativeEvent, event.currentTarget)
        ) {
            event.preventDefault();
            setOpen(false);
            buttonRef.current?.focus();
        }
    };

    const handleLinkClick = (event, link) => {
        link.onClick?.(event);
        if (isPlainClick(event)) {
            setOpen(false);
            buttonRef.current?.focus();
        }
    };

    return (
        <Collapsible
            open={open}
            onOpenChange={setOpen}
            render={<nav />}
            aria-label={label}
            className="plus-navigation-menu__nav"
            onKeyDown={handleKeyDown}
        >
            <CollapsibleTrigger
                render={renderTrigger(
                    <IconButton
                        appearance="subtle"
                        icon={open ? 'xmark' : 'bars'}
                        label="Menu"
                        className="plus-navigation-menu__menu-button"
                    />,
                    { ref: buttonRef },
                )}
            />
            <CollapsiblePanel className="plus-navigation-menu__small">
                <ul>
                    {items.map((item, index) => (
                        isGroup(item) ? (
                            <li key={item.value}>
                                <Collapsible
                                    disabled={item.disabled}
                                    defaultOpen={item.links.some((link) => Boolean(link.current))}
                                >
                                    <CollapsibleTrigger
                                        disabled={item.disabled}
                                        className="plus-navigation-menu__link plus-navigation-menu__group"
                                    >
                                        {({ open: groupOpen }) => (
                                            <>
                                                <span className="plus-navigation-menu__link-label">
                                                    {item.label}
                                                </span>
                                                <Icon
                                                    name={groupOpen ? 'chevron-up' : 'chevron-down'}
                                                    size={12}
                                                />
                                            </>
                                        )}
                                    </CollapsibleTrigger>
                                    <CollapsiblePanel>
                                        <ul className="plus-navigation-menu__sublinks">
                                            {item.links.map((link, linkIndex) => (
                                                <li key={`${link.label}-${linkIndex}`}>
                                                    <NavRow
                                                        link={link}
                                                        showDescription={false}
                                                        onClick={(event) => handleLinkClick(event, link)}
                                                    />
                                                </li>
                                            ))}
                                        </ul>
                                    </CollapsiblePanel>
                                </Collapsible>
                            </li>
                        ) : (
                            <li key={`${item.label}-${index}`}>
                                <NavRow
                                    link={item}
                                    showDescription={false}
                                    onClick={(event) => handleLinkClick(event, item)}
                                />
                            </li>
                        )
                    ))}
                </ul>
            </CollapsiblePanel>
        </Collapsible>
    );
};

/**
 * A website's main links, with groups that open as panels.
 * Collapses into a single Menu button with in-place collapsible groups when the row does not fit.
 */
const NavigationMenu = ({
    label,
    items,
    value,
    defaultValue = null,
    onValueChange,
    elemBefore,
    elemAfter,
    className = '',
    style,
    testId,
    ref,
    ...props
}) => {
    const [ownValue, setOwnValue] = useState(defaultValue);
    const uncontrolled = value === undefined;
    const current = uncontrolled ? ownValue : value;

    const rootRef = useRef(null);
    const listRef = useRef(null);
    const [rootNode, setRootNode] = useState(null);
    const [disabled, groupRef] = useDisabled();

    const setRootRef = useCallback((node) => {
        rootRef.current = node;
        groupRef(node);
        setRootNode(node);
        if (typeof ref === 'function') {
            ref(node);
        } else if (ref) {
            ref.current = node;
        }
    }, [ref, groupRef]);

    const names = items.map((item) => item.label).join('|');
    const collapsed = useCollapsed(rootRef, listRef, names);

    if (collapsed && uncontrolled && ownValue !== null) {
        setOwnValue(null);
    }

    useFocusHandover(rootRef, (lost, root) => {
        const inAfter = lost.closest?.('.plus-navigation-menu__after');
        if (inAfter) {
            const afterEl = root.querySelector('.plus-navigation-menu__after');
            if (afterEl) {
                return afterEl.querySelector('button, a, input, select, textarea, [tabindex]') ?? afterEl;
            }
        }
        if (collapsed) {
            return root.querySelector('.plus-navigation-menu__menu-button');
        }
        return root.querySelector('.plus-navigation-menu__list button, .plus-navigation-menu__list a');
    });

    const prevCollapsedRef = useRef(collapsed);
    const prevOpenRef = useRef(current !== null);

    useLayoutEffect(() => {
        const wasOpen = prevOpenRef.current;
        const wasCollapsed = prevCollapsedRef.current;
        prevCollapsedRef.current = collapsed;
        prevOpenRef.current = current !== null;

        if (!wasCollapsed && collapsed && wasOpen) {
            onValueChange?.(null, { reason: 'collapse' });
        }
    }, [collapsed, current, onValueChange]);

    const triggerNodesRef = useRef(new Map());
    const triggerRefCallbacks = useRef(new Map());
    const getTriggerRef = useCallback((itemValue) => {
        let cb = triggerRefCallbacks.current.get(itemValue);
        if (!cb) {
            cb = (node) => {
                if (node) {
                    triggerNodesRef.current.set(itemValue, node);
                } else {
                    triggerNodesRef.current.delete(itemValue);
                }
            };
            triggerRefCallbacks.current.set(itemValue, cb);
        }
        return cb;
    }, []);

    // ui-sdk finds the open group's button itself. `useLayer` needs it too, to keep the panel inside a docs example.
    const [anchorNode, setAnchorNode] = useState(null);
    useLayoutEffect(() => {
        const next = current !== null && !collapsed
            ? (triggerNodesRef.current.get(current) ?? null)
            : null;
        setAnchorNode((prev) => (prev === next ? prev : next));
    }, [current, collapsed, items]);

    const asked = useRef(null);
    const layer = useLayer({
        placement: 'bottom-start',
        sideOffset: PANEL_OFFSET,
        disabled,
        open: current !== null && !collapsed,
        triggerNode: rootNode,
        anchor: anchorNode,
        onOpenChange: (isOpen, details) => {
            const next = isOpen ? asked.current : null;
            onValueChange?.(next, details);
            if (!details?.canceled && uncontrolled) {
                setOwnValue(next);
            }
        },
    });

    const handleValueChange = (next, details) => {
        asked.current = next;
        layer.onOpenChange(next !== null, details);
    };

    const reduced = useMotionReduced();
    const keyboardOpen = useKeyboardOpen(current !== null);

    const before = elemBefore ? (
        <div className="plus-navigation-menu__before">{elemBefore}</div>
    ) : null;
    const after = elemAfter ? (
        <div key="after" className="plus-navigation-menu__after">{elemAfter}</div>
    ) : null;

    return (
        <div
            {...props}
            ref={setRootRef}
            className={clsx(
                'plus-navigation-menu',
                collapsed && 'plus-navigation-menu--collapsed',
                className,
            )}
            style={style}
            data-testid={testId}
        >
            {before}
            {collapsed ? (
                <>
                    {after}
                    <SmallMenu key="small" label={label} items={items} />
                </>
            ) : (
                <>
                    <Sdk.NavigationMenu
                        key="nav"
                        aria-label={label}
                        value={layer.open ? current : null}
                        onValueChange={handleValueChange}
                        className="plus-navigation-menu__nav"
                    >
                        <Sdk.NavigationMenuList ref={listRef} className="plus-navigation-menu__list">
                            {items.map((item, index) => (
                                isGroup(item) ? (
                                    <Sdk.NavigationMenuItem
                                        key={item.value}
                                        value={item.value}
                                        className="plus-navigation-menu__item"
                                    >
                                        <Sdk.NavigationMenuTrigger
                                            disabled={item.disabled}
                                            render={renderTrigger(
                                                <Button
                                                    appearance="subtle"
                                                    disabled={item.disabled}
                                                    iconAfter={current === item.value ? 'chevron-up' : 'chevron-down'}
                                                    className={current === item.value ? 'plus-btn--selected' : undefined}
                                                >
                                                    {item.label}
                                                </Button>,
                                                { ref: getTriggerRef(item.value) },
                                            )}
                                        />
                                        <Sdk.NavigationMenuContent className="plus-navigation-menu__content">
                                            <ul className="plus-navigation-menu__links">
                                                {item.links.map((link, linkIndex) => (
                                                    <li key={`${link.label}-${linkIndex}`}>
                                                        <Sdk.NavigationMenuLink
                                                            href={link.href}
                                                            current={Boolean(link.current)}
                                                            onClick={link.onClick}
                                                            render={(sdkProps) => (
                                                                <NavRow
                                                                    {...sdkProps}
                                                                    link={link}
                                                                    showDescription
                                                                    className={sdkProps.className}
                                                                />
                                                            )}
                                                        />
                                                    </li>
                                                ))}
                                            </ul>
                                        </Sdk.NavigationMenuContent>
                                    </Sdk.NavigationMenuItem>
                                ) : (
                                    <Sdk.NavigationMenuItem
                                        key={`${item.label}-${index}`}
                                        className="plus-navigation-menu__item"
                                    >
                                        <Sdk.NavigationMenuLink
                                            href={item.href}
                                            current={Boolean(item.current)}
                                            render={renderTrigger(
                                                <LinkButton
                                                    href={item.href}
                                                    appearance="subtle"
                                                    isSelected={Boolean(item.current)}
                                                    onClick={item.onClick}
                                                >
                                                    {item.label}
                                                </LinkButton>,
                                                { 'aria-current': item.current ? 'page' : undefined },
                                            )}
                                        />
                                    </Sdk.NavigationMenuItem>
                                )
                            ))}
                        </Sdk.NavigationMenuList>
                        <Sdk.NavigationMenuViewport
                            {...layer.contentProps}
                            // The panel stays inside the nav, so its links belong to the landmark; useLayer would put it on the body.
                            container={undefined}
                            anchor={undefined}
                            data-reduced={reduced ? 'true' : undefined}
                            data-instant={keyboardOpen ? 'click' : undefined}
                            className={clsx(layer.contentProps?.className, 'plus-navigation-menu__panel')}
                        />
                    </Sdk.NavigationMenu>
                    {after}
                </>
            )}
        </div>
    );
};

const linkShape = PropTypes.shape({
    label: PropTypes.string.isRequired,
    description: PropTypes.node,
    href: PropTypes.string.isRequired,
    current: PropTypes.bool,
    onClick: PropTypes.func,
});

const itemShape = PropTypes.oneOfType([
    linkShape,
    PropTypes.shape({
        value: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
        disabled: PropTypes.bool,
        links: PropTypes.arrayOf(linkShape).isRequired,
    }),
]);

NavigationMenu.propTypes = {
    /** Accessible name for the navigation landmark, such as "Main". */
    label: PropTypes.string.isRequired,
    /** Top-level links and link groups shown in the bar or collapsed menu. */
    items: PropTypes.arrayOf(itemShape).isRequired,
    /** Controlled value of the open group panel in the row. */
    value: PropTypes.string,
    /** Starting value of the open group panel when uncontrolled. */
    defaultValue: PropTypes.string,
    /** Called with `(value, details)` when a group panel opens or closes. */
    onValueChange: PropTypes.func,
    /** Content shown before the navigation items, such as a logo. */
    elemBefore: PropTypes.node,
    /** Content shown at the end of the bar, such as a Log in action. */
    elemAfter: PropTypes.node,
    /** Extra class on the root container, beside `plus-navigation-menu`. */
    className: PropTypes.string,
    /** Inline style on the root container. */
    style: PropTypes.object,
    /** Maps to `data-testid` on the root container. */
    testId: PropTypes.string,
    /** Ref forwarded to the root element. */
    ref: PropTypes.oneOfType([PropTypes.func, PropTypes.shape({ current: PropTypes.any })]),
};

export { NavigationMenu };
export default NavigationMenu;
