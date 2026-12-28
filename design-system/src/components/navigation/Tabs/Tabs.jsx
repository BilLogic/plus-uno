/**
 * `Tabs` — a WAI-ARIA tab strip, built on ui-sdk's `Tabs`.
 *
 * There is one mode: every strip is a real `role="tablist"` (roving tabindex,
 * arrow-key navigation, a labeled panel).
 *
 * `overflow="auto"` (the default) folds extra tabs into More, and on a narrow
 * page (under 768, read from the Frame) takes the narrow form: an underline
 * strip scrolls sideways, and a pill strip shows only its selected pill, which
 * opens a menu of every view.
 */
import React, { useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import {
    Tabs as SdkTabs,
    TabsList as SdkTabsList,
    TabsPanel as SdkTabsPanel,
    TabsTab as SdkTabsTab,
} from '@ui-sdk/react/tabs';
import { animate } from 'motion/react';
import { SPRINGS } from '@/tokens/ladder/springs.generated.js';
import { markOverflowEnd } from '@/lib/endFade';
import { TabsPanelLinkContext } from '@/lib/tabsPanelLink';
import { useMotionReduced } from '@/lib/motionPreference';
import { usePageNarrow } from '@/lib/pageWidth';
import { ClippedTooltip } from '@/lib/ClippedTooltip';
import { useFocusHandover } from '@/lib/useFocusHandover';
import { RadioItem, Section } from '@/lib/menu';
import DropdownMenu from '../../buttons/DropdownMenu';
import Icon from '../../images-and-icons/Icon';
import CountTag from '../../tags/CountTag';
import './Tabs.scss';

const alignmentClass = (alignment) =>
    alignment === 'center' ? 'plus-tabs-list--center' :
        alignment === 'right' ? 'plus-tabs-list--right' :
            alignment === 'justified' ? 'plus-tabs-list--justified' : '';

// The words of a tab's label, which can be clipped; a count or icon beside them never is.
const labelText = (children) => React.Children.toArray(children).filter((child) => typeof child === 'string').join('');

export const TAB_OVERFLOWS = ['auto', 'collapse', 'wrap', 'scroll', 'menu'];

/**
 * The form a strip takes: `collapse` folds into More, `wrap` flows onto more
 * rows, `scroll` scrolls sideways and `menu` shows the selected pill as a menu
 * trigger. `auto` is `collapse`, or on a narrow page `scroll` for an underline
 * strip and `menu` for a pill strip. A justified strip shares the row, so it always wraps.
 */
const resolveMode = ({ overflow, alignment, appearance, isNarrow }) => {
    if (alignment === 'justified') return 'wrap';
    if (overflow !== 'auto') return overflow;
    if (!isNarrow) return 'collapse';
    return appearance === 'pill' ? 'menu' : 'scroll';
};

/**
 * Where a scrolling list's `scrollLeft` must go for `el` to be wholly in view,
 * clear of the end fade; where it is when `el` already is.
 */
const scrollTargetFor = (listEl, el) => {
    const fade = parseFloat(getComputedStyle(listEl).getPropertyValue('--tabs-edge-fade')) || 0;
    const start = el.offsetLeft - listEl.offsetLeft;
    const end = start + el.offsetWidth;
    const max = Math.max(0, listEl.scrollWidth - listEl.clientWidth);
    let target = listEl.scrollLeft;
    if (start < target) target = start;
    else if (end > target + listEl.clientWidth - fade) target = end - listEl.clientWidth + fade;
    return Math.min(max, Math.max(0, target));
};

/*
 * The measured members of a collapsing strip. The strip draws only the tabs
 * that fit, so each tab's width is read from a hidden copy of the whole row
 * (`TAB_GHOSTS`), and the widest "More" this strip can show from another.
 */
const TAB_GHOSTS = '[data-tab-ghost]';
const MORE_GHOST = '[data-tab-more-ghost]';

const isTab = (child) => React.isValidElement(child) && child.type === Tab;
const tabKeyOf = (tabProps) => tabProps.value;
// A value may hold spaces, which would split an id named by `aria-labelledby`.
const idPart = (key) => String(key).replace(/\s+/g, '_');
const tabDisabledOf = (tabProps) => Boolean(tabProps.disabled);

/**
 * How many of `widths` fit in `available`, with `gap` between them and room
 * for More when any are left out. All of them, when they fit without More.
 */
const countThatFit = (widths, available, gap, moreWidth) => {
    // Sub-pixel widths round differently in layout and in measurement.
    const room = available + 0.5;
    const all = widths.reduce((sum, w, i) => sum + w + (i ? gap : 0), 0);
    if (all <= room) return widths.length;
    let used = 0;
    let count = 0;
    for (let i = 0; i < widths.length; i += 1) {
        const next = used + (i ? gap : 0) + widths[i];
        if (next + gap + moreWidth > room) break;
        used = next;
        count = i + 1;
    }
    return count;
};

const Tab = ({
    value,
    children,
    disabled = false,
    className = '',
    ...props
}) => {
    return (
        // A label longer than the tab's cap ends in an ellipsis; its full text is a
        // Tooltip on hover and focus, only while it is clipped. The tab is already
        // a tab stop, so the Tooltip adds none.
        <ClippedTooltip text={labelText(children)}>
            {({ measureRef }) => (
                <SdkTabsTab
                    value={String(value)}
                    disabled={disabled}
                    className={`plus-tab ${className}`}
                    {...props}
                >
                    {React.Children.map(children, (child) => (
                        typeof child === 'string'
                            ? <span ref={measureRef} className="plus-tab-label">{child}</span>
                            : child
                    ))}
                </SdkTabsTab>
            )}
        </ClippedTooltip>
    );
};

Tab.propTypes = {
    /** Identifies this tab; matched against the root's `value`/`defaultValue`. */
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    /** The tab's label. */
    children: PropTypes.node,
    /** Disables this tab: it cannot be selected. */
    disabled: PropTypes.bool,
    /** Extra class on the tab, beside `plus-tab`. */
    className: PropTypes.string
};

/**
 * The panel one tab controls.
 *
 * A thin wrapper over ui-sdk's `TabsPanel`, which mounts only the active panel's
 * content (or hides it, with `keepMounted`), and wires `aria-labelledby`
 * to the matching tab.
 */
const Panel = ({
    value,
    children,
    className = '',
    ...props
}) => {
    return (
        <SdkTabsPanel
            value={String(value)}
            className={`plus-tabs-panel ${className}`}
            {...props}
        >
            {children}
        </SdkTabsPanel>
    );
};

Panel.propTypes = {
    /** Matches the `Tab` with the same `value`. */
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    /** The content shown while the matching tab is selected. */
    children: PropTypes.node,
    /** Extra class on the panel, beside `plus-tabs-panel`. */
    className: PropTypes.string
};

/**
 * The tab a collapsing strip folds its extras into. It names how many tabs it
 * holds, marks itself selected while one of them is, and opens their menu.
 * It is a tab to the keyboard and a menu trigger to DropdownMenu.
 */
// DropdownMenu hands its trigger `isSelected: open`; More's selection is its own `holdsSelection`, which that cannot overwrite.
const MoreTab = React.forwardRef(({ count, holdsSelection, isSelected: _open, className = '', ...props }, ref) => (
    <button
        ref={ref}
        type="button"
        role="tab"
        data-more=""
        data-selected={holdsSelection ? '' : undefined}
        aria-selected={Boolean(holdsSelection)}
        aria-label={`More, ${count} more ${count === 1 ? 'tab' : 'tabs'}`}
        className={`plus-tab plus-tab--more ${className}`}
        {...props}
        tabIndex={holdsSelection ? 0 : -1}
    >
        {/* A zero-width space keeps "More" and the count as two words, so the name "More, 5 more tabs" contains the visible text. */}
        <span className="plus-tab-label">More{'\u200B'}</span>
        <CountTag value={count} />
    </button>
));
MoreTab.displayName = 'MoreTab';
MoreTab.propTypes = {
    count: PropTypes.number.isRequired,
    holdsSelection: PropTypes.bool,
    isSelected: PropTypes.bool,
    className: PropTypes.string
};

/**
 * The selected pill of a narrow pill strip, with a chevron: the trigger of a
 * menu of every view. It is a menu button, not a tab, so it carries no
 * `aria-selected`; `data-selected` draws it as the selected pill.
 */
// DropdownMenu hands its trigger `isSelected: open`; the pill is always drawn selected.
const ViewMenuTrigger = React.forwardRef(({ children, isSelected: _open, className = '', ...props }, ref) => (
    <button
        ref={ref}
        type="button"
        data-selected=""
        className={`plus-tab plus-tab--menu ${className}`}
        {...props}
    >
        {React.Children.map(children, (child) => (
            typeof child === 'string' ? <span className="plus-tab-label">{child}</span> : child
        ))}
        <Icon name="angle-down" iconStyle="solid" size={12} className="plus-tab-chevron" />
    </button>
));
ViewMenuTrigger.displayName = 'ViewMenuTrigger';
ViewMenuTrigger.propTypes = {
    children: PropTypes.node,
    isSelected: PropTypes.bool,
    className: PropTypes.string
};

/** A tab strip with its panels. Tabs go into the tablist and every other child, usually Panels, renders after it. */
const Tabs = ({
    children,
    alignment = 'left',
    appearance = 'default',
    overflow = 'auto',
    className = '',
    defaultValue,
    value,
    onValueChange,
    id,
    ...props
}) => {
    // Children split into the tabs the tablist owns and everything else
    // (panels, most often) rendered as root-level siblings after it — a
    // tablist's children must all be tabs.
    const tabs = [];
    const rest = [];
    const keyMap = new Map();
    React.Children.forEach(children, (child) => {
        if (isTab(child)) {
            tabs.push(child);
            const rawKey = tabKeyOf(child.props);
            if (rawKey !== undefined && rawKey !== null) {
                keyMap.set(String(rawKey), rawKey);
            }
        } else {
            rest.push(child);
        }
    });

    /*
     * The root's appearance modifier names its prop (`plus-tabs--appearance-default`),
     * so a bare `plus-tabs--default` can never be read as anything else.
     */
    const rootRef = useRef(null);
    const listRef = useRef(null);
    const indicatorRef = useRef(null);
    const mountedRef = useRef(false);
    const lastTabRef = useRef(null);
    const animRef = useRef(null);
    const scrollAnimRef = useRef(null);
    const scrollLeftRef = useRef(0);
    const placedRef = useRef(false);
    const modeRef = useRef(null);
    const reduced = useMotionReduced();

    // An `auto` strip takes its narrow form on a narrow page: the Frame's width,
    // not the strip's own box. Outside a Frame the page counts as wide.
    const pageNarrow = usePageNarrow();
    const mode = resolveMode({ overflow, alignment, appearance, isNarrow: pageNarrow });
    const collapses = mode === 'collapse';
    const scrolls = mode === 'scroll';
    const isMenu = mode === 'menu';

    const firstTab = tabs.find((tab) => !tabDisabledOf(tab.props));
    const firstKey = firstTab ? tabKeyOf(firstTab.props) : undefined;

    const [ownKey, setOwnKey] = useState(defaultValue ?? firstKey);
    const isControlled = value !== undefined;
    // Follows the controlled value, so the strip stays put if that value goes away.
    if (isControlled && value !== ownKey) setOwnKey(value);

    const selectedKey = isControlled ? value : ownKey;
    const select = (key, details) => {
        if (!isControlled) setOwnKey(key);
        onValueChange?.(key, details);
    };

    const [moreOpen, setMoreOpen] = useState(false);
    const [viewMenuOpen, setViewMenuOpen] = useState(false);
    const [shown, setShown] = useState(tabs.length);
    const tabKeys = tabs.map((tab) => String(tabKeyOf(tab.props))).join('|');
    const visibleCount = collapses ? Math.min(shown, tabs.length) : tabs.length;
    const hiddenTabs = collapses ? tabs.slice(visibleCount) : [];
    if ((!collapses || hiddenTabs.length === 0) && moreOpen) {
        setMoreOpen(false);
    }
    if (!isMenu && viewMenuOpen) {
        setViewMenuOpen(false);
    }
    const holdsSelection = hiddenTabs.some((tab) => String(tabKeyOf(tab.props)) === String(selectedKey));
    const selectedTab = tabs.find((tab) => String(tabKeyOf(tab.props)) === String(selectedKey)) ?? tabs[0];

    const prevVisibleCountRef = useRef(visibleCount);
    const prevTabsRef = useRef(tabs);

    useFocusHandover(rootRef, (lost, root) => {
        if (lost.closest?.('[role="tabpanel"], [data-slot="tabs-content"]')) {
            return null;
        }

        const prevVisible = prevVisibleCountRef.current;
        const prevTabs = prevTabsRef.current;
        const tabEls = Array.from(root.querySelectorAll('[role="tab"]:not([data-more])'));

        const isMore = lost.hasAttribute?.('data-more') || lost === moreRef.current || Boolean(lost.closest?.('[data-more]'));
        const inMenu = lost.closest?.('[role="menu"]');

        const lostTab = prevTabs.find((tab) => {
            const rawKey = tabKeyOf(tab.props);
            return lost.id?.endsWith(`-tab-${idPart(rawKey)}`) || labelText(tab.props.children) === lost.textContent?.trim();
        });

        if (!lostTab && !isMore && !inMenu) {
            return null;
        }

        if (isMenu) {
            return root.querySelector('.plus-tab--menu') ?? root.querySelector('button');
        }

        if (isMore) {
            return tabEls[prevVisible] ?? tabEls[tabEls.length - 1] ?? null;
        }

        if (inMenu && lostTab) {
            const tabEl = tabEls.find((el) => {
                const rawKey = tabKeyOf(lostTab.props);
                return el.id?.endsWith(`-tab-${idPart(rawKey)}`) || labelText(lostTab.props.children) === el.textContent?.trim();
            });
            if (tabEl) return tabEl;
            const lostIndex = prevTabs.indexOf(lostTab);
            return tabEls[Math.min(lostIndex, tabEls.length - 1)] ?? null;
        }

        const isFoldedIntoMore = lostTab && hiddenTabs.some((tab) => String(tabKeyOf(tab.props)) === String(tabKeyOf(lostTab.props)));

        const more = moreRef.current;
        if (more?.isConnected && collapses && isFoldedIntoMore) {
            return more;
        }

        const lostIndex = lostTab ? prevTabs.indexOf(lostTab) : 0;
        return tabEls[Math.min(lostIndex, tabEls.length - 1)] ?? null;
    });

    useLayoutEffect(() => {
        prevVisibleCountRef.current = visibleCount;
        prevTabsRef.current = tabs;
    });

    /*
     * A scrolling strip keeps the selected tab in view, clear of the end fade.
     * It is placed at once when the strip first scrolls, and scrolls on
     * spatial.fast when the selection moves; under reduced motion it jumps.
     * Runs before the indicator effect so ui-sdk's synchronous scroll-into-view
     * is restored before paint and before the indicator reads box positions.
     */
    useLayoutEffect(() => {
        const listEl = listRef.current;
        if (!scrolls || !listEl) {
            placedRef.current = false;
            return;
        }
        const activeEl = listEl.querySelector('[role="tab"][aria-selected="true"]');
        if (!activeEl) return;
        const target = scrollTargetFor(listEl, activeEl);
        scrollAnimRef.current?.stop?.();
        scrollAnimRef.current = null;
        if (!placedRef.current || reduced) {
            placedRef.current = true;
            listEl.scrollLeft = target;
            scrollLeftRef.current = listEl.scrollLeft;
            return;
        }
        const from = scrollLeftRef.current;
        if (Math.abs(target - from) < 0.5) {
            listEl.scrollLeft = target;
            scrollLeftRef.current = listEl.scrollLeft;
            return;
        }
        listEl.scrollLeft = from;
        const anim = animate(from, target, {
            ...SPRINGS['spatial.fast'].productive,
            onUpdate: (val) => {
                listEl.scrollLeft = val;
                scrollLeftRef.current = val;
            },
        });
        scrollAnimRef.current = anim;
        Promise.resolve(anim.finished).then(() => {
            if (scrollAnimRef.current === anim) {
                scrollAnimRef.current = null;
                scrollLeftRef.current = listEl.scrollLeft;
            }
        });
    }, [scrolls, selectedKey, tabKeys, reduced]);

    useLayoutEffect(() => {
        const rootEl = rootRef.current;
        const listEl = listRef.current;
        const indicatorEl = indicatorRef.current;
        // A new form draws new tabs: the indicator starts over rather than glide from the old ones.
        if (modeRef.current !== mode) {
            modeRef.current = mode;
            mountedRef.current = false;
        }
        if (!rootEl || !listEl || !indicatorEl) return undefined;
        const activeEl = listEl.querySelector('[role="tab"][aria-selected="true"]');
        if (!activeEl) {
            lastTabRef.current = null;
            return undefined;
        }
        // A scrolling strip is read where it is about to scroll to, so the
        // indicator lands with the tab rather than where the tab was.
        const readBox = (el, scrollLeft = scrolls ? scrollTargetFor(listEl, el) : 0) => ({
            el,
            x: listEl.offsetLeft + el.offsetLeft - scrollLeft,
            y: listEl.offsetTop + el.offsetTop,
            width: el.offsetWidth,
            height: el.offsetHeight,
        });
        if (!mountedRef.current) {
            mountedRef.current = true;
            lastTabRef.current = readBox(activeEl);
            return undefined;
        }
        let prev = lastTabRef.current;
        const next = readBox(activeEl);
        if (!prev || prev.el === activeEl) {
            if (!rootEl.dataset.gliding) lastTabRef.current = next;
            return undefined;
        }
        // The strip may have been scrolled by hand since: start from where the old tab is now.
        if (scrolls && prev.el.isConnected && !rootEl.dataset.gliding) prev = readBox(prev.el, listEl.scrollLeft);
        // A glide from a tab scrolled out of view would draw the bar past the
        // strip's edge and over the fade: the bar moves at once instead.
        const outOfView = scrolls && (prev.x < listEl.offsetLeft - 0.5
            || prev.x + prev.width > listEl.offsetLeft + listEl.clientWidth + 0.5);
        if (reduced || outOfView) {
            animRef.current?.stop?.();
            delete rootEl.dataset.gliding;
            lastTabRef.current = next;
            return undefined;
        }
        animRef.current?.stop?.();
        rootEl.dataset.gliding = 'true';
        const from = { ...prev };
        const apply = (p) => {
            const lerp = (a, b) => a + (b - a) * p;
            const x = lerp(from.x, next.x);
            const y = lerp(from.y, next.y);
            const w = Math.max(0, lerp(from.width, next.width));
            const h = Math.max(0, lerp(from.height, next.height));
            indicatorEl.style.transform = `translate(${x}px, ${y}px)`;
            indicatorEl.style.width = `${w}px`;
            indicatorEl.style.height = appearance === 'pill' ? `${h}px` : '';
            lastTabRef.current = { el: activeEl, x, y, width: w, height: h };
        };
        apply(0);
        const anim = animate(0, 1, {
            ...SPRINGS['spatial.fast'].productive,
            onUpdate: apply,
        });
        animRef.current = anim;
        Promise.resolve(anim.finished).then(() => {
            if (animRef.current !== anim) return;
            animRef.current = null;
            delete rootEl.dataset.gliding;
            lastTabRef.current = readBox(activeEl, listEl.scrollLeft);
        });
        return undefined;
    });

    useLayoutEffect(() => () => {
        animRef.current?.stop?.();
        scrollAnimRef.current?.stop?.();
    }, []);

    /*
     * The view menu opens on the checked row, so the arrow keys start from the
     * selected view. ui-sdk puts the first focus on the first row or the menu
     * itself; when that focus arrives, it is passed on to the checked row.
     */
    const triggerId = useId();
    const viewMenuId = useId();
    useEffect(() => {
        if (!isMenu || !viewMenuOpen) return undefined;
        const passOn = (event) => {
            const menu = event.target.closest?.('[role="menu"]');
            if (menu?.id !== viewMenuId) return;
            document.removeEventListener('focusin', passOn);
            // After ui-sdk has finished with its own move.
            queueMicrotask(() => menu.querySelector('[role="menuitemradio"][aria-checked="true"]')?.focus());
        };
        document.addEventListener('focusin', passOn);
        return () => document.removeEventListener('focusin', passOn);
    }, [isMenu, viewMenuOpen, viewMenuId]);

    // The end fade shows while there is more of the strip past its end. On a
    // resize the selected tab is placed again, so it never ends under the fade.
    useLayoutEffect(() => {
        const rootEl = rootRef.current;
        const listEl = listRef.current;
        if (!scrolls || !rootEl || !listEl) return undefined;
        const update = () => {
            if (!scrollAnimRef.current) scrollLeftRef.current = listEl.scrollLeft;
            markOverflowEnd(listEl, rootEl);
        };
        const resize = () => {
            const activeEl = listEl.querySelector('[role="tab"][aria-selected="true"]');
            if (activeEl && !scrollAnimRef.current) {
                listEl.scrollLeft = scrollTargetFor(listEl, activeEl);
                scrollLeftRef.current = listEl.scrollLeft;
            }
            update();
        };
        update();
        listEl.addEventListener('scroll', update, { passive: true });
        const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
        observer?.observe(listEl);
        return () => {
            listEl.removeEventListener('scroll', update);
            observer?.disconnect();
            delete rootEl.dataset.overflowEnd;
        };
    }, [scrolls, tabKeys]);

    // The widest "More" for this strip: every digit an 8, so the count never
    // flips between two values as one more tab folds in.
    const moreDigits = String(Math.max(tabs.length - 1, 1)).length;

    const measure = useCallback(() => {
        const rootEl = rootRef.current;
        const listEl = listRef.current;
        if (!rootEl || !listEl || !collapses) return;
        const widths = Array.from(rootEl.querySelectorAll(TAB_GHOSTS)).map((el) => el.getBoundingClientRect().width);
        const more = rootEl.querySelector(MORE_GHOST);
        const gap = parseFloat(getComputedStyle(listEl).columnGap) || 0;
        const next = countThatFit(widths, rootEl.clientWidth, gap, more ? more.getBoundingClientRect().width : 0);
        setShown((prev) => (prev === next ? prev : next));
    }, [collapses]);

    useLayoutEffect(() => {
        measure();
    }, [measure, tabKeys, moreDigits]);

    useLayoutEffect(() => {
        const rootEl = rootRef.current;
        if (!rootEl || !collapses || typeof ResizeObserver === 'undefined') return undefined;
        let frame = 0;
        // Measured on the next frame, so a resize never writes layout from
        // inside the observer's own callback; `measure` sets state only when
        // the count changes, so a fold cannot loop back into another.
        const observer = new ResizeObserver(() => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(measure);
        });
        observer.observe(rootEl);
        rootEl.querySelectorAll(`${TAB_GHOSTS}, ${MORE_GHOST}`).forEach((el) => observer.observe(el));
        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
        };
    }, [collapses, measure, tabKeys, moreDigits]);

    /*
     * More is a tab in the strip and a menu trigger. Arrow keys reach it from
     * the last visible tab (and Home/End wrap through it); ui-sdk's roving
     * only knows its own tabs, so the step onto and off More is made here. Home goes to the first tab, End to More.
     */
    const moreRef = useRef(null);
    const handleListKeyDown = (event) => {
        const more = moreRef.current;
        if (!more) return;
        if (event.target.closest?.('[role="menu"]')) return;
        const tabEls = Array.from(listRef.current.querySelectorAll('[role="tab"]:not([data-more])'));
        const tab = event.target.closest?.('[role="tab"]');
        if (!tab && event.target !== more) return;
        // Landing on a tab selects it, as the arrow keys do between tabs; a disabled one only takes focus.
        const moveTo = (el) => { event.preventDefault(); event.stopPropagation(); el?.focus(); el?.click(); };
        if (event.target === more) {
            if (event.key === 'ArrowLeft') moveTo(tabEls[tabEls.length - 1]);
            else if (event.key === 'ArrowRight' || event.key === 'Home') moveTo(tabEls[0]);
            else if (event.key === 'End') { event.preventDefault(); event.stopPropagation(); }
            return;
        }
        const last = tabEls[tabEls.length - 1];
        // The strip loops through More: the last tab steps onto it, the first steps back onto it.
        if ((event.key === 'ArrowRight' && event.target === last)
            || (event.key === 'ArrowLeft' && event.target === tabEls[0])
            || (event.key === 'End' && tabEls.includes(tab))) {
            event.preventDefault();
            event.stopPropagation();
            more.focus();
        }
    };

    // One menu row per tab: a radio row, checked while its tab is selected. A pick closes the menu.
    const menuRow = (tab, { hasCheck = false } = {}) => {
        const rawKey = tabKeyOf(tab.props);
        const checked = String(rawKey) === String(selectedKey);
        const disabled = tabDisabledOf(tab.props);
        return (
            <RadioItem
                key={String(rawKey)}
                value={String(rawKey)}
                isSelected={checked}
                disabled={disabled}
                closeOnSelect
                elemAfter={hasCheck && checked ? <Icon name="check" size={16} className="plus-tabs-menu-check" /> : undefined}
            >
                {labelText(tab.props.children) || String(rawKey)}
            </RadioItem>
        );
    };

    const menuRows = (menuTabs, options) => (
        <Section
            value={selectedKey !== undefined && selectedKey !== null ? String(selectedKey) : ''}
            onValueChange={(next) => {
                const picked = menuTabs.find((tab) => String(tabKeyOf(tab.props)) === next);
                if (picked) select(tabKeyOf(picked.props));
            }}
        >
            {menuTabs.map((tab) => menuRow(tab, options))}
        </Section>
    );

    const rootClasses = [
        'plus-tabs',
        collapses && 'plus-tabs--collapse',
        scrolls && 'plus-tabs--scroll',
        isMenu && 'plus-tabs--menu',
        `plus-tabs--appearance-${appearance}`,
        alignment === 'justified' && 'plus-tabs--justified',
        className
    ].filter(Boolean).join(' ');

    const listClasses = ['plus-tabs-list', alignmentClass(alignment)].filter(Boolean).join(' ');

    /*
     * The strip's accessible name belongs on the tablist (not on the root box,
     * which has no role). In menu mode there is no tablist, so `aria-label`
     * moves onto the trigger ("Views: Active") and each panel is labeled by it.
     */
    const { 'aria-label': stripLabel, 'aria-labelledby': stripLabelledBy, ...rootProps } = props;
    const selectedLabel = labelText(selectedTab?.props.children) || String(selectedTab ? tabKeyOf(selectedTab.props) : '');
    // Drawn apart from its content (a Section's views row), the strip is linked to
    // that content as its panel. The narrow pill menu has no tabs to link.
    const panelLink = useContext(TabsPanelLinkContext);
    const isLinked = Boolean(panelLink) && !isMenu && tabs.length > 0 && !rest.some((child) => React.isValidElement(child) && child.type === Panel);
    const linkId = useId();
    const linkedTabId = (tab) => tab.props.id ?? `${linkId}-tab-${idPart(tabKeyOf(tab.props))}`;
    const linkedTabs = isLinked
        ? tabs.map((tab) => React.cloneElement(tab, { id: linkedTabId(tab), 'aria-controls': panelLink.panelId }))
        : tabs;
    // A selected tab folded into More has no tab to name the panel, so its words do.
    const isFolded = collapses && hiddenTabs.some((tab) => tab.props === selectedTab?.props);
    const namedBy = isLinked && selectedTab && !isFolded ? linkedTabId(selectedTab) : undefined;
    const namedText = isLinked && isFolded ? selectedLabel : undefined;
    const report = panelLink?.report;
    useLayoutEffect(() => {
        if (!namedBy && !namedText) return undefined;
        report(namedBy ? { labelledBy: namedBy } : { label: namedText });
        return () => report(null);
    }, [report, namedBy, namedText]);
    const panels = isMenu
        ? rest.map((child) => (React.isValidElement(child) && child.type === Panel
            ? React.cloneElement(child, { 'aria-labelledby': triggerId })
            : child))
        : rest;

    // Tabs folded into More or listed in the narrow pill menu are not shown as
    // ui-sdk tabs in the strip, so we register them inside a hidden
    // `[data-slot="tabs-content"]` container so the agent layer can still read
    // their labels, block disabled ones, and select them by key or label.
    const agentOnlyTabs = isMenu ? tabs : hiddenTabs;

    return (
        <SdkTabs
            ref={rootRef}
            id={id}
            value={selectedKey !== undefined && selectedKey !== null ? String(selectedKey) : null}
            onValueChange={(nextStr, details) => {
                const originalKey = nextStr !== null && keyMap.has(nextStr) ? keyMap.get(nextStr) : nextStr;
                select(originalKey, details);
            }}
            className={rootClasses}
            aria-labelledby={isMenu ? stripLabelledBy : undefined}
            {...rootProps}
        >
            <span ref={indicatorRef} className="plus-tabs-indicator" aria-hidden="true" />
            {isMenu ? (
                // Narrow pill views: the selected pill alone, a menu button
                // whose menu lists every view with the selected one checked.
                <DropdownMenu
                    open={viewMenuOpen}
                    onOpenChange={setViewMenuOpen}
                    id={viewMenuId}
                    trigger={(
                        <ViewMenuTrigger
                            id={triggerId}
                            aria-label={stripLabel ? `${stripLabel}: ${selectedLabel}` : undefined}
                        >
                            {selectedTab?.props.children}
                        </ViewMenuTrigger>
                    )}
                >
                    {menuRows(tabs, { hasCheck: true })}
                </DropdownMenu>
            ) : (
                <SdkTabsList
                    ref={listRef}
                    aria-label={stripLabel}
                    aria-labelledby={stripLabelledBy}
                    className={listClasses}
                    onKeyDownCapture={collapses ? handleListKeyDown : undefined}
                >
                    {collapses ? linkedTabs.slice(0, visibleCount) : linkedTabs}
                    {collapses && hiddenTabs.length > 0 && (
                        <DropdownMenu
                            open={moreOpen}
                            onOpenChange={setMoreOpen}
                            trigger={(
                                <MoreTab
                                    ref={moreRef}
                                    count={hiddenTabs.length}
                                    holdsSelection={holdsSelection}
                                    aria-controls={isLinked && holdsSelection ? panelLink.panelId : undefined}
                                />
                            )}
                        >
                            {menuRows(hiddenTabs)}
                        </DropdownMenu>
                    )}
                </SdkTabsList>
            )}
            {/* A view menu has no strip to name the tabs by. With no panel to name them either, an agent lists them by
                this empty, hidden one. The menu goes by the strip's own name: here too, pressing "Views" would match both. */}
            {isMenu && <SdkTabsList hidden aria-label="Tabs" />}
            {agentOnlyTabs.length > 0 && (
                <div hidden data-slot="tabs-content">
                    {agentOnlyTabs.map((tab) => {
                        const rawKey = tabKeyOf(tab.props);
                        const disabled = tabDisabledOf(tab.props);
                        return (
                            <SdkTabsTab
                                key={String(rawKey)}
                                value={String(rawKey)}
                                disabled={disabled}
                                render={(tabProps) => <span {...tabProps} role={undefined} />}
                            >
                                {labelText(tab.props.children) || String(rawKey)}
                            </SdkTabsTab>
                        );
                    })}
                </div>
            )}
            {collapses && (
                // Hidden copies of the whole row, read for widths only: the
                // strip draws just the tabs that fit.
                <div className="plus-tabs-ghosts" aria-hidden="true">
                    {tabs.map((tab) => {
                        const rawKey = tabKeyOf(tab.props);
                        return (
                            <span key={String(rawKey)} className="plus-tab-ghost" data-tab-ghost="">
                                {React.Children.map(tab.props.children, (child) => (
                                    typeof child === 'string' ? <span className="plus-tab-label">{child}</span> : child
                                ))}
                            </span>
                        );
                    })}
                    <span className="plus-tab-ghost" data-tab-more-ghost="">
                        <span className="plus-tab-label">More</span>
                        <CountTag value={Number('8'.repeat(moreDigits))} />
                    </span>
                </div>
            )}
            {panels}
        </SdkTabs>
    );
};

