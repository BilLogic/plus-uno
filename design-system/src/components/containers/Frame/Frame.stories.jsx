import { focusByKeyboard } from '../../_internal/overflowPlays';
import React, { useEffect, useRef, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { Breadcrumb, Button, ButtonItem, Card, DropdownMenu, IconButton, Logo, Modal, Page, PanelBody, PanelCloseAction, PanelContainer, PanelHeader, Popup, RadioGroup, Section, Sidebar, Skeleton, StatusTag, TextField, Tooltip } from '@/components';
import Frame, { PANEL_STORAGE_KEY } from './';
import { usePanelControl } from './PanelControl';
import { useSidebarControl } from '@/lib/sidebarControl';
import { footerTracks } from '@/storybook-docs/lib/full-bleed-footer.jsx';
import { FRAME_LAYOUT } from './frameLayout';
import { BrowserWindow, LiveAnatomy } from '@/storybook-docs/lib/docs-page-parts.jsx';
import { FitStage, ScreenStage, ScrollStage } from '@/storybook-docs/lib/fit-stage.jsx';
import { DemoPageHeader } from '../Page/pageDemo.jsx';
import { expectOverlayExit } from '@/storybook-docs/lib/overlay-motion-plays.js';
import { AreaStage, DrillStack, useDrillStack } from '@/lib/navigationMotion';
import { leadersCrossNoOtherPart, markersLevelWithParts } from '@/storybook-docs/lib/anatomy-asserts.js';
import { expectFullScale, expectNotInert } from '@/storybook-docs/lib/live-example-asserts.js';
import { MultiStepTask, MultiStepTaskType, TASK_BAR_TOKEN, TASK_STEPS, WINDOW_HEIGHT } from '@/storybook-docs/lib/multi-step-task.jsx';
import { computedShadow, px, tokenColor, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { inEveryColorMode } from '@/storybook-docs/lib/color-modes.js';
import { inTestRunner, pressAt, pressKey, setTestViewport, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import { MATCHES, conditionRules, setCondition } from '@/storybook-docs/lib/media-rules.js';
import { InAppFrame, RECORD_CRUMBS } from '@/storybook-docs/lib/docs-demo-parts.jsx';
import { MotionPreferenceContext } from '@/lib/motionPreference';
import { fullSizeStory } from '@/storybook-docs/lib/full-size.jsx';
import * as FullSizeCases from './FrameCases.jsx';
import * as FrameExample from './FrameExamples.jsx';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import { groupArgTypes } from '@/lib/propGroups.js';

/**
 * Frame — the app frame: the Sidebar beside the Page (and the Panel). Open, the Sidebar's own toggle ends its logo row; closed, the
 * Frame draws the toggle at the Page's top left.
 *
 * THE TEST SEAM IS THIS FILE. Each width story sets the viewport first, because
 * the layout tokens switch on `@media (min-width: …)`, then asserts what a
 * person sees: where the toggle sits, whether the sidebar docks or floats,
 * where the page starts, and how wide the content is. Every expected length
 * is read from its token through a probe, never typed in.
 */

const HEIGHT = 900;

const slot = (label, minHeight = '80px' /* demo frame */) => (
    <div
        style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight,
            border: 'var(--border-width-default) dashed var(--ds-border-bold)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--ds-text-subtle)',
            ...typeStyle('body-default'),
        }}
    >
        {label}
    </div>
);

const FrameWithSlots = (args) => (
    <InAppFrame {...args}>
        {slot('Content slot')}
        {slot('Content slot')}
    </InAppFrame>
);

export default {
    title: 'Components/Containers/Frame',
    id: 'components-containers-frame',
    component: Frame,
    tags: ['!dev', '!autodocs'],
    // Every Frame story is a whole app page, so each takes the toolbar's browser chrome.
    parameters: { layout: 'fullscreen', fullPage: true },
    // Each story starts with nothing remembered for the Panel.
    beforeEach: () => { window.sessionStorage.removeItem(PANEL_STORAGE_KEY); },
    render: FrameWithSlots,
    decorators: [
        // The geometry stories read settled layouts after clicks, so they hold motion off; the Space
        // motion stories below pin it on or off explicitly.
        (Story) => <MotionPreferenceContext.Provider value><Story /></MotionPreferenceContext.Provider>,
        // A width story renders at its stated width whatever the preview is. The
        // Frame sizes itself from its own box, so a box of that width makes it dock
        // or float as it does there. The runner also resizes the viewport to match.
        (Story, { parameters }) => (parameters.frameWidth
            ? <div style={{ width: parameters.frameWidth, minWidth: parameters.frameWidth }}><Story /></div>
            : <Story />),
    ],
    argTypes: groupArgTypes(Frame, {
        children: { table: { disable: true } },
        header: { table: { disable: true } },
        sidebar: { table: { disable: true } },
        style: { table: { disable: true } },
        sidebarDocked: {
            control: 'boolean',
            table: { category: 'Design' },
        },
        surfaceDirect: {
            control: 'boolean',
            table: { category: 'Design' },
        },
        panel: { table: { disable: true } },
        panelLabel: { control: false, table: { disable: true } },
        panelOpen: { control: false, table: { disable: true } },
        onPanelOpenChange: { control: false, table: { disable: true } },
        panelStorageKey: { control: false, table: { disable: true } },
        panelDefaultWidth: { control: false, table: { disable: true } },
        defaultPanelOpen: {
            control: 'boolean',
            table: { category: 'Design' },
        },
        panelPeek: {
            control: 'boolean',
            table: { category: 'Design' },
        },
        contentAs: { control: false, table: { disable: true } },
        contentClassName: { control: false, table: { disable: true } },
        width: {
            control: 'select',
            options: ['default', 'full', 'reading'],
            table: { category: 'Design' },
        },
        id: { control: false, table: { disable: true, category: 'Development' } },
        className: { control: false, table: { disable: true, category: 'Development' } },
    }),
};

/* ------------------------------------------------------------- probes */

const parts = (canvasElement) => {
    const frame = canvasElement.querySelector('.plus-frame');
    const canvas = within(canvasElement);
    return {
        frame,
        canvas,
        // The toggle that shows: the Page's (Open sidebar) while the Sidebar is
        // closed, else the Sidebar's own (Close sidebar). Read it when needed.
        get toggle() {
            return canvas.queryByRole('button', { name: 'Open sidebar' }) ?? canvas.queryByRole('button', { name: 'Close sidebar' });
        },
        pageToggle: () => canvas.queryByRole('button', { name: 'Open sidebar' }),
        surface: frame.querySelector('.plus-frame__surface'),
        content: frame.querySelector('.plus-frame__content'),
        // The Sidebar's `nav` is the navigation landmark; the box around it is what docks or floats.
        // Role queries do not know `inert`, which takes the Sidebar out of reach under a modal Panel.
        sidebar: () => {
            const box = canvas.queryByRole('navigation', { name: 'Main' })?.closest('.plus-frame__sidebar');
            return box && !box.closest('[inert]') ? box : null;
        },
        // Under an open modal the page is hidden from assistive tech, so the
        // Sidebar is found among the hidden roles: still there, still docked.
        coveredSidebar: () => canvas.queryByRole('navigation', { name: 'Main', hidden: true })?.closest('.plus-frame__sidebar') ?? null,
        edge: () => frame.querySelector('.plus-frame__edge'),
    };
};

const rect = (el) => el.getBoundingClientRect();

/** Under reduced motion a closing Sidebar fades out in place; wait until it has left the flow. */
const faded = (frame) => waitFor(() => expect(frame.querySelector('.plus-frame__sidebar[data-leaving]'), 'the closing Sidebar has faded out').toBeNull());

/** Where `el` sits relative to the frame's top-left corner. */
const offset = (frame, el) => ({ x: rect(el).left - rect(frame).left, y: rect(el).top - rect(frame).top });

/** The surface's padding in pixels (all four sides share one token). */
const surfacePad = (surface) => px(getComputedStyle(surface).paddingLeft);

/**
 * The toggle sits on the logo row's center line (y 42, the top band): closed, at the Page's
 * top left on the icon column (x 32); open, at the end of the Sidebar's logo
 * row on the trailing column (x 208).
 */
const expectToggleHome = async (frame, toggle) => {
    const at = offset(frame, toggle);
    const r = rect(toggle);
    const open = toggle.getAttribute('aria-label') === 'Close sidebar';
    await expect(at.x + r.width / 2, open ? 'toggle on the trailing column' : 'toggle on the icon column').toBeCloseTo(open ? 208 : 32, 0);
    await expect(at.y + r.height / 2, 'toggle on the logo row\'s center line').toBeCloseTo(42, 0);
    await expect(r.height, 'toggle height').toBeCloseTo(tokenLength(frame, '--control-md'), 0);
};

/** A floating sidebar (peek or under 1024): overlay fill and shadow, over the page, and no Blanket under it. */
const expectFloating = async (frame, aside, surface, surfaceLeftBefore) => {
    await expect(getComputedStyle(aside).position).toBe('absolute');
    await expect(getComputedStyle(aside).boxShadow, 'floating sidebar shadow')
        .toBe(computedShadow(frame, 'var(--ds-shadow-overlay)'));
    await expect(rect(aside).width, 'sidebar width').toBeCloseTo(tokenLength(frame, '--frame-sidebar-width'), 0);
    await inEveryColorMode(async (mode) => {
        await expect(getComputedStyle(aside).backgroundColor, `${mode}: on the overlay surface`).toBe(tokenColor(frame, '--ds-surface-overlay'));
        await expect(getComputedStyle(aside).outlineColor, `${mode}: the material edge`).toBe(tokenColor(frame, '--ds-border-material'));
    });
    await expect(rect(aside).top, 'the raised sidebar runs from the top').toBeCloseTo(rect(frame).top, 0);
    await expect(rect(aside).bottom, 'the raised sidebar runs to the foot').toBeCloseTo(rect(frame).bottom, 0);
    await expect(rect(surface).left, 'the surface did not move').toBeCloseTo(surfaceLeftBefore, 0);
    // No Blanket: a point on the page beside the sidebar still hits the page.
    const s = rect(surface);
    const hit = document.elementFromPoint(s.right - 40, s.top + 40);
    await expect(surface.contains(hit), 'nothing covers the page beside the floating sidebar').toBe(true);
};

const atViewport = (width, run) => withTestViewport(width, HEIGHT, run);

/** No seams: the Page runs to the top, right and bottom edges. */
const expectNoSeam = async (frame, surface) => {
    await expect(rect(surface).top - rect(frame).top, 'the Page runs to the top').toBeCloseTo(0, 0);
    await expect(rect(frame).right - rect(surface).right, 'no seam on the right').toBeCloseTo(0, 0);
    await expect(rect(frame).bottom - rect(surface).bottom, 'no seam at the bottom').toBeCloseTo(0, 0);
};

/** The Page is flush: no corner rounds, docked or not. */
const expectCorner = async (frame, surface) => {
    const style = getComputedStyle(surface);
    await expect(px(style.borderTopLeftRadius), 'top-left is square').toBeCloseTo(0, 0);
    await expect(px(style.borderTopRightRadius), 'top-right is square').toBeCloseTo(0, 0);
    await expect(px(style.borderBottomRightRadius), 'bottom-right is square').toBeCloseTo(0, 0);
    await expect(px(style.borderBottomLeftRadius), 'bottom-left is square').toBeCloseTo(0, 0);
};

/* ------------------------------------------------------------- stories */

export const Overview = {
    play: async ({ canvasElement, globals = {}, parameters = {} }) => {
        const canvas = within(canvasElement);
        const expected = parameters.browserFrame || globals.plusBrowser || 'chrome';
        const browserFrame = canvasElement.querySelector('.plus-browser-frame');
        if (expected === 'none') {
            await expect(browserFrame, 'plusBrowser: none renders no browser frame').toBeNull();
        } else {
            await expect(browserFrame, 'Full-page stories render with a browser frame').not.toBeNull();
            await expect(browserFrame).toHaveAttribute('data-browser', expected);
            await expect(browserFrame.querySelector('.plus-browser-frame__toolbar')).not.toBeNull();
        }
    },
};

/** Opting a full page out of the toolbar's browser frame via `parameters.browserFrame: 'none'`. */
export const WithoutBrowserFrame = {
    parameters: { browserFrame: 'none', docs: { disable: true } },
    play: async ({ canvasElement }) => {
        await expect(canvasElement.querySelector('.plus-browser-frame'), 'browserFrame: none opts out of the browser frame').toBeNull();
        await expect(canvasElement.querySelector('.plus-frame')).not.toBeNull();
    },
};

/**
 * In every color mode the frame is the sunken blanket in the body text color,
 * and the surface is the default surface edged by the surface border, so the
 * pair moves together. Docked, the sidebar ends in a 1px border-color divider,
 * flush against the surface, so the surface edge (where increased contrast
 * draws one) lies over the divider instead of beside it.
 */
export const ColorModes = {
    parameters: { docs: { disable: true } },
    play: async ({ canvasElement }) => withTestViewport(1024, HEIGHT, async () => {
        const { frame, surface, sidebar } = parts(canvasElement);
        const lightSunken = tokenColor(canvasElement, '--ds-surface-sunken');
        await waitFor(() => expect(getComputedStyle(sidebar()).position, 'docked at 1024, in flow').not.toBe('absolute'));
        const aside = sidebar();
        await expect(rect(aside).right, 'the sidebar sits flush against the surface').toBeCloseTo(rect(surface).left, 0);
        const surfaceEdge = '0 0 0 var(--page-border-width) var(--ds-border-surface)';
        const edgeLine = 'var(--border-width-default) 0 0 0 var(--ds-border)';
        await expect(tokenLength(frame, '--stroke-2'), 'the surface edge covers the divider')
            .toBeGreaterThanOrEqual(tokenLength(frame, '--border-width-default'));
        await inEveryColorMode(async (mode) => {
            const frameStyle = getComputedStyle(frame);
            const surfaceStyle = getComputedStyle(surface);
            const asideStyle = getComputedStyle(aside);
            await expect(frameStyle.backgroundColor, `${mode}: the frame is sunken`).toBe(tokenColor(canvasElement, '--ds-surface-sunken'));
            await expect(frameStyle.color, `${mode}: frame text`).toBe(tokenColor(canvasElement, '--ds-text'));
            await expect(surfaceStyle.backgroundColor, `${mode}: the surface`).toBe(tokenColor(canvasElement, '--ds-surface'));
            await expect(surfaceStyle.boxShadow, `${mode}: the surface edge`)
                .toBe(computedShadow(canvasElement, surfaceEdge));
            await expect(asideStyle.backgroundColor, `${mode}: the docked sidebar stays sunken`).toBe(tokenColor(canvasElement, '--ds-surface-sunken'));
            await expect(asideStyle.boxShadow, `${mode}: the docked sidebar's 1px edge in the border color`)
                .toBe(computedShadow(canvasElement, edgeLine));
            if (mode.startsWith('dark')) {
                await expect(frameStyle.backgroundColor, `${mode}: the frame moves with the mode`).not.toBe(lightSunken);
            }
        });
    }),
};

export const Reading = { args: { width: 'reading' } };

/**
 * Docs examples. They render inline at a fixed height, so they follow the
 * toolbar's color mode like the rest of the page. Hidden from the sidebar.
 */
const DOCS_HEIGHT = '420px'; /* token gap: 420px */
const DocsFrame = (args) => <FrameWithSlots {...args} height={DOCS_HEIGHT} />;

export const DocsOverview = { render: DocsFrame, parameters: { layout: 'padded' } };

export const DocsReading = { render: DocsFrame, args: { width: 'reading' }, parameters: { layout: 'padded' } };

/** The content grid at the docs height: a full-width child, then a 4 and an 8. */
export const DocsContentGrid = {
    render: (args) => (
        <InAppFrame {...args} height={DOCS_HEIGHT}>
            {slot('Full width')}
            <div style={{ gridColumn: 'span 4' }}>{slot('4 columns')}</div>
            <div style={{ gridColumn: 'span 8' }}>{slot('8 columns')}</div>
        </InAppFrame>
    ),
    parameters: { layout: 'padded' },
};

/**
 * Do and don't pair variants for the Frame story args. The docs page uses
 * `FrameCases` directly for its inline examples;
 * these stories carry no play because they are static arg configurations.
 */

/** Do: an app page supplies its Sidebar, its breadcrumb and its content. */
export const PairWithSidebar = { args: { breadcrumbs: RECORD_CRUMBS } };

/** Don't: the same page with no Sidebar, so there is no navigation and no toggle. */
export const PairWithoutSidebar = { args: { sidebar: undefined } };

/** Don't: a page title in the header row in place of the breadcrumb. */
export const PairTitleInHeader = {
    args: { header: <span style={{ ...typeStyle('heading-lg'), color: 'var(--ds-text)' }}>Dashboard</span> },
};

/** The playground: the frame at the docs height, with its layout props live. */
export const Interactive = {
    render: DocsFrame,
    args: { width: 'default', surfaceDirect: false },
    parameters: { layout: 'padded' },
};

/**
 * The sidebar floating: a closed sidebar peeked over the page. The story
 * hovers the frame's left edge once it mounts, which is what a pointer does.
 */
const FrameDemo = ({ peek = false, ...args }) => {
    const ref = useRef(null);
    useEffect(() => {
        if (!peek) return;
        const edge = ref.current?.querySelector('.plus-frame__edge');
        edge?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));
    }, [peek]);
    return (
        <div ref={ref}>
            <FrameWithSlots {...args} sidebarDocked={peek ? false : args.sidebarDocked} height={DOCS_HEIGHT} />
        </div>
    );
};

const PeekedFrame = (args) => <FrameDemo {...args} peek />;

export const Floating = {
    render: PeekedFrame,
    parameters: { layout: 'padded' },
    play: async ({ canvasElement }) => {
        const { frame, sidebar } = parts(canvasElement);
        await waitFor(() => expect(sidebar(), 'the sidebar peeks').not.toBeNull());
        await expect(getComputedStyle(sidebar()).position).toBe('absolute');
        await expect(getComputedStyle(sidebar()).boxShadow, 'floating sidebar shadow')
            .toBe(computedShadow(frame, 'var(--ds-shadow-overlay)'));
    },
};

/** 768: the Sidebar is collapsed; the left edge peeks it, an outside click closes it, the toggle opens it as an overlay (it never docks under 1024). */
export const Medium768 = {
    parameters: { frameWidth: 768 },
    play: async ({ canvasElement }) => atViewport(768, async () => {
        const p = parts(canvasElement);
        const { frame, surface, content, sidebar, edge } = p;
        await waitFor(() => expect(sidebar(), `closed below 1024 (found ${sidebar()?.className}, viewport ${window.innerWidth})`).toBeNull());
        await faded(frame);
        const toggle = p.toggle;
        await expectToggleHome(frame, toggle);
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');

        await expect(offset(frame, surface).x, 'surface starts at the window edge').toBeCloseTo(0, 0);
        await expect(surfacePad(surface), 'surface pad').toBeCloseTo(tokenLength(frame, '--page-pad'), 0);
        await expect(surfacePad(surface), 'surface pad is 24 at every width').toBeCloseTo(24, 0);
        await expect(rect(content).width, 'content width').toBeCloseTo(tokenLength(frame, '--content-width'), 0);
        await expectNoSeam(frame, surface);

        // Hovering the toggle peeks nothing: the toggle is a button, not a hover zone.
        const surfaceLeft = rect(surface).left;
        await userEvent.hover(toggle);
        await new Promise((resolve) => { setTimeout(resolve, 100); });
        await expect(sidebar(), 'no peek from the toggle').toBeNull();
        await userEvent.unhover(toggle);

        // Hovering the left edge peeks it, floating.
        await userEvent.hover(edge());
        await waitFor(() => expect(sidebar()).not.toBeNull());
        await expectFloating(frame, sidebar(), surface, surfaceLeft);
        await expectCorner(frame, surface);

        // An outside click closes it.
        await userEvent.click(surface);
        await waitFor(() => expect(sidebar()).toBeNull());

        // Hovering the left edge again peeks it again.
        await userEvent.hover(edge());
        await waitFor(() => expect(sidebar()).not.toBeNull());
        await expectFloating(frame, sidebar(), surface, surfaceLeft);

        // Escape closes a peek.
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(sidebar()).toBeNull());

        // A click opens it by hand. Under 1024 it never docks: it floats over the Page as an overlay.
        await userEvent.click(p.toggle);
        await waitFor(() => expect(sidebar()).not.toBeNull());
        await new Promise((resolve) => { setTimeout(resolve, 400); });
        await expect(sidebar(), 'it stays open once the pointer leaves').not.toBeNull();
        await expectFloating(frame, sidebar(), surface, surfaceLeft);
        await expect(p.toggle, 'the Sidebar\'s own toggle now').toHaveAttribute('aria-label', 'Close sidebar');
        await expect(p.toggle).toHaveAttribute('aria-expanded', 'true');
        await expect(rect(content).width, 'the Page keeps its width').toBeCloseTo(tokenLength(frame, '--content-width'), 0);
        await expectCorner(frame, surface);
        await expectToggleHome(frame, p.toggle);

        // An outside click closes an overlay Sidebar.
        await userEvent.click(surface);
        await waitFor(() => expect(sidebar()).toBeNull());
        await expect(p.toggle).toHaveAttribute('aria-expanded', 'false');
    }),
};

/**
 * 768: one Escape closes the floating Sidebar and hands focus to the Page's
 * toggle, even while a toggle's Tooltip shows; a menu opened inside it takes
 * Escape first. It stays a plain box, not a dialog.
 */
export const FloatingSidebarEscapeAt768 = {
    parameters: { frameWidth: 768 },
    play: async ({ canvasElement }) => atViewport(768, async () => {
        const p = parts(canvasElement);
        const doc = canvasElement.ownerDocument;
        await waitFor(() => expect(p.sidebar(), 'closed below 1024').toBeNull());

        // Opened by keyboard, focus follows to the Sidebar's own toggle, and its Tooltip shows.
        p.toggle.focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(p.sidebar()).not.toBeNull());
        await expect(p.sidebar(), 'no dialog role of its own').not.toHaveAttribute('role');
        await waitFor(() => expect(p.toggle, 'focus is on the Sidebar\'s toggle').toHaveFocus());
        await waitFor(() => expect(doc.querySelector('[role="tooltip"][data-open]'), 'the toggle\'s Tooltip shows').not.toBeNull());

        // The user never asked for that Tooltip, so it costs no press: one
        // Escape closes the Sidebar, and focus goes back to the Page's toggle.
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(p.sidebar(), 'one Escape closes it').toBeNull());
        await waitFor(() => expect(doc.activeElement, 'focus is on the Page\'s toggle').toBe(p.toggle));
        await expect(p.toggle).toHaveAttribute('aria-label', 'Open sidebar');

        // Focus that has moved out to the Page still comes back to the toggle on Escape.
        await userEvent.click(p.toggle);
        await waitFor(() => expect(p.sidebar()).not.toBeNull());
        p.content.setAttribute('tabindex', '-1');
        p.content.focus();
        await waitFor(() => expect(p.content).toHaveFocus());
        await expect(p.sidebar(), 'focus leaving does not close it').not.toBeNull();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(p.sidebar()).toBeNull());
        await waitFor(() => expect(doc.activeElement, 'focus is on the Page\'s toggle').toBe(p.toggle));
        p.content.removeAttribute('tabindex');

        // A menu the user opened inside the Sidebar takes the first Escape; the second closes the Sidebar.
        await userEvent.click(p.toggle);
        await waitFor(() => expect(p.sidebar()).not.toBeNull());
        const account = within(p.sidebar()).getByRole('button', { name: /account menu/ });
        await userEvent.click(account);
        await waitFor(() => expect(account, 'the account menu is open').toHaveAttribute('aria-expanded', 'true'));
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(account, 'the first Escape closes the menu').toHaveAttribute('aria-expanded', 'false'));
        await expect(p.sidebar(), 'the Sidebar stays open').not.toBeNull();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(p.sidebar(), 'the second Escape closes the Sidebar').toBeNull());
        await waitFor(() => expect(doc.activeElement, 'focus is on the Page\'s toggle').toBe(p.toggle));

        // A peek closed by Escape hands focus to the toggle too, with the Page's
        // toggle still focused and its Tooltip showing.
        await userEvent.hover(p.edge());
        await waitFor(() => expect(p.sidebar()).not.toBeNull());
        await waitFor(() => expect(doc.querySelector('[role="tooltip"][data-open]'), 'the Page\'s toggle shows its Tooltip').not.toBeNull());
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(p.sidebar(), 'one Escape closes the peek').toBeNull());
        await waitFor(() => expect(doc.activeElement, 'focus is on the Page\'s toggle').toBe(p.toggle));
    }),
};

