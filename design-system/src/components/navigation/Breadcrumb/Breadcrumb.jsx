import React from 'react';
import PropTypes from 'prop-types';
import { useAgentLayer } from '@/lib/agentLayer';
import { listed, noSuch } from '@/lib/agentRefusal';
import { ClippedTooltip } from '@/lib/ClippedTooltip';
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
    return useAgentLayer(
        {
            name: 'breadcrumb',
            state: {
                levels: items.map((item) => ({ text: item.text, href: item.href ?? null })),
                current: items.length > 0 ? items[items.length - 1].text : null,
            },
            actions: {
                // By its text, or by its place counted from 1, which tells two levels of one name apart.
                open(level) {
                    const matches = items.filter((item, index) => item.text === level || index + 1 === level);
                    if (matches.length > 1) {
                        const places = matches.map((item) => items.indexOf(item) + 1);
                        throw new Error(`"${level}" is the name of levels ${places.join(' and ')}, so nothing opened. Give the number of the one you mean, such as ${places.at(-1)}.`);
                    }
                    const [item] = matches;
                    if (!item) throw noSuch('level', level, items.map(({ text }) => text));
                    if (item.onClick) {
                        item.onClick(new Event('click', { cancelable: true }));
                    } else if (item.href) {
                        window.location.assign(item.href);
                    } else {
                        throw new Error(`"${item.text}" is plain text, not a link, so nothing opened. These open: ${listed(items.filter(({ href, onClick }) => href || onClick).map(({ text }) => text))}.`);
                    }
                },
            },
        },
        <nav
            {...dataProps}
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
                                                onClick={level.onClick ? (e) => { e.preventDefault(); level.onClick(e); } : undefined}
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
                                        onClick={(e) => {
                                            if (item.onClick) {
                                                e.preventDefault();
                                                item.onClick(e);
                                            }
                                        }}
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
    /** The parents, root first, as `{ text, href, onClick }`. List parents only: the current record is not a crumb, the page title names it. An item without `href` is plain text, not a link. `onClick` replaces the navigation with a handler. Five or more items fold all but the first and last two behind a "…" menu named "Show hidden levels". */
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
