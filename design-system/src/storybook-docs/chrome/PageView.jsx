import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { createPopup, definePrimitive, popupContent, popupDescription, popupState, popupTitle } from '@ui-sdk/core';
import { dialogPreset } from '@ui-sdk/core/dialog';
import { usePart, usePrimitive } from '@ui-sdk/react/primitive';
import { IconButton, SegmentedControl } from '@/components';
import { inDocsPage } from '../lib/use-fit-scale.js';
import './PageView.scss';

/**
 * The view control of a full-page preview: Fit, 50%, 75%, 100% and Full
 * screen. A page always lays out at its real width and is scaled visually, so
 * its breakpoints never change with the zoom. Docs-only; not exported from
 * `@/components`.
 *
 * `always` draws the control on every page (the browser frame). `auto` draws
 * it only when the page is wider than its column, so a page that already fits
 * has nothing to fit. A PageView inside another passes through.
 */

export const ZOOMS = [
    { key: 'fit', label: 'Fit' },
    { key: '50', label: '50%', scale: 0.5 },
    { key: '75', label: '75%', scale: 0.75 },
    { key: '100', label: '100%', scale: 1 },
];

const PageViewContext = createContext(false);

/** True inside a PageView: an inner stage then renders its page bare and lets the outer view scale it. */
export const useInPageView = () => useContext(PageViewContext);
export const PageViewProvider = PageViewContext.Provider;

/** Rounds down to two decimals, so a scaled page is never a pixel wider than its column. */
const floor2 = (n) => Math.floor(n * 100) / 100;

/**
 * Full screen on ui-sdk's dialog behavior: Tab stays in, the rest of the page is
 * inert and holds still, and Escape closes it after anything open inside. The
 * layer is the page's own element, so it is a dialog only while it is open and
 * the page in it is never mounted again.
 */
const fullScreenDialog = definePrimitive({
    name: 'page-view',
    options: { open: 'boolean', onOpenChange: 'callback', onOpenChangeComplete: 'callback' },
    state: (options) => ({ ...popupState(options), modal: true }),
    sync: (options) => ({ open: options.open }),
    api: (context) => createPopup(context, { preset: dialogPreset, slot: 'layer' }),
    slots: (slot) => ({
        layer: popupContent((content) => slot({
            ...content,
            // ui-sdk turns off the shortcuts of anything in a closed popup. The page lives in this one,
            // so it counts as a popup only while it is open.
            connect: undefined,
            bind: (el, part) => {
                let release = null;
                const follow = () => {
                    const { mounted } = part.store.get();
                    if (mounted && !release) release = content.bind(el, part);
                    if (!mounted && release) {
                        release();
                        release = null;
                    }
                };
                follow();
                const stop = part.store.subscribe(follow);
                return () => {
                    stop();
                    release?.();
                };
            },
            props: { ...content.props, inline: 'boolean' },
            present: () => true,
            role: (state, part) => (state.mounted ? content.role(state, part) : undefined),
            attrs: (state, part) => (state.mounted ? content.attrs(state, part) : {}),
        })),
        title: popupTitle(slot),
        hint: popupDescription(slot),
    }),
});

/**
 * The zoom and the full-screen state of one page, and the width it lays out
 * at: its natural width (what it needs, or the well's width when it fits),
 * measured with the page set to the well's width so a fluid page never reads a
 * stale size. Full screen turns the same layer into a fixed, full-viewport
 * one, and focus returns to the control when it closes.
 */