/** A floating Sidebar with a Popup opened from it, drawn outside the Frame, whose button has a Tooltip. */
const WithSidebarPopup = (args) => (
    <div style={{ height: '100vh' }}>
        <Frame
            header={<Breadcrumb items={RECORD_CRUMBS} />}
            sidebar={(
                <>
                    <Sidebar user="tutor" activeTabId="home" account={{ id: 'story', name: 'John Doe', role: 'Tutor' }} />
                    <Popup trigger={<Button text="Options" />} placement="right" label="Options">
                        <Tooltip text="Moves the record to the archive" delayShow={0}>
                            <Button text="Archive" />
                        </Tooltip>
                    </Popup>
                </>
            )}
            {...args}
        >
            {slot('Content slot')}
        </Frame>
    </div>
);

/**
 * 768: a Tooltip inside a popup drawn outside the Frame keeps today's Escape:
 * it closes the Tooltip only, so the floating Sidebar that opened the popup stays.
 */
export const PopupTooltipKeepsSidebarAt768 = {
    parameters: { frameWidth: 768 },
    render: WithSidebarPopup,
    play: async ({ canvasElement }) => atViewport(768, async () => {
        const p = parts(canvasElement);
        const doc = canvasElement.ownerDocument;
        await userEvent.click(p.toggle);
        await waitFor(() => expect(p.sidebar()).not.toBeNull());
        await userEvent.click(within(p.sidebar()).getByRole('button', { name: 'Options' }));
        const archive = await within(doc.body).findByRole('button', { name: 'Archive' });
        await expect(p.frame.contains(archive), 'the popup is drawn outside the Frame').toBe(false);

        // Reach its button by keyboard, so its Tooltip opens on focus.
        archive.blur();
        focusByKeyboard(archive);
        await expect(archive).toHaveFocus();
        await waitFor(() => expect(doc.querySelector('[role="tooltip"][data-open]'), 'its Tooltip shows').not.toBeNull());

        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(doc.querySelector('[role="tooltip"][data-open]'), 'Escape closes the Tooltip').toBeNull());
        await expect(p.sidebar(), 'the Sidebar stays open').not.toBeNull();
        await expect(p.toggle, 'still showing').toHaveAttribute('aria-expanded', 'true');
    }),
};

/** 1024: the sidebar docks; the toggle closes it and does not move. */
export const Large1024 = {
    parameters: { frameWidth: 1024 },
    play: async ({ canvasElement }) => atViewport(1024, async () => {
        const p = parts(canvasElement);
        const { frame, surface, content, sidebar } = p;
        await waitFor(() => expect(sidebar(), 'docked from 1024').not.toBeNull());
        await expectToggleHome(frame, p.toggle);
        await expect(getComputedStyle(sidebar()).position).not.toBe('absolute');
        await expect(offset(frame, surface).x).toBeCloseTo(tokenLength(frame, '--frame-sidebar-width'), 0);
        await expect(surfacePad(surface)).toBeCloseTo(tokenLength(frame, '--page-pad'), 0);
        await expect(surfacePad(surface), 'surface pad is 24 at every width').toBeCloseTo(24, 0);
        await expect(rect(content).width).toBeCloseTo(tokenLength(frame, '--content-width'), 0);
        await expectNoSeam(frame, surface);
        await expectCorner(frame, surface);

        // Landmarks: the Page is the main, the Sidebar's nav is the navigation, and nothing is a bare "sidebar" aside.
        await expect(p.canvas.getByRole('main')).toBe(content);
        await expect(p.canvas.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
        await expect(frame.querySelector('aside'), 'no aside landmark').toBeNull();

        // The sidebar's rows are the 32 item height.
        const tab = within(sidebar()).getAllByRole('button')[0];
        await expect(rect(tab).height, 'sidebar row height').toBeCloseTo(tokenLength(frame, '--control-md'), 0);

        await userEvent.click(p.toggle);
        await waitFor(() => expect(sidebar()).toBeNull());
        await faded(frame);
        await expect(offset(frame, surface).x, 'closed: the surface runs to the window edge').toBeCloseTo(0, 0);
        await expectCorner(frame, surface);
        await expectToggleHome(frame, p.toggle);
        await waitFor(() => expect(p.toggle, 'focus follows to the Page\'s toggle').toHaveFocus());

        // Closed at 1024, the left edge still peeks without pushing.
        const surfaceLeft = rect(surface).left;
        await userEvent.hover(p.edge());
        await waitFor(() => expect(sidebar()).not.toBeNull());
        await expectFloating(frame, sidebar(), surface, surfaceLeft);
    }),
};

/** Ctrl+[ toggles the Sidebar, and the corner follows it in the same frame. */
export const CtrlBracketToggle = {
    parameters: { frameWidth: 1440 },
    play: async ({ canvasElement }) => atViewport(1440, async () => {
        const p = parts(canvasElement);
        const { frame, surface, sidebar } = p;
        await waitFor(() => expect(sidebar(), 'docked at 1440').not.toBeNull());
        await expectCorner(frame, surface);
        await expect(p.toggle).toHaveAttribute('aria-keyshortcuts', 'Control+[ Meta+[');

        await userEvent.keyboard('{Control>}[[{/Control}');
        await waitFor(() => expect(sidebar(), 'Ctrl+[ closes it').toBeNull());
        await faded(frame);
        await expect(offset(frame, surface).x, 'the Page runs to the window edge').toBeCloseTo(0, 0);
        await expectCorner(frame, surface);

        await userEvent.keyboard('{Control>}[[{/Control}');
        await waitFor(() => expect(sidebar(), 'Ctrl+[ opens it again').not.toBeNull());
        await expect(offset(frame, surface).x).toBeCloseTo(tokenLength(frame, '--frame-sidebar-width'), 0);
        await expectCorner(frame, surface);
    }),
};

/** Ctrl+[ under 1024 opens the Sidebar as an overlay, since it never docks there, and closes it again. */
export const CtrlBracketAt768 = {
    parameters: { frameWidth: 768 },
    play: async ({ canvasElement }) => atViewport(768, async () => {
        const { frame, surface, sidebar } = parts(canvasElement);
        await expect(sidebar()).toBeNull();
        await userEvent.keyboard('{Control>}[[{/Control}');
        await waitFor(() => expect(sidebar(), 'Ctrl+[ opens it').not.toBeNull());
        await expect(getComputedStyle(sidebar()).position, 'as an overlay, not docked').toBe('absolute');
        await expectCorner(frame, surface);
        await userEvent.keyboard('{Control>}[[{/Control}');
        await waitFor(() => expect(sidebar(), 'Ctrl+[ closes it').toBeNull());
    }),
};

/** The Page meets the Sidebar at a hairline: the Sidebar's 1px edge lies on the Page's first pixel, with no gap. */
export const SidebarMeetsPage = {
    parameters: { frameWidth: 1440 },
    play: async ({ canvasElement }) => atViewport(1440, async () => {
        const { frame, surface, sidebar } = parts(canvasElement);
        await waitFor(() => expect(sidebar()).not.toBeNull());
        await expect(rect(sidebar()).right, 'no gap between the Sidebar and the Page').toBeCloseTo(rect(surface).left, 0);
        await expect(getComputedStyle(sidebar()).boxShadow, 'a 1px edge in the border color')
            .toBe(computedShadow(frame, 'var(--border-width-default) 0 0 0 var(--ds-border)'));
        await expectNoSeam(frame, surface);
    }),
};

/** 1440: the surface pads 24. */
export const XLarge1440 = {
    parameters: { frameWidth: 1440 },
    play: async ({ canvasElement }) => atViewport(1440, async () => {
        const p = parts(canvasElement);
        const { frame, surface, content, sidebar } = p;
        await waitFor(() => expect(sidebar()).not.toBeNull());
        await expectToggleHome(frame, p.toggle);
        await expect(surfacePad(surface), 'surface pad from 1440').toBeCloseTo(tokenLength(frame, '--page-pad'), 0);
        await expect(surfacePad(surface), 'surface pad is 24 at every width').toBeCloseTo(24, 0);
        await expect(rect(content).width).toBeCloseTo(tokenLength(frame, '--content-width'), 0);
    }),
};

/** 1440: a Page inside the Frame adds no pad of its own; the content sits one 24 pad from the surface edge. */
export const PageInset1440 = {
    parameters: { frameWidth: 1440 },
    render: () => (
        <Frame sidebar={<Sidebar user="tutor" activeTabId="home" account={{ name: 'Maya Rodriguez', email: 'maya@plus.org' }} />}>
            <Page title="Members">
                <Section title="Roster">Rows go here.</Section>
            </Page>
        </Frame>
    ),
    play: async ({ canvasElement }) => atViewport(1440, async () => {
        const { frame, surface } = parts(canvasElement);
        const page = surface.querySelector('.plus-container-page');
        const title = page.querySelector('.plus-container-page-title');
        const pad = tokenLength(frame, '--page-pad');
        await expect(px(getComputedStyle(page).paddingLeft), 'the Page adds no pad inside a Frame').toBeCloseTo(0, 0);
        await expect(rect(title).left - rect(surface).left, 'content inset from the surface edge').toBeCloseTo(pad, 0);
    }),
};

/** 1600: content caps at 1232 and centers in the surface. */
export const Wide1600 = {
    parameters: { frameWidth: 1600 },
    play: async ({ canvasElement }) => atViewport(1600, async () => {
        const p = parts(canvasElement);
        const { frame, surface, content } = p;
        await waitFor(() => expect(p.toggle).not.toBeNull());
        await expectToggleHome(frame, p.toggle);
        const max = tokenLength(frame, '--content-max-width');
        await expect(rect(content).width, 'content caps').toBeCloseTo(max, 0);
        const pad = surfacePad(surface);
        const left = rect(content).left - (rect(surface).left + pad);
        const right = (rect(surface).right - pad) - rect(content).right;
        await expect(left, 'content is centered').toBeGreaterThan(0);
        await expect(left).toBeCloseTo(right, 0);
    }),
};

/** Reading pages cap at 864. */
export const ReadingAt1440 = {
    parameters: { frameWidth: 1440 },
    args: { width: 'reading' },
    play: async ({ canvasElement }) => atViewport(1440, async () => {
        const { frame, content } = parts(canvasElement);
        await expect(rect(content).width).toBeCloseTo(tokenLength(frame, '--content-max-width-reading'), 0);
    }),
};

/** The content grid: 12 columns with a 16 gutter, children span the whole row by default. */
export const ContentGrid = {
    parameters: { frameWidth: 1440 },
    render: (args) => (
        <div style={{ height: '100vh' }}>
            <Frame sidebar={<Sidebar user="tutor" account={{ id: 'story', name: 'John Doe', role: 'Tutor' }} />} {...args}>
                {slot('Full width')}
                <div style={{ gridColumn: 'span 4' }}>{slot('4 columns')}</div>
                <div style={{ gridColumn: 'span 8' }}>{slot('8 columns')}</div>
            </Frame>
        </div>
    ),
    play: async ({ canvasElement }) => atViewport(1440, async () => {
        const { frame, content } = parts(canvasElement);
        const style = getComputedStyle(content);
        await expect(style.gridTemplateColumns.split(' ')).toHaveLength(12);
        await expect(px(style.columnGap), 'gutter').toBeCloseTo(tokenLength(frame, '--grid-gutter'), 0);
        const [full, four, eight] = content.children;
        await expect(rect(full).width).toBeCloseTo(rect(content).width, 0);
        const column = tokenLength(frame, '--grid-width-column');
        const gutter = tokenLength(frame, '--grid-gutter');
        await expect(rect(four).width, 'four columns and three gutters').toBeCloseTo(4 * column + 3 * gutter, 0);
        await expect(rect(eight).left - rect(four).right, 'one gutter between').toBeCloseTo(gutter, 0);
    }),
};

/* ------------------------------------------------------------- modals */

/**
 * A page with a modal. Opening a modal closes a floating sidebar and leaves a
 * docked one alone; Escape then closes the modal only, and focus goes back to
 * what opened it. A trigger inside the floating sidebar leaves with the
 * sidebar, so focus goes to the Page's toggle instead.
 */
const WithModal = (args) => {
    const [open, setOpen] = useState(false);
    const close = () => setOpen(false);
    return (
        <div style={{ height: '100vh' }}>
            <Frame
                header={<Breadcrumb items={RECORD_CRUMBS} />}
                sidebar={(
                    <>
                        <Sidebar user="tutor" activeTabId="home" account={{ id: 'story', name: 'John Doe', role: 'Tutor' }} />
                        <Button text="Preferences" onClick={() => setOpen(true)} />
                    </>
                )}
                {...args}
            >
                <div>
                    <Button appearance="primary" text="Page settings" onClick={() => setOpen(true)} />
                </div>
                {slot('Content slot')}
            </Frame>
            <Modal
                open={open}
                width="6-col"
                title="Settings"
                body="Opening this closed the floating sidebar."
                primaryButton={{ text: 'Done', onClick: close }}
                onOpenChange={(open) => !open && close()}
            />
        </div>
    );
};

const dialog = (canvasElement) => within(canvasElement.ownerDocument.body).queryByRole('dialog', { name: 'Settings' });

/** Hover the frame's left edge until the sidebar floats over the page. */
const peekSidebar = async ({ edge, sidebar }) => {
    await waitFor(() => expect(edge()).not.toBeNull());
    await userEvent.hover(edge());
    await waitFor(() => expect(sidebar()).not.toBeNull());
    await expect(getComputedStyle(sidebar()).position, 'floating').toBe('absolute');
};

/** 768: a modal opened from the page closes the floating sidebar; Escape closes the modal only. */
export const ModalClosesFloatingSidebar = {
    parameters: { frameWidth: 768 },
    render: WithModal,
    play: async ({ canvasElement }) => atViewport(768, async () => {
        const p = parts(canvasElement);
        await peekSidebar(p);

        // A keyboard press on a page button, so no outside click closes the peek first.
        const trigger = p.canvas.getByRole('button', { name: 'Page settings' });
        trigger.focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(dialog(canvasElement)).not.toBeNull());
        await waitFor(() => expect(p.sidebar(), 'the floating sidebar closed').toBeNull());

        // Escape closes the modal, and only the modal.
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(dialog(canvasElement)).toBeNull());
        await expect(p.sidebar(), 'the sidebar stays closed').toBeNull();
        await waitFor(() => expect(canvasElement.ownerDocument.activeElement, 'focus is back on the trigger').toBe(trigger));
    }),
};

/** 768: a trigger inside the floating sidebar leaves with it; focus lands on the toggle. */
export const ModalFromFloatingSidebar = {
    parameters: { frameWidth: 768 },
    render: WithModal,
    play: async ({ canvasElement }) => atViewport(768, async () => {
        const p = parts(canvasElement);
        await peekSidebar(p);

        await userEvent.click(within(p.sidebar()).getByRole('button', { name: 'Preferences' }));
        await waitFor(() => expect(dialog(canvasElement)).not.toBeNull());
        await waitFor(() => expect(p.sidebar(), 'the floating sidebar closed').toBeNull());
        await settled(p.frame);

        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(dialog(canvasElement)).toBeNull());
        await expect(p.sidebar()).toBeNull();
        await waitFor(() => expect(canvasElement.ownerDocument.activeElement, 'focus goes to the toggle').toBe(p.toggle));
    }),
};

/** A Modal over the Frame whose button has a Tooltip. */
const WithModalTooltip = (args) => {
    const [open, setOpen] = useState(false);
    return (
        <div style={{ height: '100vh' }}>
            <InAppFrame breadcrumbs={RECORD_CRUMBS} {...args}>
                <div>
                    <Button appearance="primary" text="Page settings" onClick={() => setOpen(true)} />
                </div>
                {slot('Content slot')}
            </InAppFrame>
            <Modal
                open={open}
                width="6-col"
                title="Settings"
                body={(
                    <Tooltip text="Puts every setting back" delayShow={0}>
                        <Button text="Reset" />
                    </Tooltip>
                )}
                onOpenChange={(open) => !open && setOpen(false)}
            />
        </div>
    );
};

/**
 * 768: a Tooltip inside a Modal keeps its own Escape: the first press closes
 * the Tooltip and the Modal stays, the next closes the Modal. The Sidebar the
 * Modal closed stays closed.
 */
export const ModalTooltipKeepsEscapeAt768 = {
    parameters: { frameWidth: 768 },
    render: WithModalTooltip,
    play: async ({ canvasElement }) => atViewport(768, async () => {
        const p = parts(canvasElement);
        const doc = canvasElement.ownerDocument;
        await peekSidebar(p);
        const trigger = p.canvas.getByRole('button', { name: 'Page settings' });
        trigger.focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(dialog(canvasElement)).not.toBeNull());
        await waitFor(() => expect(p.sidebar(), 'the Modal closed the peek').toBeNull());

        const reset = within(dialog(canvasElement)).getByRole('button', { name: 'Reset' });
        for (let i = 0; i < 6 && doc.activeElement !== reset; i += 1) await userEvent.tab();
        await expect(reset).toHaveFocus();
        await waitFor(() => expect(doc.querySelector('[role="tooltip"][data-open]'), 'its Tooltip shows').not.toBeNull());

        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(doc.querySelector('[role="tooltip"][data-open]'), 'Escape closes the Tooltip').toBeNull());
        await expect(dialog(canvasElement), 'the Modal stays').not.toBeNull();
        await expect(p.sidebar(), 'the Sidebar stays closed').toBeNull();

        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(dialog(canvasElement), 'the next Escape closes the Modal').toBeNull());
        await expect(p.sidebar()).toBeNull();
    }),
};

/** 1024: a docked sidebar stays docked under a modal. */
export const ModalLeavesDockedSidebar = {
    parameters: { frameWidth: 1024 },
    render: WithModal,
    play: async ({ canvasElement }) => atViewport(1024, async () => {
        const p = parts(canvasElement);
        await waitFor(() => expect(p.sidebar(), 'docked from 1024').not.toBeNull());

        const trigger = p.canvas.getByRole('button', { name: 'Page settings' });
        await userEvent.click(trigger);
        await waitFor(() => expect(dialog(canvasElement)).not.toBeNull());
        await expect(p.coveredSidebar(), 'still docked').not.toBeNull();
        await waitFor(() => expect(p.coveredSidebar().closest('[inert]'), 'out of reach, for assistive tech too, under the modal').not.toBeNull());
        await expect(getComputedStyle(p.coveredSidebar()).position).not.toBe('absolute');

        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(dialog(canvasElement)).toBeNull());
        await expect(p.sidebar(), 'still docked after Escape').not.toBeNull();
        await waitFor(() => expect(canvasElement.ownerDocument.activeElement, 'focus is back on the trigger').toBe(trigger));
    }),
};

/** 768: a Sidebar the user opened is an overlay under 1024, so a modal closes it like a peek. */
export const ModalClosesOverlaySidebarAt768 = {
    parameters: { frameWidth: 768 },
    render: WithModal,
    play: async ({ canvasElement }) => atViewport(768, async () => {
        const p = parts(canvasElement);
        await userEvent.click(p.toggle);
        await waitFor(() => expect(p.sidebar()).not.toBeNull());
        await expect(getComputedStyle(p.sidebar()).position, 'an overlay, not docked').toBe('absolute');
        // The Sidebar takes focus a frame after it opens; moving on sooner would send Enter to its toggle.
        await waitFor(() => expect(p.toggle, 'focus follows to the Sidebar\'s toggle').toHaveFocus());

        const trigger = p.canvas.getByRole('button', { name: 'Page settings' });
        trigger.focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(dialog(canvasElement)).not.toBeNull());
        await waitFor(() => expect(p.sidebar(), 'the overlay Sidebar closed').toBeNull());

        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(dialog(canvasElement)).toBeNull());
        await expect(p.sidebar()).toBeNull();
    }),
};

/* ------------------------------------------------------------- panel */

/**
 * The Panel area: the Frame's right-hand area, full height. The layout
 * resolver decides whether it docks beside the Page at a hairline or opens
 * over it with no Blanket. Each story sets the viewport first, then opens the
 * Panel the way a person does, from a button on the Page.
 */
const ChatToggle = () => {
    const panel = usePanelControl();
    return (
        <div>
            <Button
                appearance="primary"
                text={panel?.open ? 'Close chat' : 'Open chat'}
                onClick={() => panel?.setOpen(!panel.open)}
            />
        </div>
    );
};

const ChatPanel = ({ onSettings }) => {
    const panel = usePanelControl();
    return (
        <PanelContainer>
            <PanelHeader title="AI chat" actions={<PanelCloseAction onClick={() => panel?.setOpen(false)} />} />
            <PanelBody>
                Ask about this page.
                <AskField />
                {onSettings ? <div><Button text="Chat settings" onClick={onSettings} /></div> : null}
            </PanelBody>
        </PanelContainer>
    );
};

/**
 * A field in the Panel that keeps its own Escape: with text in it, Escape clears the text and nothing else.
 * TextField supplies the control height and corner radius; the label stays the accessible name when it is hidden.
 */
const AskField = () => {
    const [value, setValue] = useState('');
    return (
        <TextField
            label="Ask"
            isLabelHidden
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
                if (e.key !== 'Escape' || !value) return;
                e.preventDefault();
                setValue('');
            }}
        />
    );
};

/** A Sidebar whose own button opens the Panel, so opening it can collapse the Sidebar that held focus. */
const ChatSidebar = () => {
    const panel = usePanelControl();
    const control = useSidebarControl();
    return (
        <nav aria-label="Main">
            {/* A sidebar of its own still draws the Frame's toggle, as the Sidebar does. */}
            <IconButton appearance="subtle" icon="angles-left" label="Close sidebar" {...control?.closeProps} />
            <Button text="Ask AI" onClick={() => panel?.setOpen(true)} />
        </nav>
    );
};

/** A button in the Page's header row that controls the Panel, the way an app's chat button sits beside its breadcrumb. */
const HeaderChatTrigger = () => {
    const panel = usePanelControl();
    return (
        <Button
            text="Chat"
            aria-controls={panel?.open ? panel.panelId : undefined}
            aria-expanded={panel?.open}
            onClick={() => panel?.setOpen(!panel.open)}
        />
    );
};

const WithPanel = ({ withModal = false, withHeaderTrigger = false, ...args }) => {
    const [modal, setModal] = useState(false);
    const header = withHeaderTrigger ? (
        <div style={{ display: 'flex', flex: '1 1 auto', alignItems: 'center', justifyContent: 'space-between' }}>
            <Breadcrumb items={RECORD_CRUMBS} />
            <HeaderChatTrigger />
        </div>
    ) : undefined;
    return (
        <>
            <InAppFrame
                panel={<ChatPanel onSettings={withModal ? () => setModal(true) : undefined} />}
                panelKind="ai"
                panelLabel="AI chat"
                {...(header ? { header } : {})}
                {...args}
            >
                <ChatToggle />
                {withModal ? <div><Button text="Page settings" onClick={() => setModal(true)} /></div> : null}
                {slot('Content slot')}
            </InAppFrame>
            {withModal ? (
                <Modal
                    open={modal}
                    width="6-col"
                    title="Settings"
                    body="The Panel stays open under this Modal."
                    primaryButton={{ text: 'Done', onClick: () => setModal(false) }}
                    onOpenChange={(open) => !open && setModal(false)}
                />
            ) : null}
        </>
    );
};

const panelParts = (canvasElement) => {
    const p = parts(canvasElement);
    return {
        ...p,
        // Spreading reads the toggle once; keep it a live getter.
        get toggle() { return p.toggle; },
        panel: () => p.frame.querySelector('.plus-frame__panel'),
        landmark: () => p.canvas.queryByRole('complementary', { name: 'AI chat' }),
        splitter: () => p.canvas.queryByRole('separator', { name: /resize/i }),
        blanket: () => p.frame.querySelector('.plus-frame__blanket'),
        openButton: () => p.canvas.getByRole('button', { name: /chat/i }),
    };
};

const openPanel = async (p) => {
    await userEvent.click(p.canvas.getByRole('button', { name: 'Open chat' }));
    await waitFor(() => expect(p.panel(), 'the Panel opens').not.toBeNull());
};