Tabs.propTypes = {
    /** `Tabs.Tab` elements, which fill the tablist, and the `Tabs.Panel` elements that follow it. */
    children: PropTypes.node,
    /** How the tab strip sits in its row: `left` (default), `center` or `right`. Use `justified` to stretch the tabs across the full width. */
    alignment: PropTypes.oneOf(['left', 'center', 'right', 'justified']),
    /** Underline indicator (default) or a pill-shaped selected background. */
    appearance: PropTypes.oneOf(['default', 'pill']),
    /** `auto` (default) folds what does not fit into More, and on a narrow page (a Frame under 768, read through `usePageNarrow`) takes the narrow form: an underline strip scrolls sideways with the selected tab in view, and a pill strip shows only the selected pill, which opens a menu of every view. The other values hold one form at every width: `collapse` (More), `scroll`, `menu`, or `wrap`, which flows tabs onto more rows. A `justified` strip shares the row and never folds or narrows. Outside a Frame the page counts as wide. */
    overflow: PropTypes.oneOf(TAB_OVERFLOWS),
    /** Extra class on the tabs root, beside `plus-tabs`. */
    className: PropTypes.string,
    /** Id set on the tabs root. */
    id: PropTypes.string,
    /** The `value` of the tab selected at first, for uncontrolled use. */
    defaultValue: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    /** The `value` of the selected tab, for controlled use. Pair it with `onValueChange`. */
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    /** Called with `(value, details)` whenever selection moves. */
    onValueChange: PropTypes.func,
};

Tabs.Tab = Tab;
Tabs.Panel = Panel;

export default Tabs;
