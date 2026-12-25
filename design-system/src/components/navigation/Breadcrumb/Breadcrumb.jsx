import React, { useLayoutEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { useAgentLayer } from '@/lib/agentLayer';
import { borrowFocus } from '@/lib/focusable';
import { isFocusNowhere } from '@/lib/personBusy';
import { ClippedTooltip } from '@/lib/ClippedTooltip';
import { onPlainClick } from '@/lib/plainClick';
import DropdownMenu, { ButtonItem, LinkItem } from '../../buttons/DropdownMenu';
import IconButton from '../../buttons/IconButton';
import './Breadcrumb.scss';

/** From this many levels the middle folds behind a "…" menu. */
const FOLD_AT = 5;

/**
 * Extracts only `data-*` attributes from extra component props so non-data
 * props are never widened onto the underlying `<nav>` element.
 *
 * @param {Record<string, unknown>} props Extra props passed to Breadcrumb.
 * @returns {Record<string, unknown>} Subset containing only `data-*` entries.
 */
const pickDataProps = (props) =>
    Object.fromEntries(Object.entries(props).filter(([key]) => key.startsWith('data-')));

/**
 * Breadcrumb component for PLUS design system.
 * Universal element component for navigation breadcrumbs.
 */
/*
 * `items` defaults to `[]` even though its prop type is `isRequired`. A required
 * prop is a lint, not a guarantee: React renders anyway, and `items.map` on
 * `undefined` took the whole page down rather than the one breadcrumb.
 *
 * Found by `DocumentedContract.stories.jsx`, and only once this component's page
 * gained a Usage tab: the guard renders each DOCUMENTED prop against fabricated
 * required props, and it cannot fabricate an `arrayOf(shape)`. So documenting
 * `separator` is what first rendered a Breadcrumb with no items, and the crash
 * had been reachable by any caller all along.
 */
const Breadcrumb = ({ items = [], id, separator = '/', label = 'breadcrumb', className = '', style, ...rest }) => {
    const dataProps = pickDataProps(rest);
    // Five or more levels keep the root and the last two; the rest fold behind "…".
    const folds = items.length >= FOLD_AT;
    const hidden = folds ? items.slice(1, -2) : [];
    const rows = folds
        ? [
            { item: items[0], index: 0 },
            { fold: true },
            ...items.slice(-2).map((item, i) => ({ item, index: items.length - 2 + i })),
        ]
        : items.map((item, index) => ({ item, index }));

    // A level that folds away, or a "…" that unfolds, must not take a keyboard user's place with it.
    const nav = useRef(null);
    const hadFocus = useRef(false);
    // Read before this draw reaches the page, while the level that goes still has focus.
    hadFocus.current = Boolean(nav.current?.contains(document.activeElement));
    useLayoutEffect(() => {
        if (!hadFocus.current || !isFocusNowhere()) return;
        hadFocus.current = false;
        const next = nav.current.querySelector('.plus-breadcrumb-fold button')
            ?? nav.current.querySelectorAll('a')[1]
            ?? nav.current.querySelector('a');
        borrowFocus(next ?? nav.current).focus();
    });

    return useAgentLayer(
        {
            name: 'breadcrumb',
            state: {
                levels: items.map((item) => ({ text: item.text, href: item.href ?? null })),
                current: items.length > 0 ? items[items.length - 1].text : null,
            },
            actions: {
                open(text) {
                    const item = items.find((entry) => entry.text === text);
                    if (!item) return;
                    if (item.onClick) {
                        item.onClick(new Event('click', { cancelable: true }));
                    } else if (item.href) {
                        window.location.assign(item.href);
                    }
                },
            },
        },
        <nav
            {...dataProps}
            ref={nav}
            aria-label={label}
            className={`plus-breadcrumb ${className}`}
            style={{ ...style, '--plus-breadcrumb-divider': typeof separator === 'string' ? `'${separator}'` : separator }}
        >
            <ol className="plus-breadcrumb-list">
                {rows.map(({ item, index, fold }) => {
                    if (fold) {
                        return (
                            <li key="fold" className="plus-breadcrumb-item plus-breadcrumb-fold">
                                <DropdownMenu
                                    trigger={<IconButton icon="ellipsis" label="Show hidden levels" appearance="subtle" spacing="compact" />}
                                    spacing="compact"
                                >
                                    {hidden.map((level, i) => (
                                        level.href ? (
                                            <LinkItem
                                                key={i}
                                                href={level.href}
                                                onClick={level.onClick && onPlainClick(level.onClick)}
                                            >
                                                {level.text}
                                            </LinkItem>
                                        ) : (
                                            <ButtonItem key={i} onClick={level.onClick}>{level.text}</ButtonItem>
                                        )
                                    ))}
                                </DropdownMenu>
                            </li>
                        );
                    }
                    const isLast = index === items.length - 1;
                    // A level lists a parent, so it is a link. One given no href is plain text, never marked as the current page.
                    const isPlain = !item.href;
                    return isPlain ? (
                        // The text, not the list item, takes the tip, so the list keeps its items.
                        <li key={index} id={isLast && id ? id : undefined} className="plus-breadcrumb-item plus-breadcrumb-plain">
                            <ClippedTooltip text={item.text} plainText>
                                {({ measureRef }) => (
                                    <span ref={measureRef} className="plus-breadcrumb-text">{item.text}</span>
                                )}
                            </ClippedTooltip>
                        </li>
                    ) : (
                        <li key={index} id={isLast && id ? id : undefined} className="plus-breadcrumb-item plus-breadcrumb-link">
                            <ClippedTooltip text={item.text}>
                                {({ measureRef }) => (
                                    <a
                                        ref={measureRef}
                                        className="plus-breadcrumb-text"
                                        href={item.href}
                                        onClick={item.onClick && onPlainClick(item.onClick)}
                                    >
                                        {item.text}
                                    </a>
                                )}
                            </ClippedTooltip>
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
};

Breadcrumb.propTypes = {
    /** The parents, root first, as `{ text, href, onClick }`. List parents only: the current record is not a crumb, the page title names it. An item without `href` is plain text, not a link. `onClick` replaces the navigation on a plain click; a click or Enter with Cmd, Ctrl, Shift or Alt held, or a middle click, follows `href` as the browser does. Five or more items fold all but the first and last two behind a "…" menu named "Show hidden levels". */
    items: PropTypes.arrayOf(
        PropTypes.shape({
            text: PropTypes.string.isRequired,
            href: PropTypes.string,
            onClick: PropTypes.func,
        })
    ).isRequired,
    /** The `id` attribute of the last item. */
    id: PropTypes.string,
    /** What is drawn between items. A string is used as is; the default is `/`. */
    separator: PropTypes.node,
    /** Accessible label for the nav region that wraps the breadcrumbs. */
    label: PropTypes.string,
    /** Extra class names added to the `nav` element beside the component's own. */
    className: PropTypes.string,
    /** Inline styles for the `nav` element. */
    style: PropTypes.object,
};

export default Breadcrumb;