/** 1440 with a 400 Panel: both fit at the 720 floor, so the Sidebar and the Panel dock, and the Page meets the Panel at a hairline. */
export const PanelDockedAt1440 = {
    parameters: { frameWidth: 1440 },
    render: WithPanel,
    play: async ({ canvasElement }) => atViewport(1440, async () => {
        const p = panelParts(canvasElement);
        await waitFor(() => expect(p.sidebar(), 'docked at 1440').not.toBeNull());
        await expect(p.panel(), 'closed by default').toBeNull();
        await openPanel(p);
        const panel = p.panel();
        await expect(p.landmark(), 'a complementary landmark named for its content').toBe(panel);
        await expect(getComputedStyle(panel).position, 'docked, in flow').not.toBe('absolute');
        await expect(rect(panel).width, 'the default width').toBeCloseTo(tokenLength(p.frame, '--panel-width-default'), 0);
        await expect(rect(panel).right, 'flush to the window edge').toBeCloseTo(rect(p.frame).right, 0);
        await expect(rect(panel).top, 'full height, from the top').toBeCloseTo(rect(p.frame).top, 0);
        await expect(rect(p.surface).right, 'the Page meets the Panel').toBeCloseTo(rect(panel).left, 0);
        await expect(px(getComputedStyle(panel).borderLeftWidth), 'at a hairline').toBeCloseTo(tokenLength(p.frame, '--border-width-default'), 1);
        await expect(getComputedStyle(panel).borderLeftColor, 'the start edge draws in the border color').toBe(tokenColor(p.frame, '--ds-border'));
        await expect(getComputedStyle(panel).backgroundColor, 'docked, the Panel is the Page fill').toBe(tokenColor(p.frame, '--ds-surface'));
        await expect(p.sidebar(), 'the Sidebar stays docked').not.toBeNull();
        await expect(rect(p.content).width, 'content 1440 - 240 - 400 - 48').toBeCloseTo(752, 0);
        await expect(p.blanket(), 'docked has no Blanket').toBeNull();
        // Landmark order: nav, main, panel.
        const main = p.canvas.getByRole('main');
        await expect(main.compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

        await userEvent.click(within(panel).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(p.panel(), 'Close closes it').toBeNull());
    }),
};

/** An overlay Panel floats: no Blanket is drawn, and a point on the Page lands on the Page, not on a layer over it. */
const expectNoBlanket = async (p) => {
    await expect(p.blanket(), 'an overlay Panel has no Blanket').toBeNull();
    await expect(p.frame.querySelector('.plus-modal-blanket'), 'and no shared Blanket either').toBeNull();
    const s = rect(p.surface);
    const hit = document.elementFromPoint(s.left + 40, s.top + 40);
    await expect(p.frame.contains(hit), 'a point on the Page lands inside the Frame').toBe(true);
    await expect(hit.closest('.plus-frame__panel'), 'and not on the Panel').toBeNull();
};

const expectOverlayPanel = async (p, width) => {
    const panel = p.panel();
    await expect(getComputedStyle(panel).position, 'over the Page').toBe('absolute');
    await expect(getComputedStyle(panel).boxShadow).toBe(computedShadow(p.frame, 'var(--ds-shadow-overlay)'));
    await expect(rect(panel).width, 'overlay width').toBeCloseTo(width, 0);
    await expect(rect(panel).right).toBeCloseTo(rect(p.frame).right, 0);
    await expect(rect(panel).top).toBeCloseTo(rect(p.frame).top, 0);
};

/** 1200 with a 400 Panel: both would leave 512, the Panel alone 752, so the default Sidebar collapses and comes back when the Panel closes. */
export const PanelAutoCollapsesSidebarAt1200 = {
    parameters: { frameWidth: 1200 },
    render: WithPanel,
    play: async ({ canvasElement }) => atViewport(1200, async () => {
        const p = panelParts(canvasElement);
        await waitFor(() => expect(p.sidebar(), 'docked at 1200').not.toBeNull());
        await expectCorner(p.frame, p.surface);
        await openPanel(p);
        await waitFor(() => expect(p.sidebar(), 'the Sidebar collapses to keep 720').toBeNull());
        await faded(p.frame);
        await expect(getComputedStyle(p.panel()).position).not.toBe('absolute');
        await expect(offset(p.frame, p.surface).x, 'the Page runs to the left edge').toBeCloseTo(0, 0);
        await expect(rect(p.content).width, '1200 - 400 - 48').toBeCloseTo(752, 0);
        await expectCorner(p.frame, p.surface);
        await expect(p.toggle).toHaveAttribute('aria-expanded', 'false');

        await userEvent.click(within(p.panel()).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(p.panel()).toBeNull());
        await waitFor(() => expect(p.sidebar(), 'restored when the Panel closes').not.toBeNull());
        await expectCorner(p.frame, p.surface);
        await waitFor(() => expect(canvasElement.ownerDocument.activeElement, 'focus goes back to what opened it')
            .toBe(p.canvas.getByRole('button', { name: 'Open chat' })));
    }),
};

/** 1100 with a 400 Panel: even the Panel alone leaves 652, so it floats over the Page with no Blanket; a press outside closes it. */
export const PanelOverlayAt1100 = {
    parameters: { frameWidth: 1100 },
    render: WithPanel,
    play: async ({ canvasElement }) => atViewport(1100, async () => {
        const p = panelParts(canvasElement);
        await waitFor(() => expect(p.sidebar()).not.toBeNull());
        await openPanel(p);
        await expectOverlayPanel(p, tokenLength(p.frame, '--panel-width-default'));
        await expect(p.coveredSidebar(), 'the Sidebar stays docked under the Panel, out of reach').not.toBeNull();
        await expect(rect(p.content).width, 'the Page keeps its width').toBeCloseTo(1100 - 240 - 48, 0);
        await expectNoBlanket(p);

        // A press on the Page, outside the Panel, closes it.
        await userEvent.click(p.surface);
        await waitFor(() => expect(p.panel(), 'a press outside closes it').toBeNull());
        await expect(p.blanket()).toBeNull();

        // Escape closes it too.
        await openPanel(p);
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(p.panel(), 'Escape closes it').toBeNull());
    }),
};

/** 1300: the Panel docks by collapsing the default Sidebar; opening the Sidebar by hand wins, so the Panel moves to overlay. */
export const SidebarByHandWinsAt1300 = {
    parameters: { frameWidth: 1300 },
    render: WithPanel,
    play: async ({ canvasElement }) => atViewport(1300, async () => {
        const p = panelParts(canvasElement);
        await openPanel(p);
        await waitFor(() => expect(p.sidebar()).toBeNull());
        const panel = p.panel();
        await expect(getComputedStyle(panel).position).not.toBe('absolute');
        // Docked, the Panel has no Blanket, so the Page's toggle is pressable.
        await userEvent.click(p.toggle);
        // The Panel moves to overlay, so the docked Sidebar is under it, out of reach.
        await waitFor(() => expect(p.coveredSidebar(), 'opened by hand, it docks').not.toBeNull());
        await expect(getComputedStyle(p.coveredSidebar()).position).not.toBe('absolute');
        await expect(p.panel(), 'the same Panel, not remounted').toBe(panel);
        await expectOverlayPanel(p, tokenLength(p.frame, '--panel-width-default'));
        await expectNoBlanket(p);
        // Now an overlay, it is modal: focus moves in and the Page goes inert.
        await waitFor(() => expect(panel.contains(canvasElement.ownerDocument.activeElement), 'focus moves into the Panel').toBe(true));
        await expect(p.surface.inert).toBe(true);
    }),
};

/** 1440: a Modal over a docked Panel leaves it open; closing the Modal finds it still there. */
export const ModalLeavesPanelOpen = {
    parameters: { frameWidth: 1440 },
    render: (args) => <WithPanel {...args} withModal />,
    play: async ({ canvasElement }) => atViewport(1440, async () => {
        const p = panelParts(canvasElement);
        await openPanel(p);
        await userEvent.click(p.canvas.getByRole('button', { name: 'Page settings' }));
        await waitFor(() => expect(dialog(canvasElement)).not.toBeNull());
        await expect(p.frame.querySelector('.plus-frame__panel'), 'the Panel stays open under the Modal').not.toBeNull();
        await userEvent.click(within(dialog(canvasElement)).getByRole('button', { name: 'Done' }));
        await waitFor(() => expect(dialog(canvasElement)).toBeNull(), { timeout: 3000 });
        await expect(p.panel(), 'still open after the Modal').not.toBeNull();
    }),
};

/** 1100: a Modal raised from an overlay Panel leaves it open, and a press inside the Modal does not count as outside. */
export const ModalOverOverlayPanelAt1100 = {
    parameters: { frameWidth: 1100 },
    render: (args) => <WithPanel {...args} withModal />,
    play: async ({ canvasElement }) => atViewport(1100, async () => {
        const p = panelParts(canvasElement);
        await openPanel(p);
        await expectOverlayPanel(p, tokenLength(p.frame, '--panel-width-default'));
        // The Page is inert under the Panel, so the Modal is raised from inside the Panel.
        const settings = within(p.panel()).getByRole('button', { name: 'Chat settings' });
        settings.focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(dialog(canvasElement)).not.toBeNull());
        await userEvent.click(within(dialog(canvasElement)).getByText('The Panel stays open under this Modal.'));
        await expect(p.panel(), 'a press inside the Modal is not outside the Panel').not.toBeNull();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(dialog(canvasElement)).toBeNull(), { timeout: 3000 });
        await expect(p.panel(), 'Escape closed the Modal only').not.toBeNull();
        await waitFor(() => expect(canvasElement.ownerDocument.activeElement, 'focus is back on what raised the Modal').toBe(settings));
    }),
};

/**
 * 1100: an overlay Panel is modal. Opening it moves focus in, the Page and the
 * Sidebar under it are inert, Tab stays inside it, and closing it
 * hands focus back to the opener.
 */
export const OverlayPanelIsModalAt1100 = {
    parameters: { frameWidth: 1100 },
    render: WithPanel,
    play: async ({ canvasElement }) => atViewport(1100, async () => {
        const p = panelParts(canvasElement);
        const doc = canvasElement.ownerDocument;
        await waitFor(() => expect(p.sidebar()).not.toBeNull());
        const opener = p.canvas.getByRole('button', { name: 'Open chat' });
        opener.focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(p.panel(), 'the Panel opens').not.toBeNull());
        await expectOverlayPanel(p, tokenLength(p.frame, '--panel-width-default'));
        const panel = p.panel();
        await expect(panel, 'a Modal').toHaveAttribute('role', 'dialog');
        await expect(panel).toHaveAttribute('aria-modal', 'true');
        await expect(panel).toHaveAccessibleName('AI chat');
        await waitFor(() => expect(panel.contains(doc.activeElement), 'focus moves into the Panel').toBe(true));
        await expect(p.surface.inert, 'the Page under the Panel is inert').toBe(true);
        await expect(p.coveredSidebar().inert, 'the Sidebar under the Panel is inert').toBe(true);
        await expect(p.sidebar(), 'and out of the accessibility tree').toBeNull();
        // Tab and Shift+Tab stay inside the Panel.
        for (let i = 0; i < 4; i += 1) {
            await userEvent.tab();
            // Tabbing past either end lands on a focus guard, which sends focus back in.
            await waitFor(() => expect(panel.contains(doc.activeElement), 'Tab stays in the Panel').toBe(true));
        }
        await userEvent.tab({ shift: true });
        await waitFor(() => expect(panel.contains(doc.activeElement), 'Shift+Tab stays in the Panel').toBe(true));

        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(p.panel(), 'Escape closes it').toBeNull());
        await waitFor(() => expect(doc.activeElement, 'focus goes back to the opener').toBe(opener));
        await expect(p.surface.inert, 'the Page is live again').toBe(false);
        await expect(p.sidebar().inert, 'and the Sidebar').toBe(false);

        // Closed from inside, by its Close button, focus goes back to the opener too.
        await openPanel(p);
        await userEvent.click(within(p.panel()).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(p.panel()).toBeNull());
        await waitFor(() => expect(doc.activeElement, 'Close hands focus back').toBe(opener));
    }),
};

/**
 * 1440: a docked Panel is not modal. Opening it takes focus, and nothing goes inert. A press on the
 * Page or Escape from the Page leaves it open; Escape from inside closes it and focus goes back to the opener.
 */
export const DockedPanelIsNotModalAt1440 = {
    parameters: { frameWidth: 1440 },
    render: WithPanel,
    play: async ({ canvasElement }) => atViewport(1440, async () => {
        const p = panelParts(canvasElement);
        const doc = canvasElement.ownerDocument;
        await waitFor(() => expect(p.sidebar()).not.toBeNull());
        const opener = p.canvas.getByRole('button', { name: 'Open chat' });
        opener.focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(p.panel(), 'the Panel opens').not.toBeNull());
        const panel = p.panel();
        await expect(p.landmark(), 'still the complementary landmark').toBe(panel);
        await expect(panel).not.toHaveAttribute('aria-modal');
        await waitFor(() => expect(panel.contains(doc.activeElement), 'focus moves into the Panel').toBe(true));
        await expect(p.surface.inert, 'the Page stays live').toBe(false);
        await expect(p.sidebar().inert, 'and the Sidebar').toBe(false);
        // Escape from the Page and a press on the Page leave a docked Panel open.
        const toggle = p.canvas.getByRole('button', { name: 'Close chat' });
        toggle.focus();
        await userEvent.keyboard('{Escape}');
        await userEvent.click(p.content);
        await new Promise((resolve) => { setTimeout(resolve, 100); });
        await expect(p.panel(), 'a docked Panel stays open').toBe(panel);
        // Escape from inside closes it, and focus goes back to the opener.
        within(panel).getByRole('button', { name: 'Close' }).focus();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(p.panel(), 'Escape from inside closes it').toBeNull());
        await waitFor(() => expect(doc.activeElement, 'focus is back on the opener').toBe(opener));
    }),
};

/** 1100: a field in the Panel keeps its own Escape; the next Escape closes the Panel. */
export const PanelFieldKeepsEscapeAt1100 = {
    parameters: { frameWidth: 1100 },
    render: WithPanel,
    play: async ({ canvasElement }) => atViewport(1100, async () => {
        const p = panelParts(canvasElement);
        await openPanel(p);
        const field = within(p.panel()).getByRole('textbox', { name: 'Ask' });
        await userEvent.click(field);
        await userEvent.type(field, 'hello');
        await userEvent.keyboard('{Escape}');
        await expect(field, 'Escape cleared the field').toHaveValue('');
        await expect(p.panel(), 'and left the Panel open').not.toBeNull();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(p.panel(), 'the next Escape closes it').toBeNull());
    }),
};

/**
 * A Panel whose first control is an icon button with a Tooltip, as a chat
 * header's "New chat" is, and the overlay moves focus to it. Its body opens a Popup drawn outside the Frame whose button has a Tooltip too.
 */
const TooltipChatPanel = () => {
    const panel = usePanelControl();
    return (
        <PanelContainer>
            <PanelHeader
                title="AI chat"
                actions={(
                    <>
                        <IconButton appearance="subtle" spacing="compact" icon="pen-to-square" label="New chat" tooltip="Start a new chat" />
                        <PanelCloseAction onClick={() => panel?.setOpen(false)} />
                    </>
                )}
            />
            <PanelBody>
                Ask about this page.
                <AskField />
                <Popup trigger={<Button text="Options" />} placement="left" label="Options">
                    <Tooltip text="Moves the chat to the archive" delayShow={0}>
                        <Button text="Archive" />
                    </Tooltip>
                </Popup>
            </PanelBody>
        </PanelContainer>
    );
};

const WithTooltipPanel = (args) => <WithPanel {...args} panel={<TooltipChatPanel />} />;

/** The Tooltip that shows, if one does; given `text`, only one that says it (the toggle focus returns to shows its own). */
const shownTooltip = (doc, text) => [...doc.querySelectorAll('[role="tooltip"][data-open]')]
    .find((tip) => text === undefined || tip.textContent === text) ?? null;

/** The Settings Modal is still open after the settle wait: present, and not on its way out. */
const modalStaysOpen = async (canvasElement, message) => {
    await new Promise((resolve) => { setTimeout(resolve, 100); });
    const modal = dialog(canvasElement);
    await expect(modal, message).not.toBeNull();
    await expect(modal, `${message}, not leaving`).not.toHaveAttribute('data-ending-style');
    await expect(modal, `${message}, not closed`).not.toHaveAttribute('data-closed');
};

/** The Panel is still open, read from the Page's chat toggle, since a closing Panel stays in the document for its exit. */
const panelStaysOpen = async (p, message) => {
    await new Promise((resolve) => { setTimeout(resolve, 100); });
    await expect(p.canvas.queryByRole('button', { name: 'Close chat', hidden: true }), message).not.toBeNull();
};

/** Opens the Panel from the Page by keyboard, so no press outside closes a peek first, and waits for focus on its first control. */
const openTooltipPanel = async (p, doc) => {
    const opener = p.canvas.getByRole('button', { name: 'Open chat' });
    opener.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(p.panel(), 'the Panel opens').not.toBeNull());
    const first = within(p.panel()).getByRole('button', { name: 'New chat' });
    await waitFor(() => expect(first, 'focus moves to its first control').toHaveFocus());
    // Focus the Panel moved opens no Tooltip; reaching the control by keyboard does.
    await expect(shownTooltip(doc, 'Start a new chat'), 'with no Tooltip').toBeNull();
    first.blur();
    focusByKeyboard(first);
    await waitFor(() => expect(shownTooltip(doc), 'its Tooltip shows on keyboard focus').not.toBeNull());
    return opener;
};

/**
 * 768: opening an overlay Panel moves focus to its first control, without its
 * Tooltip. Reached again by keyboard, the Tooltip shows. The user never asked
 * for it, so it costs no press: one Escape closes the Panel, and focus goes back to the opener.
 */
export const OverlayPanelTooltipEscapeAt768 = {
    parameters: { frameWidth: 768 },
    render: WithTooltipPanel,
    play: async ({ canvasElement }) => atViewport(768, async () => {
        const p = panelParts(canvasElement);
        const doc = canvasElement.ownerDocument;
        const opener = await openTooltipPanel(p, doc);
        await expectOverlayPanel(p, tokenLength(p.frame, '--panel-min-width'));

        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(p.panel(), 'one Escape closes the Panel').toBeNull());
        await waitFor(() => expect(doc.activeElement, 'focus goes back to the opener').toBe(opener));
    }),
};

/** A Sidebar whose own button opens the Panel and whose icon button has a Tooltip. */
const TooltipChatSidebar = () => {
    const panel = usePanelControl();
    const control = useSidebarControl();
    return (
        <nav aria-label="Main">
            <IconButton appearance="subtle" icon="angles-left" label="Close sidebar" {...control?.closeProps} />
            <IconButton appearance="subtle" icon="magnifying-glass" label="Search" tooltip="Search records" />
            <Button text="Ask AI" onClick={() => panel?.setOpen(true)} />
        </nav>
    );
};

/** A Details Panel opened from a peeking Sidebar, so both float over the Page at once, with a Tooltip in each and one on the Page. */
const WithPeekAndPanel = (args) => (
    <InAppFrame panel={<TooltipChatPanel />} panelKind="details" panelLabel="AI chat" sidebarDocked={false} sidebar={<TooltipChatSidebar />} {...args}>
        <ChatToggle />
        <div><IconButton icon="circle-question" label="Help" tooltip="Help for this page" /></div>
        {slot('Content slot')}
    </InAppFrame>
);

/**
 * 1100: a Sidebar peek and an overlay Details Panel are both up. An Escape
 * that only closed a Tooltip closes what it would have closed with no Tooltip
 * there: the Panel when the press came from inside it, otherwise the peek, and
 * with no peek up, the Panel.
 */
export const TooltipEscapeClosesItsSurfaceAt1100 = {
    parameters: { frameWidth: 1100 },
    render: WithPeekAndPanel,
    play: async ({ canvasElement }) => atViewport(1100, async () => {
        const p = panelParts(canvasElement);
        const doc = canvasElement.ownerDocument;
        // Opened from the peek, so no press outside closes it; the Panel then takes focus in.
        const openFromPeek = async () => {
            within(p.sidebar()).getByRole('button', { name: 'Ask AI' }).focus();
            await userEvent.keyboard('{Enter}');
            await waitFor(() => expect(p.panel(), 'the Panel opens over the Page').not.toBeNull());
            await waitFor(() => expect(p.panel().contains(doc.activeElement), 'focus moves into the Panel').toBe(true));
            await expect(getComputedStyle(p.panel()).position, 'as an overlay').toBe('absolute');
            await expect(p.sidebar(), 'beside the peek').not.toBeNull();
        };
        const bothUp = async () => {
            await peekSidebar(p);
            await openFromPeek();
        };
        const tooltipOn = async (button, text) => {
            button.blur();
            focusByKeyboard(button);
            await waitFor(() => expect(shownTooltip(doc, text), `"${text}" shows`).not.toBeNull());
            await userEvent.keyboard('{Escape}');
            await waitFor(() => expect(shownTooltip(doc, text), `Escape closes "${text}"`).toBeNull());
        };
        const help = () => p.canvas.getByRole('button', { name: 'Help' });

        // From inside the Panel: the Panel closes, the peek stays.
        await bothUp();
        await tooltipOn(within(p.panel()).getByRole('button', { name: 'New chat' }), 'Start a new chat');
        await waitFor(() => expect(p.panel(), 'the Panel closes').toBeNull());
        await expect(p.sidebar(), 'the peek stays').not.toBeNull();

        // From inside the Sidebar: the peek closes, the Panel stays.
        await openFromPeek();
        await tooltipOn(within(p.sidebar()).getByRole('button', { name: 'Search' }), 'Search records');
        await waitFor(() => expect(p.sidebar(), 'the peek closes').toBeNull());
        await panelStaysOpen(p, 'the Panel stays');

        // From the Page, in neither: the peek closes, as a plain Escape there closes it, and the Panel stays.
        await userEvent.click(within(p.panel()).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(p.panel()).toBeNull());
        await bothUp();
        await tooltipOn(help(), 'Help for this page');
        await waitFor(() => expect(p.sidebar(), 'the peek closes from the Page').toBeNull());
        await panelStaysOpen(p, 'the Panel stays');

        // From the Page with no peek up: the Panel closes.
        await tooltipOn(help(), 'Help for this page');
        await waitFor(() => expect(p.panel(), 'the Panel closes').toBeNull());

        // Parity: a plain Escape from the Page, no Tooltip showing, does the same.
        await bothUp();
        p.canvas.getByRole('button', { name: 'Close chat' }).focus();
        await expect(shownTooltip(doc), 'no Tooltip shows').toBeNull();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(p.sidebar(), 'a plain Escape from the Page closes the peek').toBeNull());
        await panelStaysOpen(p, 'and leaves the Panel');
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(p.panel(), 'with no peek up, a plain Escape closes the Panel').toBeNull());
    }),
};

/** A Section on the Page with its inline detail open, whose button has a Tooltip, beside a Details Panel and a Sidebar that peeks. */
const WithDetailAndPanel = (args) => (
    <InAppFrame panel={<TooltipChatPanel />} panelKind="details" panelLabel="AI chat" sidebarDocked={false} sidebar={<TooltipChatSidebar />} {...args}>
        <ChatToggle />
        <Section
            title="Sessions"
            body="Rows go here."
            detailTitle="Session"
            defaultDetailOpen
            detail={<IconButton icon="pen" label="Edit session" tooltip="Edit this session" />}
        />
    </InAppFrame>
);

const detailParts = (p) => ({
    trigger: () => p.canvas.getByRole('button', { name: 'Session' }),
    edit: () => p.canvas.getByRole('button', { name: 'Edit session' }),
});

/** Focuses the detail's button and waits for its Tooltip, then presses Escape once and waits for the detail to close. */
const escapeFromDetail = async (p, doc) => {
    const d = detailParts(p);
    await expect(d.trigger(), 'the detail is open').toHaveAttribute('aria-expanded', 'true');
    focusByKeyboard(d.edit());
    await waitFor(() => expect(shownTooltip(doc, 'Edit this session'), 'its Tooltip shows').not.toBeNull());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(d.trigger(), 'the first Escape closes the detail').toHaveAttribute('aria-expanded', 'false'));
    await waitFor(() => expect(doc.activeElement, 'focus goes to the detail\'s trigger').toBe(d.trigger()));
};

/**
 * 1100: an inline detail the user opened on the Page takes Escape first, even
 * while a Tooltip inside it shows; the Details Panel over the Page closes on
 * the next press.
 */
export const DetailTooltipKeepsPanelAt1100 = {
    parameters: { frameWidth: 1100 },
    render: WithDetailAndPanel,
    play: async ({ canvasElement }) => atViewport(1100, async () => {
        const p = panelParts(canvasElement);
        const doc = canvasElement.ownerDocument;
        await openPanel(p);
        await waitFor(() => expect(p.panel().contains(doc.activeElement), 'focus moves into the Panel').toBe(true));
        await escapeFromDetail(p, doc);
        await panelStaysOpen(p, 'the Panel stays');
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(p.panel(), 'the second Escape closes the Panel').toBeNull());
    }),
};

/**
 * 1100: the same with a Sidebar peek up: the detail closes on the first
 * Escape, and the peek on the second.
 */