export const usePageView = (mode = 'always') => {
    // On a docs page the default is Fit; a story's own canvas and the test runner keep the page at real size.
    const [picked, setZoom] = useState(null);
    const [inDocs, setInDocs] = useState(false);
    const [fullScreen, setFullScreen] = useState(false);
    // Opens once the way out is drawn, so focus can move to it.
    const [opened, setOpened] = useState(false);
    useLayoutEffect(() => setOpened(fullScreen), [fullScreen]);
    const dialog = usePrimitive(fullScreenDialog, {
        open: opened,
        onOpenChange: (next) => setFullScreen(next),
        // ui-sdk hides a popup as it closes. This one is the page itself, so it stays.
        onOpenChangeComplete: (next) => {
            if (!next) layerRef.current?.removeAttribute('hidden');
        },
    });
    const layerRef = useRef(null);
    const wellRef = useRef(null);
    const pageRef = useRef(null);
    const [wellWidth, setWellWidth] = useState(0);
    const [layoutWidth, setLayoutWidth] = useState(0);
    const [pageHeight, setPageHeight] = useState(0);
    const [overflowsDown, setOverflowsDown] = useState(false);

    useLayoutEffect(() => {
        setInDocs(inDocsPage(layerRef.current));
    }, []);
    const zoom = picked ?? (inDocs ? 'fit' : '100');

    useLayoutEffect(() => {
        const well = wellRef.current;
        const page = pageRef.current;
        if (!well || !page) return undefined;
        let lastWidth = 0;
        const measure = () => {
            const width = well.clientWidth;
            if (!width) return;
            lastWidth = width;
            page.style.inlineSize = `${width}px`;
            const natural = Math.max(width, page.scrollWidth);
            page.style.inlineSize = `${natural}px`;
            setWellWidth(width);
            setLayoutWidth(natural);
            setPageHeight(page.scrollHeight);
            setOverflowsDown(well.scrollHeight > well.clientHeight + 1);
        };
        measure();
        if (typeof ResizeObserver === 'undefined') return undefined;
        // The well is read only when its width changed and the page only for its height, so a
        // read never feeds the observer that triggered it.
        const readDown = () => setOverflowsDown(well.scrollHeight > well.clientHeight + 1);
        const wellObserver = new ResizeObserver(() => {
            if (well.clientWidth !== lastWidth) measure();
            else readDown();
        });
        const pageObserver = new ResizeObserver(() => {
            setPageHeight(page.scrollHeight);
            readDown();
        });
        wellObserver.observe(well);
        pageObserver.observe(page);
        return () => {
            wellObserver.disconnect();
            pageObserver.disconnect();
        };
    }, []);

    // Focus returns to the control that opened it, which only the closed bar draws, inside the layer.
    const wasFull = useRef(false);
    useEffect(() => {
        if (wasFull.current && !fullScreen) layerRef.current?.querySelector('[data-page-view-open]')?.focus();
        wasFull.current = fullScreen;
    }, [fullScreen]);

    const needed = layoutWidth > wellWidth + 1;
    const showBar = mode === 'always' || needed || fullScreen;
    const fitScale = layoutWidth ? Math.min(1, floor2(wellWidth / layoutWidth)) : 1;
    let scale = zoom === 'fit' ? fitScale : ZOOMS.find((z) => z.key === zoom).scale;
    if (fullScreen || !showBar) scale = 1;
    // A story's own canvas at real size: the drawn window is the viewport (see BrowserFrame).
    const windowed = !inDocs && !fullScreen && scale === 1;
    // Filling the window changes the page's own height, so it is read again in the same frame as the switch.
    useLayoutEffect(() => {
        if (pageRef.current) setPageHeight(pageRef.current.scrollHeight);
    }, [windowed]);
    return { windowed, overflowsDown, zoom, setZoom, fullScreen, setFullScreen, dialog, layerRef, wellRef, pageRef, layoutWidth, pageHeight, scale, showBar, needed };
};

/** The layer that holds the bar and the well: a fixed, full-viewport dialog in full screen. */
export const PageViewLayer = ({ view, className, children, ref }) => usePart(
    view.dialog,
    'layer',
    { inline: true, keepMounted: true, finalFocus: 'none' },
    {
        ref: (el) => {
            view.layerRef.current = el;
            if (typeof ref === 'function') ref(el);
            else if (ref) ref.current = el;
        },
        className: [className, view.fullScreen && 'plus-page-view--full'].filter(Boolean).join(' '),
        children: (
            <>
                {/* The dialog's title while closed too, hidden: an agent lists the view by it, with or without its bar. */}
                {!view.fullScreen && <PageViewTitle view={view} hidden>Full screen preview</PageViewTitle>}
                {children}
            </>
        ),
    },
    'div',
);

