import React from 'react';
import { expect, userEvent, waitFor } from 'storybook/test';

import { Button, Modal, PanelBody, PanelContainer, PanelHeader, PanelOverlay, TextField } from '@/components';
import { InAppFrame } from '@/storybook-docs/lib/docs-demo-parts.jsx';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { settleAnimations } from '@/storybook-docs/lib/overlay-motion-plays.js';
import { tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import { inTestRunner, pictureOfFrame, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';

/**
 * A Modal, a floating Panel and the floating Sidebar are solid: nothing of the
 * page behind them is drawn through them, or through a button on them.
 *
 * Each story takes two pictures of the surface at rest, one with text all over
 * the page behind it and one with that text gone. Every pixel of the surface
 * must be the same in both. A third pair, with the surface itself hidden,
 * proves the text really was behind it.
 */

const HEIGHT = 700;

const LINES = Array.from({ length: 60 }, (_, i) => i);

/** Heavy text over the whole page. It takes no room, so hiding it moves nothing. */
const TextBehind = () => (
    <div data-behind="" aria-hidden="true" style={{ position: 'absolute', inset: 0, overflow: 'hidden', ...typeStyle('heading-lg'), color: 'var(--ds-text)', whiteSpace: 'nowrap' }}>
        {LINES.map((line) => <div key={line}>{'Lincoln Middle, period 5 with Ms. Park '.repeat(8)}</div>)}
    </div>
);

const Inside = () => (
    <div style={{ display: 'grid', gap: 'var(--stack-md)', justifyItems: 'start' }}>
        <TextField label="Topic" value="Ratios" onChange={() => {}} />
        <Button text="Add a note" />
    </div>
);

const DetailsPanel = () => (
    <PanelContainer>
        <PanelHeader title="Session 12" />
        <PanelBody><Inside /></PanelBody>
    </PanelContainer>
);

const Page = ({ children, ...frame }) => (
    <div style={{ position: 'relative' }}>
        <InAppFrame panelLabel="Session 12" panelStorageKey={null} {...frame}><TextBehind /></InAppFrame>
        {children}
    </div>
);

const twoFrames = () => new Promise((resolve) => { requestAnimationFrame(() => requestAnimationFrame(resolve)); });

/** Stops what never ends by itself, such as a spinner, so two pictures of it match. */
const holdStill = () => document.getAnimations().forEach((animation) => {
    animation.pause();
    // At its first frame: an arc stopped part way round is not drawn the same twice.
    if (animation.effect?.getTiming().iterations === Infinity) animation.currentTime = 0;
});

/** The pixels of `surface` in a picture, without its rounded corners, where the page rightly shows, and without a rim that lands between two pixels. */
const readerFor = (surface) => {
    const box = surface.getBoundingClientRect();
    const radius = parseFloat(getComputedStyle(surface).borderTopLeftRadius) || 0;
    const [left, top, right, bottom] = [Math.ceil(box.left), Math.ceil(box.top), Math.floor(box.right), Math.floor(box.bottom)];
    return { left, top, right, bottom, isCorner: (x, y) => (x < left + radius || x >= right - radius) && (y < top + radius || y >= bottom - radius) };
};

const pixelAt = ({ data, width }, x, y) => [...data.slice((y * width + x) * 4, (y * width + x) * 4 + 3)];

const pixelsThatDiffer = (a, b, { left, top, right, bottom, isCorner }) => {
    let count = 0;
    for (let y = top; y < bottom; y += 1) {
        for (let x = left; x < right; x += 1) {
            const i = (y * a.width + x) * 4;
            if (!isCorner(x, y) && (a.data[i] !== b.data[i] || a.data[i + 1] !== b.data[i + 1] || a.data[i + 2] !== b.data[i + 2])) count += 1;
        }
    }
    return count;
};

/** A surface at rest hides the page in every color mode, and in dark its edge shows on its own fill. `edge` is the side that has one. */
const expectSolid = async (surface, edge) => {
    const behind = document.querySelector('[data-behind]');
    const area = readerFor(surface);
    const picture = async () => { await twoFrames(); holdStill(); return pictureOfFrame(); };
    const differs = async () => {
        behind.style.visibility = 'visible';
        const withText = await picture();
        behind.style.visibility = 'hidden';
        const count = pixelsThatDiffer(withText, await picture(), area);
        behind.style.visibility = '';
        return count;
    };
    const first = await picture();
    await expect([first.width, first.height], 'one picture pixel is one page pixel').toEqual([window.innerWidth, window.innerHeight]);

    await inEveryColorModeOf(document.body, async (mode) => {
        await expect(await differs(), `${mode}: pixels of the page drawn through it`).toBe(0);
        if (mode.startsWith('dark, no-preference')) {
            const drawn = await picture();
            const y = Math.round((area.top + area.bottom) / 2);
            const [line, fill] = edge === 'left' ? [area.left, area.left + 4] : [area.right - 1, area.right - 5];
            await expect(pixelAt(drawn, line, y)[0] - pixelAt(drawn, fill, y)[0], `${mode}: the edge is lighter than the fill`).toBeGreaterThan(8);
        }
    });

    surface.style.visibility = 'hidden';
    const parts = [...surface.querySelectorAll('*')].map((part) => [part, part.style.visibility]);
    parts.forEach(([part]) => { part.style.visibility = 'hidden'; });
    await expect(await differs(), 'with the surface gone, the text behind it shows').toBeGreaterThan(1000);
    parts.forEach(([part, was]) => { part.style.visibility = was; });
    surface.style.visibility = '';
};

const present = (selector) => waitFor(() => {
    const found = document.querySelector(selector);
    expect(found, `${selector} is there`).not.toBeNull();
    return found;
});

/** One story: the page at `width`, what opens the surface, and the surface. */
const solid = (render, { width = 1280, selector, edge = 'left', open, full = false }) => ({
    render,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        await withTestViewport(width, HEIGHT, async () => {
            await open?.();
            const surface = await present(selector);
            await settleAnimations(document.body);
            if (full) await expect(surface.getBoundingClientRect().width, 'the full width').toBeGreaterThanOrEqual(width - 2 * tokenLength(canvasElement, '--blanket-pad-x'));
            await expectSolid(surface, edge);
        });
    },
});

export default {
    title: 'Components/Containers/Solid surfaces',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen' },
};

const modal = (props) => () => (
    <Page><Modal open title="Can't make it?" primaryButton={{ text: 'Send' }} secondaryButton={{ text: 'Cancel' }} onOpenChange={() => {}} {...props}><Inside /></Modal></Page>
);
const MODAL = { selector: '.plus-modal' };

export const ModalIsSolid = solid(modal(), MODAL);
export const ModalOnAPhone = solid(modal(), { ...MODAL, width: 375, full: true });
export const ModalWhileSaving = solid(modal({ primaryButton: { text: 'Send', isLoading: true } }), MODAL);
export const ModalWhileLoading = solid(modal({ loading: true }), MODAL);
export const ModalWithABodyOnly = solid(modal({ title: undefined, ariaLabel: 'Notes', showBottomButtons: false }), MODAL);

const hover = (selector) => async () => userEvent.hover(await present(selector));

const FRAME_PANEL = { selector: '.plus-frame__panel--overlay' };
const withPanel = (props) => () => <Page panel={<DetailsPanel />} panelOpen {...props} />;
export const FramePanel = solid(withPanel(), FRAME_PANEL);
export const FramePanelOnATablet = solid(withPanel(), { ...FRAME_PANEL, width: 800 });
export const AiPanelFloating = solid(withPanel({ panelKind: 'ai' }), { ...FRAME_PANEL, width: 1100 });
export const FramePanelAcrossAPhone = solid(withPanel(), { ...FRAME_PANEL, width: 375, full: true });
export const FramePanelPeeking = solid(withPanel({ panelOpen: false, panelPeek: true }), { selector: '.plus-frame__panel--peek', open: hover('.plus-frame__panel-edge') });

const panelOverlay = (placement) => () => {
    const [host, setHost] = React.useState(null);
    return (
        <Page>
            <div ref={setHost} style={{ position: 'absolute', inset: 0 }} />
            <PanelOverlay open placement={placement} label="Session 12" container={host} onOpenChange={() => {}}><DetailsPanel /></PanelOverlay>
        </Page>
    );
};
export const PanelAtTheEnd = solid(panelOverlay('end'), { selector: '.plus-panel-overlay' });
export const PanelBesideTheSidebar = solid(panelOverlay('start'), { selector: '.plus-panel-overlay', edge: 'right' });

const SIDEBAR = { selector: '.plus-frame__sidebar--raised', edge: 'right' };
const openSidebar = async () => userEvent.click(await present('[aria-label="Open sidebar"]'));
export const SidebarOpened = solid(() => <Page />, {
    ...SIDEBAR,
    width: 900,
    open: openSidebar,
});
export const SidebarOnAPhone = solid(() => <Page />, { ...SIDEBAR, width: 375, open: openSidebar });
export const SidebarPeeking = solid(() => <Page sidebarDocked={false} />, { ...SIDEBAR, open: hover('.plus-frame__edge') });

/** What is docked is part of the Frame, not floating over it, so it keeps its own fill and takes no overlay surface. */
const docked = (render, selector, token) => ({
    render,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        await withTestViewport(1440, HEIGHT, async () => {
            const surface = await present(selector);
            await inEveryColorModeOf(canvasElement, async (mode, color) => {
                await expect(getComputedStyle(surface).backgroundColor, `${mode}: ${token}`).toBe(color(token));
                if (mode.startsWith('dark')) await expect(getComputedStyle(surface).backgroundColor, `${mode}: not the overlay surface`).not.toBe(color('--ds-surface-overlay'));
            });
        });
    },
});
export const ADockedPanelKeepsThePageFill = docked(withPanel({ panelKind: 'ai' }), '.plus-frame__panel--docked', '--ds-surface');
export const ADockedSidebarKeepsTheSunkenFill = docked(() => <Page />, '.plus-frame__sidebar--docked', '--ds-surface-sunken');