export const DetailTooltipKeepsPeekAt1100 = {
    parameters: { frameWidth: 1100 },
    render: WithDetailAndPanel,
    play: async ({ canvasElement }) => atViewport(1100, async () => {
        const p = panelParts(canvasElement);
        const doc = canvasElement.ownerDocument;
        await peekSidebar(p);
        await escapeFromDetail(p, doc);
        await new Promise((resolve) => { setTimeout(resolve, 100); });
        await expect(p.sidebar(), 'the peek stays').not.toBeNull();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(p.sidebar(), 'the second Escape closes the peek').toBeNull());
    }),
};

/**
 * 768: a Popup opened from inside the overlay Panel is drawn outside the Frame
 * and keeps Escape. Its button's Tooltip closes on the first press, the Popup
 * on the next, and the Panel only on the third.
 */
export const PanelPopupTooltipKeepsPanelAt768 = {
    parameters: { frameWidth: 768 },
    render: WithTooltipPanel,
    play: async ({ canvasElement }) => atViewport(768, async () => {
        const p = panelParts(canvasElement);
        const doc = canvasElement.ownerDocument;
        await openTooltipPanel(p, doc);
        const options = within(p.panel()).getByRole('button', { name: 'Options' });
        await userEvent.click(options);
        const archive = await within(doc.body).findByRole('button', { name: 'Archive' });
        await expect(p.frame.contains(archive), 'the popup is drawn outside the Frame').toBe(false);

        // Reach its button by keyboard, so its Tooltip opens on focus.
        archive.blur();
        focusByKeyboard(archive);
        await expect(archive).toHaveFocus();
        await waitFor(() => expect(shownTooltip(doc), 'its Tooltip shows').not.toBeNull());

        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(shownTooltip(doc), 'the first Escape closes the Tooltip').toBeNull());
        await new Promise((resolve) => { setTimeout(resolve, 100); });
        await expect(options, 'the Popup stays open').toHaveAttribute('aria-expanded', 'true');
        await panelStaysOpen(p, 'and the Panel');

        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(options, 'the second Escape closes the Popup').toHaveAttribute('aria-expanded', 'false'));
        await panelStaysOpen(p, 'the Panel stays');

        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(p.panel(), 'the third Escape closes the Panel').toBeNull());
    }),
};

/**
 * 1100: a field that clears on Escape keeps that press while a Tooltip shows
 * on hover elsewhere in the Panel: the field handles it first, so the Tooltip
 * reports nothing and the Panel stays.
 */
export const PanelFieldKeepsEscapeOverHoverTooltipAt1100 = {
    parameters: { frameWidth: 1100 },
    render: WithTooltipPanel,
    play: async ({ canvasElement }) => atViewport(1100, async () => {
        const p = panelParts(canvasElement);
        const doc = canvasElement.ownerDocument;
        await openPanel(p);
        const field = within(p.panel()).getByRole('textbox', { name: 'Ask' });
        await userEvent.click(field);
        await userEvent.type(field, 'hello');
        await userEvent.hover(within(p.panel()).getByRole('button', { name: 'New chat' }));
        await waitFor(() => expect(shownTooltip(doc, 'Start a new chat'), 'a Tooltip shows on hover').not.toBeNull());
        await expect(field).toHaveFocus();
        await userEvent.keyboard('{Escape}');
        await expect(field, 'Escape cleared the field').toHaveValue('');
        await panelStaysOpen(p, 'and left the Panel open');
    }),
};

/** 1440: one Escape closes a Tooltip inside a docked Panel, and the Panel with it: the user never asked for that Tooltip. */
export const DockedPanelTooltipEscapeAt1440 = {
    parameters: { frameWidth: 1440 },
    render: WithTooltipPanel,
    play: async ({ canvasElement }) => atViewport(1440, async () => {
        const p = panelParts(canvasElement);
        const doc = canvasElement.ownerDocument;
        await openPanel(p);
        await expect(getComputedStyle(p.panel()).position, 'docked').not.toBe('absolute');
        const newChat = within(p.panel()).getByRole('button', { name: 'New chat' });
        await waitFor(() => expect(newChat, 'the Panel opens on its first control').toHaveFocus());
        // Opened by a press, it shows no Tooltip; arriving by keyboard does.
        within(p.panel()).getByRole('button', { name: 'Close' }).focus();
        focusByKeyboard(newChat);
        await waitFor(() => expect(shownTooltip(doc), 'its Tooltip shows').not.toBeNull());

        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(shownTooltip(doc), 'Escape closes the Tooltip').toBeNull());
        await waitFor(() => expect(p.panel(), 'and the docked Panel').toBeNull());
    }),
};

/** An overlay Panel that raises a Modal whose button has a Tooltip. */
const WithPanelModalTooltip = (args) => {
    const [open, setOpen] = useState(false);
    return (
        <>
            <InAppFrame
                panel={<ChatPanel onSettings={() => setOpen(true)} />}
                panelKind="ai"
                panelLabel="AI chat"
                {...args}
            >
                <ChatToggle />
                {slot('Content slot')}
            </InAppFrame>
            <Modal
                open={open}
                width="6-col"
                title="Settings"
                body={(
                    <Tooltip text="Puts every setting back" delayShow={0}>
                        <Button text="Reset" />
                    </Tooltip>
                )}
                onOpenChange={(open) => !open && setOpen(false)}
            />
        </>
    );
};

/**
 * 1100: a Tooltip inside a Modal raised from an overlay Panel keeps its own
 * Escape: the first press closes the Tooltip, the next the Modal, and the
 * Panel under it stays open throughout.
 */
export const PanelModalTooltipKeepsEscapeAt1100 = {
    parameters: { frameWidth: 1100 },
    render: WithPanelModalTooltip,
    play: async ({ canvasElement }) => atViewport(1100, async () => {
        const p = panelParts(canvasElement);
        const doc = canvasElement.ownerDocument;
        await openPanel(p);
        const settings = within(p.panel()).getByRole('button', { name: 'Chat settings' });
        settings.focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(dialog(canvasElement)).not.toBeNull());

        const reset = within(dialog(canvasElement)).getByRole('button', { name: 'Reset' });
        for (let i = 0; i < 6 && doc.activeElement !== reset; i += 1) await userEvent.tab();
        await expect(reset).toHaveFocus();
        await waitFor(() => expect(shownTooltip(doc), 'its Tooltip shows').not.toBeNull());

        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(shownTooltip(doc), 'Escape closes the Tooltip').toBeNull());
        await modalStaysOpen(canvasElement, 'the Modal stays');
        await panelStaysOpen(p, 'and the Panel under it');

        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(dialog(canvasElement), 'the next Escape closes the Modal').toBeNull(), { timeout: 3000 });
        await panelStaysOpen(p, 'the Panel stays open');
    }),
};

/** 1200: Escape from the Page does not touch a docked Panel, so it still closes a Sidebar peek. */
export const DockedPanelLeavesEscapeAt1200 = {
    parameters: { frameWidth: 1200 },
    render: WithPanel,
    play: async ({ canvasElement }) => atViewport(1200, async () => {
        const p = panelParts(canvasElement);
        await openPanel(p);
        await waitFor(() => expect(p.sidebar(), 'the Sidebar collapses beside the docked Panel').toBeNull());
        await peekSidebar(p);
        // Focus moves to the Page first: Escape from inside the Panel would close the Panel.
        p.canvas.getByRole('button', { name: 'Close chat' }).focus();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(p.sidebar(), 'Escape closes the peek').toBeNull());
        await expect(p.panel(), 'the docked Panel stays open').not.toBeNull();
    }),
};

/** 1200: opened from the Sidebar it collapses, the docked Panel takes focus; closed, focus goes to the toggle, since its opener left. */
export const DockedPanelTakesLostFocusAt1200 = {
    parameters: { frameWidth: 1200 },
    render: (args) => <WithPanel {...args} sidebar={<ChatSidebar />} />,
    play: async ({ canvasElement }) => atViewport(1200, async () => {
        const p = panelParts(canvasElement);
        const doc = canvasElement.ownerDocument;
        await waitFor(() => expect(p.sidebar()).not.toBeNull());
        p.canvas.getByRole('button', { name: 'Ask AI' }).focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(p.panel()).not.toBeNull());
        await waitFor(() => expect(p.sidebar(), 'the Sidebar collapses').toBeNull());
        await settled(p.frame);
        await expect(getComputedStyle(p.panel()).position, 'docked').not.toBe('absolute');
        await waitFor(() => expect(p.panel().contains(doc.activeElement), 'focus moves into the Panel').toBe(true));
        await expect(p.surface.inert, 'docked, nothing goes inert').toBe(false);
        await userEvent.click(within(p.panel()).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(p.panel()).toBeNull());
        await waitFor(() => expect(doc.activeElement, 'focus goes to the toggle').toBe(p.toggle));
    }),
};

/** 1100: a header button that controls the Panel toggles it itself; its press is not an outside press that would close and reopen it. */
export const HeaderTriggerTogglesOverlayAt1100 = {
    parameters: { frameWidth: 1100 },
    render: (args) => <WithPanel {...args} withHeaderTrigger />,
    play: async ({ canvasElement }) => atViewport(1100, async () => {
        const p = panelParts(canvasElement);
        const trigger = p.canvas.getByRole('button', { name: 'Chat' });
        await userEvent.click(trigger);
        await waitFor(() => expect(p.panel(), 'the trigger opens it').not.toBeNull());
        await expectOverlayPanel(p, tokenLength(p.frame, '--panel-width-default'));
        await userEvent.click(trigger);
        await waitFor(() => expect(p.panel(), 'and closes it').toBeNull());
        await new Promise((resolve) => { setTimeout(resolve, 100); });
        await expect(p.panel(), 'not closed and reopened').toBeNull();
    }),
};

/** 1100: resizing an overlay Panel never collapses the default Sidebar: the narrowest it goes still leaves the Panel too wide to dock alone. */
export const OverlaySplitterKeepsSidebarAt1100 = {
    parameters: { frameWidth: 1100 },
    render: WithPanel,
    play: async ({ canvasElement }) => atViewport(1100, async () => {
        const p = panelParts(canvasElement);
        await openPanel(p);
        await expectOverlayPanel(p, tokenLength(p.frame, '--panel-width-default'));
        const splitter = p.splitter();
        // 1100 - 48 - 720 = 332 would let the Panel dock alone, so the floor is one above it.
        await expect(splitter).toHaveAttribute('aria-valuemin', '333');
        splitter.focus();
        await userEvent.keyboard('{Home}');
        await waitFor(() => expect(splitter).toHaveAttribute('aria-valuenow', '333'));
        await expect(p.coveredSidebar(), 'the Sidebar stays docked').not.toBeNull();
        await expect(getComputedStyle(p.panel()).position, 'still an overlay').toBe('absolute');
        await userEvent.keyboard('{End}');
        await waitFor(() => expect(splitter).toHaveAttribute('aria-valuenow', '640'));
        await expectOverlayPanel(p, 640);
    }),
};

/** 768: the Panel is an overlay capped at 320, and only one overlay is open at a time. */
export const OneOverlayAt768 = {
    parameters: { frameWidth: 768 },
    render: WithPanel,
    play: async ({ canvasElement }) => atViewport(768, async () => {
        const p = panelParts(canvasElement);
        await openPanel(p);
        await expectOverlayPanel(p, tokenLength(p.frame, '--panel-min-width'));
        await expectNoBlanket(p);
        await expect(p.splitter(), 'no splitter under 1024').toBeNull();
        // Hovering the left edge under the Panel does not peek the Sidebar.
        await userEvent.hover(p.edge());
        await new Promise((resolve) => { setTimeout(resolve, 100); });
        await expect(p.sidebar(), 'no second overlay').toBeNull();
        // Opening the Sidebar by hand (the toggle is inert under the Panel, so Ctrl+[) closes the Panel.
        await userEvent.keyboard('{Control>}[[{/Control}');
        await waitFor(() => expect(p.sidebar(), 'the Sidebar opens as an overlay').not.toBeNull());
        await waitFor(() => expect(p.panel(), 'and the Panel closes').toBeNull());
        // Opening the Panel closes the overlay Sidebar.
        p.canvas.getByRole('button', { name: 'Open chat' }).focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(p.panel()).not.toBeNull());
        await waitFor(() => expect(p.sidebar(), 'the Sidebar gives way').toBeNull());
    }),
};

/** 600: under 768 the Panel opens full width. */
export const FullWidthUnder768 = {
    parameters: { frameWidth: 600 },
    render: WithPanel,
    play: async ({ canvasElement }) => atViewport(600, async () => {
        const p = panelParts(canvasElement);
        await openPanel(p);
        await expectOverlayPanel(p, rect(p.frame).width);
    }),
};

/** The content holds 720 at 768, and lets it go under 768: the Page does not scroll sideways. */
export const ContentFitsUnder768 = {
    parameters: { frameWidth: 768 },
    render: WithPanel,
    play: async ({ canvasElement }) => {
        for (const width of [768, 767, 375]) {
            await atViewport(width, async () => {
                const p = panelParts(canvasElement);
                const page = canvasElement.querySelector('.plus-frame__surface');
                const pad = tokenLength(p.frame, '--page-pad');
                await waitFor(() => expect(rect(p.content).width, `the content at ${width}`).toBeCloseTo(rect(page).width - 2 * pad, 0));
                await expect(page.scrollWidth, `no sideways scroll at ${width}`).toBeLessThanOrEqual(page.clientWidth);
            });
        }
    },
};

const panelWidthNow = (p) => rect(p.panel()).width;

/** 1440: the splitter is a separator with its value; arrows step 16, Shift 64, Home and End go to the limits, and the limit keeps 720 beside the docked Sidebar. */
export const SplitterKeyboardAt1440 = {
    parameters: { frameWidth: 1440 },
    render: WithPanel,
    play: async ({ canvasElement }) => atViewport(1440, async () => {
        const p = panelParts(canvasElement);
        await openPanel(p);
        const splitter = p.splitter();
        await expect(splitter).toHaveAttribute('aria-orientation', 'vertical');
        await expect(splitter).toHaveAttribute('aria-controls', p.panel().id);
        await expect(splitter).toHaveAttribute('aria-valuenow', '400');
        await expect(splitter).toHaveAttribute('aria-valuetext', '400 pixels');
        await expect(splitter).toHaveAttribute('aria-valuemin', String(tokenLength(p.frame, '--panel-min-width')));
        // 1440 - 240 - 48 - 720: the widest Panel that keeps the floor beside the docked Sidebar.
        await expect(splitter).toHaveAttribute('aria-valuemax', '432');

        splitter.focus();
        await userEvent.keyboard('{ArrowLeft}');
        await waitFor(() => expect(splitter).toHaveAttribute('aria-valuenow', '416'));
        await expect(panelWidthNow(p)).toBeCloseTo(416, 0);
        await userEvent.keyboard('{ArrowRight}{ArrowRight}');
        await waitFor(() => expect(splitter).toHaveAttribute('aria-valuenow', '384'));
        await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
        await waitFor(() => expect(splitter).toHaveAttribute('aria-valuenow', '320'));
        await userEvent.keyboard('{End}');
        await waitFor(() => expect(splitter).toHaveAttribute('aria-valuenow', '432'));
        await expect(panelWidthNow(p)).toBeCloseTo(432, 0);
        await expect(p.sidebar(), 'resizing never collapses the Sidebar').not.toBeNull();
        await expect(rect(p.content).width, 'content holds the floor').toBeCloseTo(tokenLength(p.frame, '--content-min-width'), 0);
        await userEvent.keyboard('{Home}');
        await waitFor(() => expect(splitter).toHaveAttribute('aria-valuenow', '320'));
    }),
};

const pointer = (el, type, clientX) => {
    const r = rect(el);
    el.dispatchEvent(new PointerEvent(type, {
        bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX, clientY: r.top + r.height / 2,
    }));
};

/** 1440: a drag past the limit resists (damped, never more than 48 over) and springs back to the limit on release; the Sidebar stays docked. */
export const SplitterDragAt1440 = {
    parameters: { frameWidth: 1440 },
    render: WithPanel,
    play: async ({ canvasElement }) => atViewport(1440, async () => {
        const p = panelParts(canvasElement);
        await openPanel(p);
        const splitter = p.splitter();
        const x = rect(splitter).left + rect(splitter).width / 2;
        pointer(splitter, 'pointerdown', x);
        pointer(splitter, 'pointermove', x - 20);
        await waitFor(() => expect(panelWidthNow(p), 'inside the range it follows the pointer').toBeCloseTo(420, 0));
        pointer(splitter, 'pointermove', x - 300);
        await waitFor(() => expect(panelWidthNow(p), 'past the limit it stretches').toBeGreaterThan(432));
        await expect(panelWidthNow(p), 'but resists: far less than the pointer moved').toBeLessThan(432 + 48);
        await expect(p.sidebar(), 'mid-drag the Sidebar stays docked').not.toBeNull();
        pointer(splitter, 'pointerup', x - 300);
        await waitFor(() => expect(panelWidthNow(p), 'springs back to the limit').toBeCloseTo(432, 0));
        await expect(splitter).toHaveAttribute('aria-valuenow', '432');
        await expect(p.sidebar(), 'and the Sidebar never collapsed').not.toBeNull();

        // Past the minimum it resists the other way and settles at 320.
        const x2 = rect(splitter).left + rect(splitter).width / 2;
        pointer(splitter, 'pointerdown', x2);
        pointer(splitter, 'pointermove', x2 + 400);
        await waitFor(() => expect(panelWidthNow(p)).toBeLessThan(320));
        await expect(panelWidthNow(p)).toBeGreaterThan(320 - 48);
        pointer(splitter, 'pointerup', x2 + 400);
        await waitFor(() => expect(panelWidthNow(p)).toBeCloseTo(320, 0));
    }),
};

/** 1440: Escape during a drag, or with a resize key held, puts the width back and leaves the Panel open. Once the resize is done, Escape closes it and keeps the width. */
export const SplitterEscapeAt1440 = {
    parameters: { frameWidth: 1440 },
    render: WithPanel,
    play: async ({ canvasElement }) => atViewport(1440, async () => {
        const p = panelParts(canvasElement);
        await openPanel(p);
        const splitter = p.splitter();
        const stored = () => JSON.parse(window.sessionStorage.getItem(PANEL_STORAGE_KEY));

        const x = rect(splitter).left + rect(splitter).width / 2;
        pointer(splitter, 'pointerdown', x);
        pointer(splitter, 'pointermove', x + 40);
        await waitFor(() => expect(panelWidthNow(p), 'the drag narrows it').toBeCloseTo(360, 0));
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(panelWidthNow(p), 'Escape puts the width back').toBeCloseTo(400, 0));
        await expect(p.landmark(), 'and the Panel stays open').not.toBeNull();
        pointer(splitter, 'pointermove', x + 80);
        pointer(splitter, 'pointerup', x + 80);
        await new Promise((done) => { setTimeout(done, 100); });
        await expect(panelWidthNow(p), 'the canceled drag is over').toBeCloseTo(400, 0);
        await expect(stored(), 'nothing new is kept').toEqual({ open: true, width: 400 });

        splitter.focus();
        const user = userEvent.setup();
        await user.keyboard('{ArrowRight>3}');
        await waitFor(() => expect(splitter).toHaveAttribute('aria-valuenow', '352'));
        await user.keyboard('{Escape}');
        await waitFor(() => expect(splitter, 'Escape puts the width back while the key is held').toHaveAttribute('aria-valuenow', '400'));
        await expect(p.landmark(), 'and the Panel stays open').not.toBeNull();
        await expect(splitter, 'with focus where it was').toHaveFocus();
        await waitFor(() => expect(stored()).toEqual({ open: true, width: 400 }));

        await user.keyboard('{/ArrowRight}{Home}');
        await waitFor(() => expect(splitter).toHaveAttribute('aria-valuenow', '320'));
        await user.keyboard('{Escape}');
        await waitFor(() => expect(p.landmark(), 'with the resize done, Escape closes the Panel').toBeNull());
        await expect(stored(), 'and keeps the width').toEqual({ open: false, width: 320 });
    }),
};

/** 1100: the same on a Panel that floats over the Page, where Escape also reaches it from anywhere. */
export const SplitterEscapeOverlayAt1100 = {
    parameters: { frameWidth: 1100 },
    render: WithPanel,
    args: { panelKind: 'details' },
    play: async ({ canvasElement }) => atViewport(1100, async () => {
        const p = panelParts(canvasElement);
        await openPanel(p);
        const splitter = p.splitter();
        const x = rect(splitter).left + rect(splitter).width / 2;
        pointer(splitter, 'pointerdown', x);
        pointer(splitter, 'pointermove', x - 60);
        await waitFor(() => expect(panelWidthNow(p), 'the drag widens it').toBeCloseTo(460, 0));
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(panelWidthNow(p), 'Escape puts the width back').toBeCloseTo(400, 0));
        pointer(splitter, 'pointerup', x - 60);

        splitter.focus();
        const user = userEvent.setup();
        await user.keyboard('{End>}');
        await waitFor(() => expect(splitter).toHaveAttribute('aria-valuenow', '640'));
        await user.keyboard('{Escape}');
        await waitFor(() => expect(splitter).toHaveAttribute('aria-valuenow', '400'));
        await expect(p.landmark(), 'the Panel stays open').not.toBeNull();
        await user.keyboard('{/End}{Escape}');
        await waitFor(() => expect(p.landmark(), 'with the key up, Escape closes it').toBeNull());
    }),
};

/** The Panel's width and open state are kept in sessionStorage, so a reload in the same tab finds it as it was. */
const Remountable = (args) => {
    const [mount, setMount] = useState(0);
    return (
        <>
            <Button text="Reload" className="frame-story-reload" onClick={() => setMount((n) => n + 1)} />
            <WithPanel key={mount} {...args} />
        </>
    );
};

/** Remounts the Frame and waits for the new one. */
const reload = async (canvasElement, before) => {
    canvasElement.querySelector('.frame-story-reload').click();
    await waitFor(() => expect(canvasElement.querySelector('.plus-frame'), 'a fresh Frame').not.toBe(before));
    return panelParts(canvasElement);
};

export const PanelRememberedForTheTab = {
    parameters: { frameWidth: 1440 },
    render: Remountable,
    play: async ({ canvasElement }) => atViewport(1440, async () => {
        let p = panelParts(canvasElement);
        await openPanel(p);
        p.splitter().focus();
        await userEvent.keyboard('{Home}');
        await waitFor(() => expect(p.splitter()).toHaveAttribute('aria-valuenow', '320'));
        await expect(JSON.parse(window.sessionStorage.getItem(PANEL_STORAGE_KEY))).toEqual({ open: true, width: 320 });

        p = await reload(canvasElement, p.frame);
        await waitFor(() => expect(p.panel(), 'open after the reload').not.toBeNull());
        await expect(panelWidthNow(p), 'at the width it was left').toBeCloseTo(320, 0);

        await userEvent.click(within(p.panel()).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(p.panel()).toBeNull());
        p = await reload(canvasElement, p.frame);
        await expect(p.panel(), 'closed after the reload').toBeNull();
    }),
};

/** The peek is off by default; turned on, hovering the right edge peeks a closed Panel over the Page with no Blanket. */
export const PanelPeek = {
    parameters: { frameWidth: 1440 },
    render: WithPanel,
    args: { panelPeek: true },
    play: async ({ canvasElement }) => atViewport(1440, async () => {
        const p = panelParts(canvasElement);
        const edge = p.frame.querySelector('.plus-frame__panel-edge');
        await expect(edge, 'a hover strip on the right edge').not.toBeNull();
        const contentWidth = rect(p.content).width;
        await userEvent.hover(edge);
        await waitFor(() => expect(p.panel(), 'the Panel peeks').not.toBeNull());
        await expect(getComputedStyle(p.panel()).position, 'over the Page').toBe('absolute');
        await expect(p.blanket(), 'a peek has no Blanket').toBeNull();
        await expect(rect(p.content).width, 'the Page does not move').toBeCloseTo(contentWidth, 0);
        await expect(p.splitter(), 'a peek does not resize').toBeNull();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(p.panel(), 'Escape closes the peek').toBeNull());
    }),
};

export const NoPanelPeekByDefault = {
    render: WithPanel,
    play: async ({ canvasElement }) => {
        const p = panelParts(canvasElement);
        await expect(p.frame.querySelector('.plus-frame__panel-edge'), 'no hover strip').toBeNull();
    },
};

/* ------------------------------------------------------------- states */

/**
 * Every Frame state, one story each, for the state gallery. `frameWidth`
 * sizes the Frame's box at the stated screen width so the layout tokens read
 * a matching viewport in the test runner, where each play reads the resolved
 * state a person sees.
 *
 * `act` does once, after mount, what a person does: hover the left edge
 * (`peek-sidebar`), press the toggle (`open-sidebar`) or hover the right edge
 * (`peek-panel`). The Panel is controlled open where a state needs it. A
 * modal opens after `act`, so it meets the Sidebar the act left.
 */