const PageViewTitle = ({ view, ...props }) => usePart(view.dialog, 'title', {}, props, 'span');
PageViewTitle.propTypes = { view: PropTypes.object.isRequired };
const PageViewHint = ({ view, ...props }) => usePart(view.dialog, 'hint', {}, props, 'span');
PageViewHint.propTypes = { view: PropTypes.object.isRequired };

/** The control bar: the zoom steps as one segmented control and Full screen as an icon button; in full screen, the way out. */
export const PageViewBar = ({ view }) => {
    if (view.fullScreen) {
        return (
            <div className="plus-page-view__bar plus-page-view__bar--full">
                <PageViewTitle view={view} className="plus-page-view__title">Full screen preview</PageViewTitle>
                <PageViewHint view={view} className="plus-page-view__hint">Press Escape to exit.</PageViewHint>
                <IconButton
                    icon="compress"
                    label="Exit full screen"
                    spacing="compact"
                    onClick={() => view.setFullScreen(false)}
                />
            </div>
        );
    }
    return (
        <div className="plus-page-view__bar">
            <span className="plus-page-view__title plus-page-view__label">Page preview</span>
            <SegmentedControl
                label="Page zoom"
                spacing="compact"
                options={ZOOMS.map(({ key, label }) => ({ value: key, label }))}
                value={view.zoom}
                onValueChange={view.setZoom}
            />
            <IconButton
                icon="expand"
                label="Full screen"
                spacing="compact"
                data-page-view-open
                onClick={() => view.setFullScreen(true)}
            />
        </div>
    );
};
PageViewBar.propTypes = { view: PropTypes.object.isRequired };

/** The page at its real width, scaled to the zoom; the well's height follows the scaled page. */
export const PageViewWell = ({ view, children }) => {
    const scaled = view.scale < 1 && view.layoutWidth > 0;
    const scrolls = view.fullScreen || (view.needed && view.zoom === '100') || Boolean(view.fills && view.overflowsDown);
    return (
        <div
            ref={view.wellRef}
            className="plus-page-view__well"
            data-zoom={view.fullScreen ? 'full' : view.zoom}
            data-scale={view.scale}
            // A scroll region the keyboard can reach. No landmark role, as in ScrollBar: a region would nest a page's own main.
            tabIndex={scrolls ? 0 : undefined}
            aria-label={scrolls ? 'Page preview, scrollable' : undefined}
            style={scaled ? { blockSize: Math.ceil(view.pageHeight * view.scale) } : undefined}
        >
            <div
                ref={view.pageRef}
                className="plus-page-view__page"
                style={{
                    inlineSize: view.layoutWidth || undefined,
                    transform: scaled ? `scale(${view.scale})` : undefined,
                }}
            >
                {children}
            </div>
        </div>
    );
};
PageViewWell.propTypes = { view: PropTypes.object.isRequired, children: PropTypes.node };

/**
 * A page of any width with the view control above it. Inside another view it
 * renders the page bare; the outer view scales it.
 */
export const PageView = React.forwardRef(({ mode = 'auto', children }, ref) => {
    const nested = useInPageView();
    return nested ? <>{children}</> : <PageViewRoot mode={mode} rootRef={ref}>{children}</PageViewRoot>;
});
PageView.displayName = 'PageView';
PageView.propTypes = { mode: PropTypes.oneOf(['always', 'auto']), children: PropTypes.node };

const PageViewRoot = ({ mode, rootRef, children }) => {
    const view = usePageView(mode);
    return (
        <PageViewProvider value>
            <PageViewLayer view={view} className="plus-page-view" ref={rootRef}>
                {view.showBar && <PageViewBar view={view} />}
                <PageViewWell view={view}>{children}</PageViewWell>
            </PageViewLayer>
        </PageViewProvider>
    );
};
PageViewRoot.propTypes = { mode: PropTypes.string, rootRef: PropTypes.any, children: PropTypes.node };