const STATE_PEEK = 'peek-sidebar';
const STATE_OPEN = 'open-sidebar';
const STATE_PEEK_PANEL = 'peek-panel';

const hoverEdge = (el) => el?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));

const FrameState = ({ act, overlay, ...args }) => {
    const ref = useRef(null);
    const [overlayOpen, setOverlayOpen] = useState(false);
    useEffect(() => {
        const root = ref.current;
        const timers = [setTimeout(() => {
            if (act === STATE_PEEK) hoverEdge(root?.querySelector('.plus-frame__edge'));
            if (act === STATE_OPEN) root?.querySelector('.plus-frame__toggle')?.click();
            if (act === STATE_PEEK_PANEL) hoverEdge(root?.querySelector('.plus-frame__panel-edge'));
        }, 100)];
        if (overlay) timers.push(setTimeout(() => setOverlayOpen(true), 300));
        return () => timers.forEach(clearTimeout);
    }, [act, overlay]);
    const close = () => setOverlayOpen(false);
    return (
        <div ref={ref}>
            <InAppFrame panelKind="ai" panelLabel="AI chat" panelStorageKey={null} {...args}>
                {slot('Content slot')}
                {slot('Content slot')}
            </InAppFrame>
            {overlay === 'modal' ? (
                <Modal
                    open={overlayOpen}
                    width="6-col"
                    title="Settings"
                    body="Choose how this page shows your sessions."
                    primaryButton={{ text: 'Done', onClick: close }}
                    onOpenChange={(open) => !open && close()}
                />
            ) : null}
        </div>
    );
};

const statePanel = <ChatPanel />;

/** One state at `width`: rendered by `FrameState`, left out of the docs page's inline canvases. */
const frameState = (width, args = {}, play) => ({
    render: FrameState,
    args,
    parameters: { frameWidth: width, docs: { disable: true } },
    ...(play ? { play: async (ctx) => atViewport(width, () => play(panelParts(ctx.canvasElement), ctx)) } : {}),
});

const sidebarIs = async (p, state) => waitFor(() => {
    const box = p.sidebar();
    if (state === 'closed') return expect(box, 'the Sidebar is closed').toBeNull();
    return expect(box?.className ?? '', `the Sidebar is ${state}`).toContain(`plus-frame__sidebar--${state}`);
});
const panelIs = async (p, mode) => waitFor(() => expect(p.panel()?.className ?? '', `the Panel is ${mode}`).toContain(`plus-frame__panel--${mode}`));
const blanketShows = (p) => p.frame.querySelector('.plus-frame__blanket');

/** Sidebar docked: in flow beside the Page from 1024. */
export const StateSidebarDocked = frameState(1440, {}, async (p) => sidebarIs(p, 'docked'));

/** Sidebar closed: no rail, and the toggle at the Page's top left. */
export const StateSidebarClosed = frameState(1440, { sidebarDocked: false }, async (p) => {
    await sidebarIs(p, 'closed');
    await expect(p.pageToggle()).not.toBeNull();
});

/** Sidebar peek: hovering the left edge floats a closed Sidebar over the Page, with no Blanket. */
export const StateSidebarPeek = frameState(1440, { sidebarDocked: false, act: STATE_PEEK }, async (p) => {
    await sidebarIs(p, 'raised');
    await expect(blanketShows(p), 'no Blanket under a peek').toBeNull();
});

/** Sidebar floating: under 1024 the toggle opens it over the Page, since it never docks there. */
export const StateSidebarFloating = frameState(768, { act: STATE_OPEN }, async (p) => {
    await sidebarIs(p, 'raised');
    await expect(p.toggle).toHaveAttribute('aria-expanded', 'true');
});

/** Panel docked: beside the Page at a hairline, with the Sidebar closed by hand. */
export const StatePanelDocked = frameState(1440, { sidebarDocked: false, panel: statePanel, panelOpen: true }, async (p) => {
    await panelIs(p, 'docked');
    await expect(blanketShows(p)).toBeNull();
});

/** Panel peek: with `panelPeek`, hovering the right edge floats a closed Panel over the Page. */
export const StatePanelPeek = frameState(1440, { panel: statePanel, panelPeek: true, act: STATE_PEEK_PANEL }, async (p) => {
    await panelIs(p, 'peek');
    await expect(blanketShows(p), 'no Blanket under a peek').toBeNull();
});

/** Panel overlay: under 1024 the Panel floats over the Page with no Blanket, capped at 320. */
export const StatePanelOverlay = frameState(768, { panel: statePanel, panelOpen: true }, async (p) => {
    await panelIs(p, 'overlay');
    await expect(rect(p.panel()).width).toBeCloseTo(320, 0);
    await expect(blanketShows(p), 'no Blanket').toBeNull();
});

/** Panel full width: under 768 the overlay Panel takes the whole Frame. */
export const StatePanelFullWidth = frameState(600, { panel: statePanel, panelOpen: true }, async (p) => {
    await panelIs(p, 'overlay');
    await expect(rect(p.panel()).width).toBeCloseTo(rect(p.frame).width, 0);
});

/** Panel resized to its narrowest, 320, beside a docked Sidebar. */
export const StatePanelNarrowest = frameState(1440, { panel: statePanel, panelOpen: true, panelDefaultWidth: 320 }, async (p) => {
    await sidebarIs(p, 'docked');
    await panelIs(p, 'docked');
    await expect(rect(p.panel()).width).toBeCloseTo(320, 0);
});

/** Panel resized to its widest, 640, with the Sidebar closed. */
export const StatePanelWidest = frameState(1440, { sidebarDocked: false, panel: statePanel, panelOpen: true, panelDefaultWidth: 640 }, async (p) => {
    await panelIs(p, 'docked');
    await expect(rect(p.panel()).width).toBeCloseTo(640, 0);
});

/** Sidebar and Panel together: at 1440 a 400 Panel docks beside the docked Sidebar and keeps 720. */
export const StateSidebarAndPanel = frameState(1440, { panel: statePanel, panelOpen: true }, async (p) => {
    await sidebarIs(p, 'docked');
    await panelIs(p, 'docked');
});

/** At 1200 both would not fit, so the Panel collapses the Sidebar left open by default. */
export const StatePanelCollapsesSidebar = frameState(1200, { panel: statePanel, panelOpen: true }, async (p) => {
    await sidebarIs(p, 'closed');
    await panelIs(p, 'docked');
});

/** At 1100 even the Panel alone leaves under 720, so it floats over the Page and the Sidebar, with no Blanket. */
export const StatePanelOnBlanket = frameState(1100, { panel: statePanel, panelOpen: true }, async (p) => {
    await panelIs(p, 'overlay');
    await expect(blanketShows(p), 'no Blanket').toBeNull();
    // Under the overlay Panel the Sidebar is inert, so it is read among the hidden roles.
    await waitFor(() => expect(p.coveredSidebar()?.className ?? '').toContain('plus-frame__sidebar--docked'));
});

/** A modal over a docked Sidebar and Panel: both stay where they are. */
export const StateWithModal = frameState(1440, { panel: statePanel, panelOpen: true, overlay: 'modal' }, async (p, { canvasElement }) => {
    await waitFor(() => expect(dialog(canvasElement)).not.toBeNull());
    await expect(p.coveredSidebar()?.className ?? '').toContain('plus-frame__sidebar--docked');
});

/** Under 1024 a modal closes the floating Sidebar it opens over. */
export const StateModalClosesFloating = frameState(768, { act: STATE_OPEN, overlay: 'modal' }, async (p, { canvasElement }) => {
    await waitFor(() => expect(dialog(canvasElement)).not.toBeNull());
    await waitFor(() => expect(p.coveredSidebar(), 'the floating Sidebar closed').toBeNull());
});

/** The Frame at each layout mode. */
export const StateAt768 = frameState(768, {}, async (p) => sidebarIs(p, 'closed'));
export const StateAt1024 = frameState(1024, {}, async (p) => sidebarIs(p, 'docked'));
export const StateAt1440 = frameState(1440, {}, async (p) => sidebarIs(p, 'docked'));


/* ------------------------------------------------------------------ types
 * The docs page's examples: the three Frame types, each live in a browser
 * window, then the pieces a type adds. They compose real Frame, Sidebar,
 * Section, ProgressTracker and Button; nothing here is redrawn.
 */


/** A page body made of placeholder bars, so the Frame's own structure is what reads. */
const SkeletonSection = ({ title }) => (
    <Section title={title}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
            <Skeleton preset="text" lines={3} />
        </div>
    </Section>
);

/** "Open chat", for once the AI panel's Close has put it away. */
const ReopenChat = () => (usePanelControl()?.open ? null : <ChatToggle />);

/** The default type: the Sidebar, the Page, and the AI panel as its own region. */
const DefaultType = ({ withPanel = false, address = 'app.plus.org/dashboard', ...args }) => {
    const [panelOpen, setPanelOpen] = useState(true);
    return (
        <BrowserWindow address={address} height={WINDOW_HEIGHT}>
            <InAppFrame
                height="100%"
                panelKind="ai"
                panelLabel="AI chat"
                panelStorageKey={null}
                {...(withPanel ? { panel: <ChatPanel />, panelOpen, onPanelOpenChange: setPanelOpen } : {})}
                {...args}
            >
                {withPanel && <ReopenChat />}
                <SkeletonSection title="Upcoming sessions" />
                <SkeletonSection title="Students" />
            </InAppFrame>
        </BrowserWindow>
    );
};

/** Default: Sidebar, Page and the AI panel region, docked at 1440. */
export const TypeDefault = {
    name: 'Type: Default',
    parameters: { fullPage: false, layout: 'padded' },
    render: () => (
        <ScrollStage width={1440 /* docs-literal: the X-Large stage, wide enough to dock the Sidebar and the AI panel */}>
            <DefaultType withPanel />
        </ScrollStage>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const p = parts(canvasElement);
        await waitFor(() => expect(p.sidebar(), 'the Sidebar docks').not.toBeNull());
        await expect(p.frame.querySelector('.plus-frame__panel'), 'the AI panel docks beside the Page').not.toBeNull();
        const ask = canvas.getByRole('textbox', { name: 'Ask' });
        await userEvent.type(ask, 'Summarize');
        await expect(ask).toHaveValue('Summarize');
        await userEvent.click(p.toggle);
        await waitFor(() => expect(p.sidebar(), 'toggling collapses the Sidebar').toBeNull());
        await userEvent.click(parts(canvasElement).toggle);
        await waitFor(() => expect(parts(canvasElement).sidebar(), 'toggling again docks the Sidebar').not.toBeNull());
    },
};


/** Multi-step task: the steps in the inner sidebar, the page footer with Save and exit with the link look, Back and Next in tracks 3 and 4. */
export const LayoutMultiStepTask = {
    name: 'Layout: Multi-step task',
    parameters: { fullPage: false, layout: 'padded' },
    render: () => <MultiStepTaskType count={5} start={0} scrollable />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const steps = () => canvas.getByRole('list', { name: 'Steps' });
        const row = (name) => within(steps()).getByRole('button', { name: new RegExp(`^${name}`) });
        const bar = canvasElement.querySelector('[data-probe="bar"]');
        const column = canvasElement.querySelector('[data-probe="bar-column"]');
        const back = () => canvas.queryByRole('button', { name: 'Back' });
        const next = canvas.getByRole('button', { name: 'Next' });
        const save = canvas.getByRole('button', { name: 'Save and exit' });

        // The steps are the Sidebar's inner rows: five, the first current, the rest off.
        await expect(steps().querySelectorAll('li'), 'five steps are the rows').toHaveLength(5);
        await expect(canvas.getByRole('button', { name: 'Home' }), 'Back to the main Sidebar leads').toBeInTheDocument();
        await expect(row('Student'), 'the first step is current').toHaveAttribute('aria-current', 'page');
        await expect(row('Schedule'), 'a step past the answers is off').toHaveAttribute('aria-disabled', 'true');
        await expect(canvas.queryByRole('button', { name: 'Close' }), 'no Close: Save and exit leaves').toBeNull();

        // The footer: Save and exit with the link look at the left edge, Back and Next in tracks 3 and 4, filled 32 buttons in a bar under its hairline.
        const tracks = footerTracks(column);
        await expect(rect(bar).height, 'the footer is 52 high under its hairline').toBeCloseTo(tokenLength(canvasElement, TASK_BAR_TOKEN), 0);
        await expect(within(bar).queryByRole('button', { name: 'Cancel' }), 'no Cancel in footers').toBeNull();
        await expect(back(), 'the first step has no Back').toBeNull();
        await expect(rect(save).left, 'Save and exit hugs the left edge').toBeCloseTo(tracks.box.left, 0);
        await expect(rect(next).right, 'Next ends on track 4').toBeCloseTo(tracks.track(4).right, 0);

        // Next answers a step: it ticks and the one after opens.
        await userEvent.click(next);
        await expect(within(row('Student')).getByText('Done'), 'the answered step ticks').toBeInTheDocument();
        await expect(row('Schedule'), 'the next step is current').toHaveAttribute('aria-current', 'page');
        await expect(row('Goals'), 'the one after is still off').toHaveAttribute('aria-disabled', 'true');
        await expect(next.isConnected, 'this step has a Next of its own').toBe(false);
        await expect(canvas.getByRole('heading', { level: 1 }), 'a new step opens with focus on the title').toHaveFocus();
        for (const button of [save, back(), canvas.getByRole('button', { name: 'Next' })]) {
            await expect(rect(button).height, 'each action is 32 high').toBeCloseTo(tokenLength(canvasElement, '--control-md'), 0);
            await expect(rect(button).top, 'on one line').toBeCloseTo(rect(save).top, 0);
        }
        await expect(rect(back()).left, 'from the second step, Back starts on track 3').toBeCloseTo(tracks.track(3).left, 0);

        // Back keeps the answer; a done step is pressable and so is the one still waiting after it.
        await userEvent.click(back());
        await expect(row('Student')).toHaveAttribute('aria-current', 'page');
        await expect(canvas.getByRole('heading', { level: 1 }), 'and so does the step before').toHaveFocus();
        await expect(row('Schedule'), 'the step answered stays reachable').not.toHaveAttribute('aria-disabled');
        await userEvent.click(row('Schedule'));
        await expect(row('Schedule')).toHaveAttribute('aria-current', 'page');
        await expect(row('Goals'), 'pressing an off step does nothing').toHaveAttribute('aria-disabled', 'true');
        await userEvent.click(row('Goals'));
        await expect(row('Schedule')).toHaveAttribute('aria-current', 'page');

        // The last step says Finish.
        for (let i = 0; i < 3; i += 1) await userEvent.click(canvas.getByRole('button', { name: /^(Next)$/ }));
        await expect(canvas.getByRole('button', { name: 'Finish' }), 'the last step finishes').toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: 'Next' })).toBeNull();
    },
};

/** Save and exit and the inner sidebar's Back call out, and leave the task as the caller decides. */
export const LayoutMultiStepTaskLeaves = {
    name: 'Layout: Multi-step task, leaving',
    parameters: { fullPage: false, layout: 'padded' },
    render: () => {
        const [left, setLeft] = useState('');
        return (
            <div>
                <p data-probe="left" style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>{left || 'In the task'}</p>
                <MultiStepTaskType count={4} start={1} scrollable onSaveAndExit={() => setLeft('Saved and exited')} onLeave={() => setLeft('Left through Back')} />
            </div>
        );
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const probe = canvasElement.querySelector('[data-probe="left"]');
        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));
        await expect(probe, 'Save and exit leaves').toHaveTextContent('Saved and exited');
        await userEvent.click(canvas.getByRole('button', { name: 'Home' }));
        await expect(probe, 'Back in the inner sidebar leaves').toHaveTextContent('Left through Back');
    },
};

const BareSignIn = () => {
    const [email, setEmail] = useState('');
    return (
        <BrowserWindow address="app.plus.org/sign-in" height={WINDOW_HEIGHT}>
            <Frame surfaceDirect>
                <div data-probe="bare-column" style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 'var(--stack-2xl)', maxInlineSize: 'var(--panel-min-width)', marginInline: 'auto', paddingBlock: '48px' /* token gap: 48px */ }}>
                    <Logo />
                    <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                    <Button text="Sign in" appearance="primary" onClick={() => {}} />
                </div>
            </Frame>
        </BrowserWindow>
    );
};

/** Bare: sign-in, errors and welcome: one centered column, no Sidebar and no header row. */
export const TypeBare = {
    name: 'Type: Bare',
    parameters: { fullPage: false, layout: 'padded' },
    render: () => <BareSignIn />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const p = parts(canvasElement);
        await expect(p.sidebar(), 'no Sidebar').toBeNull();
        await expect(p.toggle, 'so no toggle').toBeNull();
        const column = canvasElement.querySelector('[data-probe="bare-column"]');
        const page = rect(p.surface);
        await expect(rect(column).left - page.left, 'one column, centered in the Page').toBeCloseTo(page.right - rect(column).right, 0);
        const email = canvas.getByRole('textbox', { name: 'Email' });
        await userEvent.type(email, 'maya@plus.org');
        await expect(email).toHaveValue('maya@plus.org');
        const signIn = canvas.getByRole('button', { name: 'Sign in' });
        signIn.focus();
        await expect(signIn).toHaveFocus();
    },
};

/** The default anatomy's parts, in the Parts list's order: the figure and its play read this one list. */
const ANATOMY_DEFAULT_PARTS = [
    { selector: '.plus-frame__sidebar', label: 'Sidebar', at: 'middle' },
    { selector: '.plus-frame__head', label: 'Header row', side: 'top', at: 'start', outsetX: 6 },
    { selector: '.plus-frame__content', label: 'Content', side: 'top', at: 'end', outsetX: 6 },
    { selector: '.plus-frame__panel', label: 'AI panel', side: 'end' },
];

/** Anatomy: the default type at 1440 with the AI panel docked, a marker on each part. */
export const AnatomyDefault = {
    name: 'Anatomy: Default',
    parameters: { fullPage: false, layout: 'padded' },
    render: () => (
        <LiveAnatomy live scrollable width={1440 /* docs-literal: the X-Large stage */} title="The default Frame with its parts numbered" parts={ANATOMY_DEFAULT_PARTS}>
            <DefaultType withPanel address="app.plus.org/students/maya-rodriguez" breadcrumbs={RECORD_CRUMBS} />
        </LiveAnatomy>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        await markersLevelWithParts(canvasElement, ANATOMY_DEFAULT_PARTS);
        leadersCrossNoOtherPart(canvasElement, ANATOMY_DEFAULT_PARTS);
        const ask = canvas.getByRole('textbox', { name: 'Ask' });
        await userEvent.type(ask, 'Next session?');
        await expect(ask).toHaveValue('Next session?');
    },
};

/** A stage whose own width the control sets, with the AI panel open. */
const WidthStage = ({ width, ...args }) => (
    <ScrollStage width={width} height={WINDOW_HEIGHT} data-probe="stage">
        <InAppFrame height="100%" panelKind="ai" panel={<ChatPanel />} panelLabel="AI chat" panelStorageKey={null} defaultPanelOpen {...args}>
            <SkeletonSection title="Upcoming sessions" />
        </InAppFrame>
    </ScrollStage>
);

/** Width behavior: drag through 1408, 1168, 1024 and 768 and the Sidebar and the AI panel dock, collapse or float. */
export const ResponsiveWidth = {
    name: 'Width behavior',
    args: { width: 1440 },
    parameters: { layout: 'padded', controls: { include: ['width'] } },
    argTypes: {
        width: { control: { type: 'range', min: 600, max: 1600, step: 8 }, description: 'The Frame\'s own width, in px.', table: { category: 'Docs' } },
    },
    render: WidthStage,
    play: async ({ canvasElement }) => {
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const p = panelParts(canvasElement);
        const stage = canvasElement.querySelector('[data-probe="stage"]');
        const setWidth = (px) => { stage.style.inlineSize = `${px}px`; };
        const L = FRAME_LAYOUT;

        await sidebarIs(p, 'docked');
        await panelIs(p, 'docked');

        setWidth(L.sidebarWidth + L.panelDefault + L.contentFloor - 8);
        await sidebarIs(p, 'closed');
        await panelIs(p, 'docked');

        setWidth(L.contentFloor + L.panelDefault - 64);
        await panelIs(p, 'overlay');

        setWidth(L.dockMin - 64);
        await panelIs(p, 'overlay');
        await waitFor(() => expect(p.coveredSidebar(), 'under 1024 the Sidebar never docks').toBeNull());

        setWidth(L.sidebarWidth + L.panelDefault + L.contentFloor + 64);
        await sidebarIs(p, 'docked');
        await panelIs(p, 'docked');
    },
};

/** A key state rendered full size at its own width inside a scrollable stage. */
const AtWidth = ({ width }) => <WidthStage width={width} />;

/** The AI panel opens on a Frame too narrow for the Sidebar, the panel and 720 of content: the Sidebar collapses. */
export const KeyPanelCollapsesSidebar = {
    name: 'Key state: Panel collapses the Sidebar',
    parameters: { layout: 'padded' },
    render: () => <AtWidth width={1200 /* docs-literal: between the docked-alone and docked-both widths */} />,
    play: async ({ canvasElement }) => {
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const p = panelParts(canvasElement);
        await sidebarIs(p, 'closed');
        await panelIs(p, 'docked');
        await expect(p.frame.querySelector('.plus-frame__toggle'), 'the toggle moves to the Page\'s top left').not.toBeNull();
        const closePanel = within(p.panel()).getByRole('button', { name: 'Close' });
        await userEvent.click(closePanel);
        await waitFor(() => expect(p.panel(), 'closing the AI panel unmounts it').toBeNull());
        await sidebarIs(p, 'docked');
    },
};

/** Under 1024 the Sidebar never docks and the AI panel floats over the Page, with no Blanket. */
export const KeyUnder1024 = {
    name: 'Key state: Under 1024',
    parameters: { layout: 'padded' },
    render: () => <AtWidth width={FRAME_LAYOUT.dockMin - 124} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const p = panelParts(canvasElement);
        await panelIs(p, 'overlay');
        await expect(p.sidebar(), 'the Sidebar is not docked').toBeNull();
        await expect(blanketShows(p), 'the panel floats with no Blanket').toBeNull();
        const ask = canvas.getByRole('textbox', { name: 'Ask' });
        await userEvent.type(ask, 'Help');
        await expect(ask).toHaveValue('Help');
        await userEvent.click(within(p.panel()).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(p.panel(), 'closing the AI panel unmounts it').toBeNull());
        await expectNotInert(canvasElement);
        await userEvent.click(p.frame.querySelector('.plus-frame__toggle'));
        await waitFor(() => expect(p.sidebar(), 'the Sidebar opens as an overlay').not.toBeNull());
        await expect(getComputedStyle(p.sidebar()).position).toBe('absolute');
    },
};

/* ------------------------------------------------------------- space motion */

/**
 * Space motion: the Sidebar collapses and opens, the Panel docks and undocks, and the Page makes
 * room on the same clock. Each story runs with the motion setting pinned, and reads the spring
 * mid-flight by pausing its animation, never by sleeping.
 */
const motionOn = (Story) => <MotionPreferenceContext.Provider value={false}><Story /></MotionPreferenceContext.Provider>;
const motionOff = (Story) => <MotionPreferenceContext.Provider value><Story /></MotionPreferenceContext.Provider>;

/** Pause every running animation on `el` part-way and return how far in it was put. */
const pauseAt = (el, fraction = 0.2) => {
    const running = el.getAnimations().filter((a) => a.effect.getComputedTiming().iterations !== Infinity);
    running.forEach((a) => {
        a.pause();
        a.currentTime = Number(a.effect.getComputedTiming().duration) * fraction;
    });
    return running;
};
const finish = (animations) => animations.forEach((a) => a.finish());

const sidebarBox = (p) => p.frame.querySelector('.plus-frame__sidebar--docked');
const settled = async (el) => {
    await Promise.allSettled(el.getAnimations({ subtree: true })
        .filter((a) => a.effect.getComputedTiming().iterations !== Infinity)
        .map((a) => a.finished));
};

/** Nothing outside the moving region shifts: the Page keeps its top, foot and trailing edge. */
const expectOnlyTheRegionMoves = async (p, before) => {
    await expect(rect(p.surface).top, 'the Page keeps its top').toBeCloseTo(before.top, 0);
    await expect(rect(p.surface).bottom, 'and its foot').toBeCloseTo(before.bottom, 0);
    await expect(rect(p.surface).right, 'and its trailing edge').toBeCloseTo(before.right, 0);
};

const collapsePlay = (reduced) => async ({ canvasElement }) => atViewport(1440, async () => {
    const p = parts(canvasElement);
    await waitFor(() => expect(sidebarBox(p), 'docked at 1440').not.toBeNull());
    const box = sidebarBox(p);
    await expect(getComputedStyle(box).animationName, 'already docked on mount: does not slide in').toBe('none');
    await settled(p.frame);
    const width = tokenLength(p.frame, '--frame-sidebar-width');
    const before = { top: rect(p.surface).top, bottom: rect(p.surface).bottom, right: rect(p.surface).right };
    await expect(rect(p.surface).left - rect(p.frame).left).toBeCloseTo(width, 0);

    await userEvent.click(p.canvas.getByRole('button', { name: 'Close sidebar' }));
    if (reduced) {
        await expect(box, 'it stays for its exit').toHaveAttribute('data-leaving', 'true');
        await expect(getComputedStyle(box).animationName, 'it fades out, never a cut').toBe('plus-overlay-fade-out');
        await waitFor(() => expect(sidebarBox(p), 'it leaves once the fade ends').toBeNull());
        await expect(rect(p.surface).left - rect(p.frame).left, 'the Page runs to the edge').toBeCloseTo(0, 0);
        await userEvent.click(p.canvas.getByRole('button', { name: 'Open sidebar' }));
        const back = await waitFor(() => { const el = sidebarBox(p); expect(el).not.toBeNull(); return el; });
        await expect(getComputedStyle(back).animationName, 'it fades in').toBe('plus-overlay-fade');
        await expect(rect(p.surface).left - rect(p.frame).left).toBeCloseTo(width, 0);
        return;
    }
    await expect(box, 'it stays for its exit').toHaveAttribute('data-leaving', 'true');
    await expect(getComputedStyle(box).animationName, 'it moves on a spring').not.toBe('none');
    await expect(box, 'a leaving Sidebar is out of reach').toHaveAttribute('inert');
    const running = pauseAt(box);
    await expect(running.length, 'a spring is running').toBeGreaterThan(0);
    const left = rect(p.surface).left - rect(p.frame).left;
    await expect(left, 'the Page is part-way to the edge').toBeGreaterThan(0);
    await expect(left, 'and has left its first place').toBeLessThan(width);
    await expect(rect(box).width, 'the Sidebar keeps its width while it leaves').toBeCloseTo(width, 0);
    await expectOnlyTheRegionMoves(p, before);
    finish(running);
    await waitFor(() => expect(sidebarBox(p), 'it leaves once the spring ends').toBeNull());
    await expect(rect(p.surface).left - rect(p.frame).left).toBeCloseTo(0, 0);

    await userEvent.click(p.canvas.getByRole('button', { name: 'Open sidebar' }));
    const back = await waitFor(() => { const el = sidebarBox(p); expect(el).not.toBeNull(); return el; });
    await expect(getComputedStyle(back).animationName, 'opening moves on a spring too').not.toBe('none');
    const opening = pauseAt(back);
    const mid = rect(p.surface).left - rect(p.frame).left;
    await expect(mid, 'the Page narrows as it opens').toBeGreaterThan(0);
    await expect(mid).toBeLessThan(width);
    await expectOnlyTheRegionMoves(p, before);
    finish(opening);
    await waitFor(() => expect(rect(p.surface).left - rect(p.frame).left).toBeCloseTo(width, 0));
});

/** Collapse and open the docked Sidebar: it keeps its width, and the Page makes room on the same spring. */
export const SidebarCollapseMotion = {
    name: 'Space motion: Sidebar collapse',
    parameters: { frameWidth: 1440 },
    decorators: [motionOn],
    play: collapsePlay(false),
};

export const SidebarCollapseMotionReduced = {
    name: 'Space motion: Sidebar collapse, reduced',
    parameters: { frameWidth: 1440 },
    decorators: [motionOff],
    play: collapsePlay(true),
};

/** A peek slides over the Page on spatial.default and leaves on spatial.fast; the Page never moves. */
const peekPlay = (reduced) => async ({ canvasElement }) => atViewport(1440, async () => {
    const p = parts(canvasElement);
    await waitFor(() => expect(p.edge(), 'closed, with a hover strip').not.toBeNull());
    const left = rect(p.surface).left;
    p.edge().dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
    p.edge().dispatchEvent(new PointerEvent('pointerenter', { bubbles: false }));
    const peek = await waitFor(() => { const el = p.frame.querySelector('.plus-frame__sidebar--raised'); expect(el).not.toBeNull(); return el; });
    if (reduced) {
        await expect(getComputedStyle(peek).animationName, 'the peek fades in, never a cut').toBe('plus-overlay-fade');
        await settled(p.frame);
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(getComputedStyle(peek).animationName, 'and fades out').toBe('plus-overlay-fade-out'));
        await waitFor(() => expect(p.frame.querySelector('.plus-frame__sidebar--raised')).toBeNull());
        return;
    }
    await expect(getComputedStyle(peek).animationName, 'the peek slides in').not.toBe('none');
    const running = pauseAt(peek);
    await expect(rect(peek).left, 'part-way in from the left').toBeLessThan(rect(p.frame).left);
    await expect(rect(p.surface).left, 'the Page does not move for a peek').toBeCloseTo(left, 0);
    finish(running);
    await settled(p.frame);

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(peek).toHaveAttribute('data-leaving', 'true'));
    const leaving = pauseAt(peek);
    await expect(leaving.length, 'the peek slides back out').toBeGreaterThan(0);
    await expect(rect(p.surface).left, 'the Page stays put as the peek leaves').toBeCloseTo(left, 0);
    finish(leaving);
    await waitFor(() => expect(p.frame.querySelector('.plus-frame__sidebar--raised')).toBeNull());
});
export const SidebarPeekMotion = {
    name: 'Space motion: Sidebar peek',
    args: { sidebarDocked: false },
    parameters: { frameWidth: 1440 },
    decorators: [motionOn],
    play: peekPlay(false),
};
export const SidebarPeekMotionReduced = {
    name: 'Space motion: Sidebar peek, reduced',
    args: { sidebarDocked: false },
    parameters: { frameWidth: 1440 },
    decorators: [motionOff],
    play: peekPlay(true),
};

const dockPlay = (reduced) => async ({ canvasElement }) => atViewport(1440, async () => {
    const p = panelParts(canvasElement);
    await waitFor(() => expect(p.sidebar(), 'docked at 1440').not.toBeNull());
    await settled(p.frame);
    const before = { top: rect(p.surface).top, bottom: rect(p.surface).bottom };
    const fullPage = rect(p.surface).width;
    await userEvent.click(p.canvas.getByRole('button', { name: 'Open chat' }));
    const panel = await waitFor(() => { const el = p.panel(); expect(el, 'the Panel opens').not.toBeNull(); return el; });
    const full = tokenLength(p.frame, '--panel-width-default');
    await expect(rect(panel.querySelector('.plus-panel')).height, 'the Panel content fills the full height').toBeCloseTo(rect(panel).height, 0);
    if (reduced) {
        await expect(getComputedStyle(panel).animationName, 'reduced motion fades, never a cut').toBe('plus-overlay-fade');
        await expect(rect(panel).width, 'in its final place').toBeCloseTo(full, 0);
        await settled(p.frame);
    } else {
        await expect(getComputedStyle(panel).animationName, 'it docks on a spring').not.toBe('none');
        const running = pauseAt(panel);
        await expect(running.length).toBeGreaterThan(0);
        await expect(rect(panel).width, 'the Panel is part-way open').toBeGreaterThan(0);
        await expect(rect(panel).width).toBeLessThan(full);
        await expect(rect(p.surface).width, 'the Page has narrowed on the same clock').toBeLessThan(fullPage);
        await expect(rect(p.surface).right, 'and meets the Panel').toBeCloseTo(rect(panel).left, 0);
        await expect(rect(p.surface).top).toBeCloseTo(before.top, 0);
        await expect(rect(p.surface).bottom).toBeCloseTo(before.bottom, 0);
        await expect(rect(within(panel).getByRole('button', { name: 'Close' })).width, 'the content keeps its size').toBeGreaterThan(0);
        finish(running);
        await settled(p.frame);
    }
    await expect(rect(p.surface).width).toBeCloseTo(fullPage - full, 0);

    await userEvent.click(within(panel).getByRole('button', { name: 'Close' }));
    if (reduced) {
        await waitFor(() => expect(panel).toHaveAttribute('data-ending-style'));
        await expect(getComputedStyle(panel).animationName, 'it fades out').toBe('plus-overlay-fade-out');
        await waitFor(() => expect(p.panel(), 'it leaves once the fade ends').toBeNull());
    } else {
        await waitFor(() => expect(panel).toHaveAttribute('data-ending-style'));
        const leaving = pauseAt(panel);
        await expect(leaving.length, 'it leaves on a spring').toBeGreaterThan(0);
        await expect(p.panel(), 'it stays for its exit').not.toBeNull();
        await expect(rect(p.surface).width, 'the Page is part-way back').toBeGreaterThan(fullPage - full);
        finish(leaving);
        await waitFor(() => expect(p.panel()).toBeNull());
    }
    await expect(rect(p.surface).width, 'the Page has its width back').toBeCloseTo(fullPage, 0);
});

/** Dock and undock the Panel: it grows from its edge, the Page narrows with it, and it leaves the same way. */
export const PanelDockMotion = {
    name: 'Space motion: Panel dock and undock',
    parameters: { frameWidth: 1440 },
    render: WithPanel,
    decorators: [motionOn],
    play: dockPlay(false),
};
export const PanelDockMotionReduced = {
    name: 'Space motion: Panel dock and undock, reduced',
    parameters: { frameWidth: 1440 },
    render: WithPanel,
    decorators: [motionOff],
    play: dockPlay(true),
};

const overlayPlay = (reduced) => async ({ canvasElement }) => atViewport(1100, async () => {
    const p = panelParts(canvasElement);
    await waitFor(() => expect(p.frame).not.toBeNull());
    await settled(p.frame);
    const pageWidth = rect(p.surface).width;
    await userEvent.click(p.canvas.getByRole('button', { name: 'Open chat' }));
    const panel = await waitFor(() => { const el = p.panel(); expect(el).not.toBeNull(); return el; });
    await panelIs(p, 'overlay');
    if (reduced) {
        await expect(getComputedStyle(panel).animationName, 'it fades in, never a cut').toBe('plus-overlay-fade');
        await settled(p.frame);
        await userEvent.click(within(panel).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(p.panel()).toBeNull());
        return;
    }
    await expect(getComputedStyle(panel).animationName, 'the overlay slides in').not.toBe('none');
    const running = pauseAt(panel);
    await expect(rect(panel).left, 'part-way in from the edge').toBeGreaterThan(rect(p.frame).right - tokenLength(p.frame, '--panel-width-default'));
    await expect(rect(p.surface).width, 'an overlay does not move the Page').toBeCloseTo(pageWidth, 0);
    finish(running);
    await settled(p.frame);

    await userEvent.click(within(panel).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(panel).toHaveAttribute('data-ending-style'));
    const leaving = pauseAt(panel);
    await expect(leaving.length, 'the overlay slides back out').toBeGreaterThan(0);
    await expect(rect(p.surface).width, 'the Page stays put as the overlay leaves').toBeCloseTo(pageWidth, 0);
    finish(leaving);
    await waitFor(() => expect(p.panel()).toBeNull());
});
export const PanelOverlayMotion = {
    name: 'Space motion: Panel overlay',
    parameters: { frameWidth: 1100 },
    render: WithPanel,
    decorators: [motionOn],
    play: overlayPlay(false),
};
export const PanelOverlayMotionReduced = {
    name: 'Space motion: Panel overlay, reduced',
    parameters: { frameWidth: 1100 },
    render: WithPanel,
    decorators: [motionOff],
    play: overlayPlay(true),
};

const panelPeekPlay = (reduced) => async ({ canvasElement }) => atViewport(1440, async () => {
    const p = panelParts(canvasElement);
    const edge = await waitFor(() => { const el = p.frame.querySelector('.plus-frame__panel-edge'); expect(el).not.toBeNull(); return el; });
    await settled(p.frame);
    const pageWidth = rect(p.surface).width;
    await userEvent.hover(edge);
    const panel = await waitFor(() => { const el = p.panel(); expect(el).not.toBeNull(); return el; });
    await expect(p.splitter(), 'a peek does not show a splitter').toBeNull();
    if (reduced) {
        await expect(getComputedStyle(panel).animationName, 'it fades in, never a cut').toBe('plus-overlay-fade');
        await settled(p.frame);
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(p.panel()).toBeNull());
        return;
    }
    await expect(getComputedStyle(panel).animationName, 'the Panel peek slides in').not.toBe('none');
    const running = pauseAt(panel);
    await expect(rect(panel).left, 'part-way in from the right edge').toBeGreaterThan(rect(p.frame).right - tokenLength(p.frame, '--panel-width-default'));
    await expect(rect(p.surface).width, 'a Panel peek does not move the Page').toBeCloseTo(pageWidth, 0);
    finish(running);
    await settled(p.frame);

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(panel).toHaveAttribute('data-ending-style'));
    const leaving = pauseAt(panel);
    await expect(leaving.length, 'the Panel peek slides back out').toBeGreaterThan(0);
    await expect(p.splitter(), 'leaving peek still shows no splitter').toBeNull();
    await expect(rect(p.surface).width, 'the Page stays put').toBeCloseTo(pageWidth, 0);
    finish(leaving);
    await waitFor(() => expect(p.panel()).toBeNull());
});
export const PanelPeekMotion = {
    name: 'Space motion: Panel peek',
    parameters: { frameWidth: 1440 },
    args: { panelPeek: true },
    render: WithPanel,
    decorators: [motionOn],
    play: panelPeekPlay(false),
};
export const PanelPeekMotionReduced = {
    name: 'Space motion: Panel peek, reduced',
    parameters: { frameWidth: 1440 },
    args: { panelPeek: true },
    render: WithPanel,
    decorators: [motionOff],
    play: panelPeekPlay(true),
};

/** Crossing the 1024 breakpoint: the Sidebar leaves and returns on its springs and the Page reflows with it, with no jump. */
const breakpointPlay = (reduced) => async ({ canvasElement }) => atViewport(1440, async () => {
    const p = panelParts(canvasElement);
    const stage = canvasElement.querySelector('[data-probe="stage"]');
    await sidebarIs(p, 'docked');
    await settled(p.frame);
    const box = sidebarBox(p);
    const width = tokenLength(p.frame, '--frame-sidebar-width');
    const edge = () => rect(p.surface).left - rect(p.frame).left;
    await expect(edge()).toBeCloseTo(width, 0);
    stage.style.inlineSize = `${FRAME_LAYOUT.dockMin - 64}px`;
    if (reduced) {
        await waitFor(() => expect(sidebarBox(p)).toBeNull());
        await expect(edge()).toBeCloseTo(0, 0);
        stage.style.inlineSize = '1200px';
        const back = await waitFor(() => { const el = sidebarBox(p); expect(el).not.toBeNull(); return el; });
        await expect(getComputedStyle(back).animationName, 'it fades back in').toBe('plus-overlay-fade');
        await expect(edge()).toBeCloseTo(width, 0);
        return;
    }
    await waitFor(() => expect(box).toHaveAttribute('data-leaving', 'true'));
    const running = pauseAt(box);
    await expect(running.length, 'the Sidebar leaves on a spring').toBeGreaterThan(0);
    await expect(edge(), 'the Page is part-way, not jumped').toBeGreaterThan(0);
    await expect(edge()).toBeLessThan(width);
    await expect(rect(box).width, 'the Sidebar is never squeezed').toBeCloseTo(width, 0);
    finish(running);
    await waitFor(() => expect(sidebarBox(p)).toBeNull());
    await expect(edge()).toBeCloseTo(0, 0);

    stage.style.inlineSize = '1200px';
    const back = await waitFor(() => { const el = sidebarBox(p); expect(el).not.toBeNull(); return el; });
    const returning = pauseAt(back);
    await expect(returning.length, 'widening docks the Sidebar on a spring').toBeGreaterThan(0);
    await expect(edge(), 'the Page narrows smoothly as the Sidebar docks').toBeGreaterThan(0);
    await expect(edge()).toBeLessThan(width);
    finish(returning);
    await waitFor(() => expect(edge()).toBeCloseTo(width, 0));
});
export const BreakpointReflowMotion = {
    name: 'Space motion: breakpoint reflow',
    args: { width: 1200 },
    parameters: { layout: 'padded' },
    render: (args) => <WidthStage {...args} defaultPanelOpen={false} />,
    decorators: [motionOn],
    play: breakpointPlay(false),
};
export const BreakpointReflowMotionReduced = {
    name: 'Space motion: breakpoint reflow, reduced',
    args: { width: 1200 },
    parameters: { layout: 'padded' },
    render: (args) => <WidthStage {...args} defaultPanelOpen={false} />,
    decorators: [motionOff],
    play: breakpointPlay(true),
};

/* ------------------------------------------------------- navigation motion */

const SUPERVISOR_ACCOUNT = { id: 'elena-chen', name: 'Elena Chen', role: 'Lead' };
const DOCKED_BROWSER_STAGE = 1100; // docs-literal: keeps Frame >= 1024 inside BrowserWindow's border

const AREA_PAGES = {
    sessions: {
        address: 'app.plus.org/sessions/this-week',
        crumbs: [{ text: 'Sessions', href: '#sessions' }],
        title: 'This week',
        section: 'Upcoming sessions',
        cards: [
            ['Lincoln Middle', 'Tue 4:00 PM · 6 students'],
            ['Roosevelt K-8', 'Wed 3:30 PM · 4 students'],
        ],
    },
    tutors: {
        address: 'app.plus.org/admin/tutors',
        crumbs: null,
        title: 'Tutors',
        section: 'Active tutors',
        cards: [
            ['Ms. Ortiz', 'Math · 12 sessions this month'],
            ['Mr. Patel', 'Algebra · 9 sessions this month'],
        ],
    },
};

const GoToAreaDemo = () => {
    const [area, setArea] = useState('sessions');
    const page = AREA_PAGES[area] ?? AREA_PAGES.sessions;
    return (
        <FitStage width={DOCKED_BROWSER_STAGE} reflow={false}>
            <BrowserWindow address={page.address} height={WINDOW_HEIGHT}>
                <Frame
                    areaKey={area}
                    header={page.crumbs ? <Breadcrumb label="Breadcrumb" items={page.crumbs} /> : undefined}
                    sidebar={(
                        <Sidebar
                            user="supervisor"
                            activeTabId={area}
                            account={SUPERVISOR_ACCOUNT}
                            onTabClick={(id) => { if (AREA_PAGES[id]) setArea(id); }}
                        />
                    )}
                >
                    <DemoPageHeader title={page.title} />
                    <Section title={page.section}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 'var(--grid-gutter)' }}>
                            {page.cards.map(([title, description]) => (
                                <Card key={title} title={title} description={description} />
                            ))}
                        </div>
                    </Section>
                </Frame>
            </BrowserWindow>
        </FitStage>
    );
};

const goToAreaPlay = (reduced) => async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = await canvas.findByRole('navigation', { name: 'Main' });
    await settled(canvasElement);
    const sidebarLeft = rect(nav.closest('.plus-frame__sidebar')).left;
    await expect(canvas.getByRole('heading', { level: 1, name: 'This week' })).toBeInTheDocument();
    await expect(canvas.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();

    const tutorsItem = within(nav).getByRole('button', { name: 'Tutors' });
    await userEvent.click(tutorsItem);

    const areaStage = canvasElement.querySelector('[data-area-stage]');
    await expect(areaStage).not.toBeNull();
    if (reduced) {
        await expect(nav, 'reduced motion does not glide the Sidebar highlight').not.toHaveAttribute('data-gliding', 'true');
    } else {
        await expect(nav, 'Sidebar highlight glides on spatial.fast').toHaveAttribute('data-gliding', 'true');
        await expect(areaStage, 'old page fades out before new arrives').toHaveAttribute('data-area-phase', 'exiting');
        await expect(canvas.getByRole('navigation', { name: 'Breadcrumb' }), 'old breadcrumb fades out with old page rather than snapping').toBeInTheDocument();
    }
    await expect(areaStage.querySelectorAll('[data-area-view]').length, 'clean fade: never two areas overlapping').toBe(1);
    const viewStyle = getComputedStyle(areaStage.querySelector('[data-area-view]'));
    await expect(viewStyle.transform === 'none' || viewStyle.transform === 'matrix(1, 0, 0, 1, 0, 0)', 'never slides').toBe(true);
    await expect(rect(nav.closest('.plus-frame__sidebar')).left, 'the Sidebar itself never moves').toBeCloseTo(sidebarLeft, 0);

    await waitFor(() => expect(canvas.getByRole('heading', { level: 1, name: 'Tutors' })).toBeInTheDocument());
    await waitFor(() => expect(areaStage).toHaveAttribute('data-area-phase', 'settled'));
    await expect(canvas.queryByRole('navigation', { name: 'Breadcrumb' }), 'breadcrumb replaced when entering area root').toBeNull();
    await expect(tutorsItem).toHaveAttribute('aria-current', 'page');
};

export const MotionGoToArea = {
    name: 'Navigation motion: Go to another area',
    parameters: { fullPage: false, layout: 'padded' },
    decorators: [motionOn],
    render: () => <GoToAreaDemo />,
    play: goToAreaPlay(false),
};

export const MotionGoToAreaReduced = {
    name: 'Navigation motion: Go to another area, reduced',
    parameters: { fullPage: false, layout: 'padded' },
    decorators: [motionOff],
    render: () => <GoToAreaDemo />,
    play: goToAreaPlay(true),
};

const DRILL_STUDENTS = [
    { id: 'ana', name: 'Ana Ruiz', detail: 'Grade 7 · Lincoln Middle', sessions: [['Oct 10 · Fractions', 'Completed'], ['Oct 17 · Ratios', 'Upcoming']] },
    { id: 'ben', name: 'Ben Okafor', detail: 'Grade 8 · Roosevelt K-8', sessions: [['Oct 11 · Unit rates', 'Completed']] },
    { id: 'chloe', name: 'Chloe Tran', detail: 'Grade 6 · North High', sessions: [['Oct 12 · Decimals', 'Completed']] },
    { id: 'diego', name: 'Diego Alvarez', detail: 'Grade 8 · Lincoln Middle', sessions: [['Oct 13 · Equations', 'Completed']] },
    { id: 'elena', name: 'Elena Morales', detail: 'Grade 7 · South High', sessions: [['Oct 14 · Proportions', 'Completed']] },
    { id: 'maya', name: 'Maya Rodriguez', detail: 'Grade 8 · Math · Lincoln Middle', sessions: [['Oct 14 · Linear equations', 'Completed'], ['Oct 21 · Systems of equations', 'Upcoming']] },
    { id: 'noah', name: 'Noah Kim', detail: 'Grade 7 · Roosevelt K-8', sessions: [['Oct 15 · Inequalities', 'Completed']] },
    { id: 'priya', name: 'Priya Nair', detail: 'Grade 8 · North High', sessions: [['Oct 16 · Functions', 'Upcoming']] },
    { id: 'sam', name: 'Sam Brooks', detail: 'Grade 6 · Lincoln Middle', sessions: [['Oct 18 · Area models', 'Upcoming']] },
    { id: 'zoe', name: 'Zoe Carter', detail: 'Grade 8 · South High', sessions: [['Oct 19 · Slope', 'Upcoming']] },
];

const DrillDemo = ({ initialDepth = 0 }) => {
    const maya = DRILL_STUDENTS[5];
    const initialStack = initialDepth === 2
        ? [{ key: 'students', originId: 'maya' }, { key: 'student', student: maya, originId: 'session-0' }, { key: 'session', student: maya, session: maya.sessions[0] }]
        : initialDepth === 1
            ? [{ key: 'students', originId: 'maya' }, { key: 'student', student: maya }]
            : [{ key: 'students' }];
    const controller = useDrillStack(initialStack);
    const { current } = controller;

    const crumbs = current.key === 'session'
        ? [
            { text: 'Students', href: '#students', onClick: (e) => { e.preventDefault(); controller.climbTo(0); } },
            { text: current.student.name, href: `#${current.student.id}`, onClick: (e) => { e.preventDefault(); controller.climbTo(1); } },
        ]
        : current.key === 'student'
            ? [
                { text: 'Students', href: '#students', onClick: (e) => { e.preventDefault(); controller.climb(); } },
            ]
            : null;

    return (
        <FitStage width={DOCKED_BROWSER_STAGE} reflow={false}>
            <BrowserWindow address="app.plus.org/students" height={WINDOW_HEIGHT}>
                <Frame
                    header={crumbs ? <Breadcrumb label="Breadcrumb" items={crumbs} /> : undefined}
                    sidebar={<Sidebar user="tutor" activeTabId="toolkit-students" account={SUPERVISOR_ACCOUNT} />}
                >
                    <DrillStack
                        controller={controller}
                        renderView={(entry, nav) => {
                            if (entry.key === 'students') {
                                return (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)' }}>
                                        <DemoPageHeader title="Students" />
                                        <Section title="All students">
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                                {DRILL_STUDENTS.map((student) => (
                                                    <Card
                                                        key={student.id}
                                                        data-drill-row={student.id}
                                                        title={student.name}
                                                        description={student.detail}
                                                        actions={(
                                                            <Button
                                                                text="Open"
                                                                aria-label={`Open ${student.name}`}
                                                                appearance="subtle"
                                                                spacing="compact"
                                                                onClick={(e) => nav.drill(
                                                                    { key: 'student', student },
                                                                    { fromElement: e.currentTarget.closest('[data-drill-row]'), originId: student.id },
                                                                )}
                                                            />
                                                        )}
                                                    />
                                                ))}
                                            </div>
                                        </Section>
                                    </div>
                                );
                            }
                            if (entry.key === 'student') {
                                return (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)' }}>
                                        <DemoPageHeader
                                            title={entry.student.name}
                                            status={{ appearance: 'success', text: 'Active' }}
                                            description={entry.student.detail}
                                        />
                                        <Section title="Sessions">
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                                {entry.student.sessions.map((session, index) => {
                                                    const rowId = `session-${index}`;
                                                    return (
                                                        <Card
                                                            key={session[0]}
                                                            data-drill-row={rowId}
                                                            title={session[0]}
                                                            actions={(
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                                                                    <StatusTag appearance="neutral">{session[1]}</StatusTag>
                                                                    <Button
                                                                        text="Open"
                                                                        aria-label={`Open ${session[0]}`}
                                                                        appearance="subtle"
                                                                        spacing="compact"
                                                                        onClick={(e) => nav.drill(
                                                                            { key: 'session', student: entry.student, session },
                                                                            { fromElement: e.currentTarget.closest('[data-drill-row]'), originId: rowId },
                                                                        )}
                                                                    />
                                                                </div>
                                                            )}
                                                        />
                                                    );
                                                })}
                                            </div>
                                        </Section>
                                    </div>
                                );
                            }
                            return (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)' }}>
                                    <DemoPageHeader
                                        title={entry.session[0]}
                                        description={`${entry.student.name} · ${entry.student.detail}`}
                                    />
                                    <Section title="Session summary">
                                        <Card title="Goal progress" description="Solved four linear equations independently and checked each answer." />
                                    </Section>
                                </div>
                            );
                        }}
                    />
                </Frame>
            </BrowserWindow>
        </FitStage>
    );
};

const drillAndClimbPlay = (reduced) => async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const surface = canvasElement.querySelector('.plus-frame__surface');
    const stage = canvasElement.querySelector('[data-drill-stage]');
    surface.scrollTop = 220;
    const savedScroll = surface.scrollTop;
    await expect(savedScroll, 'the list starts scrolled down').toBeGreaterThan(80);

    const mayaRow = canvas.getByRole('button', { name: /Maya Rodriguez/i });
    const rowWidthBefore = mayaRow.offsetWidth;
    const rowHeightBefore = mayaRow.offsetHeight;
    await userEvent.click(mayaRow);

    if (reduced) {
        await expect(stage, 'reduced motion fades instead of growing').toHaveAttribute('data-drill-mode', 'fade');
        await expect(stage.querySelector('[data-drill-shell]'), 'no spatial grow shell under reduced motion').toBeNull();
    } else {
        await expect(stage, 'drilling grows the row into the record').toHaveAttribute('data-drill-mode', 'grow');
        const shell = stage.querySelector('[data-drill-shell="drill"]');
        await expect(shell, 'shared-element container shell mounts').not.toBeNull();
        await expect(rowHeightBefore).toBeLessThan(surface.clientHeight);
        await expect(rowWidthBefore).toBeGreaterThan(0);
    }

    await waitFor(() => expect(stage).toHaveAttribute('data-drill-phase', 'settled'));
    await expect(canvas.getByRole('heading', { level: 1, name: 'Maya Rodriguez' })).toBeInTheDocument();
    const breadcrumb = canvas.getByRole('navigation', { name: 'Breadcrumb' });
    await expect(within(breadcrumb).getByRole('link', { name: 'Students' })).toBeInTheDocument();

    await userEvent.click(within(breadcrumb).getByRole('link', { name: 'Students' }));

    if (reduced) {
        await expect(stage, 'reduced motion fades back out').toHaveAttribute('data-drill-mode', 'fade');
        await expect(stage.querySelector('[data-drill-shell]')).toBeNull();
    } else {
        await expect(stage, 'climbing back shrinks into the row').toHaveAttribute('data-drill-mode', 'shrink');
        await expect(stage.querySelector('[data-drill-shell="climb"]')).not.toBeNull();
    }

    await waitFor(() => expect(stage).toHaveAttribute('data-drill-phase', 'settled'));
    const restoredButton = canvas.getByRole('button', { name: /Maya Rodriguez/i });
    const restoredRow = canvasElement.querySelector('[data-drill-row="maya"]');
    await expect(surface.scrollTop, 'climbing back restores scroll position').toBeCloseTo(savedScroll, 0);
    await expect(canvasElement.ownerDocument.activeElement, 'climbing back returns focus to the originating row').toBe(restoredButton);
    await expect(restoredRow, 'originating row is briefly lit').toHaveAttribute('data-call-attention');
    await waitFor(() => expect(restoredRow, 'highlight ends unmarked').not.toHaveAttribute('data-call-attention'), { timeout: 4000 });
};

export const MotionDrillAndClimb = {
    name: 'Navigation motion: Drill in and climb out',
    parameters: { fullPage: false, layout: 'padded' },
    decorators: [motionOn],
    render: () => <DrillDemo />,
    play: drillAndClimbPlay(false),
};

export const MotionDrillAndClimbReduced = {
    name: 'Navigation motion: Drill in and climb out, reduced',
    parameters: { fullPage: false, layout: 'padded' },
    decorators: [motionOff],
    render: () => <DrillDemo />,
    play: drillAndClimbPlay(true),
};

const drillDeeperPlay = (reduced) => async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const stage = canvasElement.querySelector('[data-drill-stage]');
    const sessionRow = canvas.getByRole('button', { name: /Oct 14 · Linear equations/i });
    await userEvent.click(sessionRow);

    if (reduced) {
        await expect(stage).toHaveAttribute('data-drill-mode', 'fade');
    } else {
        await expect(stage, 'deeper level uses the same grow rule').toHaveAttribute('data-drill-mode', 'grow');
        await expect(stage.querySelector('[data-drill-shell="drill"]')).not.toBeNull();
    }
    await waitFor(() => expect(stage).toHaveAttribute('data-drill-phase', 'settled'));
    const breadcrumb = canvas.getByRole('navigation', { name: 'Breadcrumb' });
    await expect(within(breadcrumb).getAllByRole('link').map((a) => a.textContent), 'breadcrumb arrives one level longer').toEqual(['Students', 'Maya Rodriguez']);
};

export const MotionDrillDeeper = {
    name: 'Navigation motion: Drill deeper',
    parameters: { fullPage: false, layout: 'padded' },
    decorators: [motionOn],
    render: () => <DrillDemo initialDepth={1} />,
    play: drillDeeperPlay(false),
};

export const MotionDrillDeeperReduced = {
    name: 'Navigation motion: Drill deeper, reduced',
    parameters: { fullPage: false, layout: 'padded' },
    decorators: [motionOff],
    render: () => <DrillDemo initialDepth={1} />,
    play: drillDeeperPlay(true),
};

const climbTwoLevelsPlay = () => async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const stage = canvasElement.querySelector('[data-drill-stage]');
    const breadcrumb = canvas.getByRole('navigation', { name: 'Breadcrumb' });
    await userEvent.click(within(breadcrumb).getByRole('link', { name: 'Students' }));

    await expect(stage, 'jumping back two levels is a fade in place with no row to shrink into').toHaveAttribute('data-drill-mode', 'fade');
    await expect(stage.querySelector('[data-drill-shell]'), 'never shrinks when skipping a level').toBeNull();
    await waitFor(() => expect(stage).toHaveAttribute('data-drill-phase', 'settled'));
    await expect(canvas.queryByRole('navigation', { name: 'Breadcrumb' }), 'back at area root: no breadcrumb').toBeNull();
    await expect(canvas.getByRole('heading', { level: 1, name: 'Students' })).toBeInTheDocument();
};

export const MotionClimbTwoLevels = {
    name: 'Navigation motion: Climb back two levels',
    parameters: { fullPage: false, layout: 'padded' },
    decorators: [motionOn],
    render: () => <DrillDemo initialDepth={2} />,
    play: climbTwoLevelsPlay(),
};

export const MotionClimbTwoLevelsReduced = {
    name: 'Navigation motion: Climb back two levels, reduced',
    parameters: { fullPage: false, layout: 'padded' },
    decorators: [motionOff],
    render: () => <DrillDemo initialDepth={2} />,
    play: climbTwoLevelsPlay(),
};

const QuickLookButton = ({ name, onSelect }) => {
    const panel = usePanelControl();
    return (
        <Button
            text="Quick look"
            aria-label={`Quick look ${name}`}
            spacing="compact"
            aria-controls={panel?.open ? panel.panelId : undefined}
            onClick={onSelect}
        />
    );
};

const RecordOverlayDemo = () => {
    const controller = useDrillStack([{ key: 'students' }]);
    const [panelStudent, setPanelStudent] = useState(null);
    const [modalStudent, setModalStudent] = useState(null);
    const panelTriggerRef = useRef(null);
    const modalTriggerRef = useRef(null);
    const frameBoxRef = useRef(null);

    const closeModal = () => {
        setModalStudent(null);
        modalTriggerRef.current?.focus({ preventScroll: true });
    };

    const promotePanel = () => {
        const panelEl = frameBoxRef.current?.querySelector('.plus-frame__panel');
        const student = panelStudent;
        setPanelStudent(null);
        controller.drill({ key: 'student', student }, { fromElement: panelEl, originId: student.id });
    };

    const crumbs = controller.current.key === 'student'
        ? [
            { text: 'Students', href: '#students', onClick: (e) => { e.preventDefault(); controller.climb(); } },
        ]
        : null;

    return (
        <FitStage width={DOCKED_BROWSER_STAGE} reflow={false}>
            <BrowserWindow address="app.plus.org/students" height={WINDOW_HEIGHT}>
                <div ref={frameBoxRef} style={{ position: 'relative', blockSize: '100%' }}>
                    <Frame
                        header={crumbs ? <Breadcrumb label="Breadcrumb" items={crumbs} /> : undefined}
                        sidebar={<Sidebar user="tutor" activeTabId="toolkit-students" account={SUPERVISOR_ACCOUNT} />}
                        panelLabel="Student details"
                        panelStorageKey={null}
                        panelOpen={Boolean(panelStudent)}
                        onPanelOpenChange={(next) => {
                            if (!next) {
                                setPanelStudent(null);
                                panelTriggerRef.current?.focus({ preventScroll: true });
                            }
                        }}
                        panel={(
                            <PanelContainer>
                                <PanelHeader
                                    title={panelStudent ? panelStudent.name : 'Student'}
                                    actions={<PanelCloseAction onClick={() => {
                                        setPanelStudent(null);
                                        panelTriggerRef.current?.focus({ preventScroll: true });
                                    }} />}
                                />
                                <PanelBody>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
                                        <p style={{ margin: 0, ...typeStyle('body-default'), color: 'var(--ds-text)' }}>
                                            {panelStudent?.detail}
                                        </p>
                                        <div>
                                            <Button text="Open full record" appearance="primary" onClick={promotePanel} />
                                        </div>
                                    </div>
                                </PanelBody>
                            </PanelContainer>
                        )}
                    >
                        <DrillStack
                            controller={controller}
                            renderView={(entry) => {
                                if (entry.key === 'student') {
                                    return (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)' }}>
                                            <DemoPageHeader title={entry.student.name} description={entry.student.detail} />
                                            <Section title="Overview">
                                                <Card title="Current unit" description="Linear equations and slope-intercept form." />
                                            </Section>
                                        </div>
                                    );
                                }
                                return (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)' }}>
                                        <DemoPageHeader title="Students" />
                                        <Section title="All students">
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                                                {DRILL_STUDENTS.map((student) => (
                                                    <Card
                                                        key={student.id}
                                                        data-drill-row={student.id}
                                                        title={student.name}
                                                        description={student.detail}
                                                        actions={(
                                                            <div style={{ display: 'flex', gap: 'var(--inline-sm)' }}>
                                                                <QuickLookButton
                                                                    name={student.name}
                                                                    onSelect={(e) => {
                                                                        panelTriggerRef.current = e.currentTarget;
                                                                        setPanelStudent(student);
                                                                    }}
                                                                />
                                                                <IconButton
                                                                    icon="pen"
                                                                    label={`Edit ${student.name}`}
                                                                    tooltip={`Edit ${student.name}`}
                                                                    appearance="subtle"
                                                                    spacing="compact"
                                                                    onClick={(e) => {
                                                                        modalTriggerRef.current = e.currentTarget;
                                                                        setModalStudent(student);
                                                                    }}
                                                                />
                                                            </div>
                                                        )}
                                                    />
                                                ))}
                                            </div>
                                        </Section>
                                    </div>
                                );
                            }}
                        />
                    </Frame>
                    <Modal
                        inline="static"
                        open={Boolean(modalStudent)}
                        title={modalStudent ? `Edit ${modalStudent.name}` : 'Edit student'}
                        onOpenChange={(open) => !open && closeModal()}
                        footer={<Button text="Done" appearance="primary" onClick={closeModal} />}
                    >
                        <TextField label="Notes" value={modalStudent?.detail ?? ''} onChange={() => {}} />
                    </Modal>
                </div>
            </BrowserWindow>
        </FitStage>
    );
};

const recordOverlayPlay = (reduced) => async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const surface = canvasElement.querySelector('.plus-frame__surface');
    surface.scrollTop = 220;
    const savedScroll = surface.scrollTop;

    const editBtn = canvas.getByRole('button', { name: 'Edit Maya Rodriguez' });
    await expect(editBtn.textContent, 'the card already says whose button it is').toBe('');
    await userEvent.click(editBtn);
    const modal = canvasElement.querySelector('.plus-modal');
    await expect(modal, 'record opens as Modal via shared overlay helper').not.toBeNull();
    await expectOverlayExit(modal, () => within(modal).getByRole('button', { name: 'Done' }).click(), reduced);
    await expect(surface.scrollTop, 'closing Modal preserves scroll').toBeCloseTo(savedScroll, 0);
    await expect(canvasElement.ownerDocument.activeElement, 'closing Modal returns focus to row button').toBe(editBtn);

    const quickLookBtn = canvas.getByRole('button', { name: 'Quick look Maya Rodriguez' });
    await expect(quickLookBtn.textContent).toBe('Quick look');
    await userEvent.click(quickLookBtn);
    const panel = await waitFor(() => {
        const el = canvasElement.querySelector('.plus-frame__panel');
        expect(el).not.toBeNull();
        return el;
    });
    await settled(canvasElement);

    await userEvent.click(within(panel).getByRole('button', { name: 'Open full record' }));
    const stage = canvasElement.querySelector('[data-drill-stage]');
    if (!reduced) {
        await expect(stage, 'promoting a quick-look Panel grows into the record page').toHaveAttribute('data-drill-mode', 'grow');
        await expect(stage.querySelector('[data-drill-shell="drill"]')).not.toBeNull();
    }
    await waitFor(() => expect(stage).toHaveAttribute('data-drill-phase', 'settled'));
    await expect(canvas.getByRole('heading', { level: 1, name: 'Maya Rodriguez' })).toBeInTheDocument();

    const breadcrumb = canvas.getByRole('navigation', { name: 'Breadcrumb' });
    await userEvent.click(within(breadcrumb).getByRole('link', { name: 'Students' }));
    await waitFor(() => expect(stage).toHaveAttribute('data-drill-phase', 'settled'));
    await expect(surface.scrollTop, 'climbing back restores scroll position').toBeCloseTo(savedScroll, 0);
};

export const MotionRecordOverlay = {
    name: 'Navigation motion: Record in Panel or Modal',
    parameters: { fullPage: false, layout: 'padded' },
    decorators: [motionOn],
    render: () => <RecordOverlayDemo />,
    play: recordOverlayPlay(false),
};

export const MotionRecordOverlayReduced = {
    name: 'Navigation motion: Record in Panel or Modal, reduced',
    parameters: { fullPage: false, layout: 'padded' },
    decorators: [motionOff],
    render: () => <RecordOverlayDemo />,
    play: recordOverlayPlay(true),
};

const STEP_BODY_BY_LABEL = {
    Student: ['Choose the student', 'Pick who this tutoring plan is for and confirm their grade level.'],
    Schedule: ['Set the weekly schedule', 'Confirm the recurring day, time and school room.'],
    Goals: ['Pick learning goals', 'Choose up to three math standards to track together.'],
    Materials: ['Attach materials', 'Link worksheets or warm-up decks for the first session.'],
    Review: ['Review and confirm', 'Check every detail before sending the plan to the school lead.'],
};

const StepMotionDemo = ({ count = 4 }) => (
    <ScreenStage width={FRAME_LAYOUT.dockMin} fluid>
        <BrowserWindow address="app.plus.org/terms/new" height={WINDOW_HEIGHT}>
            <MultiStepTask count={count} start={0} labels={TASK_STEPS.slice(0, count)}>
                {(at) => {
                    const [title, description] = STEP_BODY_BY_LABEL[TASK_STEPS[at]] ?? STEP_BODY_BY_LABEL.Student;
                    return (
                        <Section title={title} description={description}>
                            <Card title={`Step ${at + 1}: ${TASK_STEPS[at]}`} description={description} />
                        </Section>
                    );
                }}
            </MultiStepTask>
        </BrowserWindow>
    </ScreenStage>
);

const stepMotionPlay = ({ reduced }) => async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const stage = canvasElement.querySelector('[data-step-stage]');
    const bar = canvasElement.querySelector('[data-probe="bar"]');
    const sidebar = canvasElement.querySelector('.plus-frame__sidebar');
    const barTop = rect(bar).top;
    const sidebarLeft = rect(sidebar).left;

    await expect(stage).toHaveAttribute('data-step-placement', 'down');
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));

    if (reduced) {
        await expect(stage, 'reduced motion swaps via fade, never sliding').not.toHaveAttribute('data-step-phase', 'sliding');
    } else {
        await expect(stage, 'the step body slides on the same axis as the step rows').toHaveAttribute('data-step-phase', 'sliding');
        await expect(stage).toHaveAttribute('data-step-direction', '1');
        const current = stage.querySelector('[data-step-role="current"]');
        const previous = stage.querySelector('[data-step-role="previous"]');
        await expect(previous, 'the previous step slides out together with the new one').not.toBeNull();
        await expect(getComputedStyle(current).opacity, 'steps slide with no fade').toBe('1');
        await expect(getComputedStyle(previous).opacity, 'the outgoing step has no fade').toBe('1');
    }

    await waitFor(() => expect(stage).toHaveAttribute('data-step-phase', 'settled'));
    await expect(canvas.getByRole('heading', { name: 'Set the weekly schedule' })).toBeInTheDocument();
    await expect(rect(bar).top, 'the footer never moves').toBeCloseTo(barTop, 0);
    await expect(rect(sidebar).left, 'the step rows never move').toBeCloseTo(sidebarLeft, 0);

    await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
    if (!reduced) {
        await expect(stage).toHaveAttribute('data-step-direction', '-1');
    }
    await waitFor(() => expect(stage).toHaveAttribute('data-step-phase', 'settled'));
    await expect(canvas.getByRole('heading', { name: 'Choose the student' })).toBeInTheDocument();
};

export const MotionStepDown = {
    name: 'Navigation motion: Step down',
    parameters: { fullPage: false, layout: 'padded' },
    decorators: [motionOn],
    render: () => <StepMotionDemo count={4} />,
    play: stepMotionPlay({ reduced: false }),
};

export const MotionStepDownReduced = {
    name: 'Navigation motion: Step down, reduced',
    parameters: { fullPage: false, layout: 'padded' },
    decorators: [motionOff],
    render: () => <StepMotionDemo count={4} />,
    play: stepMotionPlay({ reduced: true }),
};

/** Full size: each screen-sized Do/Don't example of the Frame page, at its own width in a page view. The pair's "Open full size" link opens these. */
export const FullSizeMultiStepInnerSidebar = fullSizeStory(FullSizeCases.MultiStepInnerSidebar, 1100, 'MultiStepInnerSidebar');
export const FullSizeMultiStepStepsInPage = fullSizeStory(FullSizeCases.MultiStepStepsInPage, 1100, 'MultiStepStepsInPage');
export const FullSizeBareColumn = fullSizeStory(FullSizeCases.BareColumn, 1100, 'BareColumn');
export const FullSizeBareWithSidebar = fullSizeStory(FullSizeCases.BareWithSidebar, 1100, 'BareWithSidebar');

/**
 * The multi-step task at a docked width: the Sidebar is inner, so it draws no
 * account row; the footer is 52 under its hairline, its buttons 32, and it runs
 * to the Frame's foot.
 */
const footerAt = (width) => ({
    parameters: { frameWidth: width },
    render: () => <div style={{ height: HEIGHT }}><MultiStepTask count={5} start={0} /></div>,
    play: async ({ canvasElement }) => atViewport(width, async () => {
        const frame = canvasElement.querySelector('.plus-frame');
        await waitFor(() => expect(canvasElement.querySelector('.plus-container-sidebar__inner'), `the Sidebar docks at ${width}, inner`).not.toBeNull());
        await expect(canvasElement.querySelector('.plus-sidebar-account'), 'the inner Sidebar has no account row').toBeNull();
        const body = canvasElement.querySelector('[data-probe="task-body"]');
        const bar = canvasElement.querySelector('[data-probe="bar"]');
        const hairline = tokenLength(frame, '--border-width-default');
        await expect(rect(bar).bottom, 'the footer runs to the foot').toBeCloseTo(rect(frame).bottom, 0);
        await expect(rect(bar).height, 'the footer is 52 under its hairline').toBeCloseTo(tokenLength(frame, '--frame-footer-height'), 0);
        await expect(px(getComputedStyle(body).borderBottomWidth), 'the hairline is the body\'s bottom edge').toBeCloseTo(hairline, 1);
        await expect(rect(body).bottom, 'the footer starts under the hairline').toBeCloseTo(rect(bar).top, 0);
        await expect(rect(within(bar).getByRole('button', { name: 'Next' })).height, 'Next is 32 high').toBeCloseTo(tokenLength(frame, '--control-md'), 0);
    }),
});

/** 1440: the multi-step footer is 52 under its hairline with 32 buttons, and the inner Sidebar has no account row. */
export const MultiStepFooterAt1440 = { ...footerAt(1440), name: 'Layout: Multi-step footer at 1440' };

/** 1280: the multi-step footer is 52 under its hairline with 32 buttons, and the inner Sidebar has no account row. */
export const MultiStepFooterAt1280 = { ...footerAt(1280), name: 'Layout: Multi-step footer at 1280' };

/** 320, on the last step: Finish needs more than its quarter, so the actions stack and the footer grows around both rows, with the room it has around one. */
export const MultiStepFooterStacked = {
    name: 'Layout: Multi-step footer, stacked',
    parameters: { frameWidth: 320 },
    render: () => <div style={{ height: HEIGHT }}><MultiStepTask count={5} start={4} /></div>,
    play: async ({ canvasElement }) => atViewport(320, async () => {
        const frame = canvasElement.querySelector('.plus-frame');
        const bar = canvasElement.querySelector('[data-probe="bar"]');
        const lead = within(bar).getByRole('button', { name: 'Save and exit' });
        const [back, finish] = ['Back', 'Finish'].map((name) => within(bar).getByRole('button', { name }));
        // The Sidebar undocks once the viewport lands, and the page takes its width back.
        await waitFor(() => expect(rect(finish).top, 'Back and Finish share a row').toBeCloseTo(rect(back).top, 0));
        await expect(rect(back).top, 'Save and exit has its own row').toBeGreaterThan(rect(lead).bottom);
        await expect(rect(finish).width, 'in halves').toBeCloseTo(rect(back).width, 0);
        const label = within(finish).getByText('Finish');
        await expect(label.scrollWidth, 'Finish is whole').toBeLessThanOrEqual(label.clientWidth + 1);
        const room = (tokenLength(frame, '--frame-footer-height') - tokenLength(frame, '--control-md')) / 2;
        await expect(rect(lead).top - rect(bar).top, 'the room over the first row').toBeCloseTo(room, 0);
        await expect(rect(bar).bottom - rect(back).bottom, 'the room under the last row').toBeCloseTo(room, 0);
        await expect(rect(bar).bottom, 'the footer runs to the foot').toBeCloseTo(rect(frame).bottom, 0);
    }),
};

/**
 * The printed multi-step example (Show code on the Frame page) at a docked
 * width: its footer draws a hairline on top, is 52 under it, runs to the foot,
 * and the inner Sidebar beside it has no account row.
 */
const exampleFooterAt = (width) => ({
    parameters: { frameWidth: width },
    render: () => <div style={{ height: HEIGHT }}><FrameExample.MultiStepInnerSidebar /></div>,
    play: async ({ canvasElement }) => atViewport(width, async () => {
        const frame = canvasElement.querySelector('.plus-frame');
        await waitFor(() => expect(canvasElement.querySelector('.plus-container-sidebar__inner'), `the Sidebar docks at ${width}, inner`).not.toBeNull());
        await expect(canvasElement.querySelector('.plus-sidebar-account'), 'the inner Sidebar has no account row').toBeNull();
        const footer = within(canvasElement).getByRole('button', { name: 'Save and exit' }).closest('div[style*="--frame-footer-height"]');
        const hairline = tokenLength(frame, '--border-width-default');
        const line = getComputedStyle(footer);
        await expect(px(line.borderTopWidth), 'the footer draws a hairline on top').toBeCloseTo(hairline, 1);
        await expect(line.borderTopStyle, 'a solid line').toBe('solid');
        await expect(line.borderTopColor, 'in the border color').toBe(tokenColor(frame, '--ds-border'));
        for (const side of ['Right', 'Bottom', 'Left']) await expect(px(line[`border${side}Width`]), `no ${side.toLowerCase()} edge`).toBe(0);
        await expect(rect(footer).height, 'the footer is 52 under its hairline').toBeCloseTo(tokenLength(frame, '--frame-footer-height') + hairline, 0);
        await expect(rect(footer).bottom, 'the footer runs to the foot').toBeCloseTo(rect(frame).bottom, 0);
        for (const name of ['Back', 'Next']) {
            await expect(rect(within(footer).getByRole('button', { name })).height, `${name} is 32 high`).toBeCloseTo(tokenLength(frame, '--control-md'), 0);
        }
    }),
});

/** 1440: the printed multi-step example's footer is 52 under its hairline. */
export const MultiStepExampleFooterAt1440 = { ...exampleFooterAt(1440), name: 'Layout: Multi-step example footer at 1440' };

/** 1280: the printed multi-step example's footer is 52 under its hairline. */
export const MultiStepExampleFooterAt1280 = { ...exampleFooterAt(1280), name: 'Layout: Multi-step example footer at 1280' };

/**
 * The top band: the Sidebar's logo row and the page's first line share one band
 * (y 24 to 60), so their centers meet at y 42 with a breadcrumb and without one.
 */
const topBand = (crumbs) => ({
    name: crumbs ? 'Layout: Top band with a breadcrumb' : 'Layout: Top band without a breadcrumb',
    render: () => (
        <InAppFrame breadcrumbs={crumbs} height={HEIGHT}>
            <Page title="Dashboard" />
        </InAppFrame>
    ),
    parameters: { layout: 'fullscreen', docs: { disable: true } },
    play: async ({ canvasElement }) => withTestViewport(1440, HEIGHT, async () => {
        const frame = canvasElement.querySelector('.plus-frame');
        const band = tokenLength(frame, '--frame-head-band');
        const centerY = (el) => rect(el).top + rect(el).height / 2 - rect(frame).top;
        const logoRow = await waitFor(() => {
            const el = canvasElement.querySelector('.plus-container-sidebar__logo-row');
            expect(el).not.toBeNull();
            return el;
        });
        const first = crumbs
            ? canvasElement.querySelector('.plus-frame__head')
            : canvasElement.querySelector('.plus-container-page-title');
        await expect(rect(logoRow).height, 'the logo row is the band tall').toBeCloseTo(band, 0);
        await expect(rect(first).height, 'the first line is the band tall').toBeCloseTo(band, 0);
        await expect(rect(logoRow).top - rect(frame).top, 'the band starts at the page pad').toBeCloseTo(tokenLength(frame, '--page-pad'), 0);
        await expect(centerY(logoRow), 'logo row center equals the first line center').toBeCloseTo(centerY(first), 0);
        await expect(centerY(logoRow)).toBeCloseTo(42, 0);
        if (crumbs) {
            await expect(centerY(canvasElement.querySelector('.plus-frame__head nav')), 'the breadcrumb sits on the band center').toBeCloseTo(42, 0);
        }
    }),
});

export const TopBandWithoutBreadcrumb = topBand(null);

export const TopBandWithBreadcrumb = topBand(RECORD_CRUMBS);

/**
 * 1280: a page that scrolls and holds nothing to focus is itself a tab stop, so a keyboard can scroll it.
 * Tab reaches the page area and its outline shows. With one button in the page, the area has no `tabindex`.
 */
export const PageWithoutControlsScrollsByKeyboard = {
    parameters: { frameWidth: 1280 },
    render: (args) => (
        <InAppFrame {...args}>
            {Array.from({ length: 40 }, (_, i) => (
                <p key={i}>Plain text on a page with nothing to press. Line {i + 1} keeps the page taller than the window.</p>
            ))}
        </InAppFrame>
    ),
    play: async ({ canvasElement }) => atViewport(1280, async () => {
        const p = parts(canvasElement);
        const doc = canvasElement.ownerDocument;
        await waitFor(() => expect(p.sidebar(), 'the Sidebar is docked').not.toBeNull());
        await expect(p.pageToggle(), 'no toggle in the page').toBeNull();
        await waitFor(() => expect(p.surface.scrollHeight, 'the page scrolls').toBeGreaterThan(p.surface.clientHeight));
        await waitFor(() => expect(p.surface, 'the area is a tab stop').toHaveAttribute('tabindex', '0'));

        for (let i = 0; i < 60 && doc.activeElement !== p.surface; i += 1) await userEvent.tab();
        await expect(p.surface, 'Tab reaches the page area').toHaveFocus();
        await expect(p.surface.matches(':focus-visible'), 'a keyboard focus').toBe(true);
        const style = getComputedStyle(p.surface);
        await expect(style.outlineStyle, 'its outline shows').toBe('solid');
        await expect(px(style.outlineWidth), 'at the ring width').toBeCloseTo(tokenLength(p.frame, '--focus-ring-width'), 0);
        await expect(px(style.outlineOffset), 'drawn inside the area').toBeLessThan(0);

        // The same page with one button in it needs no stop of its own.
        p.surface.blur();
        const button = doc.createElement('button');
        button.type = 'button';
        button.textContent = 'A control';
        p.surface.appendChild(button);
        await waitFor(() => expect(p.surface, 'the button is the stop now').not.toHaveAttribute('tabindex'));
        button.remove();
    }),
};

const LINES = Array.from({ length: 60 }, (_, i) => <p key={i}>Line {i + 1} keeps the page taller than the window.</p>);

const LongPage = (args) => {
    const [modal, setModal] = useState(false);
    return (
        <InAppFrame {...args}>
            <TextField label="Notes" />
            <RadioGroup legend="Mood" options={[{ value: 'good', label: 'Good' }, { value: 'rough', label: 'Rough' }]} />
            <DropdownMenu trigger={<Button>Actions</Button>}>
                <ButtonItem>Rename</ButtonItem>
                <ButtonItem>Archive</ButtonItem>
            </DropdownMenu>
            <Button onClick={() => setModal(true)}>Settings</Button>
            {LINES}
            <Modal open={modal} onOpenChange={setModal} width="4-col" title="Page settings" body="Nothing here scrolls." />
        </InAppFrame>
    );
};

const SCROLL_KEYS = ['Space', 'Shift+Space', 'PageDown', 'PageUp', 'End', 'Home', 'ArrowDown', 'ArrowUp'];

/** Waits until the page area has stopped moving, then says where it is. */
const restingTop = async (surface) => {
    let still = 0;
    let last = surface.scrollTop;
    while (still < 8) {
        await new Promise(requestAnimationFrame);
        still = surface.scrollTop === last ? still + 1 : 0;
        last = surface.scrollTop;
    }
    return Math.round(last);
};

/** Where each key takes the page area from `from`. */
const landingsOf = async (surface, keys = SCROLL_KEYS, from = 1000) => {
    const lands = {};
    for (const key of keys) {
        surface.scrollTo({ top: from, behavior: 'instant' });
        await restingTop(surface);
        await pressKey(key);
        await waitFor(() => expect(Math.round(surface.scrollTop), `${key} scrolls the page`).not.toBe(from));
        lands[key] = await restingTop(surface);
    }
    return lands;
};

const expectKeysLeaveThePage = async (surface, label, keys = SCROLL_KEYS, from = 200) => {
    surface.scrollTo({ top: from, behavior: 'instant' });
    await restingTop(surface);
    for (const key of keys) {
        await pressKey(key);
        await expect(await restingTop(surface), `${label}: ${key} is not the page's`).toBe(from);
    }
};

/**
 * 1280: on arrival, after a press on the Sidebar's empty space, after one on the page, and from a Sidebar row, the
 * keys that scroll a document scroll the page, as far as the browser itself does. Focus stays where it was and the area is no tab stop. Real keys.
 */
export const ScrollKeysReachThePage = {
    parameters: { frameWidth: 1280, browserFrame: 'none' },
    render: LongPage,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        await atViewport(1280, async () => {
            const { frame, surface, canvas, sidebar } = parts(canvasElement);
            const doc = canvasElement.ownerDocument;
            await waitFor(() => expect(sidebar(), 'the Sidebar is docked').not.toBeNull());
            const untouched = async () => {
                await expect(doc.activeElement, 'nothing took focus').toBe(doc.body);
                await expect(surface.hasAttribute('tabindex'), 'the area is no tab stop').toBe(false);
            };

            // The runner shows the story in an iframe, which hears keys once its window has focus.
            doc.defaultView.focus();
            await untouched();
            const onArrival = await landingsOf(surface);
            await untouched();

            // After a press on the page the browser scrolls it by itself, at its own distances: they differ by system.
            await pressAt(rect(surface).left + 8, rect(surface).top + 300);
            await untouched();
            const byBrowser = await landingsOf(surface);
            const expectAsBrowser = async (lands, where) => {
                for (const [key, top] of Object.entries(lands)) {
                    await expect(Math.abs(top - byBrowser[key]), `${where}: ${key} lands at ${top}, the browser at ${byBrowser[key]}`).toBeLessThanOrEqual(1);
                }
            };
            await expectAsBrowser(onArrival, 'on arrival');

            const account = canvas.getByRole('button', { name: /account menu/i });
            await pressAt(rect(sidebar()).left + 100, rect(account).top - 60);
            await untouched();
            await expectAsBrowser(await landingsOf(surface, ['Space', 'End']), 'beside the page');

            // A held key adds up, however far the page has got.
            surface.scrollTo({ top: 0, behavior: 'instant' });
            await restingTop(surface);
            for (let i = 0; i < 5; i += 1) await pressKey('ArrowDown');
            await waitFor(() => expect(surface.scrollTop, 'five arrows').toBeCloseTo(200, -0.5));

            // An area can open and leave focus on the row that was pressed. Space still belongs to the row.
            const row = within(frame).getByRole('button', { name: 'Home' });
            row.focus();
            await expectAsBrowser(await landingsOf(surface, ['PageDown', 'ArrowDown']), 'on a Sidebar row');
            await expectKeysLeaveThePage(surface, 'on a Sidebar row', ['Space']);
            await expect(row, 'focus stays on the row').toHaveFocus();
        });
    },
};

/** 1440: a field, a radio group, a menu, a Modal and a scrolling Panel keep their keys. Real keys. */
export const ScrollKeysStayWithWhatUsesThem = {
    parameters: { frameWidth: 1440, browserFrame: 'none' },
    render: LongPage,
    args: {
        panel: <PanelContainer><PanelHeader title="AI chat" /><PanelBody>{LINES}<Button>Ask</Button></PanelBody></PanelContainer>,
        panelKind: 'ai',
        panelLabel: 'AI chat',
        panelStorageKey: null,
        defaultPanelOpen: true,
    },
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        await withTestViewport(1440, HEIGHT, async () => {
            const { surface, canvas, sidebar, frame } = parts(canvasElement);
            const doc = canvasElement.ownerDocument;
            const body = within(doc.body);
            await waitFor(() => expect(sidebar(), 'the Sidebar is docked').not.toBeNull());

            const field = canvas.getByRole('textbox', { name: 'Notes' });
            field.focus({ preventScroll: true });
            await expectKeysLeaveThePage(surface, 'in a field', ['Space', 'ArrowLeft', 'ArrowRight'], 0); // Typing brings a field into view.
            await expect(field, 'the space was typed').toHaveValue(' ');

            surface.scrollTo({ top: 0, behavior: 'instant' });
            canvas.getByRole('radio', { name: 'Good' }).focus();
            await pressKey('ArrowDown');
            await expect(canvas.getByRole('radio', { name: 'Rough' }), 'the arrow moved the choice').toHaveFocus();
            await expect(await restingTop(surface), 'and not the page').toBe(0);

            await userEvent.click(canvas.getByRole('button', { name: 'Actions' }));
            await body.findByRole('menu');
            await expectKeysLeaveThePage(surface, 'with a menu open', ['ArrowDown', 'End', 'Home', 'PageDown']);
            await pressKey('Escape');
            await waitFor(() => expect(body.queryByRole('menu')).toBeNull());

            await userEvent.click(canvas.getByRole('button', { name: 'Settings' }));
            const modal = await body.findByRole('dialog', { name: 'Page settings' });
            doc.activeElement.blur();
            await expectKeysLeaveThePage(surface, 'with a Modal open and nothing focused');
            await pressAt(rect(modal).left + 12, rect(modal).bottom - 12);
            await expectKeysLeaveThePage(surface, 'after a press on a Modal', ['PageDown', 'End', 'ArrowDown']);
            await pressKey('Escape');
            await waitFor(() => expect(body.queryByRole('dialog', { name: 'Page settings' })).toBeNull());

            // A press in a docked Panel that scrolls: the browser scrolls the Panel, and the page stays.
            await expect(frame.querySelector('.plus-frame__panel--docked')).not.toBeNull();
            const scroller = frame.querySelector('.plus-panel-body');
            await pressAt(rect(scroller).left + 40, rect(scroller).top + 200);
            doc.activeElement.blur();
            await expectKeysLeaveThePage(surface, 'after a press in the Panel', ['PageDown']);
            await expect(scroller.scrollTop, 'the Panel scrolled').toBeGreaterThan(0);
        });
    },
};

/** 1280: with the print rules on, the Frame is as tall as its page, and the Sidebar and Panel are off the paper. */
export const PrintsTheWholePage = {
    parameters: { frameWidth: 1280, browserFrame: 'none' },
    render: LongPage,
    play: async ({ canvasElement }) => atViewport(1280, async () => {
        const { frame, surface, sidebar } = parts(canvasElement);
        await waitFor(() => expect(sidebar(), 'the Sidebar is docked').not.toBeNull());
        const column = sidebar();
        const whole = surface.scrollHeight;
        await expect(rect(frame).height, 'on screen the page scrolls').toBeLessThan(whole);

        const printed = conditionRules(canvasElement.ownerDocument, /^print$/).map((rule) => [rule, rule.media.mediaText]);
        try {
            printed.forEach(([rule]) => setCondition(rule, MATCHES));
            const last = [...surface.querySelectorAll('p')].at(-1);
            await expect(getComputedStyle(surface).overflowY, 'nothing scrolls').toBe('visible');
            await expect(rect(frame).bottom, 'the Frame reaches the last line').toBeGreaterThanOrEqual(rect(last).bottom);
            await expect(rect(frame).height, 'and stands as tall as the page').toBeGreaterThan(HEIGHT);
            await expect(rect(column).width, 'no Sidebar column').toBe(0);
            await expect(rect(surface).left, 'the page starts at the edge').toBeCloseTo(rect(frame).left, 0);
            // A filled control keeps its fill, or its label would go with it. The page keeps the paper white.
            await expect(getComputedStyle(surface.querySelector('button')).printColorAdjust, 'a filled control prints its fill').toBe('exact');
            await expect(getComputedStyle(surface).printColorAdjust, 'the page prints no ground').toBe('economy');
        } finally {
            printed.forEach(([rule, condition]) => setCondition(rule, condition));
        }
    }),
};

/* ------------------------------------------- the open page through a resize */

const NOTES = 'She set her own goal today, and met it.';

const AREA_ROWS = { sessions: 'Sessions', tutors: 'Tutors' };

/** A half-filled page: the note is held by the page itself, as a form in progress is, half way down a page that scrolls. */
const NotesPage = ({ title }) => {
    const [note, setNote] = useState('');
    return (
        <>
            <DemoPageHeader title={title} />
            {slot('Content slot', '900px' /* demo frame */)}
            <TextField label="Session notes" value={note} onChange={(event) => setNote(event.target.value)} />
            {slot('Content slot', '900px' /* demo frame */)}
        </>
    );
};

const WorkInProgress = (args) => {
    const [area, setArea] = useState('sessions');
    const page = AREA_PAGES[area];
    return (
        <InAppFrame
            areaKey={area}
            header={page.crumbs ? <Breadcrumb label="Breadcrumb" items={page.crumbs} /> : undefined}
            sidebar={(
                <Sidebar
                    user="supervisor"
                    activeTabId={area}
                    account={SUPERVISOR_ACCOUNT}
                    onTabClick={(id) => { if (AREA_PAGES[id]) setArea(id); }}
                />
            )}
            {...args}
        >
            <NotesPage key={area} title={page.title} />
        </InAppFrame>
    );
};

/** Types half a note and puts the page where the person left it: resolves to a check that all of it is as they left it. */
const leaveHalfANote = async ({ surface, canvas }) => {
    const doc = surface.ownerDocument;
    doc.defaultView.focus();
    const field = canvas.getByRole('textbox', { name: 'Session notes' });
    await userEvent.type(field, NOTES);
    surface.scrollTo({ top: rect(field).top - rect(surface).top + surface.scrollTop - 300, behavior: 'instant' });
    const top = await restingTop(surface);
    await expect(top, 'the page is scrolled').toBeGreaterThan(0);
    return async (when) => {
        await expect(canvas.getByRole('textbox', { name: 'Session notes' }), `${when}: the note is as they left it`).toHaveValue(NOTES);
        await expect(field.isConnected, `${when}: in the same field`).toBe(true);
        await expect(field, `${when}: which still has focus`).toHaveFocus();
        await expect(await restingTop(surface), `${when}: and the page is where they left it`).toBe(top);
    };
};

const keepsThePage = async ({ canvasElement }) => {
    if (!inTestRunner()) return;
    await atViewport(1440, async () => {
        const p = parts(canvasElement);
        await waitFor(() => expect(p.sidebar(), 'docked at 1440').not.toBeNull());
        const kept = await leaveHalfANote(p);

        await setTestViewport(900, HEIGHT);
        await waitFor(() => expect(p.pageToggle(), 'narrow, the Page draws the toggle').not.toBeNull());
        await waitFor(() => expect(p.sidebar()).toBeNull());
        await kept('narrowed to 900');

        await setTestViewport(1100, HEIGHT);
        await waitFor(() => expect(p.sidebar(), 'wide, the Sidebar docks').not.toBeNull());
        await kept('widened to 1100');

        await pressKey('Control+BracketLeft');
        await waitFor(() => expect(p.sidebar(), 'Ctrl+[ closes it').toBeNull());
        await kept('Ctrl+[ to close the Sidebar');
        await pressKey('Control+BracketLeft');
        await waitFor(() => expect(p.sidebar(), 'Ctrl+[ docks it').not.toBeNull());
        await kept('Ctrl+[ to dock the Sidebar');

        await setTestViewport(900, HEIGHT);
        await waitFor(() => expect(getComputedStyle(p.sidebar()).position, 'docked by hand, it floats when narrow').toBe('absolute'));
        await kept('narrowed with the Sidebar floating');
        await pressKey('Control+BracketLeft');
        await waitFor(() => expect(p.frame.querySelector('.plus-frame__sidebar'), 'Ctrl+[ closes it').toBeNull());
        await kept('Ctrl+[ to close the floating Sidebar');
        // Opened from the page, the floating Sidebar takes focus, and gives it back.
        await pressKey('Control+BracketLeft');
        await waitFor(() => expect(p.sidebar(), 'Ctrl+[ floats it').not.toBeNull());
        await waitFor(() => expect(p.toggle, 'focus is in the Sidebar').toHaveFocus());
        await pressKey('Control+BracketLeft');
        await waitFor(() => expect(p.sidebar(), 'Ctrl+[ closes it').toBeNull());
        await kept('Ctrl+[ to float and close the Sidebar');

        // Widened while it floats, the Sidebar docks and focus goes back to the page.
        await pressKey('Control+BracketLeft');
        await waitFor(() => expect(p.toggle, 'focus is in the floating Sidebar').toHaveFocus());
        await setTestViewport(1440, HEIGHT);
        await waitFor(() => expect(getComputedStyle(p.sidebar()).position, 'wide, the Sidebar docks').not.toBe('absolute'));
        await kept('widened with the Sidebar floating');
    });
};

/** A half-filled page keeps its note, its focus and its place while the window narrows and widens across 1024 and as Ctrl+[ closes and docks the Sidebar. */
export const ResizeKeepsThePage = {
    parameters: { browserFrame: 'none' },
    render: WorkInProgress,
    play: keepsThePage,
};
export const ResizeKeepsThePageInMotion = {
    parameters: { browserFrame: 'none' },
    decorators: [motionOn],
    render: WorkInProgress,
    play: keepsThePage,
};

/** Watches the header row's breadcrumbs until the returned stop, which says the most that ever stood at once. */
const watchCrumbs = (frame) => {
    const count = () => frame.querySelectorAll('.plus-frame__surface nav[aria-label="Breadcrumb"]').length;
    let most = count();
    const observer = new MutationObserver(() => { most = Math.max(most, count()); });
    observer.observe(frame, { childList: true, subtree: true });
    return () => { observer.disconnect(); return most; };
};

/**
 * After a resize, the header row is the same row with its focus, and changing area is as it always was: the old page fades
 * out under one header row, and the new one starts fresh at its top.
 */
export const AreaStartsFreshAfterAResize = {
    parameters: { browserFrame: 'none' },
    decorators: [motionOn],
    render: WorkInProgress,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        await atViewport(1440, async () => {
            const p = parts(canvasElement);
            const { canvas, frame, surface } = p;
            const stage = canvasElement.querySelector('[data-area-stage]');
            await waitFor(() => expect(p.sidebar(), 'docked at 1440').not.toBeNull());
            await userEvent.type(canvas.getByRole('textbox', { name: 'Session notes' }), NOTES);
            const crumb = within(canvas.getByRole('navigation', { name: 'Breadcrumb' })).getByText('Sessions').closest('a');
            crumb.focus();

            const goTo = async (id, title) => {
                surface.scrollTo({ top: 400, behavior: 'instant' });
                const most = watchCrumbs(frame);
                await userEvent.click(within(p.sidebar()).getAllByRole('button', { name: AREA_ROWS[id] })[0]);
                await expect(stage, 'the old page fades out first').toHaveAttribute('data-area-phase', 'exiting');
                await waitFor(() => expect(canvas.getByRole('heading', { level: 1, name: title })).toBeInTheDocument());
                await waitFor(() => expect(stage).toHaveAttribute('data-area-phase', 'settled'));
                await expect(most(), 'never two header rows').toBeLessThanOrEqual(1);
                await expect(canvas.getByRole('textbox', { name: 'Session notes' }), 'the new page is empty').toHaveValue('');
                await expect(surface.scrollTop, 'and at its top').toBe(0);
            };

            await setTestViewport(900, HEIGHT);
            await waitFor(() => expect(p.pageToggle()).not.toBeNull());
            await expect(crumb, 'the breadcrumb keeps its focus').toHaveFocus();
            await userEvent.click(p.toggle);
            await waitFor(() => expect(p.sidebar(), 'the Sidebar floats').not.toBeNull());
            await goTo('tutors', 'Tutors');

            await setTestViewport(1440, HEIGHT);
            await waitFor(() => expect(p.pageToggle(), 'docked again').toBeNull());
            await expect(frame.querySelector('.plus-frame__head'), 'an area with no breadcrumb has no header row').toBeNull();
            await goTo('sessions', 'This week');
        });
    },
};
